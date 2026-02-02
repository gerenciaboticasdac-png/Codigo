
import React, { useState, useEffect, useRef } from 'react';
import { Role, MedicalAlert, DatabaseConfig, TerminalConfig } from './types';
import DispatcherDashboard from './components/DispatcherDashboard';
import DoctorAlertView from './components/DoctorAlertView';
import AlertOverlay from './components/AlertOverlay';
import SettingsView from './components/SettingsView';
import { syncTerminal, sendAlert, getAlert, fetchHospitalAssets, checkDatabaseHealth } from './services/dbService';

const getTerminalId = () => {
  let id = localStorage.getItem('dp-term-id');
  if (!id) {
    id = 'TID-' + Math.random().toString(36).substr(2, 9).toUpperCase();
    localStorage.setItem('dp-term-id', id);
  }
  return id;
};

const App: React.FC = () => {
  const [hospitalCode, setHospitalCode] = useState<string>(() => localStorage.getItem('dp-hosp-id')?.trim().toUpperCase() || '');
  const [role, setRole] = useState<Role | null>(() => localStorage.getItem('dp-role') as Role);
  const [activeAlert, setActiveAlert] = useState<MedicalAlert | null>(null);
  const [nodesCount, setNodesCount] = useState(1);
  const [showSettings, setShowSettings] = useState(false);
  const [suppressedAlertId, setSuppressedAlertId] = useState<string | null>(null);
  const [lastAckedAlert, setLastAckedAlert] = useState<string | null>(null);
  const [dbConnected, setDbConnected] = useState(false);
  const [alertError, setAlertError] = useState<string | null>(null);
  
  const [floors, setFloors] = useState<string[]>([]);
  const [areas, setAreas] = useState<string[]>([]);
  const [terminalName, setTerminalName] = useState(() => localStorage.getItem('dp-term-name') || 'EQUIPO-NUEVO');

  const [dbConfig, setDbConfig] = useState<DatabaseConfig>(() => {
    const s = localStorage.getItem('dp-db-config');
    return s ? JSON.parse(s) : { host: 'localhost', port: '5432', user: 'postgres', password: '', database: '', isConnected: false };
  });

  const [terminalConfig, setTerminalConfig] = useState<TerminalConfig | null>(() => {
    const s = localStorage.getItem('dp-term-config');
    return s ? JSON.parse(s) : null;
  });

  const isWritingRef = useRef(false);
  const consecutiveNullsRef = useRef(0);

  useEffect(() => {
    localStorage.setItem('dp-db-config', JSON.stringify(dbConfig));
    if (role) localStorage.setItem('dp-role', role);
    if (hospitalCode) localStorage.setItem('dp-hosp-id', hospitalCode.trim().toUpperCase());
    if (terminalConfig) localStorage.setItem('dp-term-config', JSON.stringify(terminalConfig));
    localStorage.setItem('dp-term-name', terminalName);
  }, [role, hospitalCode, dbConfig, terminalConfig, terminalName]);

  useEffect(() => {
    if (!hospitalCode || !role) return;

    const healthCheck = async () => {
      const health = await checkDatabaseHealth();
      setDbConnected(health.connected);
    };

    const timer = setInterval(healthCheck, 5000);
    healthCheck(); // Check immediately
    return () => clearInterval(timer);
  }, [hospitalCode, role]);

  // Mobile alert listener
  useEffect(() => {
    const handleEmergencyAlert = (event: CustomEvent) => {
      const alert = event.detail;
      console.log('Emergency alert received from mobile checker:', alert);
      setActiveAlert(alert);
    };

    window.addEventListener('emergencyAlert', handleEmergencyAlert as EventListener);

    return () => {
      window.removeEventListener('emergencyAlert', handleEmergencyAlert as EventListener);
    };
  }, []);

  useEffect(() => {
    if (hospitalCode && dbConfig.host) {
      fetchHospitalAssets().then(data => {
        setFloors(data.floors || []);
        setAreas(data.areas || []);
      });
    }
  }, [showSettings, dbConfig.host, hospitalCode]);

  useEffect(() => {
    if (!hospitalCode || !role) return;

    const syncLoop = async () => {
      if (isWritingRef.current) return;

      try {
        const hCode = hospitalCode.trim().toUpperCase();
        const count = await syncTerminal({
          id: getTerminalId(),
          name: terminalName,
          type: /Android|iPhone|iPad|iPod/i.test(navigator.userAgent) ? 'MOBILE' : 'PC',
          floor: terminalConfig?.floor || null,
          area: terminalConfig?.area || null,
          hospital_code: hCode
        });
        setNodesCount(count);
        
        const remote = await getAlert(hCode);
        
        if (remote && remote.id) {
          consecutiveNullsRef.current = 0;
          if (remote.id !== suppressedAlertId) {
            if (!activeAlert || activeAlert.id !== remote.id) {
              setActiveAlert(remote);
            }
          }
        } else if (remote === null) {
          // Do not auto-clear alerts on the DISPATCHER side; dispatcher should manually deactivate
          if (role === 'DISPATCHER') {
            consecutiveNullsRef.current = 0;
          } else {
            consecutiveNullsRef.current++;
            if (consecutiveNullsRef.current >= 50) {
              if (activeAlert) {
                setActiveAlert(null);
                setSuppressedAlertId(null);
              }
            }
          }
        }
      } catch (err) {}
    };

    const timer = setInterval(syncLoop, 600);
    return () => clearInterval(timer);
  }, [hospitalCode, role, activeAlert, suppressedAlertId, terminalConfig, terminalName]);

  // When an alert becomes active on a DOCTOR terminal and matches its floor+area, send an acknowledgement once
  useEffect(() => {
    const tryAck = async () => {
      if (!activeAlert) return;
      if (role !== 'DOCTOR') return;
      if (!terminalConfig) return;

      const dFloor = (terminalConfig.floor || '').trim().toUpperCase();
      const dArea = (terminalConfig.area || '').trim().toUpperCase();
      const aFloor = (activeAlert.floor || '').trim().toUpperCase();
      const aArea = (activeAlert.area || '').trim().toUpperCase();

      if (dFloor === aFloor && dArea === aArea) {
        if (lastAckedAlert === activeAlert.id) return;
        try {
          const termId = getTerminalId();
          // call backend to acknowledge
          // import dynamically to avoid circular import issues
          const { acknowledgeAlert } = await import('./services/dbService');
          const res = await acknowledgeAlert(activeAlert.id, termId);
          if (res.success) setLastAckedAlert(activeAlert.id);
        } catch (e) {}
      }
    };
    tryAck();
  }, [activeAlert, role, terminalConfig, lastAckedAlert]);

  const triggerAlert = async (alert: MedicalAlert) => {
    isWritingRef.current = true;
    setSuppressedAlertId(null);
    setActiveAlert(alert);
    consecutiveNullsRef.current = 0;
    setAlertError(null);
    try {
      const result = await sendAlert(alert, hospitalCode.trim().toUpperCase());
      if (!result.success) {
        setAlertError('❌ Error: No se pudo guardar la alerta en la BD. Verifica la conexión a PostgreSQL.');
        console.error('[DR.PRONTO] sendAlert falló:', result);
      } else {
        console.log('[DR.PRONTO] ✓ Alerta guardada exitosamente en BD');
      }
    } catch (e) {
      setAlertError('❌ Error al emitir la alerta');
      console.error(e);
    } finally {
      setTimeout(() => { isWritingRef.current = false; }, 2500);
    }
  };

  const deactivateAlert = async () => {
    const currentId = activeAlert?.id;
    if (currentId) setSuppressedAlertId(currentId);
    setActiveAlert(null);
    consecutiveNullsRef.current = 0;
    try {
      await sendAlert(null, hospitalCode.trim().toUpperCase()); 
    } catch (e) {}
  };

  const shouldShowOverlay = () => {
    if (!activeAlert || activeAlert.id === suppressedAlertId) return false;
    if (role === 'DISPATCHER') return true;
    if (role === 'DOCTOR' && terminalConfig) {
      const dFloor = (terminalConfig.floor || '').trim().toUpperCase();
      const dArea = (terminalConfig.area || '').trim().toUpperCase();
      const aFloor = (activeAlert.floor || '').trim().toUpperCase();
      const aArea = (activeAlert.area || '').trim().toUpperCase();
      return dFloor === aFloor && dArea === aArea;
    }
    return false;
  };

  if (!hospitalCode) {
    return (
      <div className="h-full flex items-center justify-center p-4 bg-[#020617]">
        <div className="card-medical w-full max-w-sm p-6 text-center space-y-6">
          <div className="w-16 h-16 bg-sky-600 rounded-2xl flex items-center justify-center text-white text-2xl font-black italic mx-auto shadow-2xl">DP</div>
          <h1 className="text-xl font-black italic text-white tracking-tighter uppercase">DR.PRONTO DAC</h1>
          <div className="space-y-2">
            <label className="text-xs font-black text-sky-500 uppercase tracking-widest block">ID HOSPITAL</label>
            <input 
              type="text" 
              placeholder="CÓDIGO HOSPITAL" 
              className="w-full text-center uppercase"
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  const val = (e.target as HTMLInputElement).value;
                  if (val) setHospitalCode(val.trim().toUpperCase());
                }
              }}
            />
          </div>
        </div>
      </div>
    );
  }

  if (!role) {
    return (
      <div className="h-full flex items-center justify-center p-4 bg-[#020617]">
        <div className="card-medical w-full max-w-sm p-8 text-center space-y-8">
          <div className="w-14 h-14 bg-sky-600 rounded-xl flex items-center justify-center text-white text-xl font-black italic mx-auto shadow-lg">DP</div>
          <div className="grid gap-4">
            <button onClick={() => setRole('DISPATCHER')} className="w-full py-5 bg-sky-600 text-white font-black rounded-2xl uppercase tracking-widest text-xs active:scale-95 transition-all shadow-xl">ACCESO DESPACHADOR</button>
            <button onClick={() => setRole('DOCTOR')} className="w-full py-5 bg-slate-800 border border-slate-700 text-slate-300 font-black rounded-2xl uppercase tracking-widest text-xs active:scale-95 transition-all">ACCESO TERMINAL MÉDICA</button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="h-full flex flex-col bg-[#020617] text-slate-100 overflow-hidden">
      <header className="px-4 py-3 bg-slate-900/90 border-b border-slate-800 flex justify-between items-center z-50">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 bg-sky-600 rounded-lg flex items-center justify-center text-white font-black italic">DP</div>
          <div>
            <h2 className="text-base font-black italic tracking-tighter text-white">DR.PRONTO</h2>
            <p className="text-[8px] font-black text-sky-500 tracking-widest uppercase">DAC v2.5 STABLE</p>
          </div>
        </div>
        
        <div className="flex items-center gap-2">
          <div className="hidden sm:flex bg-slate-800 px-3 py-1.5 rounded-xl border border-slate-700 items-center gap-2">
             <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
             <span className="text-[9px] font-black uppercase text-slate-400 tracking-wider">{nodesCount} EQUIPOS EN RED</span>
          </div>
          <button onClick={() => setShowSettings(!showSettings)} className="p-2.5 bg-slate-800 border border-slate-700 rounded-xl text-slate-400 hover:text-sky-500 transition-all">
             <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" /></svg>
          </button>
          <button onClick={() => { setRole(null); setShowSettings(false); localStorage.removeItem('dp-role'); }} className="p-2.5 bg-slate-800 border border-slate-700 rounded-xl text-slate-400 hover:text-red-500">
            <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" /></svg>
          </button>
        </div>
      </header>

      <main className="flex-1 overflow-y-auto p-4 sm:p-6 hide-scrollbar">
        <div className="max-w-6xl mx-auto h-full">
          {showSettings ? (
            <SettingsView 
              floors={floors} setFloors={setFloors} 
              areas={areas} setAreas={setAreas} 
              dbConfig={dbConfig} setDbConfig={setDbConfig} 
              terminalName={terminalName} setTerminalName={setTerminalName}
              onClose={() => setShowSettings(false)} 
            />
          ) : role === 'DISPATCHER' ? (
            <DispatcherDashboard onTriggerAlert={triggerAlert} availableAreas={areas} availableFloors={floors} activeTerminalsCount={nodesCount} dbConnected={dbConnected} alertError={alertError} />
          ) : (
            <DoctorAlertView currentConfig={terminalConfig} onBindTerminal={setTerminalConfig} floors={floors} areas={areas} />
          )}
        </div>
      </main>

      {shouldShowOverlay() && (
        <AlertOverlay alert={activeAlert!} onDeactivate={deactivateAlert} />
      )}
    </div>
  );
};

export default App;
