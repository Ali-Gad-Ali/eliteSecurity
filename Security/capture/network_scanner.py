"""
FILE    : capture/network_scanner.py
PURPOSE : بيمسح الشبكة كل فترة ويجيب كل الأجهزة المتصلة
          باستخدام nmap ويبعتهم للـ API
"""

import subprocess
import json
import re
import ipaddress
import socket
import os
import sys
import time
import threading

sys.path.insert(0, os.path.join(os.path.dirname(__file__), ".."))
from integration.logger     import get_logger
from integration.api_client import APIClient

logger = get_logger("wireless_capture")


class NetworkScanner:

    def __init__(self, config: dict):
        self.interface      = config["network"].get("scan_interface",   "wlan0")
        self.target_network = config["network"].get("target_network",   "192.168.1.0/24")
        self.interval       = config["network"].get("scan_interval_minutes", 30) * 60
        self.api            = APIClient()
        self.running        = False
        self._thread        = None
        self._last_devices  = {}

    # ── public ────────────────────────────────────────────────

    def scan_once(self) -> list:
        """بيعمل scan واحدة ويرجع list of devices"""
        logger.info(f"[SCANNER] Scanning {self.target_network} ...")
        devices = self._run_nmap()
        if not devices:
            devices = self._run_arp_scan()
        logger.info(f"[SCANNER] Found {len(devices)} device(s)")
        return devices

    def start(self):
        """بيشغل الـ scanner في background thread"""
        if self.running:
            return
        self.running  = True
        self._thread  = threading.Thread(target=self._loop, daemon=True)
        self._thread.start()
        logger.info(f"[SCANNER] Started — every {self.interval//60} min")

    def stop(self):
        self.running = False
        logger.info("[SCANNER] Stopped.")

    # ── internal ──────────────────────────────────────────────

    def _loop(self):
        while self.running:
            try:
                devices = self.scan_once()
                self._push_devices(devices)
            except Exception as e:
                logger.error(f"[SCANNER] Error: {e}")
            time.sleep(self.interval)

    def _push_devices(self, devices: list):
        for dev in devices:
            self.api.push_device(
                ip          = dev.get("ip",     ""),
                mac         = dev.get("mac",    ""),
                name        = dev.get("hostname","Unknown"),
                device_type = dev.get("type",   "Unknown"),
                is_hidden   = 0,
            )
        logger.info(f"[SCANNER] Pushed {len(devices)} device(s) to API")

    # ── nmap ──────────────────────────────────────────────────

    def _run_nmap(self) -> list:
        try:
            result = subprocess.run(
                ["nmap", "-sn", self.target_network, "-oX", "-"],
                capture_output=True, text=True, timeout=60
            )
            return self._parse_nmap_xml(result.stdout)
        except FileNotFoundError:
            logger.warning("[SCANNER] nmap not found — trying arp-scan")
            return []
        except subprocess.TimeoutExpired:
            logger.warning("[SCANNER] nmap timed out")
            return []
        except Exception as e:
            logger.error(f"[SCANNER] nmap error: {e}")
            return []

    def _parse_nmap_xml(self, xml: str) -> list:
        devices = []
        host_blocks = re.findall(r"<host>(.*?)</host>", xml, re.DOTALL)
        for block in host_blocks:
            # status
            if 'state="up"' not in block:
                continue
            # ip
            ip_match = re.search(r'addrtype="ipv4"[^>]*addr="([^"]+)"', block)
            if not ip_match:
                ip_match = re.search(r'addr="([\d.]+)".*?addrtype="ipv4"', block)
            if not ip_match:
                continue
            ip = ip_match.group(1)

            # mac
            mac_match = re.search(r'addrtype="mac"[^>]*addr="([^"]+)"', block)
            if not mac_match:
                mac_match = re.search(r'addr="([0-9A-Fa-f:]{17})".*?addrtype="mac"', block)
            mac = mac_match.group(1).upper() if mac_match else "00:00:00:00:00:00"

            # vendor
            vendor_match = re.search(r'vendor="([^"]*)"', block)
            vendor = vendor_match.group(1) if vendor_match else ""

            # hostname
            hn_match = re.search(r'<hostname name="([^"]+)"', block)
            hostname = hn_match.group(1) if hn_match else self._resolve(ip)

            devices.append({
                "ip":       ip,
                "mac":      mac,
                "hostname": hostname or ip,
                "vendor":   vendor,
                "type":     self._guess_type(vendor, hostname),
            })
        return devices

    # ── arp-scan fallback ──────────────────────────────────────

    def _run_arp_scan(self) -> list:
        try:
            result = subprocess.run(
                ["arp-scan", "--interface", self.interface,
                 "--localnet", "--quiet"],
                capture_output=True, text=True, timeout=30
            )
            return self._parse_arp_scan(result.stdout)
        except FileNotFoundError:
            return self._run_arp_table()
        except Exception as e:
            logger.error(f"[SCANNER] arp-scan error: {e}")
            return []

    def _parse_arp_scan(self, output: str) -> list:
        devices = []
        for line in output.strip().split("\n"):
            parts = line.split("\t")
            if len(parts) >= 2:
                ip     = parts[0].strip()
                mac    = parts[1].strip().upper() if len(parts) > 1 else "00:00:00:00:00:00"
                vendor = parts[2].strip()         if len(parts) > 2 else ""
                if re.match(r"^\d+\.\d+\.\d+\.\d+$", ip):
                    devices.append({
                        "ip":       ip,
                        "mac":      mac,
                        "hostname": self._resolve(ip) or ip,
                        "vendor":   vendor,
                        "type":     self._guess_type(vendor, ""),
                    })
        return devices

    # ── /proc/net/arp fallback ────────────────────────────────

    def _run_arp_table(self) -> list:
        devices = []
        try:
            with open("/proc/net/arp") as f:
                lines = f.readlines()[1:]          # skip header
            for line in lines:
                parts = line.split()
                if len(parts) < 4:
                    continue
                ip  = parts[0]
                mac = parts[3].upper()
                if mac == "00:00:00:00:00:00":
                    continue
                devices.append({
                    "ip":       ip,
                    "mac":      mac,
                    "hostname": self._resolve(ip) or ip,
                    "vendor":   "",
                    "type":     "Unknown",
                })
        except Exception as e:
            logger.error(f"[SCANNER] ARP table error: {e}")
        return devices

    # ── helpers ───────────────────────────────────────────────

    def _resolve(self, ip: str) -> str:
        try:
            return socket.gethostbyaddr(ip)[0]
        except Exception:
            return ""

    def _guess_type(self, vendor: str, hostname: str) -> str:
        text = (vendor + " " + hostname).lower()
        if any(k in text for k in ["router", "gateway", "cisco", "mikrotik", "tp-link", "tplink", "netgear", "asus", "dlink", "d-link"]):
            return "Router"
        if any(k in text for k in ["iphone", "android", "samsung", "huawei", "xiaomi", "oppo", "vivo"]):
            return "Mobile"
        if any(k in text for k in ["raspberry", "raspberrypi"]):
            return "Raspberry Pi"
        if any(k in text for k in ["printer", "canon", "epson", "hp", "brother"]):
            return "Printer"
        if any(k in text for k in ["camera", "cam", "hikvision", "dahua"]):
            return "Camera"
        if any(k in text for k in ["laptop", "desktop", "pc", "intel", "dell", "lenovo", "hp", "acer", "asus"]):
            return "Computer"
        if any(k in text for k in ["apple", "macbook", "ipad"]):
            return "Apple Device"
        return "Unknown"
