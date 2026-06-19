"""
FILE    : detection/detection_engine.py
PURPOSE : المحور الرئيسي — بيستقبل كل packet ويوجهه للـ detector المناسب
"""

import json
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(__file__), ".."))
from detection.deauth_detector      import DeauthDetector
from detection.disassoc_detector    import DisassocDetector
from detection.bruteforce_detector  import BruteforceDetector
from detection.rogue_ap_detector    import RogueAPDetector
from incident.incident_manager      import IncidentManager
from integration.logger             import get_logger

logger = get_logger("detection_engine")


class DetectionEngine:

    def __init__(self, config: dict):
        self.config = config
        thresholds_path = os.path.join(
            os.path.dirname(__file__), "..", "config", "thresholds.json"
        )
        with open(thresholds_path) as f:
            self.thresholds = json.load(f)["detection"]

        self.deauth_detector     = DeauthDetector(self.thresholds)
        self.disassoc_detector   = DisassocDetector(self.thresholds)
        self.bruteforce_detector = BruteforceDetector(self.thresholds)
        self.rogue_ap_detector   = RogueAPDetector(self.thresholds)
        self.incident_manager    = IncidentManager()
        self._response_engine    = None
        self.packet_count        = 0

    def set_response_engine(self, engine):
        self._response_engine = engine

    def process_packet(self, packet: dict):
        self.packet_count += 1
        frame = packet.get("frame_type_name", "")

        if frame == "deauth":
            finding = self.deauth_detector.analyze(packet)
        elif frame == "disassoc":
            finding = self.disassoc_detector.analyze(packet)
        elif frame == "beacon":
            finding = self.rogue_ap_detector.analyze(packet)
        elif frame == "data":
            finding = self.bruteforce_detector.analyze(packet)
        elif frame == "probe_req":
            self._handle_probe(packet)
            finding = None
        else:
            finding = None

        if finding:
            self._handle_finding(finding, packet)

    def _handle_finding(self, finding: dict, packet: dict):
        logger.warning(
            f"[ENGINE] {finding['type']} | {finding['severity']} | "
            f"src={packet.get('src_mac') or packet.get('ip_src', '?')}"
        )
        self.incident_manager.create(
            incident_type = finding["type"],
            severity      = finding["severity"],
            source_ip     = packet.get("ip_src", ""),
            source_mac    = packet.get("src_mac", ""),
            description   = finding["description"],
        )
        if self._response_engine and finding["severity"] in ("high", "critical"):
            if self.config.get("firewall", {}).get("auto_block", True):
                self._response_engine.respond(packet, finding)
        self.incident_manager.push_to_api(finding, packet)

    def _handle_probe(self, packet: dict):
        mac = packet.get("src_mac", "")
        if mac:
            logger.debug(f"[ENGINE] Probe from: {mac}")
            self.incident_manager.push_to_api(
                {"type": "probe_request", "severity": "low",
                 "description": f"Probe request from {mac}"},
                packet
            )

    def get_stats(self) -> dict:
        return {
            "packets_processed": self.packet_count,
            "deauth_attacks":    self.deauth_detector.attack_count,
            "disassoc_attacks":  self.disassoc_detector.attack_count,
            "bruteforce_attacks": self.bruteforce_detector.attack_count,
            "rogue_aps":         self.rogue_ap_detector.attack_count,
        }
