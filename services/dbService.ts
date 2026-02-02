
import { DatabaseConfig, MedicalAlert } from '../types';

const getApiUrl = () => {
  const storedUrl = localStorage.getItem('dp-api-url');
  if (storedUrl && storedUrl.trim() !== '') {
    return storedUrl.trim().replace(/\/$/, '');
  }
  
  const hostname = window.location.hostname;
  // Puerto 3020 fijo para el Backend DR.PRONTO
  if (hostname === 'localhost' || hostname === '127.0.0.1' || hostname === '') {
    return 'http://localhost:3020';
  }
  
  // En producción (celular), se asume que el backend está en el puerto 3020 de la misma IP
  return `http://${hostname}:3020`;
};

export async function testPostgresConnection(config: DatabaseConfig): Promise<boolean> {
  try {
    const res = await fetch(`${getApiUrl()}/api/config`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(config)
    });
    const data = await res.json();
    return data.success;
  } catch (e) { return false; }
}

export async function initializeDatabaseTables(): Promise<string> {
  try {
    const res = await fetch(`${getApiUrl()}/api/init-db`, { method: 'POST' });
    const data = await res.json();
    return data.message || "Error al inicializar.";
  } catch (e) { return "Error de conexión con el servidor."; }
}

export async function fetchHospitalAssets(): Promise<{ floors: string[], areas: string[] }> {
  try {
    const res = await fetch(`${getApiUrl()}/api/assets`);
    if (!res.ok) return { floors: [], areas: [] };
    return await res.json();
  } catch (e) { return { floors: [], areas: [] }; }
}

export async function addAsset(type: 'floors' | 'areas', name: string) {
  try {
    await fetch(`${getApiUrl()}/api/assets/${type}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: name.trim().toUpperCase() })
    });
  } catch (e) {}
}

export async function deleteAsset(type: 'floors' | 'areas', name: string) {
  try {
    await fetch(`${getApiUrl()}/api/assets/${type}/${encodeURIComponent(name)}`, { method: 'DELETE' });
  } catch (e) {}
}

export async function syncTerminal(terminal: any): Promise<number> {
  try {
    const res = await fetch(`${getApiUrl()}/api/sync-terminal`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(terminal)
    });
    const data = await res.json();
    return data.count || 1;
  } catch (e) { return 1; }
}

export async function sendAlert(alert: MedicalAlert | null, hospital_code: string): Promise<{ success: boolean; data?: any }> {
  try {
    const res = await fetch(`${getApiUrl()}/api/alerts/broadcast`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ alert, hospital_code })
    });
    if (!res.ok) return { success: false };
    const data = await res.json();
    return { success: true, data };
  } catch (e) { return { success: false }; }
}

export async function acknowledgeAlert(alert_id: string, terminal_id: string): Promise<{ success: boolean; resolved?: boolean }> {
  try {
    const res = await fetch(`${getApiUrl()}/api/alerts/ack`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ alert_id, terminal_id })
    });
    if (!res.ok) return { success: false };
    const data = await res.json();
    return { success: true, resolved: data.resolved };
  } catch (e) { return { success: false }; }
}

export async function checkDatabaseHealth(): Promise<{ connected: boolean; message: string }> {
  try {
    const res = await fetch(`${getApiUrl()}/api/health`);
    if (!res.ok) return { connected: false, message: 'Error al verificar BD' };
    const data = await res.json();
    return data;
  } catch (e) { return { connected: false, message: 'No se puede contactar al servidor' }; }
}

export async function registerPushSubscription(subscription: any, hospital_code: string, floor?: string, area?: string): Promise<{ success: boolean }> {
  try {
    const res = await fetch(`${getApiUrl()}/api/push/subscribe`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ subscription, hospital_code, floor, area })
    });
    if (!res.ok) return { success: false };
    return { success: true };
  } catch (e) { return { success: false }; }
}

export async function getVapidPublicKey(): Promise<string | null> {
  try {
    const res = await fetch(`${getApiUrl()}/api/vapid`);
    if (!res.ok) return null;
    const data = await res.json();
    return data.publicKey || null;
  } catch (e) { return null; }
}

export async function getAlert(hospital_code: string): Promise<MedicalAlert | null | undefined> {
  try {
    const res = await fetch(`${getApiUrl()}/api/alerts/current?hospital_code=${hospital_code}`);
    if (!res.ok) return undefined;
    return await res.json();
  } catch (e) { return undefined; }
}
