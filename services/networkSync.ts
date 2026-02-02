
import { TerminalIdentity, MedicalAlert } from '../types';

const BUCKET_BASE = 'cr-hospital-solaris-v1';
const API_PREFIX = 'https://kvdb.io/6V8XvR9k9W7z8S8P8z8P8z/';

const getBaseUrl = (hospCode: string) => `${API_PREFIX}${BUCKET_BASE}-${hospCode.toLowerCase().trim()}`;

export async function syncTerminalPresence(hospCode: string, terminal: TerminalIdentity): Promise<void> {
  if (!hospCode) return;
  const url = getBaseUrl(hospCode);
  const key = `node_${terminal.id}`;
  try {
    await fetch(`${url}:${key}`, {
      method: 'POST',
      body: JSON.stringify({ ...terminal, lastSeen: Date.now() })
    });
  } catch (e) {}
}

export async function getActiveTerminalsCount(hospCode: string): Promise<number> {
  if (!hospCode) return 1;
  const url = getBaseUrl(hospCode);
  try {
    const res = await fetch(`${url}?prefix=node_`);
    if (!res.ok) return 1;
    const keys = await res.json();
    return Math.max(keys.length, 1);
  } catch (e) {
    return 1;
  }
}

export async function broadcastAlert(hospCode: string, alert: MedicalAlert | null): Promise<void> {
  if (!hospCode) return;
  const url = getBaseUrl(hospCode);
  const key = `global_emergency`;
  try {
    await fetch(`${url}:${key}`, {
      method: 'POST',
      body: alert ? JSON.stringify(alert) : 'null'
    });
  } catch (e) {
    console.error("Error broadcastAlert:", e);
  }
}

export async function fetchCurrentAlert(hospCode: string): Promise<MedicalAlert | null> {
  if (!hospCode) return null;
  const url = getBaseUrl(hospCode);
  const key = `global_emergency`;
  try {
    const res = await fetch(`${url}${key}`);
    if (!res.ok) return null;
    
    const text = await res.text();
    if (!text || text === 'null' || text === 'undefined') return null;
    
    const data = JSON.parse(text);
    if (data && data.id && data.status === 'PENDING') {
      return data;
    }
    return null;
  } catch (e) {
    return undefined as any; // Retornar undefined para indicar error de red
  }
}
