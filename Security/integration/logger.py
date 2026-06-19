"""
FILE    : integration/logger.py
PURPOSE : يوفر logger لكل module — بيكتب في console + rotating log files
"""

import logging
import os
from logging.handlers import RotatingFileHandler

LOGS_DIR = os.path.join(os.path.dirname(__file__), "..", "logs")
os.makedirs(LOGS_DIR, exist_ok=True)

_LOG_FILES = {
    "wireless_capture":    "wireless.log",
    "traffic_parser":      "wireless.log",
    "channel_manager":     "wireless.log",
    "detection_engine":    "wireless.log",
    "deauth_detector":     "wireless.log",
    "disassoc_detector":   "wireless.log",
    "bruteforce_detector": "wireless.log",
    "rogue_ap_detector":   "wireless.log",
    "incident_manager":    "incidents.log",
    "incident_builder":    "incidents.log",
    "response_engine":     "incidents.log",
    "firewall_manager":    "incidents.log",
    "quarantine_manager":  "incidents.log",
    "gsm_alert":           "system.log",
    "health_monitor":      "system.log",
    "metrics_collector":   "system.log",
    "wireless_daemon":     "system.log",
    "api_client":          "system.log",
}

_loggers = {}


def get_logger(name: str) -> logging.Logger:
    if name in _loggers:
        return _loggers[name]

    logger = logging.getLogger(name)
    logger.setLevel(logging.DEBUG)

    if logger.handlers:
        _loggers[name] = logger
        return logger

    fmt = logging.Formatter(
        "[%(asctime)s] [%(name)s] [%(levelname)s] %(message)s",
        datefmt="%Y-%m-%d %H:%M:%S"
    )

    ch = logging.StreamHandler()
    ch.setLevel(logging.INFO)
    ch.setFormatter(fmt)
    logger.addHandler(ch)

    log_file = _LOG_FILES.get(name, "system.log")
    fh = RotatingFileHandler(
        os.path.join(LOGS_DIR, log_file),
        maxBytes=10 * 1024 * 1024,
        backupCount=5
    )
    fh.setLevel(logging.DEBUG)
    fh.setFormatter(fmt)
    logger.addHandler(fh)

    _loggers[name] = logger
    return logger
