"""
FILE    : capture/wireless_capture.py
PURPOSE : بيلتقط raw 802.11 frames باستخدام tshark (ek format)
          وبيبعت كل packet لـ detection_engine
"""

import subprocess
import threading
import json
import os
import sys
import time

sys.path.insert(0, os.path.join(os.path.dirname(__file__), ".."))
from integration.logger      import get_logger
from capture.channel_manager import ChannelManager
from capture.traffic_parser  import TrafficParser

logger = get_logger("wireless_capture")


class WirelessCapture:

    def __init__(self, interface: str, callback=None):
        self.interface = interface
        self.callback  = callback
        self.running   = False
        self.process   = None
        self.parser    = TrafficParser()
        self.channel_manager = ChannelManager(interface)
        self._thread   = None

    def start(self):
        if self.running:
            return
        self.running = True
        self._thread = threading.Thread(target=self._capture_loop, daemon=True)
        self._thread.start()
        logger.info(f"[CAPTURE] Started on {self.interface}")

    def stop(self):
        self.running = False
        if self.process:
            self.process.terminate()
            self.process = None
        logger.info("[CAPTURE] Stopped.")

    def _capture_loop(self):
        cmd = [
            "tshark", "-i", self.interface,
            "-T", "ek",     # ek = سطر JSON واحد لكل packet
            "-l",           # line buffered
            "-e", "wlan.fc.type_subtype",
            "-e", "wlan.sa", "-e", "wlan.da", "-e", "wlan.bssid", "-e", "wlan.ssid",
            "-e", "radiotap.dbm_antsignal", "-e", "frame.time_epoch",
            "-e", "ip.src", "-e", "ip.dst", "-e", "tcp.dstport",
            "-e", "dns.qry.name", "-e", "http.request.method",
        ]
        try:
            self.process = subprocess.Popen(
                cmd,
                stdout=subprocess.PIPE,
                stderr=subprocess.DEVNULL,
                text=True
            )
            for line in self.process.stdout:
                if not self.running:
                    break
                line = line.strip()
                if not line:
                    continue
                # الـ ek format بيبعت سطرين لكل packet:
                # 1) {"index":{"_index":"packets-..."}}
                # 2) {"timestamp":..., "layers":{...}}
                if line.startswith('{"index"'):
                    continue
                try:
                    raw    = json.loads(line)
                    layers = raw.get("layers", {})
                    # حول للـ format اللي الـ parser بيفهمه
                    pkt    = {"_source": {"layers": layers}}
                    parsed = self.parser.parse(pkt)
                    if parsed and self.callback:
                        self.callback(parsed)
                except (json.JSONDecodeError, Exception):
                    pass

        except FileNotFoundError:
            logger.error("[CAPTURE] tshark not found → sudo apt install tshark")
        except Exception as e:
            logger.error(f"[CAPTURE] Error: {e}")

    def capture_to_file(self, output_path: str, duration_seconds: int = 60):
        cmd = ["tshark", "-i", self.interface, "-w", output_path,
               "-a", f"duration:{duration_seconds}"]
        logger.info(f"[CAPTURE] Writing pcap → {output_path} ({duration_seconds}s)")
        subprocess.run(cmd, check=True)
