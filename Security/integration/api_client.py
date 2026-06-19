"""
FILE    : integration/api_client.py
PURPOSE : بيبعت security events للـ FastAPI backend (port 8000).
          لو الباك اند مش شغال، الـ scripts تفضل شغالة عادي.
"""

import json
import urllib.request
import urllib.error
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(__file__), ".."))
from integration.logger import get_logger

logger = get_logger("api_client")


class APIClient:

    def __init__(self, base_url: str = "http://127.0.0.1:8000"):  # ← 8000 FastAPI
        self.base_url = base_url.rstrip("/")

    def _post(self, endpoint: str, data: dict) -> bool:
        url = self.base_url + endpoint
        try:
            payload = json.dumps(data, default=str).encode("utf-8")
            req = urllib.request.Request(
                url, data=payload,
                headers={"Content-Type": "application/json"},
                method="POST"
            )
            with urllib.request.urlopen(req, timeout=3) as resp:
                return resp.status == 200
        except Exception as e:
            logger.debug(f"[API] {endpoint} → {e}")
            return False

    def push_incident(self, incident: dict) -> bool:
        return self._post("/internal/incident", incident)

    def push_alert(self, alert_type: str, message: str, severity: str = "medium") -> bool:
        return self._post("/internal/alert", {
            "alert_type": alert_type, "message": message, "severity": severity
        })

    def push_device(self, ip: str, mac: str, name: str = "Unknown",
                    device_type: str = "Unknown", vendor: str = "",
                    is_hidden: int = 0) -> bool:
        return self._post("/internal/device", {
            "ip": ip, "mac": mac, "name": name,
            "device_type": device_type, "vendor": vendor,
            "is_hidden": is_hidden
        })

    def push_block(self, ip: str, mac: str, reason: str) -> bool:
        return self._post("/internal/block", {"ip": ip, "mac": mac, "reason": reason})

    def push_quarantine(self, ip: str, mac: str, reason: str) -> bool:
        return self._post("/internal/quarantine", {"ip": ip, "mac": mac, "reason": reason})

    def push_metrics(self, metrics: dict) -> bool:
        return self._post("/internal/metrics", metrics)

    def push_bruteforce(self, service: str, source_ip: str, count: int) -> bool:
        return self._post("/internal/bruteforce", {
            "service": service, "source_ip": source_ip, "attempt_count": count
        })

    def push_gsm_log(self, action: str, phone: str, message: str, status: str) -> bool:
        return self._post("/internal/gsm-log", {
            "action": action, "phone": phone, "message": message, "status": status
        })

    def ping(self) -> bool:
        """heartbeat — FastAPI بيرد بـ 200 على /internal/ping"""
        return self._post("/internal/ping", {"ts": __import__("time").time()})
