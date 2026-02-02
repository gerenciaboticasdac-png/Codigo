
import express from 'express';
import pg from 'pg';
import cors from 'cors';
import fs from 'fs';
import webpush from 'web-push';

const { Pool } = pg;
const app = express();

app.use(cors());
app.use(express.json());

let pool = null;
const PORT = 3020;

// VAPID keys storage
const VAPID_FILE = './vapid.json';
let vapidKeys = null;
if (fs.existsSync(VAPID_FILE)) {
    try { vapidKeys = JSON.parse(fs.readFileSync(VAPID_FILE)); } catch(e) { vapidKeys = null; }
}
if (!vapidKeys) {
    vapidKeys = webpush.generateVAPIDKeys();
    try { fs.writeFileSync(VAPID_FILE, JSON.stringify(vapidKeys)); } catch(e) {}
}
webpush.setVapidDetails('mailto:admin@local', vapidKeys.publicKey, vapidKeys.privateKey);

// Expose VAPID public key to clients
app.get('/api/vapid', (req, res) => {
    if (!vapidKeys) return res.status(500).json({ error: 'VAPID not ready' });
    res.json({ publicKey: vapidKeys.publicKey });
});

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

// Auto-repair missing columns on startup
async function repairTables() {
    if (!pool) return;
    try {
        console.log('[DR.PRONTO] Verificando y reparando tablas...');
        
        // Add message column if missing
        await pool.query(`ALTER TABLE active_alerts ADD COLUMN IF NOT EXISTS message TEXT;`);
        
        // Add other potentially missing columns
        await pool.query(`ALTER TABLE active_alerts ADD COLUMN IF NOT EXISTS severity TEXT;`);
        await pool.query(`ALTER TABLE active_alerts ADD COLUMN IF NOT EXISTS status TEXT DEFAULT 'PENDING';`);
        
        console.log('[DR.PRONTO] ✓ Tablas verificadas y reparadas');
    } catch (err) {
        console.error('[DR.PRONTO] Repair error:', err.message);
    }
}

// Call repair after DB is connected
setTimeout(repairTables, 2000);

app.get('/api/health', async (req, res) => {
    if (!pool) return res.json({ connected: false, message: "PostgreSQL no configurada" });
    try {
        await pool.query('SELECT NOW()');
        res.json({ connected: true, message: "Conectado a PostgreSQL" });
    } catch (err) {
        console.error('[HEALTH] Error:', err.message);
        res.json({ connected: false, message: err.message });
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

        // Migration: Add missing columns if they don't exist
        await pool.query(`ALTER TABLE active_alerts ADD COLUMN IF NOT EXISTS message TEXT;`);
        await pool.query(`ALTER TABLE alert_acks ADD COLUMN IF NOT EXISTS alert_id TEXT;`);

        await pool.query(`ALTER TABLE push_subscriptions ADD COLUMN IF NOT EXISTS endpoint TEXT;`);

        res.json({ success: true, message: "Tablas inicializadas." });
    } catch (err) { res.status(500).json({ error: err.message }); }
});

