import "../assets/Devices.css";
import { useEffect, useState } from "react";
import ProgressCircle from "../Components/ProgressCircle";
import { getDevices, getHiddenDevices } from "../api/api";

// تنسيق last_seen بشكل واضح
function formatLastSeen(dateStr) {
  if (!dateStr) return "—";
  const d    = new Date(dateStr);
  const now  = new Date();
  const diff = Math.floor((now - d) / 1000); // ثواني

  if (diff < 60)   return `${diff}s ago`;
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
  return d.toLocaleDateString();
}

// أيقونة حسب نوع الجهاز
function DeviceIcon({ type }) {
  const icons = {
    "Router":        "🌐",
    "Mobile":        "📱",
    "Raspberry Pi":  "🍓",
    "Printer":       "🖨️",
    "Computer":      "💻",
    "Apple Device":  "🍎",
    "Smart TV":      "📺",
    "IP Camera":     "📷",
    "Unknown":       "❓",
  };
  return <span title={type}>{icons[type] || "🔌"}</span>;
}

export default function Devices() {
  const [devices, setDevices]             = useState([]);
  const [hiddenDevices, setHiddenDevices] = useState([]);
  const [loading, setLoading]             = useState(true);
  const [search, setSearch]               = useState("");

  useEffect(() => {
    async function fetchAll() {
      try {
        const [d, h] = await Promise.all([getDevices(), getHiddenDevices()]);
        setDevices(Array.isArray(d) ? d : []);
        setHiddenDevices(Array.isArray(h) ? h : []);
      } catch (err) {
        console.error("API Error:", err);
      } finally {
        setLoading(false);
      }
    }
    fetchAll();
    const interval = setInterval(fetchAll, 30000);
    return () => clearInterval(interval);
  }, []);

  const networkCoverage = devices.length > 0 ? Math.min(100, devices.length * 10) : 0;

  const unknownAlerts = devices.filter(
    d => d.name === "Unknown" || d.device_type === "Unknown"
  );

  // فلتر البحث
  const filtered = devices.filter(d => {
    const q = search.toLowerCase();
    return (
      (d.name         || "").toLowerCase().includes(q) ||
      (d.ip           || "").toLowerCase().includes(q) ||
      (d.mac          || "").toLowerCase().includes(q) ||
      (d.device_type  || "").toLowerCase().includes(q) ||
      (d.vendor       || "").toLowerCase().includes(q)
    );
  });

  if (loading) {
    return (
      <div className="device-container" style={{ textAlign: "center", paddingTop: "5rem" }}>
        <p>Loading devices...</p>
      </div>
    );
  }

  return (
    <div className="device-container">
      <h1 className="title" style={{ textAlign: "center" }}>
        Device Discovery & Hidden Devices
      </h1>

      {/* ── Connected Devices Table ── */}
      <div className="card5">
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "12px", flexWrap: "wrap", gap: "8px" }}>
          <h2>Connected Devices ({devices.length})</h2>
          <input
            type="text"
            placeholder="🔍 Search name / IP / MAC / vendor..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            style={{
              padding: "6px 12px", borderRadius: "8px",
              border: "1px solid #444", background: "transparent",
              color: "inherit", fontSize: "13px", minWidth: "220px"
            }}
          />
        </div>

        <table className="styled-table">
          <thead>
            <tr>
              <th>Type</th>
              <th>Name</th>
              <th>IP Address</th>
              <th>MAC Address</th>
              <th>Vendor / Manufacturer</th>
              <th>Last Seen</th>
            </tr>
          </thead>
          <tbody>
            {filtered.length > 0
              ? filtered.map((d, i) => (
                  <tr key={i}>
                    <td style={{ textAlign: "center", fontSize: "18px" }}>
                      <DeviceIcon type={d.device_type} />
                    </td>
                    <td>{d.name || "Unknown"}</td>
                    <td style={{ fontFamily: "monospace" }}>{d.ip || "—"}</td>
                    <td style={{ fontFamily: "monospace", fontSize: "12px" }}>{d.mac}</td>
                    <td style={{ color: d.vendor ? "inherit" : "#888", fontSize: "13px" }}>
                      {d.vendor || "—"}
                    </td>
                    <td style={{
                      fontSize: "12px",
                      color: (() => {
                        if (!d.last_seen) return "#888";
                        const diff = (Date.now() - new Date(d.last_seen)) / 1000;
                        return diff < 300 ? "#4ade80" : diff < 3600 ? "#fbbf24" : "#f87171";
                      })()
                    }}>
                      {formatLastSeen(d.last_seen || d.created_at)}
                    </td>
                  </tr>
                ))
              : (
                <tr>
                  <td colSpan="6" style={{ textAlign: "center", padding: "20px", color: "#888" }}>
                    {search ? "No devices match your search" : "No devices found"}
                  </td>
                </tr>
              )
            }
          </tbody>
        </table>
      </div>

      <div className="hide">
        {/* ── Hidden Device Detector ── */}
        <div className="card5">
          <h2 style={{ textAlign: "center", marginBottom: "10px" }}>
            Hidden Device Detector ({hiddenDevices.length})
          </h2>
          <ul className="list">
            {hiddenDevices.length > 0
              ? hiddenDevices.map((d, i) => (
                  <li key={i} style={{ paddingLeft: "10px" }}>
                    <DeviceIcon type={d.device_type} />{" "}
                    <strong>{d.name}</strong> — MAC: {d.mac} — IP: {d.ip}
                    {d.vendor && <span style={{ color: "#888", fontSize: "12px" }}> ({d.vendor})</span>}
                  </li>
                ))
              : <li style={{ paddingLeft: "10px" }}>No hidden devices detected ✅</li>
            }
          </ul>
        </div>

        {/* ── Network Coverage ── */}
        <div className="card5">
          <h2 style={{ textAlign: "center", marginBottom: "10px" }}>Network Coverage</h2>
          <div className="progress">
            <ProgressCircle
              className="num"
              size={100}
              strokeWidth={10}
              target={networkCoverage}
              textColor="#080808"
              gradientId="securityGradient"
              startColor="#2563eb"
              endColor="#06b6d4"
            />
          </div>
          <p style={{ textAlign: "center", fontSize: "13px", marginTop: "8px" }}>
            {devices.length} devices detected
          </p>
        </div>
      </div>

      <div className="hide">
        {/* ── Auto Scan Scheduler ── */}
        <div className="card5">
          <h2 style={{ textAlign: "center", marginBottom: "10px" }}>Auto-Scan Scheduler</h2>
          <div className="flowchart">
            <div className="box">Start</div>
            <div className="arrow">↓</div>
            <div className="box">Scan Network (nmap)</div>
            <div className="arrow">↓</div>
            <div className="box">Detect Devices + Vendor</div>
            <div className="arrow">↓</div>
            <div className="box">Update last_seen</div>
            <div className="arrow">↓</div>
            <div className="box end">Auto-Repeat Every 30 Min</div>
          </div>
          <button className="btn5">Run Scan Now</button>
        </div>

        {/* ── Unknown Device Alerts ── */}
        <div className="card5">
          <h2 style={{ textAlign: "center", marginBottom: "10px" }}>
            Alerts for Unknown Devices ({unknownAlerts.length})
          </h2>
          <ul className="alert-list">
            {unknownAlerts.length > 0
              ? unknownAlerts.map((d, i) => (
                  <li key={i}>
                    ⚠️ Unknown — IP: <strong>{d.ip}</strong> — MAC: {d.mac}
                    {d.vendor && ` — ${d.vendor}`}
                  </li>
                ))
              : <li>No unknown devices detected ✅</li>
            }
          </ul>
        </div>
      </div>
    </div>
  );
}
