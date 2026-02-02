
import React, { useState, useEffect } from 'react';
import { DatabaseConfig } from '../types';
import { testPostgresConnection, initializeDatabaseTables, addAsset, deleteAsset, registerPushSubscription, getVapidPublicKey } from '../services/dbService';

interface Props {
  floors: string[];
  setFloors: React.Dispatch<React.SetStateAction<string[]>>;
  areas: string[];
  setAreas: React.Dispatch<React.SetStateAction<string[]>>;
  dbConfig: DatabaseConfig;
  setDbConfig: React.Dispatch<React.SetStateAction<DatabaseConfig>>;
  terminalName: string;
  setTerminalName: (val: string) => void;
  onClose: () => void;
}

const SectionTitle: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <h4 className="font-black text-sky-500 uppercase text-xs md:text-sm tracking-widest mb-4 italic">{children}</h4>
);

const SettingsView: React.FC<Props> = ({ floors, setFloors, areas, setAreas, dbConfig, setDbConfig, terminalName, setTerminalName, onClose }) => {
  const [newFloor, setNewFloor] = useState('');
  const [newArea, setNewArea] = useState('');
  const [localTermName, setLocalTermName] = useState(terminalName);
  const [apiUrl, setApiUrl] = useState(() => localStorage.getItem('dp-api-url') || 'http://localhost:3009');
  const [localDbConfig, setLocalDbConfig] = useState<DatabaseConfig>(dbConfig);

  const handleApplyTermName = () => {
    setTerminalName(localTermName);
    localStorage.setItem('dp-term-name', localTermName);
  };

  const handleApplyApiUrl = () => {
    localStorage.setItem('dp-api-url', apiUrl);
  };

  const handleApplyDbConfig = () => {
    setDbConfig(localDbConfig);
  };

  const urlBase64ToUint8Array = (base64String: string) => {
    const padding = '='.repeat((4 - base64String.length % 4) % 4);
    const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
    const rawData = window.atob(base64);
    const outputArray = new Uint8Array(rawData.length);
    for (let i = 0; i < rawData.length; ++i) {
      outputArray[i] = rawData.charCodeAt(i);
    }
    return outputArray;
  };

  const handleEnablePush = async () => {
    try {
      if (!('serviceWorker' in navigator)) return alert('Service Worker no soportado');
      const permission = await Notification.requestPermission();
      if (permission !== 'granted') return alert('Permiso de notificaciones denegado');

      const reg = await navigator.serviceWorker.register('/sw.js');
      const publicKey = await getVapidPublicKey();
      if (!publicKey) return alert('No se pudo obtener VAPID key del servidor');

      const sub = await reg.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: urlBase64ToUint8Array(publicKey)
      });

      const hospital_code = localStorage.getItem('dp-hosp-id') || 'GLOBAL';
      const termCfg = localStorage.getItem('dp-term-config');
      let tcfg = null;
      try { tcfg = termCfg ? JSON.parse(termCfg) : null; } catch(e) { tcfg = null; }

      const res = await registerPushSubscription(sub, hospital_code, tcfg?.floor, tcfg?.area);
      if (res.success) alert('Suscripción push registrada correctamente');
      else alert('Error al registrar suscripción push');
    } catch (err) {
      console.error(err);
      alert('Error al activar notificaciones');
    }
  };

  const downloadNotifierConfig = () => {
    const cfg = {
      terminal_id: localStorage.getItem('dp-term-id') || 'TID-NOTIF-01',
      hospital_code: localStorage.getItem('dp-hosp-id') || 'GLOBAL',
      floor: '',
      area: '',
      api_url: apiUrl || 'http://localhost:3020',
      pollInterval: 2000
    };
    const blob = new Blob([JSON.stringify(cfg, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'notifier-config.json';
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  const downloadInstallScript = () => {
    const workdir = window.location.pathname.replace(/\//g, '\\\\');
    const script = `# Ejecutar como Administrador en PowerShell\n# Este script descarga NSSM y crea un servicio que ejecuta notifier.js\n\n$ErrorActionPreference = 'Stop'\n$base = (Split-Path -Parent $MyInvocation.MyCommand.Definition)\n$dest = \"C:\\\\nssm\\\\n\"\nif (!(Test-Path $dest)) { New-Item -ItemType Directory -Path $dest -Force | Out-Null }\n$zip = "$env:TEMP\\nssm.zip"\nInvoke-WebRequest -Uri https://nssm.cc/release/nssm-2.24.zip -OutFile $zip\nAdd-Type -AssemblyName System.IO.Compression.FileSystem\n[IO.Compression.ZipFile]::ExtractToDirectory($zip, $env:TEMP)\n$found = Get-ChildItem -Path $env:TEMP -Filter nssm.exe -Recurse -ErrorAction SilentlyContinue | Select-Object -First 1\nif ($found) { Copy-Item $found.FullName -Destination "$dest\\nssm.exe" -Force }
\n$node = 'C:\\Program Files\\nodejs\\node.exe'\n$workdir = '${workdir}'\n$notifier = Join-Path $workdir 'notifier.js'\n& "$dest\\nssm.exe" install drpronto-notifier "$node" "$notifier"\n& "$dest\\nssm.exe" set drpronto-notifier AppDirectory "$workdir"\n& "$dest\\nssm.exe" start drpronto-notifier\nWrite-Host 'Servicio drpronto-notifier instalado y arrancado.'\n`;
    const blob = new Blob([script], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'install-notifier.ps1';
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  const onAddFloor = async () => { 
    if (newFloor) { 
      await addAsset('floors', newFloor); 
      setFloors(prev => [...prev, newFloor].sort()); 
      setNewFloor(''); 
    } 
  };
  
  const onAddArea = async () => { 
    if (newArea) { 
      await addAsset('areas', newArea); 
      setAreas(prev => [...prev, newArea].sort()); 
      setNewArea(''); 
    } 
  };

  const onDeleteFloor = async (name: string) => {
    await deleteAsset('floors', name);
    setFloors(prev => prev.filter(f => f !== name));
  };

  const onDeleteArea = async (name: string) => {
    await deleteAsset('areas', name);
    setAreas(prev => prev.filter(a => a !== name));
  };

  return (
    <div className="flex flex-col h-full animate-in fade-in pb-10 overflow-hidden">
      <div className="flex justify-between items-center mb-6">
        <h3 className="text-xl font-black italic text-white tracking-tighter">AJUSTES DAC</h3>
        <button onClick={onClose} className="p-2 bg-slate-800 border border-slate-700 rounded-xl text-slate-400">
           <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M6 18L18 6M6 6l12 12" /></svg>
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 overflow-y-auto hide-scrollbar flex-1 pr-2">
        <div className="card-medical p-6 space-y-4">
           <SectionTitle>EQUIPO Y SERVIDOR</SectionTitle>
           <div className="space-y-4">
             <div className="space-y-1">
               <label className="text-[11px] font-black text-slate-500 uppercase ml-1">NOMBRE DE ESTA MÁQUINA</label>
               <input type="text" value={localTermName} onChange={(e) => setLocalTermName(e.target.value)} onBlur={handleApplyTermName} className="w-full uppercase" />
             </div>
             <div className="space-y-1">
               <label className="text-[11px] font-black text-sky-500 uppercase ml-1">URL DEL SERVIDOR DAC (API)</label>
               <input type="text" value={apiUrl} placeholder="http://192.168.1.50:3009" onChange={(e) => setApiUrl(e.target.value)} onBlur={handleApplyApiUrl} className="w-full" />
               <p className="text-[8px] text-slate-500 uppercase font-bold mt-1">REQUERIDO PARA CONECTAR EL CELULAR AL PC SERVIDOR</p>
             </div>
             <hr className="border-slate-800" />
             <div className="grid grid-cols-2 gap-2">
               <div className="space-y-1">
                 <label className="text-[11px] font-black text-slate-500 uppercase ml-1">DB HOST</label>
                 <input type="text" value={localDbConfig.host} onChange={(e) => setLocalDbConfig({...localDbConfig, host: e.target.value})} onBlur={handleApplyDbConfig} className="w-full" />
               </div>
               <div className="space-y-1">
                 <label className="text-[11px] font-black text-slate-500 uppercase ml-1">DB PUERTO</label>
                 <input type="text" value={localDbConfig.port} onChange={(e) => setLocalDbConfig({...localDbConfig, port: e.target.value})} onBlur={handleApplyDbConfig} className="w-full" />
               </div>
             </div>
             <div className="grid grid-cols-2 gap-2">
               <div className="space-y-1">
                 <label className="text-[11px] font-black text-slate-500 uppercase ml-1">DB USUARIO</label>
                 <input type="text" value={localDbConfig.user} onChange={(e) => setLocalDbConfig({...localDbConfig, user: e.target.value})} onBlur={handleApplyDbConfig} className="w-full" />
               </div>
               <div className="space-y-1">
                 <label className="text-[11px] font-black text-slate-500 uppercase ml-1">DB CONTRASEÑA</label>
                 <input type="password" value={localDbConfig.password || ''} onChange={(e) => setLocalDbConfig({...localDbConfig, password: e.target.value})} onBlur={handleApplyDbConfig} className="w-full" />
               </div>
             </div>
             <div className="space-y-1">
               <label className="text-[11px] font-black text-slate-500 uppercase ml-1">DB NOMBRE (DATABASE)</label>
               <input type="text" value={localDbConfig.database || ''} onChange={(e) => setLocalDbConfig({...localDbConfig, database: e.target.value})} onBlur={handleApplyDbConfig} className="w-full" placeholder="ej: codigo" />
             </div>
             <div className="space-y-2 pt-2">
                <button onClick={async () => { const ok = await testPostgresConnection(localDbConfig); alert(ok ? 'CONEXIÓN DAC EXITOSA' : 'ERROR DE RED O API URL INCORRECTA'); }} className="w-full py-4 bg-sky-600 text-white rounded-xl font-black uppercase text-[10px] shadow-lg">VINCULAR POSTGRES</button>
                <button onClick={async () => alert(await initializeDatabaseTables())} className="w-full py-3 bg-slate-800 border border-slate-700 text-slate-400 rounded-xl text-[9px] uppercase font-black tracking-widest hover:text-white transition-colors">INICIALIZAR / REPARAR TABLAS DAC</button>
             </div>
            <div className="mt-4">
              <button onClick={handleEnablePush} className="w-full py-3 bg-emerald-600 text-white rounded-xl font-black uppercase text-[10px] shadow-lg">ACTIVAR NOTIFICACIONES PUSH</button>
            </div>
            <div className="mt-4 grid grid-cols-2 gap-2">
              <button onClick={downloadNotifierConfig} className="w-full py-2 bg-sky-600 text-white rounded-xl font-black uppercase text-[10px] shadow-lg">DESCARGAR notifier-config</button>
              <button onClick={downloadInstallScript} className="w-full py-2 bg-slate-800 text-white rounded-xl font-black uppercase text-[10px] shadow-lg">DESCARGAR script instalación</button>
            </div>
           </div>
        </div>

        <div className="card-medical p-6 space-y-6">
           <SectionTitle>CATÁLOGOS HOSPITALARIOS</SectionTitle>
           <div className="space-y-4">
             <div className="space-y-2">
               <div className="flex gap-2">
                 <input type="text" placeholder="AÑADIR PISO..." className="flex-1 uppercase" value={newFloor} onChange={e => setNewFloor(e.target.value.toUpperCase())} />
                 <button onClick={onAddFloor} className="px-4 bg-slate-800 text-white rounded-xl font-black text-xl">+</button>
               </div>
               <div className="flex flex-wrap gap-2 max-h-32 overflow-y-auto">
                 {floors.map(f => (
                   <div key={f} className="bg-slate-800 border border-slate-700 px-3 py-2 rounded-lg text-[9px] font-black text-slate-300 uppercase flex items-center gap-2">
                     {f} <button onClick={() => onDeleteFloor(f)} className="text-red-500">✕</button>
                   </div>
                 ))}
               </div>
             </div>
             <div className="space-y-2">
               <div className="flex gap-2">
                 <input type="text" placeholder="AÑADIR ÁREA..." className="flex-1 uppercase" value={newArea} onChange={e => setNewArea(e.target.value.toUpperCase())} />
                 <button onClick={onAddArea} className="px-4 bg-slate-800 text-white rounded-xl font-black text-xl">+</button>
               </div>
               <div className="flex flex-wrap gap-2 max-h-32 overflow-y-auto">
                 {areas.map(a => (
                   <div key={a} className="bg-sky-900/40 border border-sky-800 px-3 py-2 rounded-lg text-[9px] font-black text-sky-400 uppercase flex items-center gap-2">
                     {a} <button onClick={() => onDeleteArea(a)} className="text-red-500">✕</button>
                   </div>
                 ))}
               </div>
             </div>
           </div>
        </div>
      </div>
    </div>
  );
};

export default SettingsView;
