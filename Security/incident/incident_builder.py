"""
FILE    : incident/incident_builder.py
PURPOSE : بيبني incident dict بشكل موحد من أي finding
"""

import json
import os
from datetime import datetime

TYPES_PATH = os.path.join(os.path.dirname(__file__), "incident_types.json")
with open(TYPES_PATH) as f:
    INCIDENT_TYPES = json.load(f)


class IncidentBuilder:

    def build(self, incident_type: str, severity: str,
              source_ip: str, source_mac: str,
              description: str, response_taken: str = "") -> dict:

        type_info      = INCIDENT_TYPES.get(incident_type, {})
        final_severity = severity or type_info.get("severity", "medium")

        return {
            "incident_type":  incident_type,
            "severity":       final_severity,
            "category":       type_info.get("category", "unknown"),
            "source_ip":      source_ip  or "",
            "source_mac":     source_mac or "",
            "description":    description,
            "response_taken": response_taken,
            "timestamp":      datetime.now().isoformat(),
            "auto_respond":   type_info.get("auto_respond", False),
        }

    def from_finding(self, finding: dict, packet: dict) -> dict:
        return self.build(
            incident_type = finding.get("type",        "unknown"),
            severity      = finding.get("severity",    "medium"),
            source_ip     = packet.get("ip_src",       ""),
            source_mac    = packet.get("src_mac",      ""),
            description   = finding.get("description", ""),
        )
