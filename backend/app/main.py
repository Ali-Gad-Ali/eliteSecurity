"""
ELITE SECURITY — FastAPI Backend
بيشتغل على الـ Raspberry Pi على port 8000

RUN:
    python3 main.py
    أو:
    uvicorn main:app --host 0.0.0.0 --port 8000
"""

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import Optional
import sqlite3, os, json

# ============================================================
# APP
# ============================================================

app = FastAPI(title="ELITE Security API", version="2.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

DB_PATH = os.path.join(os.path.dirname(__file__), "elite.db")

# ============================================================
# DATABASE
# ============================================================

def get_db():
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    return conn

def rows(rs) -> list:
    return [dict(r) for r in rs]

def init_db():
    conn = get_db()
    conn.executescript("""
    CREATE TABLE IF NOT EXISTS incidents (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        incident_type TEXT NOT NULL,
        severity TEXT DEFAULT 'medium',
        source_ip TEXT DEFAULT '',
        source_mac TEXT DEFAULT '',
        description TEXT DEFAULT '',
        response_taken TEXT DEFAULT '',
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );
    CREATE TABLE IF NOT EXISTS alerts (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        alert_type TEXT NOT NULL,
        message TEXT DEFAULT '',
        severity TEXT DEFAULT 'medium',
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );
    CREATE TABLE IF NOT EXISTS devices (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        ip TEXT DEFAULT '',
        mac TEXT UNIQUE NOT NULL,
        name TEXT DEFAULT 'Unknown',
        device_type TEXT DEFAULT 'Unknown',
        vendor TEXT DEFAULT '',
        is_hidden INTEGER DEFAULT 0,
        last_seen DATETIME DEFAULT CURRENT_TIMESTAMP,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );
    CREATE TABLE IF NOT EXISTS blocked (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        ip TEXT DEFAULT '', mac TEXT DEFAULT '',
        reason TEXT DEFAULT '',
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );
    CREATE TABLE IF NOT EXISTS quarantine (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        ip TEXT DEFAULT '', mac TEXT DEFAULT '',
        reason TEXT DEFAULT '',
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );
    CREATE TABLE IF NOT EXISTS metrics (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        cpu_percent REAL DEFAULT 0, ram_percent REAL DEFAULT 0,
        storage_percent REAL DEFAULT 0, temperature_celsius REAL DEFAULT 0,
        network_up_mbps REAL DEFAULT 0, network_down_mbps REAL DEFAULT 0,
        uptime_seconds INTEGER DEFAULT 0,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );
    CREATE TABLE IF NOT EXISTS bruteforce (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        service TEXT NOT NULL, source_ip TEXT DEFAULT '',
        attempt_count INTEGER DEFAULT 0,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );
    CREATE TABLE IF NOT EXISTS gsm_logs (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        action TEXT DEFAULT '', phone TEXT DEFAULT '',
        message TEXT DEFAULT '', status TEXT DEFAULT '',
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );
    CREATE TABLE IF NOT EXISTS settings (
        id INTEGER PRIMARY KEY,
        auto_block INTEGER DEFAULT 1,
        sms_enabled INTEGER DEFAULT 1,
        call_enabled INTEGER DEFAULT 0,
        admin_phone TEXT DEFAULT '',
        scan_interval_minutes INTEGER DEFAULT 30,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );
    INSERT OR IGNORE INTO settings (id) VALUES (1);
    """)
    conn.commit(); conn.close()
    print("[DB] ready")

@app.on_event("startup")
def startup():
    init_db()
    print("\n ELITE SECURITY FastAPI Backend — :8000\n Docs: http://0.0.0.0:8000/docs\n")

# ============================================================
# MODELS
# ============================================================

class IncidentIn(BaseModel):
    incident_type: str
    severity: Optional[str] = "medium"
    source_ip: Optional[str] = ""
    source_mac: Optional[str] = ""
    description: Optional[str] = ""
    response_taken: Optional[str] = ""

class AlertIn(BaseModel):
    alert_type: str
    message: Optional[str] = ""
    severity: Optional[str] = "medium"

class DeviceIn(BaseModel):
    mac: str
    ip: Optional[str] = ""
    name: Optional[str] = "Unknown"
    device_type: Optional[str] = "Unknown"
    vendor: Optional[str] = ""
    is_hidden: Optional[int] = 0

class BlockIn(BaseModel):
    ip: Optional[str] = ""
    mac: Optional[str] = ""
    reason: Optional[str] = ""

class QuarantineIn(BaseModel):
    ip: Optional[str] = ""
    mac: Optional[str] = ""
    reason: Optional[str] = ""

class MetricsIn(BaseModel):
    cpu_percent: Optional[float] = 0
    ram_percent: Optional[float] = 0
    storage_percent: Optional[float] = 0
    temperature_celsius: Optional[float] = 0
    network_up_mbps: Optional[float] = 0
    network_down_mbps: Optional[float] = 0
    uptime_seconds: Optional[int] = 0

class BruteforceIn(BaseModel):
    service: str
    source_ip: Optional[str] = ""
    attempt_count: Optional[int] = 0

class GsmLogIn(BaseModel):
    action: Optional[str] = ""
    phone: Optional[str] = ""
    message: Optional[str] = ""
    status: Optional[str] = ""

class SettingsIn(BaseModel):
    auto_block: Optional[bool] = True
    sms_enabled: Optional[bool] = True
    call_enabled: Optional[bool] = False
    admin_phone: Optional[str] = ""
    scan_interval_minutes: Optional[int] = 30

# ============================================================
# GET — Frontend endpoints
# ============================================================

@app.get("/health")
def health():
    return {"status": "ok", "service": "ELITE FastAPI", "version": "2.0.0"}

@app.get("/api/stats")
def get_stats():
    conn = get_db(); c = conn.cursor()
    total   = c.execute("SELECT COUNT(*) FROM incidents").fetchone()[0]
    blocked = c.execute("SELECT COUNT(*) FROM blocked").fetchone()[0]
    quar    = c.execute("SELECT COUNT(*) FROM quarantine").fetchone()[0]
    devs    = c.execute("SELECT COUNT(*) FROM devices WHERE is_hidden=0").fetchone()[0]
    today   = c.execute("SELECT COUNT(*) FROM alerts WHERE date(created_at)=date('now')").fetchone()[0]
    high    = c.execute("SELECT COUNT(*) FROM incidents WHERE severity='high'").fetchone()[0]
    crit    = c.execute("SELECT COUNT(*) FROM incidents WHERE severity='critical'").fetchone()[0]
    conn.close()
    penalty = min(80, high * 5 + crit * 10)
    return {
        "security_level":    max(20, 100 - penalty),
        "connected_devices": devs,
        "total_incidents":   total,
        "blocked_ips":       blocked,
        "quarantined_hosts": quar,
        "alerts_sent_today": today,
    }

@app.get("/api/metrics/latest")
def get_latest_metrics():
    conn = get_db()
    row = conn.execute("SELECT * FROM metrics ORDER BY id DESC LIMIT 1").fetchone()
    conn.close()
    return dict(row) if row else {}

@app.get("/api/metrics/history")
def get_metrics_history():
    conn = get_db()
    rs = conn.execute("SELECT * FROM metrics ORDER BY id DESC LIMIT 50").fetchall()
    conn.close()
    return rows(rs)

@app.get("/api/incidents/recent")
def get_recent_incidents():
    conn = get_db()
    rs = conn.execute("SELECT * FROM incidents ORDER BY id DESC LIMIT 10").fetchall()
    conn.close()
    return rows(rs)

@app.get("/api/incidents")
def get_incidents():
    conn = get_db()
    rs = conn.execute("SELECT * FROM incidents ORDER BY id DESC").fetchall()
    conn.close()
    return rows(rs)

@app.get("/api/alerts")
def get_alerts():
    conn = get_db()
    rs = conn.execute("SELECT * FROM alerts ORDER BY id DESC").fetchall()
    conn.close()
    return rows(rs)

@app.get("/api/devices")
def get_devices():
    conn = get_db()
    rs = conn.execute("SELECT * FROM devices WHERE is_hidden=0 ORDER BY last_seen DESC").fetchall()
    conn.close()
    return rows(rs)

@app.get("/api/devices/hidden")
def get_hidden_devices():
    conn = get_db()
    rs = conn.execute("SELECT * FROM devices WHERE is_hidden=1 ORDER BY last_seen DESC").fetchall()
    conn.close()
    return rows(rs)

@app.get("/api/bruteforce")
def get_bruteforce():
    conn = get_db()
    rs = conn.execute("SELECT * FROM bruteforce ORDER BY id DESC").fetchall()
    conn.close()
    return rows(rs)

@app.get("/api/blocked")
def get_blocked():
    conn = get_db()
    rs = conn.execute("SELECT * FROM blocked ORDER BY id DESC").fetchall()
    conn.close()
    return rows(rs)

@app.get("/api/quarantine")
def get_quarantine():
    conn = get_db()
    rs = conn.execute("SELECT * FROM quarantine ORDER BY id DESC").fetchall()
    conn.close()
    return rows(rs)

@app.get("/api/gsm-logs")
def get_gsm_logs():
    conn = get_db()
    rs = conn.execute("SELECT * FROM gsm_logs ORDER BY id DESC").fetchall()
    conn.close()
    return rows(rs)

@app.get("/api/gsm/latest")
def get_latest_gsm():
    conn = get_db()
    row = conn.execute("SELECT * FROM gsm_logs ORDER BY id DESC LIMIT 1").fetchone()
    conn.close()
    return dict(row) if row else {}

@app.get("/api/logs/wireless")
def log_wireless():
    return _read_log("logs/wireless.log")

@app.get("/api/logs/incidents")
def log_incidents():
    return _read_log("logs/incidents.log")

@app.get("/api/logs/system")
def log_system():
    return _read_log("logs/system.log")

def _read_log(rel: str) -> dict:
    path = os.path.join(os.path.dirname(__file__), "..", "..", "Security", rel)
    if os.path.exists(path):
        try:
            with open(path) as f:
                return {"content": f.read()}
        except Exception as e:
            return {"content": str(e)}
    return {"content": ""}

@app.get("/api/settings")
def get_settings():
    conn = get_db()
    row = conn.execute("SELECT * FROM settings WHERE id=1").fetchone()
    conn.close()
    if not row:
        return {}
    d = dict(row)
    d["auto_block"] = bool(d["auto_block"])
    d["sms_enabled"] = bool(d["sms_enabled"])
    d["call_enabled"] = bool(d["call_enabled"])
    return d

@app.post("/api/settings")
def update_settings(body: SettingsIn):
    conn = get_db()
    conn.execute("""
        UPDATE settings SET
            auto_block=?, sms_enabled=?, call_enabled=?,
            admin_phone=?, scan_interval_minutes=?,
            updated_at=CURRENT_TIMESTAMP
        WHERE id=1
    """, (int(body.auto_block), int(body.sms_enabled), int(body.call_enabled),
          body.admin_phone, body.scan_interval_minutes))
    conn.commit(); conn.close()
    _sync_json(body)
    return {"status": "ok"}

def _sync_json(body: SettingsIn):
    path = os.path.join(os.path.dirname(__file__), "..", "..", "Security", "config", "settings.json")
    if not os.path.exists(path):
        return
    try:
        with open(path) as f: cfg = json.load(f)
        cfg["firewall"]["auto_block"]           = body.auto_block
        cfg["gsm"]["sms_enabled"]               = body.sms_enabled
        cfg["gsm"]["call_enabled"]              = body.call_enabled
        cfg["gsm"]["admin_phone"]               = body.admin_phone
        cfg["network"]["scan_interval_minutes"] = body.scan_interval_minutes
        with open(path, "w") as f: json.dump(cfg, f, indent=2)
    except Exception as e:
        print(f"[SETTINGS] sync error: {e}")

# ============================================================
# POST — Internal (security scripts)
# ============================================================

@app.post("/internal/incident")
def push_incident(body: IncidentIn):
    conn = get_db()
    conn.execute(
        "INSERT INTO incidents (incident_type,severity,source_ip,source_mac,description,response_taken) VALUES (?,?,?,?,?,?)",
        (body.incident_type, body.severity, body.source_ip, body.source_mac, body.description, body.response_taken)
    )
    conn.commit(); conn.close()
    return {"status": "ok"}

@app.post("/internal/alert")
def push_alert(body: AlertIn):
    conn = get_db()
    conn.execute("INSERT INTO alerts (alert_type,message,severity) VALUES (?,?,?)",
                 (body.alert_type, body.message, body.severity))
    conn.commit(); conn.close()
    return {"status": "ok"}

@app.post("/internal/device")
def push_device(body: DeviceIn):
    mac = body.mac.strip().upper()
    if not mac:
        raise HTTPException(400, "mac required")
    conn = get_db()
    conn.execute("""
        INSERT INTO devices (ip,mac,name,device_type,vendor,is_hidden,last_seen)
        VALUES (?,?,?,?,?,?,CURRENT_TIMESTAMP)
        ON CONFLICT(mac) DO UPDATE SET
            ip=excluded.ip, name=excluded.name,
            device_type=excluded.device_type,
            vendor=excluded.vendor,
            is_hidden=excluded.is_hidden,
            last_seen=CURRENT_TIMESTAMP
    """, (body.ip, mac, body.name, body.device_type, body.vendor, body.is_hidden))
    conn.commit(); conn.close()
    return {"status": "ok"}

@app.post("/internal/block")
def push_block(body: BlockIn):
    conn = get_db()
    conn.execute("INSERT INTO blocked (ip,mac,reason) VALUES (?,?,?)",
                 (body.ip, body.mac, body.reason))
    conn.commit(); conn.close()
    return {"status": "ok"}

@app.post("/internal/quarantine")
def push_quarantine(body: QuarantineIn):
    conn = get_db()
    conn.execute("INSERT INTO quarantine (ip,mac,reason) VALUES (?,?,?)",
                 (body.ip, body.mac, body.reason))
    conn.commit(); conn.close()
    return {"status": "ok"}

@app.post("/internal/metrics")
def push_metrics(body: MetricsIn):
    conn = get_db()
    conn.execute("""
        INSERT INTO metrics
            (cpu_percent,ram_percent,storage_percent,temperature_celsius,
             network_up_mbps,network_down_mbps,uptime_seconds)
        VALUES (?,?,?,?,?,?,?)
    """, (body.cpu_percent, body.ram_percent, body.storage_percent,
          body.temperature_celsius, body.network_up_mbps,
          body.network_down_mbps, body.uptime_seconds))
    conn.execute("DELETE FROM metrics WHERE id NOT IN (SELECT id FROM metrics ORDER BY id DESC LIMIT 500)")
    conn.commit(); conn.close()
    return {"status": "ok"}

@app.post("/internal/bruteforce")
def push_bruteforce(body: BruteforceIn):
    conn = get_db()
    conn.execute("INSERT INTO bruteforce (service,source_ip,attempt_count) VALUES (?,?,?)",
                 (body.service, body.source_ip, body.attempt_count))
    conn.commit(); conn.close()
    return {"status": "ok"}

@app.post("/internal/ping")
def ping(data: dict = {}):
    """heartbeat من الـ security daemon"""
    return {"status": "ok", "ts": data.get("ts")}

@app.post("/internal/gsm-log")
def push_gsm_log(body: GsmLogIn):
    conn = get_db()
    conn.execute("INSERT INTO gsm_logs (action,phone,message,status) VALUES (?,?,?,?)",
                 (body.action, body.phone, body.message, body.status))
    conn.commit(); conn.close()
    return {"status": "ok"}

# ============================================================
# ENTRY POINT
# ============================================================

if __name__ == "__main__":
    import uvicorn
    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=False, workers=1)
