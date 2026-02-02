import fetch from 'node-fetch';
import notifier from 'node-notifier';
import fs from 'fs';
import { exec } from 'child_process';

const CONFIG_FILE = './notifier-config.json';
const DEFAULT_POLL = 2000;

if (!fs.existsSync(CONFIG_FILE)) {
  console.error('Create notifier-config.json in project root with { "terminal_id":"TID-XXXX", "hospital_code":"H001", "floor":"PLANTA1", "area":"EMERGENCIA", "api_url":"http://localhost:3020", "pollInterval":2000 }');
  process.exit(1);
}

const cfg = JSON.parse(fs.readFileSync(CONFIG_FILE));
const terminalId = cfg.terminal_id || 'TID-NOTIF';
const hospital = (cfg.hospital_code || 'GLOBAL').trim().toUpperCase();
const floor = (cfg.floor || '').trim().toUpperCase();
const area = (cfg.area || '').trim().toUpperCase();
const api = cfg.api_url || 'http://localhost:3020';
const poll = cfg.pollInterval || DEFAULT_POLL;

let lastAlertId = null;

async function pollLoop() {
  console.log('Polling for alerts...');
  try {
    const res = await fetch(`${api}/api/alerts/current?hospital_code=${encodeURIComponent(hospital)}`);
    if (!res.ok) return;
    const data = await res.json();
    if (data && data.id && data.status === 'PENDING') {
      if (data.id !== lastAlertId) {
        const aFloor = (data.floor||'').trim().toUpperCase();
        const aArea = (data.area||'').trim().toUpperCase();
        if ((!floor || aFloor === floor) && (!area || aArea === area)) {
          lastAlertId = data.id;
          console.log('Alert detected, showing notification and opening browser');
          notifier.notify({ title: `CÓDIGO ROJO - ${data.floor}`, message: data.message || 'EMERGENCIA', sound: true, wait: true });
          // Maximize existing DR-PRONTO window if minimized
          exec('powershell -File maximize.ps1', { cwd: __dirname }, (err) => {
            if (err) console.error('Error maximizing DR-PRONTO window:', err);
            else console.log('Maximize script executed');
          });
          
          // Open browser maximized to show full-screen alert
          exec('powershell -Command "Start-Process \'http://localhost:3012/\' -WindowStyle Maximized"', (err) => {
            if (err) console.error('Error opening browser:', err);
            else console.log('Browser opened maximized');
          });
          // Acknowledge to backend
          try {
            await fetch(`${api}/api/alerts/ack`, { method: 'POST', headers: { 'Content-Type':'application/json' }, body: JSON.stringify({ alert_id: data.id, terminal_id: terminalId }) });
          } catch (e) {}
        }
      }
    }
  } catch (e) {
    // ignore, maybe backend down
  }
}

console.log('Notifier started for', hospital, floor, area);
setInterval(pollLoop, poll);
pollLoop();
