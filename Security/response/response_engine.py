"""
FILE    : response/response_engine.py
PURPOSE : بيقرر الاكشن المناسب لكل نوع attack
          block IP/MAC أو quarantine أو GSM alert
"""

import os
import sys
from datetime import datetime

sys.path.insert(0, os.path.join(os.path.dirname(__file__), ".."))
from response.firewall_manager   import FirewallManager
from response.quarantine_manager import QuarantineManager
from integration.gsm_alert       import GSMAlert
from integration.api_client      import APIClient
from integration.logger          import get_logger

logger = get_logger("response_engine")


class ResponseEngine:

    RULES = {
        "deauth_attack":     ["block_mac",  "gsm_sms"],
        "disassoc_flood":    ["block_mac",  "gsm_sms"],
        "rogue_ap":          ["gsm_call",   "gsm_sms"],
        "bruteforce_ssh":    ["block_ip",   "gsm_sms"],
        "bruteforce_ftp":    ["block_ip",   "gsm_sms"],
        "bruteforce_telnet": ["block_ip",   "gsm_sms"],
        "c2_communication":  ["block_ip",   "quarantine", "gsm_call"],
    }

    def __init__(self, config: dict):
        self.config     = config
        self.firewall   = FirewallManager()
        self.quarantine = QuarantineManager()
        self.gsm        = GSMAlert(config.get("gsm", {}))
        self.api        = APIClient()

    def respond(self, packet: dict, finding: dict) -> list:
        incident_type = finding.get("type", "")
        actions       = self.RULES.get(incident_type, [])
        src_ip        = packet.get("ip_src",  "")
        src_mac       = packet.get("src_mac", "")
        done          = []

        for action in actions:
            try:
                if action == "block_ip" and src_ip:
                    if self.firewall.block_ip(src_ip, reason=incident_type):
                        done.append(f"Blocked IP {src_ip}")
                        self.api.push_block(src_ip, src_mac, incident_type)

                elif action == "block_mac" and src_mac:
                    if self.firewall.block_mac(src_mac, reason=incident_type):
                        done.append(f"Blocked MAC {src_mac}")
                        self.api.push_block(src_ip, src_mac, incident_type)

                elif action == "quarantine" and src_ip:
                    if self.quarantine.quarantine_host(src_ip, src_mac, reason=incident_type):
                        done.append(f"Quarantined {src_ip}")
                        self.api.push_quarantine(src_ip, src_mac, incident_type)

                elif action == "gsm_sms":
                    self.gsm.alert(incident_type, src_ip or src_mac)
                    done.append("SMS sent")

                elif action == "gsm_call":
                    self.gsm.make_call()
                    done.append("Call made")

            except Exception as e:
                logger.error(f"[RESPONSE] Action '{action}' failed: {e}")

        if done:
            logger.info(f"[RESPONSE] {incident_type} → {', '.join(done)}")
        return done
