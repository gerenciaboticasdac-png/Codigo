
import React, { useEffect, useState, useRef } from 'react';
import { MedicalAlert } from '../types';

interface Props {
  alert: MedicalAlert;
  onDeactivate: () => void;
}

const AlertOverlay: React.FC<Props> = ({ alert, onDeactivate }) => {
  const audioContextRef = useRef<AudioContext | null>(null);
  const isDeactivatedRef = useRef(false);

  const playAlarm = () => {
    if (isDeactivatedRef.current) return;
    try {
      if (!audioContextRef.current || audioContextRef.current.state === 'closed') {
        audioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 44100 });
      }
      const ctx = audioContextRef.current;
      if (ctx.state === 'suspended') ctx.resume();

      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = 'sawtooth';
      const now = ctx.currentTime;
      // Sirena de emergencia potente
      osc.frequency.setValueAtTime(600, now);
      osc.frequency.exponentialRampToValueAtTime(1200, now + 0.4);
      osc.frequency.exponentialRampToValueAtTime(600, now + 0.8);
      
      gain.gain.setValueAtTime(0, now);
      gain.gain.linearRampToValueAtTime(0.9, now + 0.1);
      gain.gain.linearRampToValueAtTime(0, now + 0.8);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(now + 0.8);
    } catch (e) {
      console.warn("Audio Context Error:", e);
    }
  };

  useEffect(() => {
    // Ensure AudioContext can be resumed on user gesture if blocked by autoplay policies
    const resumeOnInteraction = () => {
      try {
        if (audioContextRef.current && audioContextRef.current.state === 'suspended') {
          audioContextRef.current.resume().catch(() => {});
        }
      } catch (e) {}
    };
    document.addEventListener('touchstart', resumeOnInteraction, { once: true });
    document.addEventListener('click', resumeOnInteraction, { once: true });

    // Bucle de sirena ininterrumpido cada 0.9 segundos
    const s = setInterval(() => {
      playAlarm();
      if ('vibrate' in navigator) navigator.vibrate([600, 200, 600, 200, 600]);
    }, 900);

    playAlarm(); // Primera sirena instantánea

    return () => { 
      isDeactivatedRef.current = true;
      clearInterval(s); 
      document.removeEventListener('touchstart', resumeOnInteraction as EventListener);
      document.removeEventListener('click', resumeOnInteraction as EventListener);
      if (audioContextRef.current) audioContextRef.current.close().catch(() => {});
    };
  }, [alert.id]);

  const handleClose = () => {
    isDeactivatedRef.current = true;
    onDeactivate();
  };

  return (
    <div className="fixed inset-0 z-[99999] bg-[#b91c1c] flex flex-col items-center justify-between p-3 md:p-6 overflow-y-auto animate-in fade-in duration-300">
      <div className="absolute inset-0 bg-red-900/60 animate-pulse pointer-events-none shadow-inner"></div>
      
      <div className="relative z-10 w-full text-center space-y-4 md:space-y-8 pt-4 md:pt-12">
        <div className="w-20 h-20 md:w-40 md:h-40 bg-white rounded-full flex items-center justify-center mx-auto shadow-[0_0_100px_rgba(255,255,255,0.7)] animate-bounce border-[8px] md:border-[12px] border-red-500">
           <svg xmlns="http://www.w3.org/2000/svg" className="h-10 w-10 md:h-24 md:w-24 text-red-600" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={5} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" /></svg>
        </div>
        <div className="space-y-1 md:space-y-2">
          <h1 className="text-4xl md:text-9xl font-black text-white uppercase italic tracking-tighter leading-none drop-shadow-2xl">CÓDIGO ROJO</h1>
          <div className="inline-block bg-yellow-400 text-red-900 px-4 md:px-10 py-2 md:py-3 rounded-full text-xs md:text-2xl font-black uppercase tracking-[0.2em] md:tracking-[0.3em] shadow-2xl">EMERGENCIA CRÍTICA ACTIVA</div>
        </div>
      </div>

      <div className="relative z-10 w-full max-w-3xl bg-black/50 backdrop-blur-3xl rounded-2xl md:rounded-[3.5rem] border-2 border-white/20 p-4 md:p-16 shadow-2xl flex flex-col gap-4 md:gap-10 my-4 md:my-0">
        <div className="grid grid-cols-2 gap-4 md:gap-10 text-center border-b border-white/10 pb-4 md:pb-10">
          <div>
            <span className="text-[10px] md:text-xs font-black text-white/50 uppercase block mb-2 md:mb-3 tracking-[0.2em] md:tracking-[0.3em]">ÁREA CRÍTICA</span>
            <p className="text-lg md:text-5xl font-black text-white uppercase italic leading-none tracking-tighter">{alert.area}</p>
          </div>
          <div className="text-right">
            <span className="text-[10px] md:text-xs font-black text-white/50 uppercase block mb-2 md:mb-3 tracking-[0.2em] md:tracking-[0.3em]">PISO / NIVEL</span>
            <p className="text-lg md:text-5xl font-black text-white uppercase italic leading-none tracking-tighter">{alert.floor}</p>
          </div>
        </div>

        <div className="bg-white p-3 md:p-10 rounded-xl md:rounded-[2.5rem] shadow-2xl relative overflow-hidden">
           <div className="absolute top-0 left-0 w-2 md:w-4 h-full bg-red-600"></div>
           <p className="text-red-600 text-sm md:text-5xl font-black uppercase leading-tight italic tracking-tight">{alert.message}</p>
        </div>
      </div>

      <div className="relative z-10 w-full max-w-2xl pb-2 md:pb-16 px-2 md:px-0">
        <button
          onClick={handleClose}
          className="w-full py-3 md:py-14 bg-white text-red-600 rounded-xl md:rounded-[3rem] font-black text-xl md:text-6xl uppercase shadow-[0_8px_0_0_#ef4444] md:shadow-[0_20px_0_0_#ef4444] active:translate-y-1 md:active:translate-y-5 active:shadow-none transition-all flex items-center justify-center italic tracking-tighter border-b-4 md:border-b-8 border-red-500"
        >
          DESACTIVAR
        </button>
      </div>
    </div>
  );
};

export default AlertOverlay;
