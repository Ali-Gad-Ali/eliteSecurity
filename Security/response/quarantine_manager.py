"""
FILE    : response/quarantine_manager.py
PURPOSE : بيعزل host مصاب — يقدر يوصل DNS بس
"""

import subprocess
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(__file__), ".."))
from integration.logger import get_logger

logger = get_logger("quarantine_manager")

QUARANTINE_CHAIN = "QUARANTINE"


class QuarantineManager:

    def __init__(self):
        self._ensure_chain()

    def _ensure_chain(self):
        try:
            subprocess.run(["iptables", "-N", QUARANTINE_CHAIN], capture_output=True)
            subprocess.run(["iptables", "-A", QUARANTINE_CHAIN, "-p", "udp", "--dport", "53", "-j", "ACCEPT"], capture_output=True)
            subprocess.run(["iptables", "-A", QUARANTINE_CHAIN, "-j", "DROP"], capture_output=True)
        except Exception:
            pass

    def quarantine_host(self, ip: str, mac: str = "", reason: str = "") -> bool:
        try:
            subprocess.run(["iptables", "-A", "FORWARD", "-s", ip, "-j", QUARANTINE_CHAIN], check=True, capture_output=True)
            subprocess.run(["iptables", "-A", "FORWARD", "-d", ip, "-j", "DROP"], capture_output=True)
            logger.info(f"[QUARANTINE] Isolated: {ip} | {reason}")
            return True
        except subprocess.CalledProcessError as e:
            logger.error(f"[QUARANTINE] Failed ({ip}): {e}")
            return False

    def release_host(self, ip: str) -> bool:
        try:
            subprocess.run(["iptables", "-D", "FORWARD", "-s", ip, "-j", QUARANTINE_CHAIN], capture_output=True)
            subprocess.run(["iptables", "-D", "FORWARD", "-d", ip, "-j", "DROP"],           capture_output=True)
            logger.info(f"[QUARANTINE] Released: {ip}")
            return True
        except Exception as e:
            logger.error(f"[QUARANTINE] Release failed ({ip}): {e}")
            return False
