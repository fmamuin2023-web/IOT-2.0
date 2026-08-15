const express = require('express');
const cors = require('cors');
const { initDB } = require('./db');

const app = express();
const PORT = 3001;

app.use(cors({
  origin: ['http://localhost:5173', 'http://localhost:5174', 'http://localhost:5175'],
  methods: ['GET', 'POST', 'PUT', 'DELETE'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));
app.use(express.json());

app.use((req, res, next) => {
  const time = new Date().toLocaleTimeString('id-ID');
  console.log(`[${time}] ${req.method} ${req.url}`);
  next();
});

// ── Mulai setelah DB siap ──
initDB().then((stmts) => {

  // ─────────────────────────────────────────────────────────
  //  POST /api/sensor — Menerima data dari ESP32
  // ─────────────────────────────────────────────────────────
  app.post('/api/sensor', (req, res) => {
    try {
      const {
        device_id = 'AGS-001',
        suhu_udara,
        kelembapan_udara,
        kelembapan_tanah,
        kecepatan_angin,
        battery_status = 'normal'
      } = req.body;

      if (suhu_udara === undefined || kelembapan_udara === undefined ||
          kelembapan_tanah === undefined || kecepatan_angin === undefined) {
        return res.status(400).json({
          success: false,
          message: 'Field wajib: suhu_udara, kelembapan_udara, kelembapan_tanah, kecepatan_angin'
        });
      }

      const timestamp = new Date().toISOString();

      stmts.insertReading({
        device_id,
        timestamp,
        suhu_udara: parseFloat(suhu_udara),
        kelembapan_udara: parseFloat(kelembapan_udara),
        kelembapan_tanah: parseFloat(kelembapan_tanah),
        kecepatan_angin: parseFloat(kecepatan_angin),
        battery_status,
        sensor_online: true
      });

      // Auto-irigasi logic
      const irigasiState = stmts.getIrigasiState(device_id);
      if (irigasiState && irigasiState.mode_irigasi === 'auto') {
        const THRESHOLD_KERING = 40;
        const THRESHOLD_CUKUP  = 60;
        const saat_ini = irigasiState.status_pompa;

        if (parseFloat(kelembapan_tanah) < THRESHOLD_KERING && saat_ini === 'off') {
          stmts.updateIrigasiState('auto', 'on', timestamp, device_id);
          stmts.insertIrigasiLog(device_id, 'on', 'auto (tanah kering)', timestamp);
          console.log(`[AUTO] Pompa ON — kelembapan tanah: ${kelembapan_tanah}%`);
        } else if (parseFloat(kelembapan_tanah) >= THRESHOLD_CUKUP && saat_ini === 'on') {
          stmts.updateIrigasiState('auto', 'off', timestamp, device_id);
          stmts.insertIrigasiLog(device_id, 'off', 'auto (tanah cukup)', timestamp);
          console.log(`[AUTO] Pompa OFF — kelembapan tanah: ${kelembapan_tanah}%`);
        }
      }

      const updatedState = stmts.getIrigasiState(device_id);
      res.status(200).json({
        success: true,
        timestamp,
        pompa: updatedState ? updatedState.status_pompa : 'off',
        mode:  updatedState ? updatedState.mode_irigasi  : 'auto'
      });
    } catch (err) {
      console.error('Error POST /api/sensor:', err);
      res.status(500).json({ success: false, message: err.message });
    }
  });

  // ─────────────────────────────────────────────────────────
  //  GET /api/sensor/latest — Data terbaru untuk dashboard
  // ─────────────────────────────────────────────────────────
  app.get('/api/sensor/latest', (req, res) => {
    try {
      const latest = stmts.getLatest();

      if (!latest) {
        return res.status(200).json({
          success: true,
          data: null,
          message: 'Belum ada data. Pastikan ESP32 sudah mengirim data.'
        });
      }

      const irigasiState = stmts.getIrigasiState(latest.device_id || 'AGS-001');
      const diffSec = (Date.now() - new Date(latest.timestamp).getTime()) / 1000;
      const isOnline = diffSec < 30;

      res.json({
        success: true,
        data: {
          ...latest,
          sensor_online:  isOnline,
          status_pompa:   irigasiState ? irigasiState.status_pompa  : 'off',
          mode_irigasi:   irigasiState ? irigasiState.mode_irigasi  : 'auto',
          last_update:    new Date(latest.timestamp).toLocaleTimeString('id-ID'),
          stale:          !isOnline
        }
      });
    } catch (err) {
      console.error('Error GET /api/sensor/latest:', err);
      res.status(500).json({ success: false, message: err.message });
    }
  });

  // ─────────────────────────────────────────────────────────
  //  GET /api/sensor/history?range=1h|24h|7d
  // ─────────────────────────────────────────────────────────
  app.get('/api/sensor/history', (req, res) => {
    try {
      const range = req.query.range || '24h';
      const now = new Date();
      let since;
      switch (range) {
        case '1h':  since = new Date(now - 1  * 3600 * 1000); break;
        case '7d':  since = new Date(now - 7  * 86400 * 1000); break;
        default:    since = new Date(now - 24 * 3600 * 1000);
      }

      const rows = stmts.getHistory(since.toISOString());
      const formatted = rows.map(r => ({
        time:              new Date(r.timestamp).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }),
        suhu_udara:        parseFloat((r.suhu_udara || 0).toFixed(1)),
        kelembapan_udara:  parseFloat((r.kelembapan_udara || 0).toFixed(1)),
        kelembapan_tanah:  parseFloat((r.kelembapan_tanah || 0).toFixed(1)),
        kecepatan_angin:   parseFloat((r.kecepatan_angin || 0).toFixed(1)),
      }));

      res.json({ success: true, range, count: formatted.length, data: formatted });
    } catch (err) {
      res.status(500).json({ success: false, message: err.message });
    }
  });

  // ─────────────────────────────────────────────────────────
  //  POST /api/irigasi/mode — Ubah Auto/Manual
  // ─────────────────────────────────────────────────────────
  app.post('/api/irigasi/mode', (req, res) => {
    try {
      const { mode, device_id = 'AGS-001' } = req.body;
      if (!['auto', 'manual'].includes(mode)) {
        return res.status(400).json({ success: false, message: 'mode harus "auto" atau "manual"' });
      }
      const current = stmts.getIrigasiState(device_id);
      stmts.updateIrigasiState(mode, current?.status_pompa || 'off', new Date().toISOString(), device_id);
      stmts.insertIrigasiLog(device_id, `mode=${mode}`, 'dashboard', new Date().toISOString());
      res.json({ success: true, mode });
    } catch (err) {
      res.status(500).json({ success: false, message: err.message });
    }
  });

  // ─────────────────────────────────────────────────────────
  //  POST /api/irigasi/control — ON/OFF pompa manual
  // ─────────────────────────────────────────────────────────
  app.post('/api/irigasi/control', (req, res) => {
    try {
      const { action, device_id = 'AGS-001' } = req.body;
      if (!['on', 'off'].includes(action)) {
        return res.status(400).json({ success: false, message: 'action harus "on" atau "off"' });
      }
      const current = stmts.getIrigasiState(device_id);
      if (current?.mode_irigasi === 'auto') {
        return res.status(400).json({ success: false, message: 'Ganti ke mode Manual dulu.' });
      }
      const ts = new Date().toISOString();
      stmts.updateIrigasiState('manual', action, ts, device_id);
      stmts.insertIrigasiLog(device_id, action, 'dashboard (manual)', ts);
      res.json({ success: true, status_pompa: action });
    } catch (err) {
      res.status(500).json({ success: false, message: err.message });
    }
  });

  // ─────────────────────────────────────────────────────────
  //  GET /api/irigasi/status
  // ─────────────────────────────────────────────────────────
  app.get('/api/irigasi/status', (req, res) => {
    try {
      const state = stmts.getIrigasiState('AGS-001');
      const log   = stmts.getIrigasiLog();
      res.json({ success: true, state, log });
    } catch (err) {
      res.status(500).json({ success: false, message: err.message });
    }
  });

  // ─────────────────────────────────────────────────────────
  //  GET /api/status — Status umum sistem
  // ─────────────────────────────────────────────────────────
  app.get('/api/status', (req, res) => {
    try {
      const latest  = stmts.getLatest();
      const irigasi = stmts.getIrigasiState('AGS-001');
      const isOnline = latest
        ? (Date.now() - new Date(latest.timestamp).getTime()) / 1000 < 30
        : false;

      res.json({
        success:        true,
        sensor_online:  isOnline,
        battery_status: latest?.battery_status || 'unknown',
        mode_irigasi:   irigasi?.mode_irigasi  || 'auto',
        status_pompa:   irigasi?.status_pompa  || 'off',
        last_seen:      latest?.timestamp      || null
      });
    } catch (err) {
      res.status(500).json({ success: false, message: err.message });
    }
  });

  // ─────────────────────────────────────────────────────────
  //  Start listening
  // ─────────────────────────────────────────────────────────
  app.listen(PORT, () => {
    console.log('');
    console.log('  ╔══════════════════════════════════════════════╗');
    console.log('  ║   AgriSense IoT Backend Server              ║');
    console.log(`  ║   Berjalan di http://localhost:${PORT}          ║`);
    console.log('  ║                                              ║');
    console.log('  ║   ESP32 → POST /api/sensor                  ║');
    console.log('  ║   Dashboard → GET /api/sensor/latest        ║');
    console.log('  ╚══════════════════════════════════════════════╝');
    console.log('');
  });

}).catch(err => {
  console.error('[DB] Gagal inisialisasi database:', err);
  process.exit(1);
});
