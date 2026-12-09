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
    <header className="h-14 sm:h-16 lg:h-20 bg-[#091B2E]/95 backdrop-blur-xl border-b border-white/15 px-2.5 sm:px-6 lg:px-8 flex items-center justify-between shadow-[0_6px_24px_rgba(0,0,0,0.4)] sticky top-0 z-30">
      {/* Title & Subtitle + Hamburger Menu */}
      <div className="flex items-center gap-2 sm:gap-4 min-w-0">
        {/* Tombol Hamburger Drawer (Mobile Only) */}
        <button
          type="button"
          onClick={onToggleMobileMenu}
          className="lg:hidden p-1.5 sm:p-2 rounded-xl border border-white/15 bg-[#061322] text-amber-300 hover:bg-[#0D253E] hover:border-amber-400/45 transition-colors shrink-0 flex items-center justify-center min-w-[36px] min-h-[36px] cursor-pointer"
          title="Buka Menu Navigasi"
        >
          <Menu className="w-5 h-5 text-amber-400" />
        </button>

        <img
          src="/polri-logo.png"
          alt="Lambang Polri Polresta Bandar Lampung"
          className="lg:hidden h-9 w-9 sm:h-11 sm:w-11 object-contain filter drop-shadow-[0_2px_8px_rgba(251,191,36,0.28)] shrink-0 transition-transform duration-200"
        />
        <div className="min-w-0" title="BEMS: Bank Emergency Monitoring System - Polresta Bandar Lampung">
          <div className="flex items-center gap-1.5 sm:gap-2.5">
            <h2 className="text-xs sm:text-base lg:text-xl font-extrabold tracking-tight truncate">
              <span className="text-amber-400">BEMS</span>{' '}
              <span className="text-white">Polresta</span>
            </h2>
            <span className="hidden sm:inline-block bg-amber-500/20 text-amber-300 text-[10px] sm:text-xs font-bold px-2.5 sm:px-3 py-0.5 rounded-full border border-amber-400/35 shadow-[0_0_12px_rgba(245,158,11,0.18)]">
              Live Feed
            </span>
          </div>
          <p className="text-[9px] sm:text-xs text-blue-200/80 font-medium truncate flex items-center gap-1.5">
            <span className="font-bold text-amber-200/90">Bank Emergency Monitoring</span>
            <span className="hidden md:inline text-white/25">•</span>
            <span className="hidden md:inline text-blue-200/80">SPKT Polresta BDL</span>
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
        <div className="hidden md:flex bg-[#061322] border border-white/15 rounded-2xl px-3.5 py-1.5 items-center gap-2.5 shadow-inner">
          <Clock className="w-4 h-4 text-amber-400" />
          <div className="text-right">
            <div className="text-xs sm:text-sm font-bold text-white font-mono tracking-tight leading-none">
              {timeStr || '--:--:-- WIB'}
            </div>
            <div className="text-[9px] text-blue-200/75 font-medium mt-0.5">
              {dateStr || '...'}
            </div>
          </div>
        </div>

        {/* Audio Mute Control (Besar & Mudah Ditekan di Layar HP) */}
        <button
          onClick={handleToggleMute}
          title={isMuted ? 'Suara Sirine Dinonaktifkan (Klik untuk bunyikan)' : 'Suara Sirine Aktif (Klik untuk bisukan)'}
          className={`p-2 sm:p-2.5 rounded-xl border transition-all cursor-pointer flex items-center justify-center min-w-[36px] min-h-[36px] sm:min-w-[42px] sm:min-h-[42px] active:scale-95 ${
            isMuted
              ? 'bg-amber-500/20 border-amber-400/50 text-amber-300 hover:bg-amber-500/30'
              : hasActiveAlarm
              ? 'bg-rose-500/20 border-rose-400/60 text-rose-300 hover:bg-rose-500/30 animate-pulse'
              : 'bg-[#061322] border-white/15 text-amber-400 hover:bg-[#0D253E] hover:border-amber-400/45'
          }`}
        >
          {isMuted ? <VolumeX className="w-4 h-4 sm:w-5 sm:h-5 text-amber-400" /> : <Volume2 className="w-4 h-4 sm:w-5 sm:h-5 text-amber-400" />}
        </button>

        {/* USB Hardware Serial Status Button (Desktop/Tablet) */}
        <button
          onClick={onConnectUsb || onOpenSimulator}
          className={`hidden sm:flex items-center gap-2 px-3.5 py-2 rounded-full text-xs font-semibold transition-all border active:scale-95 cursor-pointer ${
            isUsbConnected
              ? 'bg-emerald-500/15 text-emerald-300 border-emerald-400/45 hover:bg-emerald-500/25 shadow-[0_0_14px_rgba(52,211,153,0.2)]'
              : 'bg-[#061322] hover:bg-[#0D253E] text-blue-100/90 border-white/15 hover:border-amber-400/45'
          }`}
          title={isUsbConnected ? 'Kabel USB ESP32 Terhubung & Siaga' : 'Klik untuk menyambungkan kabel USB ESP32'}
        >
          <span className={`w-2 h-2 rounded-full ${isUsbConnected ? 'bg-emerald-400 animate-ping-slow' : 'bg-slate-400'}`}></span>
          <span>{isUsbConnected ? '🟢 USB Siaga' : '🔌 USB'}</span>
        </button>

        {/* Fullscreen Toggle (Desktop Only) */}
        <button
          onClick={handleToggleFullscreen}
          title="Mode Layar Penuh"
          className="hidden md:flex p-2.5 rounded-xl bg-[#061322] border border-white/15 text-blue-200/80 hover:text-amber-400 hover:bg-[#0D253E] hover:border-amber-400/45 transition-all cursor-pointer"
        >
          {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
        </button>
      </div>
    </header>
  );
};
