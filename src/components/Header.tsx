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
    <header className="h-14 sm:h-16 lg:h-20 bg-[#061527]/90 backdrop-blur-xl border-b border-[#143154] px-2.5 sm:px-6 lg:px-8 flex items-center justify-between shadow-[0_6px_24px_rgba(0,0,0,0.35)] sticky top-0 z-30">
      {/* Title & Subtitle + Hamburger Menu */}
      <div className="flex items-center gap-2 sm:gap-4 min-w-0">
        {/* Tombol Hamburger Drawer (Mobile Only) */}
        <button
          type="button"
          onClick={onToggleMobileMenu}
          className="lg:hidden p-1.5 sm:p-2 rounded-xl border border-[#193A60] bg-[#0A1F38] text-cyan-200 hover:bg-[#102E50] transition-colors shrink-0 flex items-center justify-center min-w-[36px] min-h-[36px] cursor-pointer"
          title="Buka Menu Navigasi"
        >
          <Menu className="w-5 h-5 text-cyan-300" />
        </button>

        <img
          src="/polri-logo.png"
          alt="Lambang Polri Polresta Bandar Lampung"
          className="lg:hidden h-9 w-9 sm:h-11 sm:w-11 object-contain filter drop-shadow-[0_2px_8px_rgba(34,211,238,0.2)] shrink-0 transition-transform duration-200"
        />
        <div className="min-w-0" title="BEMS: Bank Emergency Monitoring System - Polresta Bandar Lampung">
          <div className="flex items-center gap-1.5 sm:gap-2.5">
            <h2 className="text-xs sm:text-base lg:text-xl font-extrabold text-white tracking-tight truncate">
              BEMS Polresta
            </h2>
            <span className="hidden sm:inline-block bg-cyan-500/15 text-cyan-300 text-[10px] sm:text-xs font-bold px-2.5 sm:px-3 py-0.5 rounded-full border border-cyan-400/40 shadow-[0_0_12px_rgba(34,211,238,0.18)]">
              Live Feed
            </span>
          </div>
          <p className="text-[9px] sm:text-xs text-[#7E9EC0] font-medium truncate flex items-center gap-1.5">
            <span className="font-bold text-cyan-200/90">Bank Emergency Monitoring</span>
            <span className="hidden md:inline text-[#294E78]">•</span>
            <span className="hidden md:inline text-[#7E9EC0]">SPKT Polresta BDL</span>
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
        <div className="hidden md:flex bg-[#0A1F38] border border-[#18395E] rounded-2xl px-3.5 py-1.5 items-center gap-2.5 shadow-inner">
          <Clock className="w-4 h-4 text-cyan-400" />
          <div className="text-right">
            <div className="text-xs sm:text-sm font-bold text-white font-mono tracking-tight leading-none">
              {timeStr || '--:--:-- WIB'}
            </div>
            <div className="text-[9px] text-[#7E9EC0] font-medium mt-0.5">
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
              ? 'bg-amber-500/15 border-amber-400/45 text-amber-300 hover:bg-amber-500/25'
              : hasActiveAlarm
              ? 'bg-rose-500/20 border-rose-400/60 text-rose-300 hover:bg-rose-500/30 animate-pulse'
              : 'bg-[#0A1F38] border-[#18395E] text-cyan-300 hover:bg-[#102E50] hover:border-cyan-400/40'
          }`}
        >
          {isMuted ? <VolumeX className="w-4 h-4 sm:w-5 sm:h-5 text-amber-400" /> : <Volume2 className="w-4 h-4 sm:w-5 sm:h-5 text-cyan-400" />}
        </button>

        {/* USB Hardware Serial Status Button (Desktop/Tablet) */}
        <button
          onClick={onConnectUsb || onOpenSimulator}
          className={`hidden sm:flex items-center gap-2 px-3.5 py-2 rounded-full text-xs font-semibold transition-all border active:scale-95 cursor-pointer ${
            isUsbConnected
              ? 'bg-teal-500/15 text-teal-300 border-teal-400/50 hover:bg-teal-500/25 shadow-[0_0_14px_rgba(45,212,191,0.2)]'
              : 'bg-[#0A1F38] hover:bg-[#102E50] text-[#A8C5E2] border-[#18395E] hover:border-cyan-400/40'
          }`}
          title={isUsbConnected ? 'Kabel USB ESP32 Terhubung & Siaga' : 'Klik untuk menyambungkan kabel USB ESP32'}
        >
          <span className={`w-2 h-2 rounded-full ${isUsbConnected ? 'bg-teal-400 animate-ping-slow' : 'bg-[#5E81A2]'}`}></span>
          <span>{isUsbConnected ? '🟢 USB Siaga' : '🔌 USB'}</span>
        </button>

        {/* Fullscreen Toggle (Desktop Only) */}
        <button
          onClick={handleToggleFullscreen}
          title="Mode Layar Penuh"
          className="hidden md:flex p-2.5 rounded-xl bg-[#0A1F38] border border-[#18395E] text-[#9AB8D6] hover:text-cyan-300 hover:bg-[#102E50] hover:border-cyan-400/40 transition-all cursor-pointer"
        >
          {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
        </button>
      </div>
    </header>
  );
};
