import React, { useEffect, useState } from "react";
import "../assets/Logs.css";
import { getIncidents, getBruteforce, getGsmLogs, getWirelessLog, getIncidentsLog, getSystemLog } from "../api/api";

const Logs = () => {
  const [incidents, setIncidents]   = useState([]);
  const [bruteforce, setBruteforce] = useState([]);
  const [gsmLogs, setGsmLogs]       = useState([]);
  const [wirelessLog, setWirelessLog]   = useState("");
  const [, setIncidentsLog] = useState("");
  const [systemLog, setSystemLog]       = useState("");

  useEffect(() => {
    async function fetchAll() {
      try {
        const [inc, bf, gsm, wl, il, sl] = await Promise.all([
          getIncidents(),
          getBruteforce(),
          getGsmLogs(),
          getWirelessLog(),
          getIncidentsLog(),
          getSystemLog()
        ]);
        setIncidents(inc);
        setBruteforce(bf);
        setGsmLogs(gsm);
        setWirelessLog(wl.content || "");
        setIncidentsLog(il.content || "");
        setSystemLog(sl.content || "");
      } catch (err) {
        console.error("API Error:", err);
      }
    }
    fetchAll();
  }, []);

  // Export CSV
  function exportCSV() {
    const rows = incidents.map(i =>
      `${i.incident_type},${i.severity},${i.source_ip},${i.source_mac},${i.description},${i.created_at}`
    );
    const csv = ["type,severity,source_ip,source_mac,description,time", ...rows].join("\n");
    download("logs.csv", csv, "text/csv");
  }

  // Export JSON
  function exportJSON() {
    const data = JSON.stringify({ incidents, bruteforce, gsmLogs }, null, 2);
    download("logs.json", data, "application/json");
  }

  function download(filename, content, type) {
    const blob = new Blob([content], { type });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    a.click();
  }

  return (
    <div className="logs-container">
      <h1 className="page-title">System Logs</h1>

      {/* Network / Wireless Logs */}
      <div className="log-card fade-item">
        <h2>Network Logs</h2>
        {wirelessLog
          ? <pre style={{ fontSize: "12px", maxHeight: "150px", overflow: "auto", whiteSpace: "pre-wrap" }}>{wirelessLog.slice(-1000)}</pre>
          : <p>Includes all WiFi traffic and connection attempts.</p>
        }
      </div>

      {/* Malware / Incidents Logs */}
      <div className="log-card fade-item">
        <h2>Malware Traffic Logs ({incidents.length})</h2>
        {incidents.length > 0
          ? <ul style={{ paddingLeft: "15px", fontSize: "13px" }}>
              {incidents.slice(0, 5).map((i, idx) => (
                <li key={idx}>
                  [{i.severity?.toUpperCase()}] {i.incident_type} — {i.source_ip} — {new Date(i.created_at).toLocaleString()}
                </li>
              ))}
            </ul>
          : <p>Suspicious packets, signatures, and alerts detected.</p>
        }
      </div>

      {/* Bruteforce Logs */}
      <div className="log-card fade-item">
        <h2>Bruteforce Logs ({bruteforce.length})</h2>
        {bruteforce.length > 0
          ? <ul style={{ paddingLeft: "15px", fontSize: "13px" }}>
              {bruteforce.slice(0, 5).map((b, idx) => (
                <li key={idx}>
                  [{b.service?.toUpperCase()}] {b.attempt_count} attempts from {b.source_ip} — {new Date(b.created_at).toLocaleString()}
                </li>
              ))}
            </ul>
          : <p>Failed login attempts, repeated attacks, and blocked IPs.</p>
        }
      </div>

      {/* System Logs */}
      <div className="log-card fade-item">
        <h2>System Logs</h2>
        {systemLog
          ? <pre style={{ fontSize: "12px", maxHeight: "150px", overflow: "auto", whiteSpace: "pre-wrap" }}>{systemLog.slice(-1000)}</pre>
          : <p>Device activity, warnings, and system messages.</p>
        }
      </div>

      {/* GSM Logs */}
      <div className="log-card fade-item">
        <h2>GSM Logs ({gsmLogs.length})</h2>
        {gsmLogs.length > 0
          ? <ul style={{ paddingLeft: "15px", fontSize: "13px" }}>
              {gsmLogs.slice(0, 5).map((g, idx) => (
                <li key={idx}>
                  [{g.action?.toUpperCase()}] {g.message} → {g.phone} — {g.status} — {new Date(g.created_at).toLocaleString()}
                </li>
              ))}
            </ul>
          : <p>Calls, SMS alerts, and GSM module activity.</p>
        }
      </div>

      {/* Export Buttons */}
      <div className="export-section fade-item">
        <button className="export-btn csv" onClick={exportCSV}>Export CSV</button>
        <button className="export-btn json" onClick={exportJSON}>Export JSON</button>
      </div>
    </div>
  );
};

export default Logs;