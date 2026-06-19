import React, { useState, useEffect } from "react";
import "../assets/Settings.css";
import { getSettings, updateSettings } from "../api/api";

const Settings = () => {
  const [autoTest, setAutoTest]               = useState(false);
  const [malwareDetection, setMalwareDetection] = useState(false);
  const [autoBlock, setAutoBlock]             = useState(false);
  const [callAlerts, setCallAlerts]           = useState(false);
  const [smsAlerts, setSmsAlerts]             = useState(false);
  const [adminPhone, setAdminPhone]           = useState("");
  const [scanInterval, setScanInterval]       = useState(30);
  const [saved, setSaved]                     = useState(false);
  const [loading, setLoading]                 = useState(true);

  useEffect(() => {
    async function fetchSettings() {
      try {
        const s = await getSettings();
        if (s && Object.keys(s).length > 0) {
          setAutoBlock(s.auto_block ?? false);
          setSmsAlerts(s.sms_enabled ?? false);
          setCallAlerts(s.call_enabled ?? false);
          setAdminPhone(s.admin_phone ?? "");
          setScanInterval(s.scan_interval_minutes ?? 30);
        }
      } catch (err) {
        console.error("API Error:", err);
      } finally {
        setLoading(false);
      }
    }
    fetchSettings();
  }, []);

  async function handleSave() {
    try {
      await updateSettings({
        auto_block: autoBlock,
        sms_enabled: smsAlerts,
        call_enabled: callAlerts,
        admin_phone: adminPhone,
        scan_interval_minutes: scanInterval
      });
      setSaved(true);
      setTimeout(() => setSaved(false), 2000);
    } catch (err) {
      console.error("Save Error:", err);
    }
  }

  if (loading) return <div className="settings-container"><p>Loading settings...</p></div>;

  return (
    <div className="settings-container">
      <h1>Settings</h1>

      {/* Network Settings */}
      <div className="card2">
        <h2>Network Settings</h2>
        <label className="fade-item">
          Change WiFi password:
          <input type="password" placeholder="New password" />
        </label>
        <label className="fade-item">
          Enable auto password cycling:
          <input type="checkbox" />
        </label>
        <label className="fade-item">
          Enable MAC filtering:
          <input type="checkbox" />
        </label>
        <label className="fade-item">
          Scan interval (minutes):
          <input
            type="number"
            value={scanInterval}
            onChange={e => setScanInterval(parseInt(e.target.value))}
          />
        </label>
      </div>

      {/* Bruteforce Settings */}
      <div className="card2">
        <h2>Bruteforce Settings</h2>
        <label>
          Wordlist path:
          <input type="text" placeholder="Enter path" />
        </label>
        <label className="fade-item">
          Service selection:
          <select>
            <option>SSH</option>
            <option>FTP</option>
            <option>Telnet</option>
          </select>
        </label>
        <label className="fade-item">
          Auto-test weekly:
          <input
            type="checkbox"
            checked={autoTest}
            onChange={() => setAutoTest(!autoTest)}
          />
        </label>
      </div>

      {/* Network Malware Detection */}
      <div className="card2">
        <h2>Network Malware Detection Settings</h2>
        <label className="fade-item">
          Enable detection:
          <input
            type="checkbox"
            checked={malwareDetection}
            onChange={() => setMalwareDetection(!malwareDetection)}
          />
        </label>
        <label className="fade-item">
          Choose engine:
          <select>
            <option>Suricata</option>
            <option>Zeek</option>
          </select>
        </label>
        <label className="fade-item">
          Choose rule set:
          <select>
            <option>Default</option>
            <option>Custom</option>
          </select>
        </label>
        <label className="fade-item">
          Auto-block:
          <input
            type="checkbox"
            checked={autoBlock}
            onChange={() => setAutoBlock(!autoBlock)}
          />
        </label>
      </div>

      {/* GSM Settings */}
      <div className="card2">
        <h2>GSM Settings</h2>
        <label className="fade-item">
          Call alerts:
          <input
            type="checkbox"
            checked={callAlerts}
            onChange={() => setCallAlerts(!callAlerts)}
          />
        </label>
        <label className="fade-item">
          SMS alerts:
          <input
            type="checkbox"
            checked={smsAlerts}
            onChange={() => setSmsAlerts(!smsAlerts)}
          />
        </label>
        <label className="fade-item">
          Add admin phone number:
          <input
            type="text"
            value={adminPhone}
            onChange={e => setAdminPhone(e.target.value)}
            placeholder="+201000000000"
          />
        </label>
      </div>

      {/* Save Button */}
      <div style={{ textAlign: "center", marginTop: "20px", marginBottom: "20px" }}>
        <button
          onClick={handleSave}
          style={{
            padding: "12px 40px",
            borderRadius: "10px",
            border: "none",
            background: saved ? "#4ade80" : "linear-gradient(135deg, #7826d0, #07145d)",
            color: "white",
            fontWeight: "bold",
            fontSize: "16px",
            cursor: "pointer",
            transition: "0.3s"
          }}
        >
          {saved ? "Saved ✅" : "Save Settings"}
        </button>
      </div>

    </div>
  );
};

export default Settings;