import pg from 'pg';

const { Pool } = pg;

const HOST = process.env.PGHOST || 'localhost';
const PORT = process.env.PGPORT ? parseInt(process.env.PGPORT) : 5432;
const USER = process.env.PGUSER || 'postgres';
const PASSWORD = process.env.PGPASSWORD || '';
const DATABASE = process.env.PGDATABASE || 'postgres';

async function main() {
  const poolConfig = { host: HOST, port: PORT, user: USER, database: DATABASE };
  if (PASSWORD) {
    poolConfig.password = PASSWORD;
  }
  const pool = new Pool(poolConfig);
  try {
    console.log('[seed] Conectando a PostgreSQL...');
    await pool.query('SELECT NOW()');

    await pool.query(`
      CREATE TABLE IF NOT EXISTS hospital_floors (name TEXT PRIMARY KEY);
      CREATE TABLE IF NOT EXISTS hospital_areas (name TEXT PRIMARY KEY);
      CREATE TABLE IF NOT EXISTS terminals (
          id TEXT PRIMARY KEY,
          name TEXT,
          type TEXT,
          floor TEXT,
          area TEXT,
          hospital_code TEXT,
          last_seen BIGINT
      );
      CREATE TABLE IF NOT EXISTS active_alerts (
          id TEXT PRIMARY KEY,
          floor TEXT,
          area TEXT,
          message TEXT,
          timestamp BIGINT,
          status TEXT DEFAULT 'PENDING',
          severity TEXT,
          hospital_code TEXT
      );
      CREATE TABLE IF NOT EXISTS alert_acks (
        alert_id TEXT,
        terminal_id TEXT,
        ack_time BIGINT,
        PRIMARY KEY(alert_id, terminal_id)
      );
      CREATE TABLE IF NOT EXISTS push_subscriptions (
        endpoint TEXT PRIMARY KEY,
        p256dh TEXT,
        auth TEXT,
        hospital_code TEXT,
        floor TEXT,
        area TEXT
      );
    `);

    // Insert some sample assets if they don't exist
    await pool.query("INSERT INTO hospital_floors (name) VALUES ('PLANTA1') ON CONFLICT DO NOTHING");
    await pool.query("INSERT INTO hospital_floors (name) VALUES ('PLANTA2') ON CONFLICT DO NOTHING");
    await pool.query("INSERT INTO hospital_areas (name) VALUES ('EMERGENCIA') ON CONFLICT DO NOTHING");
    await pool.query("INSERT INTO hospital_areas (name) VALUES ('TRAUMA') ON CONFLICT DO NOTHING");

    console.log('[seed] Tablas y datos iniciales creados correctamente.');
  } catch (err) {
    console.error('[seed] Error:', err.message || err);
    process.exitCode = 1;
  } finally {
    await pool.end();
  }
}

main();
