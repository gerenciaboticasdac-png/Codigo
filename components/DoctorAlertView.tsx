
import React, { useState, useEffect } from 'react';
import { TerminalConfig } from '../types';

interface Props {
  currentConfig: TerminalConfig | null;
  onBindTerminal: (config: TerminalConfig | null) => void;
  floors: string[];
  areas: string[];
}

const DoctorAlertView: React.FC<Props> = ({ currentConfig, onBindTerminal, floors, areas }) => {
  const [selectedFloor, setSelectedFloor] = useState<string>(currentConfig?.floor || '');
  const [selectedArea, setSelectedArea] = useState<string>(currentConfig?.area || '');

  // Sincronizar estado local si cambia el prop externo
  useEffect(() => {
    if (currentConfig) {
      setSelectedFloor(currentConfig.floor);
      setSelectedArea(currentConfig.area);
    }
  }, [currentConfig]);

  if (!currentConfig) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] animate-in zoom-in duration-500 p-4">
        <div className="card-medical w-full max-w-md p-10 space-y-10 border-2 border-slate-800 shadow-2xl">
          <div className="text-center space-y-3">
            <h2 className="text-3xl font-black italic text-white uppercase tracking-tighter">Vincular Equipo</h2>
            <p className="text-slate-500 text-sm font-bold uppercase tracking-widest">Asigne esta terminal a una zona</p>
          </div>
          
          <div className="space-y-6">
            <div className="space-y-2">
              <label className="text-[10px] font-black text-sky-500 uppercase tracking-[0.3em] ml-2">PISO / NIVEL</label>
              <select 
                className="w-full p-5 rounded-2xl font-black text-base outline-none cursor-pointer bg-slate-900 border border-slate-800" 
                value={selectedFloor} 
                onChange={e => setSelectedFloor(e.target.value)}
              >
                <option value="">-- SELECCIONAR PISO --</option>
                {floors.map(f => <option key={f} value={f}>{f}</option>)}
              </select>
            </div>
            <div className="space-y-2">
              <label className="text-[10px] font-black text-sky-500 uppercase tracking-[0.3em] ml-2">ÁREA DE RESPUESTA</label>
              <select 
                className="w-full p-5 rounded-2xl font-black text-base outline-none cursor-pointer bg-slate-900 border border-slate-800" 
                value={selectedArea} 
                onChange={e => setSelectedArea(e.target.value)}
              >
                <option value="">-- SELECCIONAR ÁREA --</option>
                {areas.map(a => <option key={a} value={a}>{a}</option>)}
              </select>
            </div>

            <button 
              disabled={!selectedFloor || !selectedArea}
              onClick={() => onBindTerminal({ floor: selectedFloor, area: selectedArea })}
              className={`w-full py-6 rounded-2xl font-black uppercase text-sm tracking-[0.2em] shadow-2xl transition-all border-b-4 active:border-b-0 active:translate-y-1 ${!selectedFloor || !selectedArea ? 'bg-slate-800 text-slate-700 border-slate-900' : 'bg-sky-600 text-white border-sky-800 hover:bg-sky-500'}`}
            >
              ACTIVAR MONITOREO DAC
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col items-center justify-center min-h-[60vh] animate-in fade-in p-4">
      <div className="card-medical w-full max-w-lg p-12 text-center space-y-12 relative overflow-hidden shadow-[0_20px_60px_-15px_rgba(14,165,233,0.3)]">
        <div className="absolute top-0 left-0 w-full h-2 bg-sky-500 shadow-[0_0_20px_#0ea5e9]"></div>
        
        <div className="w-24 h-24 bg-sky-500/10 rounded-[2.5rem] flex items-center justify-center mx-auto border-2 border-sky-500/20 shadow-inner">
          <svg xmlns="http://www.w3.org/2000/svg" className="h-12 w-12 text-sky-500 animate-pulse" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" /></svg>
        </div>
        
        <div className="space-y-4">
          <h2 className="text-4xl font-black italic uppercase text-white tracking-tighter">Guardia Activa</h2>
          <div className="inline-flex items-center gap-3 bg-green-500/10 px-6 py-2 rounded-full border border-green-500/20">
             <div className="w-2.5 h-2.5 bg-green-500 rounded-full animate-ping"></div>
             <p className="text-green-500 text-[10px] font-black uppercase tracking-[0.4em] italic">Vigilancia Crítica</p>
          </div>
        </div>
        
        <div className="grid grid-cols-2 gap-6">
            <div className="bg-slate-900 border-2 border-slate-800 p-6 rounded-3xl">
              <span className="text-[9px] text-slate-500 font-black uppercase block mb-2 tracking-widest">PISO ASIGNADO</span>
              <p className="text-2xl font-black uppercase italic text-white tracking-tight">{currentConfig.floor}</p>
            </div>
            <div className="bg-slate-900 border-2 border-slate-800 p-6 rounded-3xl">
              <span className="text-[9px] text-slate-500 font-black uppercase block mb-2 tracking-widest">ÁREA DE RESPUESTA</span>
              <p className="text-2xl font-black uppercase italic text-white tracking-tight">{currentConfig.area}</p>
            </div>
        </div>
        
        <button 
          onClick={() => onBindTerminal(null)} 
          className="text-xs font-black text-slate-600 uppercase underline tracking-[0.2em] hover:text-sky-500 transition-colors py-4"
        >
          DESVINCULAR TERMINAL DAC
        </button>
      </div>
    </div>
  );
};

export default DoctorAlertView;
