"""
FILE    : capture/traffic_parser.py
PURPOSE : بيحول raw tshark ek-format packets لـ clean Python dicts
          الـ ek format بيحول الـ dots لـ underscores في الـ field names
"""


class TrafficParser:

    FRAME_TYPES = {
        "0x0000": "assoc_req",  "0x0001": "assoc_resp",
        "0x0004": "probe_req",  "0x0005": "probe_resp",
        "0x0008": "beacon",     "0x000a": "disassoc",
        "0x000b": "auth",       "0x000c": "deauth",
        "0x0020": "data",
        # بدون 0x prefix
        "0": "assoc_req", "1": "assoc_resp",
        "4": "probe_req", "5": "probe_resp",
        "8": "beacon",   "10": "disassoc",
        "11": "auth",    "12": "deauth",
        "24": "data",
    }

    def parse(self, raw_packet: dict) -> dict:
        try:
            layers = raw_packet.get("_source", {}).get("layers", {})

            # الـ ek format بيحول dots لـ underscores
            subtype = self._get(layers, "wlan_fc_type_subtype") or \
                      self._get(layers, "wlan.fc.type_subtype")

            # normalize — شيل الـ 0x وخد الرقم
            subtype_norm = subtype.lower() if subtype else ""

            frame_name = self.FRAME_TYPES.get(subtype_norm, "")
            if not frame_name:
                # جرب بدون 0x prefix
                try:
                    num = str(int(subtype_norm, 16)) if subtype_norm.startswith("0x") else subtype_norm
                    frame_name = self.FRAME_TYPES.get(num, "unknown")
                except Exception:
                    frame_name = "unknown"

            return {
                "frame_subtype":   subtype_norm,
                "frame_type_name": frame_name,
                "src_mac":         self._get(layers, "wlan_sa")    or self._get(layers, "wlan.sa",    ""),
                "dst_mac":         self._get(layers, "wlan_da")    or self._get(layers, "wlan.da",    ""),
                "bssid":           self._get(layers, "wlan_bssid") or self._get(layers, "wlan.bssid", ""),
                "ssid":            self._get(layers, "wlan_ssid")  or self._get(layers, "wlan.ssid",  ""),
                "signal_dbm":      self._float(
                                       self._get(layers, "radiotap_dbm_antsignal") or
                                       self._get(layers, "radiotap.dbm_antsignal", "0")
                                   ),
                "timestamp":       self._float(
                                       self._get(layers, "frame_time_epoch") or
                                       self._get(layers, "frame.time_epoch", "0")
                                   ),
                "ip_src":          self._get(layers, "ip_src")      or self._get(layers, "ip.src",      ""),
                "ip_dst":          self._get(layers, "ip_dst")      or self._get(layers, "ip.dst",      ""),
                "tcp_dst_port":    self._int(
                                       self._get(layers, "tcp_dstport") or
                                       self._get(layers, "tcp.dstport", "0")
                                   ),
                "dns_query":       self._get(layers, "dns_qry_name")        or self._get(layers, "dns.qry.name",          ""),
                "http_method":     self._get(layers, "http_request_method") or self._get(layers, "http.request.method",   ""),
            }
        except Exception:
            return {}

    def _get(self, layers, key, default=""):
        val = layers.get(key, default)
        if isinstance(val, list):
            return val[0] if val else default
        return val if val != "" else default

    def _float(self, val):
        try:
            return float(val)
        except (ValueError, TypeError):
            return 0.0

    def _int(self, val):
        try:
            return int(val)
        except (ValueError, TypeError):
            return 0
