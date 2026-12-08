'use client';

import React, { useState, useEffect } from 'react';
import { Volume2, VolumeX, Maximize2, Minimize2, Cpu, BellRing, Clock, Menu } from 'lucide-react';
import { alarmAudio } from '@/lib/audio-alert';

interface HeaderProps {
  onOpenSimulator: () => void;
  hasActiveAlarm: boolean;
  isUsbConnected?: boolean;
  onConnectUsb?: () => void;
  onToggleMobileMenu?: () => void;
}

export const Header: React.FC<HeaderProps> = ({ 
  onOpenSimulator, 
  hasActiveAlarm,
  isUsbConnected = false,
  onConnectUsb,
  onToggleMobileMenu,
}) => {
  const [timeStr, setTimeStr] = useState<string>('');
  const [dateStr, setDateStr] = useState<string>('');
  const [isMuted, setIsMuted] = useState<boolean>(false);
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);

  useEffect(() => {
    const updateTime = () => {
      const now = new Date();
      setTimeStr(
        now.toLocaleTimeString('id-ID', {
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit',
        }) + ' WIB'
      );
      setDateStr(
        now.toLocaleDateString('id-ID', {
          weekday: 'long',
          day: 'numeric',
          month: 'long',
          year: 'numeric',
        })
      );
    };

    updateTime();
    const interval = setInterval(updateTime, 1000);
    return () => clearInterval(interval);
  }, []);

  const handleToggleMute = () => {
    const nextState = !isMuted;
    setIsMuted(nextState);
    alarmAudio.setMuted(nextState);
  };

  const handleToggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().catch(() => {});
      setIsFullscreen(true);
    } else {
      if (document.exitFullscreen) {
        document.exitFullscreen().catch(() => {});
      }
      setIsFullscreen(false);
    }
  };

  return (
    <header className="h-14 sm:h-16 lg:h-20 bg-gradient-to-r from-[#FFFFFF]/95 via-[#F7FBFF]/95 to-[#EBF3FC]/95 backdrop-blur-xl border-b border-white/85 px-2.5 sm:px-6 lg:px-8 flex items-center justify-between shadow-[0_6px_24px_rgba(8,25,48,0.14)] sticky top-0 z-30">
      {/* Title & Subtitle + Hamburger Menu */}
      <div className="flex items-center gap-2 sm:gap-4 min-w-0">
        {/* Tombol Hamburger Drawer (Mobile Only) */}
        <button
          type="button"
          onClick={onToggleMobileMenu}
          className="lg:hidden p-1.5 sm:p-2 rounded-xl border border-[#D4E3F3] bg-white text-[#0B223D] hover:bg-[#EAF3FC] transition-colors shrink-0 flex items-center justify-center min-w-[36px] min-h-[36px] cursor-pointer shadow-2xs"
          title="Buka Menu Navigasi"
        >
          <Menu className="w-5 h-5 text-[#0B223D]" />
        </button>

        <img
          src="/polri-logo.png"
          alt="Lambang Polri Polresta Bandar Lampung"
          className="lg:hidden h-9 w-9 sm:h-11 sm:w-11 object-contain filter drop-shadow-[0_2px_8px_rgba(8,25,48,0.2)] shrink-0 transition-transform duration-200"
        />
        <div className="min-w-0" title="BEMS: Bank Emergency Monitoring System - Polresta Bandar Lampung">
          <div className="flex items-center gap-1.5 sm:gap-2.5">
            <h2 className="text-xs sm:text-base lg:text-xl font-extrabold text-[#0B223D] tracking-tight truncate">
              BEMS Polresta
            </h2>
            <span className="hidden sm:inline-block bg-gradient-to-r from-cyan-50 to-teal-50 text-teal-800 text-[10px] sm:text-xs font-bold px-2.5 sm:px-3 py-0.5 rounded-full border border-teal-300 shadow-2xs">
              Live Feed
            </span>
          </div>
          <p className="text-[9px] sm:text-xs text-slate-500 font-medium truncate flex items-center gap-1.5">
            <span className="font-bold text-[#102A43]">Bank Emergency Monitoring</span>
            <span className="hidden md:inline text-slate-300">•</span>
            <span className="hidden md:inline text-slate-500">SPKT Polresta BDL</span>
          </p>
        </div>
      </div>

      {/* Action and Clock Controls */}
      <div className="flex items-center gap-1.5 sm:gap-3 shrink-0">
        {/* Active Emergency Banner if Triggered */}
        {hasActiveAlarm && (
          <div className="flex items-center gap-1.5 sm:gap-2 bg-gradient-to-r from-rose-600 to-red-700 text-white px-2.5 sm:px-3.5 py-1 sm:py-1.5 rounded-full text-[10px] sm:text-xs font-bold shadow-[0_0_20px_rgba(244,63,94,0.45)] border border-rose-400/60 animate-bounce">
            <span className="w-2 h-2 rounded-full bg-white animate-ping" />
            <span className="tracking-wide hidden sm:inline">ALARM DARURAT</span>
            <span className="tracking-wide sm:hidden">BAHAYA</span>
          </div>
        )}

        {/* Real-time Clock (Desktop/Tablet) */}
        <div className="hidden md:flex bg-gradient-to-br from-white to-[#EDF4FC] border border-[#D4E3F3] rounded-2xl px-3.5 py-1.5 items-center gap-2.5 shadow-xs">
          <Clock className="w-4 h-4 text-cyan-700" />
          <div className="text-right">
            <div className="text-xs sm:text-sm font-bold text-[#0B223D] font-mono tracking-tight leading-none">
              {timeStr || '--:--:-- WIB'}
            </div>
            <div className="text-[9px] text-slate-500 font-medium mt-0.5">
              {dateStr || '...'}
            </div>
          </div>
        </div>

        {/* Audio Mute Control (Besar & Mudah Ditekan di Layar HP) */}
        <button
          onClick={handleToggleMute}
          title={isMuted ? 'Suara Sirine Dinonaktifkan (Klik untuk bunyikan)' : 'Suara Sirine Aktif (Klik untuk bisukan)'}
          className={`p-2 sm:p-2.5 rounded-xl border transition-all cursor-pointer flex items-center justify-center min-w-[36px] min-h-[36px] sm:min-w-[42px] sm:min-h-[42px] active:scale-95 shadow-2xs ${
            isMuted
              ? 'bg-amber-50 border-amber-300 text-amber-700 hover:bg-amber-100'
              : hasActiveAlarm
              ? 'bg-rose-50 border-rose-300 text-rose-600 hover:bg-rose-100 animate-pulse'
              : 'bg-white border-[#D4E3F3] text-teal-700 hover:bg-[#EAF3FC] hover:border-cyan-400'
          }`}
        >
          {isMuted ? <VolumeX className="w-4 h-4 sm:w-5 sm:h-5 text-amber-600" /> : <Volume2 className="w-4 h-4 sm:w-5 sm:h-5 text-teal-600" />}
        </button>

        {/* USB Hardware Serial Status Button (Desktop/Tablet) */}
        <button
          onClick={onConnectUsb || onOpenSimulator}
          className={`hidden sm:flex items-center gap-2 px-3.5 py-2 rounded-full text-xs font-semibold transition-all border shadow-2xs active:scale-95 cursor-pointer ${
            isUsbConnected
              ? 'bg-gradient-to-r from-teal-50 to-cyan-50 text-teal-800 border-teal-300 hover:from-teal-100 hover:to-cyan-100'
              : 'bg-white hover:bg-[#EAF3FC] text-[#0D2B4E] border-[#D4E3F3] hover:border-cyan-400'
          }`}
          title={isUsbConnected ? 'Kabel USB ESP32 Terhubung & Siaga' : 'Klik untuk menyambungkan kabel USB ESP32'}
        >
          <span className={`w-2 h-2 rounded-full ${isUsbConnected ? 'bg-teal-500 animate-ping-slow' : 'bg-slate-400'}`}></span>
          <span>{isUsbConnected ? '🟢 USB Siaga' : '🔌 USB'}</span>
        </button>

        {/* Fullscreen Toggle (Desktop Only) */}
        <button
          onClick={handleToggleFullscreen}
          title="Mode Layar Penuh"
          className="hidden md:flex p-2.5 rounded-xl bg-white border border-[#D4E3F3] text-[#1D3E63] hover:text-cyan-700 hover:bg-[#EAF3FC] hover:border-cyan-400 transition-all cursor-pointer shadow-2xs"
        >
          {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
        </button>
      </div>
    </header>
  );
};
