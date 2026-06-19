import "../assets/DashHome.css";
import { useEffect, useState } from "react";
import { Line } from "react-chartjs-2";
import {
  Chart as ChartJS,
  LineElement,
  CategoryScale,
  LinearScale,
  PointElement,
  Filler,
  Tooltip,
  Legend
} from "chart.js";
import ProgressCircle from "../Components/ProgressCircle";
import {
  getStats,
  getLatestMetrics,
  getRecentIncidents,
  getBlocked,
  getQuarantine,
  getMetricsHistory
} from "../api/api";

ChartJS.register(LineElement, CategoryScale, LinearScale, PointElement, Filler, Tooltip, Legend);

// Fallback data لو الـ API مش شغال
const DEFAULT_STATS = {
  security_level: 0,
  connected_devices: 0,
  total_incidents: 0,
  blocked_ips: 0,
  quarantined_hosts: 0,
  alerts_sent_today: 0,
};

export default function DashHome() {
  const [stats, setStats]           = useState(DEFAULT_STATS);
  const [metrics, setMetrics]       = useState(null);
  const [incidents, setIncidents]   = useState([]);
  const [blocked, setBlocked]       = useState([]);
  const [quarantine, setQuarantine] = useState([]);
  const [metricsHistory, setMetricsHistory] = useState([]);
  const [loading, setLoading]       = useState(true);
  const [apiError, setApiError]     = useState(false);

  useEffect(() => {
    async function fetchAll() {
      try {
        const [s, m, i, b, q, mh] = await Promise.all([
          getStats(),
          getLatestMetrics(),
          getRecentIncidents(),
          getBlocked(),
          getQuarantine(),
          getMetricsHistory()
        ]);
        if (s)  setStats(s);           else setApiError(true);
        if (m)  setMetrics(m);
        if (i)  setIncidents(Array.isArray(i) ? i : []);
        if (b)  setBlocked(Array.isArray(b) ? b : []);
        if (q)  setQuarantine(Array.isArray(q) ? q : []);
        if (mh) setMetricsHistory(Array.isArray(mh) ? mh : []);
      } catch (err) {
        console.error("API Error:", err);
        setApiError(true);
      } finally {
        setLoading(false);
      }
    }
    fetchAll();
    const interval = setInterval(fetchAll, 30000);
    return () => clearInterval(interval);
  }, []);

  const isDarkMode = document.body.classList.contains("dark-theme");

  const historyReversed = [...metricsHistory].reverse().slice(0, 10);
  const trafficData = {
    labels: historyReversed.map((_, i) => `${i * 10}s`),
    datasets: [{
      label: "CPU %",
      data: historyReversed.map(m => m?.cpu_percent ?? 0),
      borderColor: isDarkMode ? "#60a5fa" : "#2563eb",
      backgroundColor: isDarkMode ? "rgba(96,165,250,0.15)" : "rgba(37,99,235,0.15)",
      borderWidth: 2,
      fill: true,
      tension: 0.4
    }]
  };

  const chartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: { legend: { display: false } },
    scales: {
      x: { ticks: { color: isDarkMode ? "#e5e7eb" : "#111827" } },
      y: { ticks: { color: isDarkMode ? "#e5e7eb" : "#111827" }, min: 0, max: 100 }
    }
  };

  const securityLevel  = stats?.security_level ?? 0;
  const devicesPercent = stats?.connected_devices > 0
    ? Math.min(100, (stats.connected_devices) * 10)
    : 0;

  if (loading) {
    return (
      <div className="home-container" style={{ textAlign: "center", paddingTop: "5rem" }}>
        <p>Loading dashboard...</p>
      </div>
    );
  }

  return (
    <div className="home-container">
      <h1 className="titlee">Home Dashboard</h1>

      {apiError && (
        <div style={{
          background: "#7f1d1d", color: "#fca5a5",
          padding: "10px 16px", borderRadius: "8px",
          marginBottom: "16px", fontSize: "13px"
        }}>
          ⚠️ Cannot reach backend at {import.meta.env.VITE_API_URL || "http://192.168.1.9:8000"} — showing cached/empty data
        </div>
      )}

      <div className="cards-container">

        {/* Security Level */}
        <div className="card3">
          <h2>Security Level</h2>
          <div className="progress">
            <ProgressCircle
              className="num"
              size={100}
              strokeWidth={10}
              target={securityLevel}
              textColor="#080808"
              gradientId="securityGradient"
              startColor="#d02926"
              endColor="#ca8d23"
            />
          </div>
        </div>

        {/* Connected Devices */}
        <div className="card3">
          <h2>Connected Devices</h2>
          <div className="progress">
            <ProgressCircle
              className="num"
              size={100}
              strokeWidth={10}
              target={devicesPercent}
              textColor="#080808"
              gradientId="devicesGradient"
              startColor="#2563eb"
              endColor="#06b6d4"
            />
          </div>
          <p style={{ textAlign: "center", marginTop: "8px", fontSize: "13px" }}>
            {stats?.connected_devices ?? 0} devices online
          </p>
        </div>

        {/* Network Status */}
        <div className="card3">
          <h2>Network Status</h2>
          {metrics ? (
            <ul className="response-list" style={{ marginTop: "1rem" }}>
              <li>CPU: <span className="green">{metrics.cpu_percent ?? 0}%</span></li>
              <li>RAM: <span className="green">{metrics.ram_percent ?? 0}%</span></li>
              <li>Temp: <span className="yellow">{metrics.temperature_celsius ?? 0}°C</span></li>
              <li>Up: <span className="green">{metrics.network_up_mbps ?? 0} Mbps</span></li>
            </ul>
          ) : (
            <p style={{ textAlign: "center", paddingTop: "35px" }}>
              {apiError ? "Backend offline ⚠️" : "All systems operational ✅"}
            </p>
          )}
        </div>

        {/* Real-Time Alerts */}
        <div className="card3">
          <h2>Real-Time Alerts</h2>
          <ul className="alert-list">
            {incidents.length > 0
              ? incidents.slice(0, 5).map((inc, i) => (
                  <li key={i}>
                    <span style={{ color: inc.severity === "high" || inc.severity === "critical" ? "#ef4444" : "#f59e0b" }}>
                      [{(inc.severity ?? "info").toUpperCase()}]
                    </span>{" "}
                    {inc.incident_type} {inc.source_ip ? `— ${inc.source_ip}` : ""}
                  </li>
                ))
              : <li>No recent alerts ✅</li>
            }
          </ul>
        </div>

        {/* Automated Response Summary */}
        <div className="card3">
          <h2>Automated Response Summary</h2>
          <ul className="response-list">
            <li>Blocked IPs: <span className="green">{stats?.blocked_ips ?? blocked.length}</span></li>
            <li>Quarantined hosts: <span className="green">{stats?.quarantined_hosts ?? quarantine.length}</span></li>
            <li>Total incidents: <span className="yellow">{stats?.total_incidents ?? 0}</span></li>
            <li>Alerts today: <span className="yellow">{stats?.alerts_sent_today ?? 0}</span></li>
          </ul>
        </div>

        {/* System Health Chart */}
        <div className="card3">
          <h2>System Health</h2>
          <div style={{ height: "160px" }}>
            {metricsHistory.length > 0
              ? <Line data={trafficData} options={chartOptions} />
              : <p style={{ textAlign: "center", paddingTop: "40px", fontSize: "13px" }}>
                  No metrics data yet
                </p>
            }
          </div>
        </div>

      </div>
    </div>
  );
}
