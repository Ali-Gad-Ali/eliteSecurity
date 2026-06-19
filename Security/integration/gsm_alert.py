"""
FILE    : integration/gsm_alert.py
PURPOSE : بيتواصل مع GSM Module 900A عن طريق serial port
          بيبعت SMS وبيعمل calls لـ admin لما يحصل attack
"""

import serial
import time
import os
import sys
from datetime import datetime

sys.path.insert(0, os.path.join(os.path.dirname(__file__), ".."))
from integration.logger import get_logger

logger = get_logger("gsm_alert")


class GSMAlert:

    def __init__(self, config: dict):
        self.port     = config.get("port", "/dev/ttyS0")
        self.baudrate = config.get("baudrate", 9600)
        self.admin    = config.get("admin_phone", "")
        self.sms_en   = config.get("sms_enabled", True)
        self.call_en  = config.get("call_enabled", False)
        self._ser     = None

    def _open(self) -> bool:
        if self._ser and self._ser.is_open:
            return True
        try:
            self._ser = serial.Serial(self.port, self.baudrate, timeout=5)
            time.sleep(0.5)
            return True
        except serial.SerialException as e:
            logger.error(f"[GSM] Cannot open {self.port}: {e}")
            return False

    def _close(self):
        if self._ser and self._ser.is_open:
            self._ser.close()

    def _send_at(self, command: str, wait: float = 1.0) -> str:
        if not self._open():
            return ""
        try:
            self._ser.write((command + "\r\n").encode())
            time.sleep(wait)
            return self._ser.read_all().decode("utf-8", errors="ignore").strip()
        except Exception as e:
            logger.error(f"[GSM] AT error: {e}")
            return ""

    def get_status(self) -> dict:
        status = {"sim_active": False, "signal_bars": 0, "operator": "Unknown"}
        try:
            resp = self._send_at("AT+CPIN?")
            status["sim_active"] = "READY" in resp

            resp = self._send_at("AT+CSQ")
            if "+CSQ:" in resp:
                rssi = int(resp.split("+CSQ:")[1].strip().split(",")[0])
                status["signal_bars"] = 0 if rssi == 99 else min(5, int(rssi / 6) + 1)

            resp = self._send_at("AT+COPS?")
            if "+COPS:" in resp:
                parts = resp.split('"')
                if len(parts) >= 2:
                    status["operator"] = parts[1]
        except Exception as e:
            logger.error(f"[GSM] Status error: {e}")
        finally:
            self._close()
        return status

    def send_sms(self, message: str) -> bool:
        if not self.sms_en or not self.admin:
            return False
        success = False
        try:
            self._send_at("AT")
            self._send_at("AT+CMGF=1")
            self._send_at(f'AT+CMGS="{self.admin}"', wait=1.5)
            self._ser.write((message + "\x1A").encode())
            time.sleep(3)
            resp = self._ser.read_all().decode("utf-8", errors="ignore")
            success = "+CMGS:" in resp or "OK" in resp
        except Exception as e:
            logger.error(f"[GSM] SMS error: {e}")
        finally:
            self._close()
        logger.info(f"[GSM] SMS {'sent' if success else 'FAILED'} → {self.admin}")
        return success

    def make_call(self) -> bool:
        if not self.call_en or not self.admin:
            return False
        success = False
        try:
            self._send_at(f"ATD{self.admin};", wait=10)
            time.sleep(15)
            self._send_at("ATH")
            success = True
        except Exception as e:
            logger.error(f"[GSM] Call error: {e}")
        finally:
            self._close()
        logger.info(f"[GSM] Call {'done' if success else 'FAILED'} → {self.admin}")
        return success

    def alert(self, incident_type: str, src: str):
        msg = (
            f"[ELITE SECURITY ALERT]\n"
            f"Type: {incident_type}\n"
            f"Source: {src}\n"
            f"Time: {datetime.now().strftime('%H:%M:%S')}"
        )
        self.send_sms(msg)
        if incident_type in ("rogue_ap", "c2_communication"):
            self.make_call()
