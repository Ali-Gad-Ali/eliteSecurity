"""
FILE    : detection/bruteforce_detector.py
PURPOSE : بيكشف Brute Force على SSH/FTP/Telnet
          من الـ live packets + من /var/log/auth.log
"""

from collections import defaultdict
import time
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(__file__), ".."))
from integration.logger import get_logger

logger = get_logger("bruteforce_detector")


class BruteforceDetector:

    SERVICE_PORTS  = {22: "SSH", 21: "FTP", 23: "Telnet"}
    WINDOW_SECONDS = 60

    def __init__(self, thresholds: dict):
        self.thresholds = {
            "SSH":    thresholds.get("bruteforce_ssh_attempts",    5),
            "FTP":    thresholds.get("bruteforce_ftp_attempts",    5),
            "Telnet": thresholds.get("bruteforce_telnet_attempts", 5),
        }
        self._attempts    = defaultdict(list)
        self.attack_count = 0

    def analyze(self, packet: dict):
        dst_port = packet.get("tcp_dst_port", 0)
        service  = self.SERVICE_PORTS.get(dst_port)
        if not service:
            return None

        src_ip = packet.get("ip_src", "")
        if not src_ip:
            return None

        now   = time.time()
        key   = (service, src_ip)
        times = self._attempts[key]
        times = [t for t in times if now - t < self.WINDOW_SECONDS]
        times.append(now)
        self._attempts[key] = times

        threshold = self.thresholds.get(service, 5)
        if len(times) >= threshold:
            self.attack_count += 1
            logger.warning(f"[BF] {service} brute-force from {src_ip}: {len(times)} attempts")
            return {
                "type":          f"bruteforce_{service.lower()}",
                "severity":      "high",
                "src_ip":        src_ip,
                "service":       service,
                "attempt_count": len(times),
                "description":   (
                    f"Brute-force {service} from {src_ip} — "
                    f"{len(times)} attempts in {self.WINDOW_SECONDS}s"
                ),
            }
        return None

    def scan_auth_log(self) -> list:
        import re
        AUTH_LOG = "/var/log/auth.log"
        if not os.path.exists(AUTH_LOG):
            return []

        patterns = {
            "SSH": [
                re.compile(r"Failed password for .+ from (\d+\.\d+\.\d+\.\d+)"),
                re.compile(r"Invalid user \S+ from (\d+\.\d+\.\d+\.\d+)"),
            ],
            "FTP":    [re.compile(r"FAIL LOGIN: Client \"(\d+\.\d+\.\d+\.\d+)\"")],
            "Telnet": [re.compile(r"login failure;.+rhost=(\d+\.\d+\.\d+\.\d+)")],
        }

        counts = defaultdict(lambda: defaultdict(int))
        try:
            with open(AUTH_LOG, "r") as f:
                for line in f:
                    for service, pats in patterns.items():
                        for pat in pats:
                            m = pat.search(line)
                            if m:
                                counts[service][m.group(1)] += 1
        except PermissionError:
            logger.warning("[BF] No permission to read auth.log — run as root")
            return []

        findings = []
        for service, ips in counts.items():
            for ip, count in ips.items():
                if count >= self.thresholds.get(service, 5):
                    findings.append({
                        "type":          f"bruteforce_{service.lower()}",
                        "severity":      "high",
                        "src_ip":        ip,
                        "service":       service,
                        "attempt_count": count,
                        "description":   f"Log: {service} brute-force from {ip} ({count} attempts)",
                    })
        return findings