// Save push subscription
app.post('/api/push/subscribe', async (req, res) => {
    if (!pool) return res.status(500).json({ error: 'DB desconectada' });
    const { subscription, hospital_code, floor, area } = req.body;
    if (!subscription || !subscription.endpoint) return res.status(400).json({ error: 'subscription required' });
    try {
        await pool.query(
            'INSERT INTO push_subscriptions (endpoint, p256dh, auth, hospital_code, floor, area) VALUES ($1, $2, $3, $4, $5, $6) ON CONFLICT (endpoint) DO UPDATE SET p256dh = EXCLUDED.p256dh, auth = EXCLUDED.auth, hospital_code = EXCLUDED.hospital_code, floor = EXCLUDED.floor, area = EXCLUDED.area',
            [subscription.endpoint, subscription.keys?.p256dh || '', subscription.keys?.auth || '', (hospital_code||'GLOBAL').trim().toUpperCase(), floor || null, area || null]
        );
        res.json({ success: true });
    } catch (err) { console.error('[PUSH SUBSCRIBE] Error:', err); res.status(500).json({ error: err.message }); }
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
    if (!pool) {
        console.error('[DR.PRONTO] Broadcast: DB NO CONFIGURADA (pool es null)');
        return res.status(500).json({ error: "DB desconectada. Configura PostgreSQL en Settings." });
    }
    const { alert, hospital_code } = req.body;
    const hCode = (hospital_code || 'GLOBAL').trim().toUpperCase();
    console.log(`[DR.PRONTO] Broadcast: recibido para ${hCode}`, alert ? `alert ${alert.id}` : 'null');
    try {
        // If alert is null -> clear alerts for this hospital. Otherwise insert a new pending alert.
        if (!alert) {
            await pool.query("UPDATE active_alerts SET status = 'RESOLVED' WHERE hospital_code = $1", [hCode]);
            console.log(`[DR.PRONTO] Broadcast: alerts resueltas para ${hCode}`);
        } else {
            console.log(`[DR.PRONTO] Intentando insertar: id=${alert.id}, floor=${alert.floor}, area=${alert.area}`);
            await pool.query(
                'INSERT INTO active_alerts (id, floor, area, message, timestamp, status, severity, hospital_code) VALUES ($1, $2, $3, $4, $5, $6, $7, $8)',
                [alert.id, alert.floor, alert.area, alert.message, alert.timestamp, 'PENDING', alert.severity, hCode]
            );
            console.log(`[DR.PRONTO] ✓ Alert guardada en BD: ${alert.id} ${alert.floor}/${alert.area}`);
            // Send web-push notifications to matching subscriptions
            try {
                const subsRes = await pool.query('SELECT endpoint, p256dh, auth FROM push_subscriptions WHERE hospital_code = $1 AND (floor IS NULL OR floor = $2) AND (area IS NULL OR area = $3)', [hCode, alert.floor, alert.area]);
                const subs = subsRes.rows || [];
                const payload = JSON.stringify({ title: 'CÓDIGO ROJO', area: alert.area, floor: alert.floor, body: alert.message, id: alert.id });
                for (const s of subs) {
                    const pushSub = { endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } };
                    webpush.sendNotification(pushSub, payload).catch(async (err) => {
                        console.error('[WEBPUSH] Error sending to', s.endpoint, err && err.statusCode);
                        if (err && err.statusCode === 410) {
                            try { await pool.query('DELETE FROM push_subscriptions WHERE endpoint = $1', [s.endpoint]); } catch(e){}
                        }
                    });
                }
            } catch(e) { console.error('[WEBPUSH] Broadcast send error:', e); }
        }
        res.json({ success: true });
    } catch (err) { 
        console.error('[DR.PRONTO] ERROR EN BROADCAST:', err.message, err.stack); 
        res.status(500).json({ error: err.message }); 
    }
});

// Acknowledge an alert from a terminal. When all active terminals for the alert's floor+area ack, mark alert RESOLVED
app.post('/api/alerts/ack', async (req, res) => {
    if (!pool) return res.status(500).json({ error: "DB desconectada" });
    const { alert_id, terminal_id } = req.body;
    if (!alert_id || !terminal_id) return res.status(400).json({ error: 'alert_id and terminal_id required' });
    try {
        const now = Date.now();
        await pool.query('INSERT INTO alert_acks (alert_id, terminal_id, ack_time) VALUES ($1, $2, $3) ON CONFLICT DO NOTHING', [alert_id, terminal_id, now]);
        console.log(`[DR.PRONTO] ACK received for ${alert_id} from ${terminal_id}`);

        const alertRes = await pool.query('SELECT * FROM active_alerts WHERE id = $1', [alert_id]);
        const alert = alertRes.rows[0];
        if (!alert) return res.status(404).json({ error: 'Alert not found' });

        const hCode = (alert.hospital_code || 'GLOBAL').trim().toUpperCase();
        const aFloor = alert.floor;
        const aArea = alert.area;

        // consider terminals recently seen (last 60s) as active
        const activeSince = Date.now() - 60000;
        const terms = await pool.query('SELECT id FROM terminals WHERE hospital_code = $1 AND floor = $2 AND area = $3 AND last_seen > $4', [hCode, aFloor, aArea, activeSince]);
        const terminalIds = terms.rows.map(r => r.id);

        if (terminalIds.length === 0) {
            // no active terminals: mark resolved to avoid reappearing
            await pool.query("UPDATE active_alerts SET status = 'RESOLVED' WHERE id = $1", [alert_id]);
            console.log(`[DR.PRONTO] No active terminals for alert ${alert_id} - resolved`);
            return res.json({ success: true, resolved: true, reason: 'no_active_terminals' });
        }

        const ackRes = await pool.query('SELECT COUNT(DISTINCT terminal_id) AS cnt FROM alert_acks WHERE alert_id = $1 AND terminal_id = ANY($2::text[])', [alert_id, terminalIds]);
        const ackCount = parseInt(ackRes.rows[0].cnt || 0);

        if (ackCount >= terminalIds.length) {
            await pool.query("UPDATE active_alerts SET status = 'RESOLVED' WHERE id = $1", [alert_id]);
            console.log(`[DR.PRONTO] Alert ${alert_id} resolved (acks ${ackCount}/${terminalIds.length})`);
            return res.json({ success: true, resolved: true, acked: ackCount, needed: terminalIds.length });
        }

        return res.json({ success: true, resolved: false, acked: ackCount, needed: terminalIds.length });
    } catch (err) { console.error('[DR.PRONTO] ACK error:', err); res.status(500).json({ error: err.message }); }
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
