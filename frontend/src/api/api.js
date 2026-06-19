// ============================================================
//  ELITE SECURITY — Frontend API Client
//  الملف دا بيكلم الـ Flask backend على الـ Raspberry Pi
//  لو الـ API مش شغال، الداش بيشتغل بـ fallback data
// ============================================================

// ⚙️ غير الـ IP دا لـ IP الـ Raspberry Pi بتاعك
const BASE_URL = import.meta.env.VITE_API_URL || "http://192.168.1.21:8000";

// ============================================================
// HELPER — مع error handling كامل
// ============================================================
async function get(path) {
  try {
    const res = await fetch(`${BASE_URL}${path}`, {
      signal: AbortSignal.timeout(5000), // 5 ثانية timeout
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return res.json();
  } catch (err) {
    console.warn(`[API] GET ${path} failed:`, err.message);
    return null; // بدل ما يخلي الصفحة تتكسر
  }
}

async function post(path, data) {
  try {
    const res = await fetch(`${BASE_URL}${path}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
      signal: AbortSignal.timeout(5000),
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return res.json();
  } catch (err) {
    console.warn(`[API] POST ${path} failed:`, err.message);
    return null;
  }
}

// ============================================================
// HOME DASHBOARD
// ============================================================
export const getStats         = () => get("/api/stats");
export const getLatestMetrics = () => get("/api/metrics/latest");
export const getRecentIncidents = () => get("/api/incidents/recent");

// ============================================================
// DEVICES
// ============================================================
export const getDevices       = () => get("/api/devices");
export const getHiddenDevices = () => get("/api/devices/hidden");

// ============================================================
// ALERTS & REPORTS
// ============================================================
export const getIncidents  = () => get("/api/incidents");
export const getAlerts     = () => get("/api/alerts");
export const getBruteforce = () => get("/api/bruteforce");

// ============================================================
// GSM
// ============================================================
export const getGsmLogs   = () => get("/api/gsm-logs");
export const getLatestGsm = () => get("/api/gsm/latest");

// ============================================================
// SYSTEM HEALTH
// ============================================================
export const getMetricsHistory = () => get("/api/metrics/history");

// ============================================================
// LOGS
// ============================================================
export const getWirelessLog  = () => get("/api/logs/wireless");
export const getIncidentsLog = () => get("/api/logs/incidents");
export const getSystemLog    = () => get("/api/logs/system");

// ============================================================
// BLOCKED & QUARANTINE
// ============================================================
export const getBlocked    = () => get("/api/blocked");
export const getQuarantine = () => get("/api/quarantine");

// ============================================================
// SETTINGS
// ============================================================
export const getSettings    = () => get("/api/settings");
export const updateSettings = (data) => post("/api/settings", data);
