"""
FILE    : response/firewall_manager.py
PURPOSE : بيعمل block لـ IPs وMACs باستخدام iptables/ebtables
"""

import subprocess
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(__file__), ".."))
from integration.logger import get_logger

logger = get_logger("firewall_manager")


class FirewallManager:

    def block_ip(self, ip: str, reason: str = "") -> bool:
        try:
            subprocess.run(["iptables", "-A", "INPUT",   "-s", ip, "-j", "DROP"], check=True, capture_output=True)
            subprocess.run(["iptables", "-A", "FORWARD", "-s", ip, "-j", "DROP"], check=True, capture_output=True)
            logger.info(f"[FW] Blocked IP: {ip} | {reason}")
            return True
        except subprocess.CalledProcessError as e:
            logger.error(f"[FW] Block IP failed ({ip}): {e}")
            return False

    def unblock_ip(self, ip: str) -> bool:
        try:
            subprocess.run(["iptables", "-D", "INPUT",   "-s", ip, "-j", "DROP"], capture_output=True)
            subprocess.run(["iptables", "-D", "FORWARD", "-s", ip, "-j", "DROP"], capture_output=True)
            logger.info(f"[FW] Unblocked IP: {ip}")
            return True
        except Exception as e:
            logger.error(f"[FW] Unblock failed ({ip}): {e}")
            return False

    def block_mac(self, mac: str, reason: str = "") -> bool:
        try:
            subprocess.run(["ebtables", "-A", "INPUT",   "--source", mac, "-j", "DROP"], check=True, capture_output=True)
            subprocess.run(["ebtables", "-A", "FORWARD", "--source", mac, "-j", "DROP"], check=True, capture_output=True)
            logger.info(f"[FW] Blocked MAC: {mac} | {reason}")
            return True
        except subprocess.CalledProcessError:
            return self._block_mac_hostapd(mac)

    def unblock_mac(self, mac: str) -> bool:
        try:
            subprocess.run(["ebtables", "-D", "INPUT",   "--source", mac, "-j", "DROP"], capture_output=True)
            subprocess.run(["ebtables", "-D", "FORWARD", "--source", mac, "-j", "DROP"], capture_output=True)
            logger.info(f"[FW] Unblocked MAC: {mac}")
            return True
        except Exception as e:
            logger.error(f"[FW] Unblock MAC failed: {e}")
            return False

    def _block_mac_hostapd(self, mac: str) -> bool:
        try:
            subprocess.run(["hostapd_cli", "deauthenticate", mac],       check=True, capture_output=True)
            subprocess.run(["hostapd_cli", "deny_acl", "ADD_MAC", mac],  check=True, capture_output=True)
            logger.info(f"[FW] Blocked MAC via hostapd: {mac}")
            return True
        except Exception as e:
            logger.error(f"[FW] hostapd block failed ({mac}): {e}")
            return False

    def get_blocked_ips(self) -> list:
        try:
            result = subprocess.run(["iptables", "-L", "INPUT", "-n"], capture_output=True, text=True)
            blocked = []
            for line in result.stdout.split("\n"):
                if "DROP" in line:
                    for part in line.split():
                        if "." in part and part[0].isdigit():
                            blocked.append(part)
            return blocked
        except Exception:
            return []
