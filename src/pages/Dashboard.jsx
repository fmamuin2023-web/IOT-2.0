import React, { useState, useEffect } from 'react';
import { subscribeSensor, fetchSensorHistory, setIrigasiMode, controlPompa } from '../services/api';
import StatCard from '../components/StatCard';
import { ThermometerSun, Droplets, Wind, CloudRain, Power, CheckCircle, AlertTriangle, WifiOff, RefreshCw } from 'lucide-react';
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer
} from 'recharts';

export default function Dashboard() {
  const [latest, setLatest]     = useState(null);
  const [history, setHistory]   = useState([]);
  const [loading, setLoading]   = useState(true);
  const [noDevice, setNoDevice] = useState(false);
  const [histRange, setHistRange] = useState('24h');
  const [changing, setChanging] = useState(false); // tombol irigasi loading state

  // ── Polling data terbaru dari backend setiap 5 detik ──
  useEffect(() => {
    const stop = subscribeSensor((res) => {
      setLoading(false);
      if (res.data) {
        setLatest(res.data);
        setNoDevice(false);
      } else {
        setNoDevice(true);
      }
    }, 5000);

    return stop;
  }, []);

  // ── Ambil historis saat halaman load atau range berubah ──
  useEffect(() => {
    fetchSensorHistory(histRange)
      .then(res => { if (res.data) setHistory(res.data); })
      .catch(console.error);
  }, [histRange]);

  // ── Tambah data terbaru ke history setiap ada update ──
  useEffect(() => {
    if (!latest) return;
    const point = {
      time: latest.last_update,
      suhu_udara: latest.suhu_udara,
      kelembapan_udara: latest.kelembapan_udara,
      kelembapan_tanah: latest.kelembapan_tanah,
      kecepatan_angin: latest.kecepatan_angin,
    };
    setHistory(prev => [...prev.slice(-50), point]);
  }, [latest]);

  const handleToggleMode = async () => {
    if (!latest) return;
    setChanging(true);
    const newMode = latest.mode_irigasi === 'auto' ? 'manual' : 'auto';
    try {
      await setIrigasiMode(newMode);
      setLatest(prev => ({ ...prev, mode_irigasi: newMode }));
    } catch (e) { console.error(e); }
    setChanging(false);
  };

  const handleTogglePompa = async () => {
    if (!latest || latest.mode_irigasi !== 'manual') return;
    setChanging(true);
    const newAction = latest.status_pompa === 'on' ? 'off' : 'on';
    try {
      const res = await controlPompa(newAction);
      if (res.success) setLatest(prev => ({ ...prev, status_pompa: newAction }));
    } catch (e) { console.error(e); }
    setChanging(false);
  };

  // ── Loading State ──
  if (loading) {
    return (
      <div className="flex justify-center items-center" style={{ height: '60vh', flexDirection: 'column', gap: '1rem' }}>
        <RefreshCw size={32} color="var(--color-primary)" className="animate-pulse" />
        <p className="text-muted">Menghubungkan ke server...</p>
        <p className="text-sm text-muted">Pastikan server backend berjalan: <code>cd server && npm start</code></p>
      </div>
    );
  }

  // ── No Device State ──
  if (noDevice) {
    return (
      <div className="flex justify-center items-center" style={{ height: '60vh', flexDirection: 'column', gap: '1rem' }}>
        <WifiOff size={40} color="var(--color-danger)" />
        <h3 className="font-bold text-xl">Belum Ada Data Sensor</h3>
        <p className="text-muted text-sm" style={{ textAlign: 'center', maxWidth: '400px' }}>
          Backend berjalan, namun ESP32 belum mengirim data.<br/>
          Pastikan ESP32 dinyalakan dan terhubung ke jaringan WiFi yang sama.
        </p>
        <div className="card" style={{ padding: '1rem 1.5rem', backgroundColor: '#f8fafc', maxWidth: '420px' }}>
          <p className="text-sm font-semibold" style={{ marginBottom: '0.5rem' }}>ESP32 harus POST ke:</p>
          <code style={{ fontSize: '0.85rem', color: 'var(--color-primary)' }}>
            http://&lt;IP_KOMPUTER&gt;:3001/api/sensor
          </code>
        </div>
      </div>
    );
  }

  const tanahStatus = latest.kelembapan_tanah < 40 ? 'danger' : latest.kelembapan_tanah > 80 ? 'info' : 'normal';
  const tanahText   = latest.kelembapan_tanah < 40 ? 'Kering' : latest.kelembapan_tanah > 80 ? 'Basah' : 'Normal';

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>

      {/* ── Header ── */}
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-xl font-bold">Ringkasan Kondisi Lahan</h2>
          <p className="text-muted text-sm">Pembaruan terakhir: {latest.last_update}</p>
        </div>
        <div className="flex gap-4">
          <div className={`card flex items-center gap-2 ${latest.stale ? 'border-danger' : ''}`}
               style={{ padding: '0.5rem 1rem', borderColor: latest.stale ? 'var(--color-danger)' : undefined }}>
            <span className={`status-dot ${latest.sensor_online ? 'online animate-pulse' : 'offline'}`}></span>
            <span className="text-sm font-semibold">
              {latest.sensor_online ? 'Sensor Online' : 'Sensor Offline'}
              {latest.stale && ' (Data Lama)'}
            </span>
          </div>
          <div className="card flex items-center gap-2" style={{ padding: '0.5rem 1rem' }}>
            <Power size={16} style={{ color: 'var(--color-success)' }} />
            <span className="text-sm font-semibold">
              Baterai: {latest.battery_status === 'normal' ? '✓ Normal' : latest.battery_status}
            </span>
          </div>
        </div>
      </div>

      {/* ── Stat Cards ── */}
      <div className="grid grid-cols-4 md:grid-cols-1 lg:grid-cols-2 gap-6">
        <StatCard
          title="Suhu Udara"
          value={latest.suhu_udara?.toFixed(1)}
          unit="°C"
          icon={<ThermometerSun size={20} color="#f59e0b" />}
          status={latest.suhu_udara > 38 ? 'danger' : latest.suhu_udara > 35 ? 'warning' : 'normal'}
          statusText={latest.suhu_udara > 38 ? 'Ekstrem' : latest.suhu_udara > 35 ? 'Panas' : 'Normal'}
        />
        <StatCard
          title="Kelembapan Udara"
          value={latest.kelembapan_udara?.toFixed(0)}
          unit="%RH"
          icon={<CloudRain size={20} color="#3b82f6" />}
          status="normal"
          statusText="Normal"
        />
        <StatCard
          title="Kelembapan Tanah"
          value={latest.kelembapan_tanah?.toFixed(0)}
          unit="%"
          icon={<Droplets size={20} color="var(--color-primary)" />}
          status={tanahStatus}
          statusText={tanahText}
        />
        <StatCard
          title="Kecepatan Angin"
          value={latest.kecepatan_angin?.toFixed(1)}
          unit="m/s"
          icon={<Wind size={20} color="#64748b" />}
          status={latest.kecepatan_angin > 12 ? 'danger' : latest.kecepatan_angin > 8 ? 'warning' : 'normal'}
          statusText={latest.kecepatan_angin > 12 ? 'Kencang!' : latest.kecepatan_angin > 8 ? 'Waspada' : 'Aman'}
        />
      </div>

      {/* ── Chart + Irigasi ── */}
      <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: '1.5rem' }}>

        {/* Chart */}
        <div className="card flex-col" style={{ minHeight: '400px' }}>
          <div className="flex justify-between items-center" style={{ marginBottom: '1.5rem' }}>
            <h3 className="card-title" style={{ margin: 0 }}>Grafik Kondisi Sensor</h3>
            <select
              className="btn btn-outline text-sm"
              style={{ padding: '0.25rem 0.5rem' }}
              value={histRange}
              onChange={e => setHistRange(e.target.value)}
            >
              <option value="1h">1 Jam Terakhir</option>
              <option value="24h">24 Jam Terakhir</option>
              <option value="7d">7 Hari Terakhir</option>
            </select>
          </div>
          <div style={{ flex: 1, width: '100%', height: '300px' }}>
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={history} margin={{ top: 5, right: 20, bottom: 5, left: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                <XAxis dataKey="time" stroke="#64748b" fontSize={11} tickMargin={8} />
                <YAxis stroke="#64748b" fontSize={11} />
                <Tooltip contentStyle={{ borderRadius: '0.5rem', border: 'none', boxShadow: 'var(--shadow-md)' }} />
                <Legend iconType="circle" wrapperStyle={{ paddingTop: '20px' }} />
                <Line type="monotone" dataKey="suhu_udara"      name="Suhu (°C)"      stroke="#f59e0b" strokeWidth={2} dot={false} activeDot={{ r: 5 }} />
                <Line type="monotone" dataKey="kelembapan_tanah" name="Kel. Tanah (%)" stroke="#059669" strokeWidth={2} dot={false} activeDot={{ r: 5 }} />
                <Line type="monotone" dataKey="kelembapan_udara" name="Kel. Udara (%)" stroke="#3b82f6" strokeWidth={2} dot={false} activeDot={{ r: 5 }} />
                <Line type="monotone" dataKey="kecepatan_angin"  name="Angin (m/s)"   stroke="#94a3b8" strokeWidth={2} dot={false} activeDot={{ r: 5 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Irrigation Panel */}
        <div className="card flex-col flex justify-between">
          <div>
            <h3 className="card-title">
              <Droplets size={20} color="var(--color-primary)" />
              Kontrol Irigasi
            </h3>

            <div style={{ marginTop: '1.5rem', padding: '1rem', backgroundColor: 'var(--color-bg-body)', borderRadius: 'var(--radius-md)', border: '1px solid var(--color-border)', display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              <div className="flex justify-between items-center">
                <span className="font-semibold text-sm">Mode Irigasi</span>
                <span className={`badge ${latest.mode_irigasi === 'auto' ? 'info' : 'warning'}`} style={{ padding: '0.25rem 0.75rem' }}>
                  {latest.mode_irigasi === 'auto' ? 'Otomatis' : 'Manual'}
                </span>
              </div>
              <div className="flex justify-between items-center">
                <span className="font-semibold text-sm">Status Pompa</span>
                <span className={`badge ${latest.status_pompa === 'on' ? 'success' : 'danger'}`} style={{ padding: '0.25rem 0.75rem' }}>
                  {latest.status_pompa === 'on' ? '● MENYALA' : '○ MATI'}
                </span>
              </div>
            </div>

            <div style={{ marginTop: '1.25rem' }}>
              <p className="text-sm font-semibold" style={{ marginBottom: '0.5rem' }}>Rekomendasi Sistem:</p>
              <div className="flex items-start gap-2 text-sm text-muted">
                {latest.kelembapan_tanah < 40
                  ? <AlertTriangle size={16} style={{ color: 'var(--color-warning)', flexShrink: 0, marginTop: '2px' }} />
                  : <CheckCircle  size={16} style={{ color: 'var(--color-success)', flexShrink: 0, marginTop: '2px' }} />
                }
                <p>
                  {latest.kelembapan_tanah < 40
                    ? 'Tanah kering. Sistem akan mengaktifkan irigasi otomatis.'
                    : 'Kelembapan tanah cukup baik. Irigasi tidak diperlukan saat ini.'}
                </p>
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', marginTop: '1.5rem' }}>
            {/* Tombol Pompa (hanya aktif di mode Manual) */}
            {latest.mode_irigasi === 'manual' && (
              <button
                className={`btn ${latest.status_pompa === 'on' ? 'btn-outline' : 'btn-primary'}`}
                style={{ width: '100%', opacity: changing ? 0.6 : 1 }}
                onClick={handleTogglePompa}
                disabled={changing}
              >
                {latest.status_pompa === 'on' ? '⬛ Matikan Pompa' : '▶ Nyalakan Pompa'}
              </button>
            )}
            {/* Tombol Toggle Mode */}
            <button
              className="btn btn-outline"
              style={{ width: '100%', opacity: changing ? 0.6 : 1 }}
              onClick={handleToggleMode}
              disabled={changing}
            >
              {latest.mode_irigasi === 'auto' ? '🔧 Ubah ke Manual' : '🤖 Ubah ke Otomatis'}
            </button>
          </div>
        </div>

      </div>
    </div>
  );
}
