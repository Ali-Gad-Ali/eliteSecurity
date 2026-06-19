import React, { useEffect, useState } from "react";
import { LineChart, Line, AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer } from "recharts";
import "../assets/SystemHealthDashboard.css"
import { PieChart, Pie, Cell } from "recharts";
import { getLatestMetrics } from "../api/api";

export default function Content() {
  const [cpuTrend, setCpuTrend] = useState(generateTrend());
  const [ramTrend, setRamTrend] = useState(generateTrend());
  const [netTrend, setNetTrend] = useState(generateTrend());

  const [cpu, setCpu] = useState(0);
  const [ram, setRam] = useState(0);
  const [upload, setUpload] = useState(0);
  const [download, setDownload] = useState(0);
  const [uptimeSeconds, setUptimeSeconds] = useState(0);
  const [storageUsedPct, setStorageUsedPct] = useState(0);
  const [temperature, setTemperature] = useState(0);

  const [restarting, setRestarting] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  useEffect(() => {
    async function fetchMetrics() {
      try {
        const m = await getLatestMetrics();
        if (m && Object.keys(m).length > 0) {
          setCpu(m.cpu_percent ?? 0);
          setRam(m.ram_percent ?? 0);
          setUpload(m.network_up_mbps ?? 0);
          setDownload(m.network_down_mbps ?? 0);
          setUptimeSeconds(m.uptime_seconds ?? 0);
          setStorageUsedPct(m.storage_percent ?? 0);
          setTemperature(m.temperature_celsius ?? 0);
          setCpuTrend(prev => [...prev.slice(1), { name: prev.length, value: m.cpu_percent }]);
          setRamTrend(prev => [...prev.slice(1), { name: prev.length, value: m.ram_percent }]);
          setNetTrend(prev => [...prev.slice(1), { name: prev.length, value: m.network_up_mbps }]);
        }
      } catch (err) {
        console.error("API Error:", err);
      }
    }
    fetchMetrics();
    const interval = setInterval(fetchMetrics, 10000);
    return () => clearInterval(interval);
  }, []);

  let used = storageUsedPct;
  let warning = 0;
  let free = 100 - storageUsedPct;
  if (storageUsedPct > 70 && storageUsedPct <= 85) { warning = storageUsedPct - 70; used = 70; free = 100 - storageUsedPct; }
  if (storageUsedPct > 85) { warning = 15; used = 70; free = 100 - storageUsedPct; }

  let normal = 0, warm = 0, hot = 0;
  if (temperature <= 40) { normal = temperature - 20; }
  else if (temperature <= 60) { normal = 20; warm = temperature - 40; }
  else { normal = 20; warm = 20; hot = temperature - 60; }

  function handleRestart() {
    setShowConfirm(false);
    setRestarting(true);
    setTimeout(() => setRestarting(false), 3000);
  }

  return (
    <>
      <h1 className="headding">System Health Dashboard</h1>
      <div className="grid-3">

        <div className="card1">
          <h2>CPU Usage</h2>
          <div className="card11-gradient">
            <Card>
              <div className="metric-value">{cpu}%</div>
              <ProgressBar percent={cpu} />
              <div className="chart-container">
                <ResponsiveContainer width="100%" height={80}>
                  <LineChart data={cpuTrend}>
                    <Line type="monotone" dataKey="value" stroke="#ffffff" dot={false} />
                    <XAxis dataKey="name" hide />
                    <YAxis hide domain={[0, 100]} />
                    <Tooltip />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </Card>
          </div>
        </div>

        <div className="card1">
          <Card title="Storage Usage">
            <div className="metric-value">{storageUsedPct}%</div>
            <div className="chart-container">
              <ResponsiveContainer width="100%" height={120}>
                <PieChart width={120} height={120}>
                  <Pie data={[{ name: "Used", value: used }, { name: "Warning", value: warning }, { name: "Free", value: free }]}
                    innerRadius={30} outerRadius={50} startAngle={90} endAngle={-270} dataKey="value">
                    <Cell fill="#2563eb" />
                    <Cell fill="#FF9800" />
                    <Cell fill="#9b1e1eff" />
                  </Pie>
                </PieChart>
              </ResponsiveContainer>
            </div>
          </Card>
        </div>

        <div className="card1" style={{ height: "250px" }}>
          <Card title="Temperature">
            <div className="metric-value">{temperature}°C</div>
            <div className="chart-container">
              <ResponsiveContainer width="100%" height={120}>
                <PieChart>
                  <Pie data={[{ name: "Normal", value: normal }, { name: "Warm", value: warm }, { name: "Hot", value: hot }]}
                    innerRadius={30} outerRadius={50} startAngle={90} endAngle={-270} dataKey="value">
                    <Cell fill="#7826d0" />
                    <Cell fill="#FF9800" />
                    <Cell fill="#F44336" />
                  </Pie>
                </PieChart>
              </ResponsiveContainer>
            </div>
          </Card>
        </div>

        <div className="card1" style={{ height: "250px" }}>
          <Card title="Network">
            <div className="metric-value">Up: {upload} Mbps / Down: {download} Mbps</div>
            <div className="chart-container">
              <ResponsiveContainer width="100%" height={50}>
                <LineChart data={netTrend}>
                  <Line type="monotone" dataKey="value" stroke="#d06a26ff" dot={false} />
                  <XAxis dataKey="name" hide />
                  <YAxis hide domain={[0, 1000]} />
                  <Tooltip />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </Card>
        </div>

        <div className="card1">
          <Card title="Uptime">
            <div className="metric-value">{formatUptime(uptimeSeconds)}</div>
            <button className="restart-btn" onClick={() => setShowConfirm(true)} disabled={restarting}>
              {restarting ? "Restarting..." : "Restart System"}
            </button>
          </Card>
        </div>

        {showConfirm && (
          <div className="modal">
            <div className="modal-content">
              <h3>Confirm Restart</h3>
              <p>Are you sure you want to restart the system?</p>
              <div className="modal-actions">
                <button onClick={() => setShowConfirm(false)}>Cancel</button>
                <button onClick={handleRestart}>Restart</button>
              </div>
            </div>
          </div>
        )}

      </div>

      <div className="card1" style={{ width: "96%", height: "250px", marginTop: "2rem" }}>
        <Card title="RAM Usage">
          <div className="metric-valuee">{ram}%</div>
          <ProgressBar percent={ram} />
          <div className="chart-container">
            <ResponsiveContainer className="line" width="100%" height={80}>
              <AreaChart data={ramTrend}>
                <defs>
                  <linearGradient id="ramGradient" x1="0" y1="0" x2="0" y2="1">
                    {ram < 50 && (<><stop offset="0%" stopColor="#A5D6A7" /><stop offset="100%" stopColor="#4CAF50" /></>)}
                    {ram >= 50 && ram < 75 && (<><stop offset="0%" stopColor="#FFF176" /><stop offset="100%" stopColor="#FF9800" /></>)}
                    {ram >= 75 && (<><stop offset="0%" stopColor="#FF7043" /><stop offset="100%" stopColor="#F44336" /></>)}
                  </linearGradient>
                </defs>
                <Area type="monotone" dataKey="value" stroke="url(#ramGradient)" fill="url(#ramGradient)" />
                <XAxis dataKey="name" hide />
                <Tooltip />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </div>
    </>
  );
}

function Card({ title, children }) {
  return (<div className="card"><h2>{title}</h2>{children}</div>);
}

function generateTrend() {
  return Array.from({ length: 12 }, (_, i) => ({ name: i, value: rand(30, 70) }));
}

function rand(a, b) {
  return Math.floor(Math.random() * (b - a + 1)) + a;
}

function formatUptime(seconds) {
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = seconds % 60;
  return `${h}h ${m}m ${s}s`;
}

function ProgressBar({ percent = 0, color = "#9c699cff" }) {
  return (
    <div className="progress-bar">
      <div className="progress" style={{ width: `${percent}%`, backgroundColor: color }}></div>
    </div>
  );
}