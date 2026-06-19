"""
FILE    : incident/incident_manager.py
PURPOSE : بيخلق incidents وبيسجلهم في incidents.log
          وبيبعتهم للـ backend عن طريق api_client
"""

import os
import sys
from datetime import datetime

sys.path.insert(0, os.path.join(os.path.dirname(__file__), ".."))
from incident.incident_builder  import IncidentBuilder
from integration.logger         import get_logger
from integration.api_client     import APIClient

logger = get_logger("incident_manager")


class IncidentManager:

    def __init__(self):
        self.builder    = IncidentBuilder()
        self.api        = APIClient()
        self._incidents = []

    def create(self, incident_type: str, severity: str,
               source_ip: str, source_mac: str,
               description: str, response_taken: str = "") -> dict:

        incident = self.builder.build(
            incident_type  = incident_type,
            severity       = severity,
            source_ip      = source_ip,
            source_mac     = source_mac,
            description    = description,
            response_taken = response_taken,
        )
        self._incidents.append(incident)
        logger.info(
            f"[INCIDENT] [{severity.upper()}] {incident_type} | "
            f"src={source_ip or source_mac} | {description[:100]}"
        )
        return incident

    def push_to_api(self, finding: dict, packet: dict):
        incident = self.builder.from_finding(finding, packet)
        self.api.push_incident(incident)
        self.api.push_alert(
            alert_type = incident["incident_type"],
            message    = incident["description"],
            severity   = incident["severity"]
        )

    def get_all(self) -> list:
        return list(self._incidents)

    def get_summary(self) -> dict:
        summary = {}
        for inc in self._incidents:
            t = inc["incident_type"]
            summary[t] = summary.get(t, 0) + 1
        return summary
