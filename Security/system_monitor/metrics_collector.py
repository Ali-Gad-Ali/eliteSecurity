"""
FILE    : system_monitor/metrics_collector.py
PURPOSE : بيجمع CPU/RAM/storage/temp/network metrics
"""

import os
import time
import subprocess


class MetricsCollector:

    def __init__(self):
        self._prev_net  = None
        self._prev_time = None
        try:
            import psutil
            self._psutil     = psutil
            self._use_psutil = True
        except ImportError:
            self._use_psutil = False

    def collect(self) -> dict:
        if self._use_psutil:
            return self._collect_psutil()
        return self._collect_proc()

    def _collect_psutil(self) -> dict:
        p = self._psutil
        up, down = self._net_speed()
        return {
            "cpu_percent":         p.cpu_percent(interval=1),
            "ram_percent":         p.virtual_memory().percent,
            "storage_percent":     p.disk_usage("/").percent,
            "temperature_celsius": self._temperature(),
            "network_up_mbps":     up,
            "network_down_mbps":   down,
            "uptime_seconds":      int(time.time() - p.boot_time()),
            "timestamp":           time.time(),
        }

    def _net_speed(self):
        try:
            c = self._psutil.net_io_counters()
            now = time.time()
            if self._prev_net and self._prev_time:
                dt   = now - self._prev_time
                up   = round((c.bytes_sent - self._prev_net[0]) * 8 / (dt * 1e6), 2)
                down = round((c.bytes_recv - self._prev_net[1]) * 8 / (dt * 1e6), 2)
                self._prev_net  = (c.bytes_sent, c.bytes_recv)
                self._prev_time = now
                return max(0, up), max(0, down)
            self._prev_net  = (c.bytes_sent, c.bytes_recv)
            self._prev_time = now
        except Exception:
            pass
        return 0.0, 0.0

    def _collect_proc(self) -> dict:
        return {
            "cpu_percent":         self._proc_cpu(),
            "ram_percent":         self._proc_ram(),
            "storage_percent":     self._proc_storage(),
            "temperature_celsius": self._temperature(),
            "network_up_mbps":     0.0,
            "network_down_mbps":   0.0,
            "uptime_seconds":      self._proc_uptime(),
            "timestamp":           time.time(),
        }

    def _proc_cpu(self) -> float:
        try:
            with open("/proc/stat") as f:
                vals = list(map(int, f.readline().split()[1:]))
            idle = vals[3]; total = sum(vals)
            return round((1 - idle / total) * 100, 1) if total else 0.0
        except Exception:
            return 0.0

    def _proc_ram(self) -> float:
        try:
            info = {}
            with open("/proc/meminfo") as f:
                for line in f:
                    k, v = line.split(":")
                    info[k.strip()] = int(v.strip().split()[0])
            total = info.get("MemTotal", 1); avail = info.get("MemAvailable", 0)
            return round((1 - avail / total) * 100, 1)
        except Exception:
            return 0.0

    def _proc_storage(self) -> float:
        try:
            result = subprocess.run(["df", "/", "--output=pcent"], capture_output=True, text=True)
            for line in result.stdout.split("\n"):
                line = line.strip().replace("%", "")
                if line.isdigit():
                    return float(line)
        except Exception:
            pass
        return 0.0

    def _proc_uptime(self) -> int:
        try:
            with open("/proc/uptime") as f:
                return int(float(f.read().split()[0]))
        except Exception:
            return 0

    def _temperature(self) -> float:
        for path in ["/sys/class/thermal/thermal_zone0/temp"]:
            if os.path.exists(path):
                try:
                    with open(path) as f:
                        return round(int(f.read().strip()) / 1000.0, 1)
                except Exception:
                    pass
        try:
            result = subprocess.run(["vcgencmd", "measure_temp"], capture_output=True, text=True, timeout=2)
            import re
            m = re.search(r"[\d.]+", result.stdout)
            if m:
                return float(m.group())
        except Exception:
            pass
        return 0.0
