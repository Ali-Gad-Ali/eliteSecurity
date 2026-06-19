"""
FILE    : detection/deauth_detector.py
PURPOSE : بيكشف هجمات Deauth Flood
"""

from collections import defaultdict
import time


class DeauthDetector:

    def __init__(self, thresholds: dict):
        self.threshold      = thresholds.get("deauth_packets_per_second", 10)
        self.window_seconds = 5
        self.attack_count   = 0
        self._times = defaultdict(list)

    def analyze(self, packet: dict):
        src_mac = packet.get("src_mac", "")
        if not src_mac:
            return None

        now   = time.time()
        times = self._times[src_mac]
        times = [t for t in times if now - t < self.window_seconds]
        times.append(now)
        self._times[src_mac] = times

        rate = len(times) / self.window_seconds
        if rate >= self.threshold:
            self.attack_count += 1
            return {
                "type":        "deauth_attack",
                "severity":    "high",
                "src_mac":     src_mac,
                "rate":        round(rate, 2),
                "description": (
                    f"Deauth flood from {src_mac} — "
                    f"{len(times)} frames/{self.window_seconds}s "
                    f"(threshold: {self.threshold}/s)"
                ),
            }
        return None
