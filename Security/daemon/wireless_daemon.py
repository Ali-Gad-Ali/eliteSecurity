"""
FILE    : daemon/wireless_daemon.py
PURPOSE : نقطة البداية الرئيسية — بيشغّل كل الـ subsystems
          بيتعامل تلقائي مع VMware / بدون WiFi adapter

HOW TO RUN:
    sudo python3 daemon/wireless_daemon.py
"""

import sys
import os
import json
import time
import signal
import subprocess

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, ROOT)

from capture.channel_manager       import ChannelManager
from capture.network_scanner       import NetworkScanner
from detection.detection_engine    import DetectionEngine
from response.response_engine      import ResponseEngine
from system_monitor.health_monitor import HealthMonitor
from detection.bruteforce_detector import BruteforceDetector
from integration.logger            import get_logger

logger = get_logger("wireless_daemon")

CONFIG_PATH = os.path.join(ROOT, "config", "settings.json")
with open(CONFIG_PATH) as f:
    CONFIG = json.load(f)


def _detect_mode() -> dict:
    """
    بيكتشف تلقائياً الـ mode المناسب:
    - لو في wireless adapter → wireless mode كامل
    - لو بس ethernet (VMware) → network scan فقط
    """
    monitor_iface = CONFIG["network"]["monitor_interface"]   # wlan1mon
    scan_iface    = CONFIG["network"]["scan_interface"]      # wlan0

    # تحقق من wireless
    try:
        r = subprocess.run(["iw", "dev"], capture_output=True, text=True, timeout=3)
        has_wireless = scan_iface in r.stdout or "wlan" in r.stdout
    except Exception:
        has_wireless = False

    # تحقق من ethernet
    try:
        r = subprocess.run(["ip", "link", "show", "eth0"], capture_output=True, timeout=3)
        has_eth = r.returncode == 0
    except Exception:
        has_eth = False

    if has_wireless:
        logger.info(f"[DAEMON] Mode: WIRELESS — adapter found ({scan_iface})")
        return {"wireless": True, "eth": has_eth, "scan_iface": scan_iface}
    else:
        logger.info("[DAEMON] Mode: WIRED ONLY (VMware/no adapter) — network scan on eth0")
        return {"wireless": False, "eth": has_eth, "scan_iface": "eth0"}


class WirelessDaemon:

    def __init__(self):
        self.running = False
        self.mode    = _detect_mode()

        # Wireless components — بس لو في adapter
        self.channel_mgr = ChannelManager(
            interface = CONFIG["network"]["monitor_interface"],
            band      = "2.4"
        )

        # بيعدل الـ config عشان الـ scanner يشتغل على الـ interface الصح
        scan_config = {
            **CONFIG,
            "network": {
                **CONFIG["network"],
                "scan_interface": self.mode["scan_iface"],
            }
        }

        self.detection_eng = DetectionEngine(CONFIG)
        self.response_eng  = ResponseEngine(CONFIG)
        self.health_mon    = HealthMonitor(interval_seconds=10)
        self.bf_detector   = BruteforceDetector(CONFIG.get("detection", {}))
        self.net_scanner   = NetworkScanner(scan_config)

        self.detection_eng.set_response_engine(self.response_eng)

        # Wireless capture — بس لو في adapter
        if self.mode["wireless"] and self.channel_mgr.available:
            from capture.wireless_capture import WirelessCapture
            self.capture = WirelessCapture(
                interface = CONFIG["network"]["monitor_interface"],
                callback  = self.detection_eng.process_packet
            )
        else:
            self.capture = None

        signal.signal(signal.SIGINT,  self._handle_shutdown)
        signal.signal(signal.SIGTERM, self._handle_shutdown)

    def start(self):
        self.running = True

        logger.info("=" * 55)
        logger.info("   ELITE SECURITY SYSTEM  —  STARTING")
        logger.info("=" * 55)

        if self.mode["wireless"] and self.channel_mgr.available:
            logger.info("[DAEMON] Enabling monitor mode...")
            self.channel_mgr.enable_monitor_mode()
            logger.info("[DAEMON] Starting channel hopping...")
            self.channel_mgr.start_hopping()
            if self.capture:
                logger.info("[DAEMON] Starting wireless capture...")
                self.capture.start()
        else:
            logger.info("[DAEMON] Wireless disabled — running in network-scan-only mode")

        logger.info("[DAEMON] Starting health monitor...")
        self.health_mon.start()

        logger.info("[DAEMON] Starting network scanner...")
        self.net_scanner.start()

        logger.info("[DAEMON] Running initial network scan...")
        try:
            devices = self.net_scanner.scan_once()
            self.net_scanner._push_devices(devices)
            logger.info(f"[DAEMON] Initial scan — found {len(devices)} device(s)")
        except Exception as e:
            logger.error(f"[DAEMON] Initial scan error: {e}")

        logger.info("[DAEMON] Scanning auth logs...")
        self._scan_logs()

        logger.info("[DAEMON] All systems operational.")
        logger.info(f"[DAEMON] Scan interface : {self.mode['scan_iface']}")
        logger.info(f"[DAEMON] Network        : {CONFIG['network']['target_network']}")
        logger.info(f"[DAEMON] Wireless mode  : {'ON' if self.mode['wireless'] else 'OFF (VMware)'}")

        scan_interval = 300
        last_scan     = time.time()
        last_ping     = time.time()

        while self.running:
            time.sleep(5)
            # ping الـ Flask كل 30 ثانية
            if time.time() - last_ping >= 30:
                try:
                    self.net_scanner.api.ping()
                except Exception:
                    pass
                last_ping = time.time()
            if time.time() - last_scan >= scan_interval:
                self._scan_logs()
                self._log_stats()
                last_scan = time.time()

    def _scan_logs(self):
        try:
            findings = self.bf_detector.scan_auth_log()
            for f in findings:
                logger.warning(f"[DAEMON] Log: {f['description']}")
                self.detection_eng.incident_manager.push_to_api(f, {})
        except Exception as e:
            logger.debug(f"[DAEMON] Log scan: {e}")

    def _log_stats(self):
        s = self.detection_eng.get_stats()
        logger.info(
            f"[STATS] packets={s['packets_processed']} | "
            f"deauth={s['deauth_attacks']} | disassoc={s['disassoc_attacks']} | "
            f"bruteforce={s['bruteforce_attacks']} | rogue_aps={s['rogue_aps']}"
        )

    def stop(self):
        logger.info("[DAEMON] Shutting down...")
        self.running = False
        if self.capture:
            self.capture.stop()
        self.channel_mgr.stop_hopping()
        self.channel_mgr.disable_monitor_mode()
        self.health_mon.stop()
        self.net_scanner.stop()
        logger.info("[DAEMON] Done.")

    def _handle_shutdown(self, signum, frame):
        self.stop()
        sys.exit(0)


if __name__ == "__main__":
    if os.geteuid() != 0:
        print("\n[ERROR] Must run as root:")
        print("        sudo python3 daemon/wireless_daemon.py\n")
        sys.exit(1)

    daemon = WirelessDaemon()
    daemon.start()
