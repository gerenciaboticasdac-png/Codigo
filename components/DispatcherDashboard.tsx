
import React, { useState } from 'react';
import { MedicalAlert, AlertStatus } from '../types';

interface Props {
  onTriggerAlert: (alert: MedicalAlert) => void;
  availableAreas: string[];
  availableFloors: string[];
  activeTerminalsCount: number;
  dbConnected?: boolean;
  alertError?: string | null;
}

const DispatcherDashboard: React.FC<Props> = ({ onTriggerAlert, availableAreas, availableFloors, activeTerminalsCount, dbConnected, alertError }) => {
  const [selectedFloor, setSelectedFloor] = useState<string>('');
  const [selectedArea, setSelectedArea] = useState<string>('');
  const [customMessage, setCustomMessage] = useState<string>('');
  const [isSending, setIsSending] = useState(false);

  const handleSendAlert = async () => {
    if (!selectedFloor || !selectedArea) return;
    setIsSending(true);
    onTriggerAlert({
      id: 'AL-' + Date.now(),
      floor: selectedFloor,
      area: selectedArea,
      message: customMessage || 'ATENCIÓN INMEDIATA - CÓDIGO ROJO DAC',
      timestamp: Date.now(),
      status: AlertStatus.PENDING,
      severity: 'CRITICAL'
    });
    setCustomMessage('');
    setIsSending(false);
  };

  return (
    <div className="flex flex-col h-full animate-in fade-in pb-10 overflow-hidden">
      <div className="flex justify-between items-center mb-4">
        <div>
          <h3 className="text-xl font-black italic text-white tracking-tighter">Comando Central</h3>
          <p className="text-[10px] font-black text-sky-500 uppercase tracking-widest italic">Hospital Code Active</p>
        </div>
        <div className="flex gap-3 items-center">
          <div className={`px-4 py-2 rounded-xl text-white text-[10px] font-black flex items-center gap-2 border ${dbConnected ? 'bg-green-900/40 border-green-600' : 'bg-red-900/40 border-red-600'}`}>
            <span className={`w-2 h-2 rounded-full ${dbConnected ? 'bg-green-500' : 'bg-red-500'} animate-pulse`}></span>
            {dbConnected ? 'BD CONECTADA' : 'BD DESCONECTADA'}
          </div>
          <div className="bg-slate-800 border border-slate-700 px-4 py-2 rounded-xl text-white text-[10px] font-black flex items-center gap-2">
            <span className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></span>
            {activeTerminalsCount} EQUIPOS EN RED
          </div>
        </div>
      </div>

      {alertError && (
        <div className="bg-red-900/40 border border-red-600 rounded-xl p-4 mb-4">
          <p className="text-red-300 text-sm font-black uppercase">{alertError}</p>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
        {/* Pisos */}
        <div className="card-medical p-4">
          <label className="text-xs md:text-sm font-black text-sky-500 uppercase tracking-widest mb-3 block italic">NIVEL / PISO DE ORIGEN</label>
          <div className="grid grid-cols-3 gap-2">
            {availableFloors.map(f => (
              <button 
                key={f} 
                onClick={() => setSelectedFloor(f)} 
                className={`py-3 px-1 rounded-xl text-center border transition-all text-[10px] font-black uppercase ${selectedFloor === f ? 'bg-sky-600 border-sky-400 text-white shadow-lg' : 'bg-slate-900 border-slate-700 text-slate-500 hover:border-slate-500'}`}
              >
                {f}
              </button>
            ))}
          </div>
        </div>

        {/* Áreas */}
        <div className="card-medical p-4">
          <label className="text-xs md:text-sm font-black text-sky-500 uppercase tracking-widest mb-3 block italic">ÁREA CLÍNICA ESPECÍFICA</label>
          <div className="grid grid-cols-2 gap-2">
            {availableAreas.map(a => (
              <button 
                key={a} 
                onClick={() => setSelectedArea(a)} 
                className={`py-3 px-2 rounded-xl text-left border transition-all text-[10px] font-black uppercase truncate ${selectedArea === a ? 'bg-sky-600 border-sky-400 text-white shadow-lg' : 'bg-slate-900 border-slate-700 text-slate-500 hover:border-slate-500'}`}
              >
                {a}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="card-medical p-4 flex-1 flex flex-col min-h-0">
        <label className="text-xs md:text-sm font-black text-sky-500 uppercase tracking-widest mb-3 block italic">MENSAJE PERSONALIZADO</label>
        <textarea 
          placeholder="RCP EN CURSO, TRAUMA, ETC..."
          className="flex-1 w-full bg-slate-900 border border-slate-700 rounded-xl p-4 text-white font-bold outline-none h-20 uppercase text-sm resize-none"
          value={customMessage}
          onChange={(e) => setCustomMessage(e.target.value)}
        />
      </div>

      <div className="mt-4">
        <button
          disabled={!selectedArea || !selectedFloor || isSending}
          onClick={handleSendAlert}
          className={`w-full py-6 rounded-2xl font-black text-lg uppercase shadow-xl transition-all border-b-4 active:translate-y-1 active:border-b-0 italic flex items-center justify-center gap-4 ${
            !selectedArea || !selectedFloor || isSending
              ? 'bg-slate-800 text-slate-700 border-slate-900 cursor-not-allowed'
              : 'bg-red-600 text-white border-red-800 hover:bg-red-500'
          }`}
        >
          {isSending ? (
            <div className="w-6 h-6 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
          ) : (
            <>
               EMITIR CÓDIGO ROJO
               <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M11.3 1.047a1 1 0 01.894.553l7 14c.447.894-.2 1.947-1.194 1.947H2a1 1 0 01-.894-1.553l7-14a1 1 0 011.194-.394l.894.553zM10 13a1 1 0 100-2 1 1 0 000 2zm-1-7a1 1 0 112 0v4a1 1 0 11-2 0V6z" clipRule="evenodd" /></svg>
            </>
          )}
        </button>
      </div>
    </div>
  );
};

export default DispatcherDashboard;