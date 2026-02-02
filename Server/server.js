
import express from 'express';
import pg from 'pg';
import cors from 'cors';

const { Pool } = pg;
const app = express();

app.use(cors());
app.use(express.json());

let pool = null;
const PORT = 3020;

app.post('/api/config', async (req, res) => {
    const { host, port, user, password, database } = req.body;
    try {
        if (pool) await pool.end();
        pool = new Pool({
            host: host || 'localhost',
            port: port || 5432,
            user: user,
            password: password,
            database: database,
            ssl: false 
        });
        await pool.query('SELECT NOW()');
        console.log(`[DR.PRONTO] DB Conectada: ${database}`);
        res.json({ success: true, message: "Conexión exitosa a PostgreSQL." });
    } catch (err) {
        console.error(`[DB ERROR] ${err.message}`);
        res.status(500).json({ success: false, error: err.message });
    }
});

app.post('/api/init-db', async (req, res) => {
    if (!pool) return res.status(400).json({ error: "DB no configurada." });
    try {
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
        `);
        res.json({ success: true, message: "Tablas inicializadas." });
    } catch (err) { res.status(500).json({ error: err.message }); }
});

app.get('/api/alerts/current', async (req, res) => {
    if (!pool) return res.json(null);
    const hCode = (req.query.hospital_code || 'GLOBAL').trim().toUpperCase();
    try {
        const result = await pool.query(
            "SELECT * FROM active_alerts WHERE hospital_code = $1 AND status = 'PENDING' ORDER BY timestamp DESC LIMIT 1", [hCode]
        );
        res.json(result.rows[0] || null);
    } catch (err) { res.status(500).json({ error: err.message }); }
});

app.post('/api/sync-terminal', async (req, res) => {
    if (!pool) return res.json({ success: false, count: 1 });
    const { id, name, type, floor, area, hospital_code } = req.body;
    const hCode = (hospital_code || 'GLOBAL').trim().toUpperCase();
    try {
        await pool.query(
            `INSERT INTO terminals (id, name, type, floor, area, hospital_code, last_seen) 
             VALUES ($1, $2, $3, $4, $5, $6, $7) 
             ON CONFLICT (id) DO UPDATE SET last_seen = EXCLUDED.last_seen, floor = EXCLUDED.floor, area = EXCLUDED.area`,
            [id, name, type, floor, area, hCode, Date.now()]
        );
        const count = await pool.query('SELECT COUNT(*) FROM terminals WHERE hospital_code = $1 AND last_seen > $2', [hCode, Date.now() - 30000]);
        res.json({ success: true, count: parseInt(count.rows[0].count) });
    } catch (err) { res.status(500).json({ error: err.message }); }
});

app.get('/api/assets', async (req, res) => {
    if (!pool) return res.json({ floors: [], areas: [] });
    try {
        const floors = await pool.query('SELECT name FROM hospital_floors ORDER BY name');
        const areas = await pool.query('SELECT name FROM hospital_areas ORDER BY name');
        res.json({ floors: floors.rows.map(r => r.name), areas: areas.rows.map(r => r.name) });
    } catch (err) { res.status(500).json({ error: err.message }); }
});

app.post('/api/assets/floors', async (req, res) => {
    await pool.query('INSERT INTO hospital_floors (name) VALUES ($1) ON CONFLICT DO NOTHING', [req.body.name]);
    res.json({ success: true });
});

app.post('/api/assets/areas', async (req, res) => {
    await pool.query('INSERT INTO hospital_areas (name) VALUES ($1) ON CONFLICT DO NOTHING', [req.body.name]);
    res.json({ success: true });
});

app.post('/api/alerts/broadcast', async (req, res) => {
    if (!pool) return res.status(500).json({ error: "DB desconectada" });
    const { alert, hospital_code } = req.body;
    const hCode = (hospital_code || 'GLOBAL').trim().toUpperCase();
    try {
        await pool.query("UPDATE active_alerts SET status = 'RESOLVED' WHERE hospital_code = $1", [hCode]);
        if (alert) {
            await pool.query(
                'INSERT INTO active_alerts (id, floor, area, message, timestamp, status, severity, hospital_code) VALUES ($1, $2, $3, $4, $5, $6, $7, $8)',
                [alert.id, alert.floor, alert.area, alert.message, alert.timestamp, 'PENDING', alert.severity, hCode]
            );
        }
        res.json({ success: true });
    } catch (err) { res.status(500).json({ error: err.message }); }
});

const server = app.listen(PORT, '0.0.0.0', () => {
    console.log(`\n[DR.PRONTO BACKEND] Corriendo en puerto ${PORT}`);
});

server.on('error', (err) => {
    if (err.code === 'EADDRINUSE') {
        console.error(`Error: Puerto ${PORT} en uso.`);
        setTimeout(() => process.exit(1), 100);
    }
});
