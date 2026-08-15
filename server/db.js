const initSqlJs = require('sql.js');
const fs = require('fs');
const path = require('path');

const DB_PATH = path.join(__dirname, 'agrisense.db');

let db;
let stmts = {};

/**
 * Inisialisasi database (async karena sql.js berbasis WebAssembly)
 */
async function initDB() {
  const SQL = await initSqlJs();

  // Load existing DB or create new one
  if (fs.existsSync(DB_PATH)) {
    const fileBuffer = fs.readFileSync(DB_PATH);
    db = new SQL.Database(fileBuffer);
  } else {
    db = new SQL.Database();
  }

  // Simpan DB ke file setelah setiap perubahan
  function saveDB() {
    const data = db.export();
    fs.writeFileSync(DB_PATH, Buffer.from(data));
  }

  // ── Buat tabel ──
  db.run(`
    CREATE TABLE IF NOT EXISTS sensor_readings (
      id                INTEGER PRIMARY KEY AUTOINCREMENT,
      device_id         TEXT    NOT NULL DEFAULT 'AGS-001',
      timestamp         TEXT    NOT NULL,
      suhu_udara        REAL,
      kelembapan_udara  REAL,
      kelembapan_tanah  REAL,
      kecepatan_angin   REAL,
      battery_status    TEXT    DEFAULT 'normal',
      sensor_online     INTEGER DEFAULT 1
    )
  `);

  db.run(`
    CREATE TABLE IF NOT EXISTS irigasi_state (
      device_id     TEXT    PRIMARY KEY,
      mode_irigasi  TEXT    NOT NULL DEFAULT 'auto',
      status_pompa  TEXT    NOT NULL DEFAULT 'off',
      updated_at    TEXT
    )
  `);

  db.run(`
    CREATE TABLE IF NOT EXISTS irigasi_log (
      id           INTEGER PRIMARY KEY AUTOINCREMENT,
      device_id    TEXT,
      action       TEXT,
      triggered_by TEXT,
      timestamp    TEXT
    )
  `);

  // Seed default irigasi state
  const existing = db.exec("SELECT * FROM irigasi_state WHERE device_id = 'AGS-001'");
  if (!existing.length || !existing[0].values.length) {
    db.run("INSERT INTO irigasi_state (device_id, mode_irigasi, status_pompa, updated_at) VALUES ('AGS-001', 'auto', 'off', ?)",
      [new Date().toISOString()]);
    saveDB();
  }

  // ── Helper functions ──

  function run(sql, params = []) {
    db.run(sql, params);
    saveDB();
  }

  function get(sql, params = []) {
    const result = db.exec(sql, params);
    if (!result.length || !result[0].values.length) return null;
    const cols = result[0].columns;
    const vals = result[0].values[0];
    return cols.reduce((obj, col, i) => { obj[col] = vals[i]; return obj; }, {});
  }

  function all(sql, params = []) {
    const result = db.exec(sql, params);
    if (!result.length) return [];
    const cols = result[0].columns;
    return result[0].values.map(vals =>
      cols.reduce((obj, col, i) => { obj[col] = vals[i]; return obj; }, {})
    );
  }

  stmts = {
    insertReading(data) {
      run(`INSERT INTO sensor_readings
        (device_id, timestamp, suhu_udara, kelembapan_udara, kelembapan_tanah, kecepatan_angin, battery_status, sensor_online)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [data.device_id, data.timestamp, data.suhu_udara, data.kelembapan_udara,
         data.kelembapan_tanah, data.kecepatan_angin, data.battery_status, data.sensor_online ? 1 : 0]);
    },

    getLatest() {
      return get('SELECT * FROM sensor_readings ORDER BY id DESC LIMIT 1');
    },

    getHistory(since) {
      return all('SELECT * FROM sensor_readings WHERE timestamp >= ? ORDER BY id ASC', [since]);
    },

    getIrigasiState(device_id) {
      return get('SELECT * FROM irigasi_state WHERE device_id = ?', [device_id]);
    },

    updateIrigasiState(mode, pompa, updated_at, device_id) {
      run('UPDATE irigasi_state SET mode_irigasi = ?, status_pompa = ?, updated_at = ? WHERE device_id = ?',
        [mode, pompa, updated_at, device_id]);
    },

    insertIrigasiLog(device_id, action, triggered_by, timestamp) {
      run('INSERT INTO irigasi_log (device_id, action, triggered_by, timestamp) VALUES (?, ?, ?, ?)',
        [device_id, action, triggered_by, timestamp]);
    },

    getIrigasiLog() {
      return all('SELECT * FROM irigasi_log ORDER BY id DESC LIMIT 50');
    }
  };

  console.log('[DB] Database SQLite siap.');
  return stmts;
}

module.exports = { initDB };
