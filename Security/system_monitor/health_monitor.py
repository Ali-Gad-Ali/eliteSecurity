"""
FILE    : system_monitor/health_monitor.py
PURPOSE : بيراقب system health كل 10 ثواني
          بيبعت GSM alert لو CPU/RAM/temp تجاوزت الـ threshold
"""

import json
import os
import sys
import time
import threading
from datetime import datetime

sys.path.insert(0, os.path.join(os.path.dirname(__file__), ".."))
from system_monitor.metrics_collector import MetricsCollector
from integration.gsm_alert            import GSMAlert
from integration.api_client           import APIClient
from integration.logger               import get_logger

logger = get_logger("health_monitor")

THRESHOLDS_PATH = os.path.join(os.path.dirname(__file__), "..", "config", "thresholds.json")
SETTINGS_PATH   = os.path.join(os.path.dirname(__file__), "..", "config", "settings.json")


class HealthMonitor:

    def __init__(self, interval_seconds: int = 10):
        self.interval  = interval_seconds
        self.collector = MetricsCollector()
        self.running   = False
        self._thread   = None

        with open(THRESHOLDS_PATH) as f:
            self.thresholds = json.load(f)["system_health"]

        with open(SETTINGS_PATH) as f:
            cfg = json.load(f)

        self.gsm        = GSMAlert(cfg.get("gsm", {}))
        self.api        = APIClient()
        self._cooldowns = {}

    def start(self):
        if self.running:
            return
        self.running = True
        self._thread = threading.Thread(target=self._loop, daemon=True)
        self._thread.start()
        logger.info(f"[HEALTH] Started (every {self.interval}s)")

    def stop(self):
        self.running = False

    def get_current(self) -> dict:
        return self.collector.collect()

    def _loop(self):
        while self.running:
            try:
                metrics = self.collector.collect()
                self._check_thresholds(metrics)
                self.api.push_metrics(metrics)
            except Exception as e:
                logger.error(f"[HEALTH] Error: {e}")
            time.sleep(self.interval)

    def _check_thresholds(self, m: dict):
        checks = [
            ("cpu",     m.get("cpu_percent",        0), "cpu_warning_percent",         "cpu_critical_percent"),
            ("ram",     m.get("ram_percent",         0), "ram_warning_percent",         "ram_critical_percent"),
            ("storage", m.get("storage_percent",     0), "storage_warning_percent",     "storage_critical_percent"),
            ("temp",    m.get("temperature_celsius", 0), "temperature_warning_celsius", "temperature_critical_celsius"),
        ]
        for name, value, warn_key, crit_key in checks:
            warn = self.thresholds.get(warn_key, 70)
            crit = self.thresholds.get(crit_key, 90)
            if value >= crit:
                self._alert(name, value, "critical")
            elif value >= warn:
                self._alert(name, value, "warning")

    def _alert(self, metric: str, value: float, level: str):
        cooldown = 300
        now      = time.time()
        if now - self._cooldowns.get(metric, 0) < cooldown:
            return
        self._cooldowns[metric] = now
        msg = f"[HEALTH] {metric.upper()} {level}: {value:.1f}"
        logger.warning(msg)
        if level == "critical":
            self.gsm.send_sms(
                f"[ELITE SECURITY]\nSystem {metric.upper()} critical!\n"
                f"Value: {value:.1f}\nTime: {datetime.now().strftime('%H:%M:%S')}"
            )
        self.api.push_alert(f"system_{metric}", msg, severity=level)
