import "../assets/Alerts.css";
import { useEffect, useState } from "react";
import { Line, Bar } from "react-chartjs-2";
import {
  Chart as ChartJS,
  LineElement,
  BarElement,
  CategoryScale,
  LinearScale,
  PointElement
} from "chart.js";
import { getIncidents, getBruteforce } from "../api/api";

ChartJS.register(LineElement, BarElement, CategoryScale, LinearScale, PointElement);

export default function Alerts() {
  const [incidents, setIncidents]   = useState([]);
  const [bruteforce, setBruteforce] = useState([]);

  useEffect(() => {
    async function fetchAll() {
      try {
        const [inc, bf] = await Promise.all([getIncidents(), getBruteforce()]);
        setIncidents(inc);
        setBruteforce(bf);
      } catch (err) {
        console.error("API Error:", err);
      }
    }
    fetchAll();
    const interval = setInterval(fetchAll, 30000);
    return () => clearInterval(interval);
  }, []);

  // Unknown devices من incidents
 const unknownDevices = incidents
    .filter(i => i.incident_type === "probe_request")
    .slice(0, 5)
    .map(i => `Unknown Device — MAC: ${i.source_mac}`);
  // Wi-Fi brute force line chart
  const last5 = incidents.slice(0, 5).reverse();
  const wifiBruteData = {
    labels: last5.map(i => new Date(i.created_at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })),
    datasets: [{
      label: "Network Traffic Alerts",
      data: last5.map((_, idx) => idx + 1),
      borderColor: "#2563eb",
      backgroundColor: "rgba(37,99,235,0.15)",
      borderWidth: 2,
      fill: false
    }]
  };

  // Service brute force bar chart
  const sshCount    = bruteforce.filter(b => b.service === "ssh").reduce((a, b) => a + b.attempt_count, 0);
  const ftpCount    = bruteforce.filter(b => b.service === "ftp").reduce((a, b) => a + b.attempt_count, 0);
  const telnetCount = bruteforce.filter(b => b.service === "telnet").reduce((a, b) => a + b.attempt_count, 0);

  const serviceBruteData = {
    labels: ["SSH", "FTP", "Telnet"],
    datasets: [{
      label: "Service Brute Force Attempts",
      data: [sshCount, ftpCount, telnetCount],
      backgroundColor: [
        "rgba(239,68,68,0.85)",
        "rgba(251,146,60,0.85)",
        "rgba(153,27,27,0.9)"
      ],
      borderColor: ["#dc2626", "#b91c1c"],
      borderWidth: 1,
      barThickness: 30
    }]
  };

  return (
    <div className="alert-container">
      <h1 className="title4">Alerts & Reports</h1>

      {/* Alerts for New Unknown Devices */}
      <div className="card4" key="unknown-devices-alert">
        <h2 style={{textAlign:"center",marginBottom:"10px"}}>Alerts for New Unknown Devices</h2>
        <ul className="list" style={{marginLeft:"15px"}}>
          {unknownDevices.length > 0
            ? unknownDevices.map((d,i) => <li key={i}>{d}</li>)
            : <li>No unknown devices detected ✅</li>
          }
        </ul>
      </div>

      {/* Auto Weekly Testing */}
      <div className="card4" key="weekly-testing" style={{height:"100%"}}>
        <h2 style={{textAlign:"center",marginBottom:"10px"}}>Auto Weekly Testing</h2>
        <p style={{textAlign:"center"}}>Last Test: 2 days ago ✅</p>
        <button className="btn4">Run Test Now</button>
      </div>

      {/* Wi-Fi Brute Force Report */}
      <div className="card4" key="wifi-brute-report">
        <h2 style={{textAlign:"center",marginBottom:"10px"}}>Wi-Fi Brute Force Report</h2>
        <Line data={wifiBruteData} />
      </div>

      {/* Service Brute Force (SSH/FTP/Telnet) */}
      <div className="card4" key="service-brute-report">
        <h2 style={{textAlign:"center",marginBottom:"10px"}}>Service Brute Force (SSH/FTP/Telnet)</h2>
        <Bar data={serviceBruteData} />
      </div>

    </div>
  );
}
