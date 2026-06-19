"""
FILE    : capture/channel_manager.py
PURPOSE : بيدير WiFi channel hopping على monitor interface
          لو مفيش wireless adapter (زي VMware) بيشغل في وضع silent
"""

import subprocess
import threading
import time
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(__file__), ".."))
from integration.logger import get_logger

logger = get_logger("channel_manager")


def _has_wireless_interface(iface: str) -> bool:
    """بيتحقق لو الـ interface موجود وwireless فعلاً"""
    try:
        result = subprocess.run(
            ["iw", "dev", iface, "info"],
            capture_output=True, timeout=3
        )
        return result.returncode == 0
    except Exception:
        return False


class ChannelManager:

    CHANNELS_24GHZ = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13]
    CHANNELS_5GHZ  = [36, 40, 44, 48, 52, 56, 60, 64, 100, 104, 149, 153, 157, 161]

    def __init__(self, interface: str, hop_interval: float = 0.5, band: str = "2.4"):
        self.interface       = interface
        self.hop_interval    = hop_interval
        self.band            = band
        self.hopping         = False
        self.current_channel = 1
        self._thread         = None
        self.available       = _has_wireless_interface(interface)
        if not self.available:
            logger.warning(
                f"[CHANNEL] Interface '{interface}' not found — "
                "channel hopping disabled (VMware/no adapter mode)"
            )

    @property
    def channels(self):
        if self.band == "5":
            return self.CHANNELS_5GHZ
        elif self.band == "both":
            return self.CHANNELS_24GHZ + self.CHANNELS_5GHZ
        return self.CHANNELS_24GHZ

    def set_channel(self, channel: int):
        if not self.available:
            return
        try:
            subprocess.run(
                ["iw", "dev", self.interface, "set", "channel", str(channel)],
                check=True, capture_output=True, timeout=3
            )
            self.current_channel = channel
        except Exception:
            pass

    def start_hopping(self):
        if not self.available:
            logger.info("[CHANNEL] Hopping skipped — no wireless interface")
            return
        if self.hopping:
            return
        self.hopping = True
        self._thread = threading.Thread(target=self._hop_loop, daemon=True)
        self._thread.start()
        logger.info(f"[CHANNEL] Hopping started on {self.interface} ({self.band}GHz)")

    def stop_hopping(self):
        self.hopping = False
        logger.info("[CHANNEL] Hopping stopped.")

    def _hop_loop(self):
        consecutive_fails = 0
        while self.hopping:
            for ch in self.channels:
                if not self.hopping:
                    break
                try:
                    subprocess.run(
                        ["iw", "dev", self.interface, "set", "channel", str(ch)],
                        check=True, capture_output=True, timeout=3
                    )
                    self.current_channel = ch
                    consecutive_fails = 0
                except Exception:
                    consecutive_fails += 1
                    if consecutive_fails >= len(self.CHANNELS_24GHZ):
                        logger.warning("[CHANNEL] All channels failed — disabling hopping")
                        self.hopping   = False
                        self.available = False
                        return
                time.sleep(self.hop_interval)

    def enable_monitor_mode(self):
        if not self.available:
            logger.info("[CHANNEL] Monitor mode skipped — no wireless interface")
            return False
        try:
            base = self.interface.replace("mon", "")
            subprocess.run(["ip", "link", "set", base, "down"], check=True, capture_output=True, timeout=5)
            subprocess.run(["iw", base, "set", "monitor", "none"], check=True, capture_output=True, timeout=5)
            subprocess.run(["ip", "link", "set", base, "up"], check=True, capture_output=True, timeout=5)
            logger.info(f"[CHANNEL] Monitor mode ON → {base}")
            return True
        except subprocess.CalledProcessError as e:
            logger.warning(f"[CHANNEL] Monitor mode failed: {e} — running without monitor mode")
            self.available = False
            return False

    def disable_monitor_mode(self):
        if not self.available:
            return
        try:
            base = self.interface.replace("mon", "")
            subprocess.run(["ip", "link", "set", base, "down"], capture_output=True, timeout=5)
            subprocess.run(["iw", base, "set", "managed"], capture_output=True, timeout=5)
            subprocess.run(["ip", "link", "set", base, "up"], capture_output=True, timeout=5)
            logger.info(f"[CHANNEL] Managed mode restored → {base}")
        except Exception as e:
            logger.debug(f"[CHANNEL] Restore failed: {e}")
