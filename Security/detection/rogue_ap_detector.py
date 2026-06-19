"""
FILE    : detection/rogue_ap_detector.py
PURPOSE : بيكشف Rogue / Evil Twin APs
"""

import json
import os
import sys
from collections import defaultdict

sys.path.insert(0, os.path.join(os.path.dirname(__file__), ".."))
from integration.logger import get_logger

logger = get_logger("rogue_ap_detector")

WHITELIST_FILE = os.path.join(os.path.dirname(__file__), "..", "config", "known_aps.json")


class RogueAPDetector:

    def __init__(self, thresholds: dict):
        self.signal_threshold = thresholds.get("rogue_ap_signal_threshold", -70)
        self.attack_count     = 0
        self._known_aps       = self._load_whitelist()
        self._seen_aps        = defaultdict(set)

    def _load_whitelist(self) -> dict:
        if os.path.exists(WHITELIST_FILE):
            with open(WHITELIST_FILE) as f:
                return json.load(f)
        return {}

    def save_whitelist(self):
        os.makedirs(os.path.dirname(WHITELIST_FILE), exist_ok=True)
        data = {ssid: list(bssids) for ssid, bssids in self._seen_aps.items()}
        with open(WHITELIST_FILE, "w") as f:
            json.dump(data, f, indent=2)

    def learn(self, ssid: str, bssid: str):
        if ssid not in self._known_aps:
            self._known_aps[ssid] = []
        if bssid not in self._known_aps[ssid]:
            self._known_aps[ssid].append(bssid)
        self.save_whitelist()

    def analyze(self, packet: dict):
        ssid  = packet.get("ssid",  "")
        bssid = packet.get("bssid", "")
        if not ssid or not bssid:
            return None

        self._seen_aps[ssid].add(bssid)
        known = self._known_aps.get(ssid, [])

        if known and bssid not in known:
            self.attack_count += 1
            logger.warning(f"[ROGUE] '{ssid}' from unknown BSSID {bssid}")
            return {
                "type":        "rogue_ap",
                "severity":    "critical",
                "ssid":        ssid,
                "bssid":       bssid,
                "description": (
                    f"Rogue AP: SSID '{ssid}' from unknown BSSID {bssid}. "
                    f"Known: {known}"
                ),
            }

        if not known and len(self._seen_aps[ssid]) > 1:
            self.attack_count += 1
            return {
                "type":        "possible_evil_twin",
                "severity":    "medium",
                "ssid":        ssid,
                "bssid":       bssid,
                "description": (
                    f"Possible evil twin: multiple BSSIDs for '{ssid}' — "
                    f"{list(self._seen_aps[ssid])}"
                ),
            }
        return None
