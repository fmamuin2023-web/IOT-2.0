// ─────────────────────────────────────────────────────────
//  API Service — menghubungkan frontend ke backend Express
// ─────────────────────────────────────────────────────────

const BASE_URL = 'http://localhost:3001';

/**
 * Ambil data sensor terbaru dari backend.
 */
export async function fetchLatestSensor() {
  const res = await fetch(`${BASE_URL}/api/sensor/latest`);
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json(); // { success, data: { suhu_udara, ... } }
}

/**
 * Ambil data historis untuk grafik.
 * @param {'1h'|'24h'|'7d'} range
 */
export async function fetchSensorHistory(range = '24h') {
  const res = await fetch(`${BASE_URL}/api/sensor/history?range=${range}`);
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json(); // { success, data: [...] }
}

/**
 * Ubah mode irigasi (auto / manual).
 * @param {'auto'|'manual'} mode
 */
export async function setIrigasiMode(mode) {
  const res = await fetch(`${BASE_URL}/api/irigasi/mode`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ mode })
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json();
}

/**
 * Kontrol pompa secara manual (on / off).
 * @param {'on'|'off'} action
 */
export async function controlPompa(action) {
  const res = await fetch(`${BASE_URL}/api/irigasi/control`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ action })
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json();
}

/**
 * Ambil status irigasi lengkap + log aktivitas.
 */
export async function fetchIrigasiStatus() {
  const res = await fetch(`${BASE_URL}/api/irigasi/status`);
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json();
}

/**
 * Subscribe polling data sensor secara berkala.
 * Memanggil callback setiap `intervalMs` milidetik.
 * @returns {function} fungsi untuk stop polling (cleanup)
 */
export function subscribeSensor(callback, intervalMs = 5000) {
  // Langsung fetch sekali sebelum interval pertama
  fetchLatestSensor().then(callback).catch(console.error);

  const timer = setInterval(() => {
    fetchLatestSensor().then(callback).catch(console.error);
  }, intervalMs);

  return () => clearInterval(timer);
}
