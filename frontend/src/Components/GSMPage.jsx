import React, { useState, useEffect } from 'react';
import '../assets/gsm.css';
import { getGsmLogs, getLatestGsm } from '../api/api';

function StatRow({ label, children, hint }) {
  return (
    <div className="stat-row show">
      <div className="stat-left show">
        <div className="stat-label">{label}</div>
        {hint && <div className="stat-hint">{hint}</div>}
      </div>
      <div className="stat-right show">
        {children}
      </div>
    </div>
  );
}

export default function GSMPage() {
  const [simStatus, setSimStatus]   = useState('Unknown');
  const [signal, setSignal]         = useState(0);
  const [lastCall, setLastCall]     = useState('No calls yet');
  const [smsEnabled, setSmsEnabled] = useState(true);
  const [gsmLogs, setGsmLogs]       = useState([]);
  const [lastRefresh, setLastRefresh] = useState(new Date().toLocaleTimeString());

  const [alerts, setAlerts] = useState([
    { id: 1, name: 'Power loss', enabled: true },
    { id: 2, name: 'Tamper', enabled: false },
    { id: 3, name: 'Temperature high', enabled: true }
  ]);

  useEffect(() => {
    async function fetchData() {
      try {
        const [latest, logs] = await Promise.all([getLatestGsm(), getGsmLogs()]);
        setGsmLogs(logs);
        setLastRefresh(new Date().toLocaleTimeString());

        if (latest && Object.keys(latest).length > 0) {
          // SIM status من آخر log
          setSimStatus(latest.status === 'success' ? 'Active' : 'Inactive');

          // آخر call
          const lastCallLog = logs.find(l => l.action === 'call');
          if (lastCallLog) {
            setLastCall(new Date(lastCallLog.created_at).toLocaleString());
          }

          // signal من عدد الـ successful logs
          const successCount = logs.filter(l => l.status === 'success').length;
          setSignal(Math.min(5, successCount));
        }
      } catch (err) {
        console.error("API Error:", err);
      }
    }
    fetchData();
    const interval = setInterval(fetchData, 30000);
    return () => clearInterval(interval);
  }, []);

  function toggleAlert(id) {
    setAlerts(prev =>
      prev.map(a => a.id === id ? { ...a, enabled: !a.enabled } : a)
    );
  }

  function doTestCall() {
    setLastCall(new Date().toLocaleString());
    alert('Test call triggered (mock)');
  }

  return (
    <main className="gsm-page">

      <header className="gsm-header">
        <h1>GSM Module — Alerts & Call</h1>
        <p className="subtitle">Quick status and controls for the SIM/GSM subsystem</p>
      </header>

      <section className="panel">

        <StatRow label="SIM card status" hint="operator & profile">
          <div className="sim-pill">{simStatus}</div>
        </StatRow>

        <StatRow label="Signal strength">
          <div className="signal">
            {Array.from({ length: 5 }).map((_, i) => (
              <span key={i} className={`bar ${i < signal ? 'on' : ''}`}></span>
            ))}
            <div className="signal-number">{signal}/5</div>
          </div>
        </StatRow>

        <StatRow label="Last call">
          <div className="last-call">{lastCall}</div>
        </StatRow>

        <StatRow label="Test call button">
          <button className="btn primary" onClick={doTestCall}>Run test call</button>
        </StatRow>

        <StatRow label="SMS alerts status">
          <label className="switch">
            <input type="checkbox" checked={smsEnabled} onChange={e => setSmsEnabled(e.target.checked)} />
            <span className="slider"></span>
            <span className="switch-label">{smsEnabled ? 'Enabled' : 'Disabled'}</span>
          </label>
        </StatRow>

        <div className="section-title">Alert triggers</div>
        <div className="alerts-list">
          {alerts.map(a => (
            <div key={a.id} className="alert-row show">
              <div className="alert-name">{a.name}</div>
              <button className={`btn ghost ${a.enabled ? 'active' : ''}`} onClick={() => toggleAlert(a.id)}>
                {a.enabled ? 'On' : 'Off'}
              </button>
            </div>
          ))}
        </div>

        {/* GSM Logs */}
        {gsmLogs.length > 0 && (
          <>
            <div className="section-title">GSM Logs</div>
            <div className="alerts-list">
              {gsmLogs.slice(0, 5).map((log, i) => (
                <div key={i} className="alert-row show">
                  <div className="alert-name">
                    [{log.action?.toUpperCase()}] {log.message} → {log.phone}
                  </div>
                  <div style={{ fontSize: "12px", color: log.status === 'success' ? '#4ade80' : '#ef4444' }}>
                    {log.status}
                  </div>
                </div>
              ))}
            </div>
          </>
        )}

      </section>

      <footer className="gsm-footer">
        Status last refreshed: {lastRefresh}
      </footer>
    </main>
  );
}