'use client';

import React, { useState } from 'react';
import { Radio, Building2, History, Cpu, ShieldCheck, ChevronRight, Map, X } from 'lucide-react';
import { LogoutButton } from '@/components/LogoutButton';
import { ProfileModal } from '@/components/ProfileModal';
import { UserRole } from '@/types/bems';

interface SidebarProps {
  activeTab: 'monitoring' | 'map' | 'banks' | 'polsek' | 'history' | 'simulator';
  setActiveTab: (tab: 'monitoring' | 'map' | 'banks' | 'polsek' | 'history' | 'simulator') => void;
  triggeredCount: number;
  polsekCount?: number;
  operatorName?: string;
  operatorRole?: string;
  operatorEmail?: string;
  userRole?: UserRole;
  onUpdateName?: (newName: string) => void;
  isMobileOpen?: boolean;
  onCloseMobile?: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  activeTab,
  setActiveTab,
  triggeredCount,
  polsekCount = 0,
  operatorName = 'Admin',
  operatorRole = 'Piket SPKT • admin@polresta.id',
  operatorEmail = 'admin@polresta.id',
  userRole = 'admin',
  onUpdateName,
  isMobileOpen = false,
  onCloseMobile,
}) => {
  const [isProfileOpen, setIsProfileOpen] = useState(false);

  // Ambil inisial nama operator (contoh: "Dimas Pratama" -> "DP")
  const initials = operatorName
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word[0]?.toUpperCase())
    .join('') || 'OP';

  const navItems = [
    {
      id: 'monitoring' as const,
      label: 'Ruang Pantau',
      icon: Radio,
      badge: triggeredCount > 0 ? `${triggeredCount} BAHAYA` : null,
      isEmergency: triggeredCount > 0,
    },
    {
      id: 'map' as const,
      label: 'Peta GIS Radar',
      icon: Map,
      badge: null,
      isEmergency: false,
    },
    {
      id: 'banks' as const,
      label: 'Direktori Bank Mitra',
      icon: Building2,
      badge: null,
      isEmergency: false,
    },
    {
      id: 'polsek' as const,
      label: 'Server Polsek',
      icon: ShieldCheck,
      badge: polsekCount > 0 ? `${polsekCount} NODE` : null,
      isEmergency: false,
    },
    {
      id: 'history' as const,
      label: 'Log Insiden & Audit',
      icon: History,
      badge: null,
      isEmergency: false,
    },
    {
      id: 'simulator' as const,
      label: 'Simulasi IoT (ESP32)',
      icon: Cpu,
      badge: 'TEST',
      isEmergency: false,
    },
  ];

  const renderContent = (isMobileView: boolean) => (
    <div className="flex flex-col h-full justify-between bg-gradient-to-b from-[#091B2E] via-[#071525] to-[#06111E] text-white select-none">
      {/* Bagian Atas: Header Brand & Navigasi (Bisa scroll jika layar pendek) */}
      <div className="flex-1 min-h-0 overflow-y-auto">
        {/* Header Identitas Institusi Polresta */}
        <div className="p-5 border-b border-white/10 bg-[#061322]/90">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3.5 min-w-0">
              {/* Lambang Polri Polresta */}
              <img
                src="/polri-logo.png"
                alt="Lambang Polri Polresta Bandar Lampung"
                className="h-14 w-14 object-contain shrink-0 transition-transform duration-200 hover:scale-105 drop-shadow-[0_2px_10px_rgba(251,191,36,0.3)] cursor-pointer"
              />

              <div className="min-w-0">
                {/* Badge BEMS */}
                <div className="flex items-center gap-1.5 mb-1">
                  <span className="text-[11px] font-black tracking-widest uppercase bg-amber-500 text-slate-950 px-2.5 py-0.5 rounded-full font-mono shadow-[0_0_12px_rgba(245,158,11,0.35)]">
                    BEMS
                  </span>
                </div>

                <h1 className="text-xl font-black text-white tracking-wider leading-none truncate">
                  POLRESTA
                </h1>
                <p className="text-sm font-semibold text-amber-300 tracking-wide truncate mt-1">
                  Bandar Lampung
                </p>
              </div>
            </div>

            {/* Tombol Tutup Khusus Mobile Drawer */}
            {isMobileView && (
              <button
                type="button"
                onClick={onCloseMobile}
                className="p-2 rounded-xl text-slate-200 hover:text-white hover:bg-[#0E2744] min-w-[40px] min-h-[40px] flex items-center justify-center transition-colors cursor-pointer shrink-0 border border-white/20"
                title="Tutup Menu Navigasi"
              >
                <X className="w-5 h-5" />
              </button>
            )}
          </div>

          {/* Status Kesiagaan 24/7 & Posko */}
          <div className="mt-4 pt-3 border-t border-white/15 flex items-center justify-between text-xs sm:text-[13px]">
            <span className="flex items-center gap-2 text-slate-100 min-w-0">
              <span className="relative flex h-2 w-2 shrink-0">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-amber-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2 w-2 bg-amber-400"></span>
              </span>
              <span className="font-semibold text-slate-100 tracking-wide truncate">
                {userRole === 'admin' ? 'Command Center SPKT' : 'Node Polsek Wilayah'}
              </span>
            </span>
            <span className="text-[11px] font-bold text-amber-200 bg-amber-500/20 border border-amber-400/45 px-2.5 py-0.5 rounded-full font-mono tracking-wider shrink-0 shadow-[0_0_10px_rgba(245,158,11,0.15)]">
              24/7 SIAGA
            </span>
          </div>
        </div>

        {/* Menu Navigasi Utama */}
        <nav className="p-4 space-y-2">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;

            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setActiveTab(item.id);
                  if (isMobileView) onCloseMobile?.();
                }}
                className={`w-full flex items-center justify-between px-4 py-3.5 rounded-2xl font-medium text-[15px] transition-all duration-200 cursor-pointer group active:scale-[0.98] ${
                  isActive
                    ? 'bg-gradient-to-r from-[#112B48] to-[#0B1F36] text-white font-bold border border-amber-400/60 shadow-[0_0_20px_rgba(245,158,11,0.16)]'
                    : 'text-slate-200 hover:text-white hover:bg-[#0D233B]/90 border border-transparent hover:border-white/20'
                }`}
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  <Icon
                    className={`w-5 h-5 shrink-0 transition-transform duration-200 group-hover:scale-110 ${
                      isActive ? 'text-amber-300 stroke-[2.4]' : 'text-slate-300 group-hover:text-amber-300 stroke-[2]'
                    }`}
                  />
                  <span className={`truncate ${isActive ? 'font-bold text-white' : 'font-semibold text-slate-200 group-hover:text-white'}`}>
                    {item.label}
                  </span>
                </div>

                {/* Badge atau Indikator */}
                <div className="flex items-center gap-1.5 shrink-0 ml-2">
                  {item.badge && item.isEmergency && (
                    <span className="bg-rose-600 text-white text-[11px] font-black px-2.5 py-0.5 rounded-full animate-pulse shadow-md shadow-rose-600/50 flex items-center gap-1 border border-rose-400">
                      <span className="w-1.5 h-1.5 rounded-full bg-white animate-ping"></span>
                      {item.badge}
                    </span>
                  )}
                  {item.badge && !item.isEmergency && (
                    <span
                      className={`text-[11px] font-mono font-bold px-2 py-0.5 rounded-full ${
                        isActive
                          ? 'bg-amber-500/20 text-amber-200 border border-amber-400/45'
                          : 'bg-[#061322] text-slate-200 border border-white/20'
                      }`}
                    >
                      {item.badge}
                    </span>
                  )}
                  {isActive && !item.badge && (
                    <ChevronRight className="w-4 h-4 text-amber-300 stroke-[2.5]" />
                  )}
                </div>
              </button>
            );
          })}
        </nav>
      </div>

      {/* Bagian Bawah: Profil Operator & Status Konektivitas */}
      <div className="shrink-0 p-4 border-t border-white/15 bg-[#061322]/95 backdrop-blur-xs">
        {/* Tombol Profil Operator */}
        <button
          onClick={() => setIsProfileOpen(true)}
          type="button"
          className="w-full text-left p-3 bg-[#091B2E] hover:bg-[#0D253E] rounded-2xl border border-white/20 hover:border-amber-400/50 mb-3 transition-all duration-200 cursor-pointer group flex items-center justify-between gap-2 shadow-md active:scale-[0.98]"
          title="Klik untuk melihat Profil & Tentang Sistem"
        >
          <div className="flex items-center gap-3 min-w-0 flex-1">
            {/* Avatar Lingkaran Amber Gold */}
            <div className="w-10 h-10 rounded-full bg-gradient-to-br from-amber-400 to-amber-600 text-slate-950 flex items-center justify-center font-black text-sm shrink-0 shadow-[0_0_12px_rgba(245,158,11,0.3)] border border-amber-300/70 group-hover:scale-105 transition-transform">
              {initials}
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1.5">
                <p className="text-sm font-bold text-white truncate group-hover:text-amber-300 transition-colors" title={operatorName}>
                  {operatorName}
                </p>
                <span className="w-2 h-2 rounded-full bg-emerald-400 shrink-0"></span>
              </div>
              <div className="flex items-center gap-1.5 mt-1 min-w-0">
                <span className={`text-[11px] font-bold px-1.5 py-0.5 rounded-md whitespace-nowrap shrink-0 ${
                  userRole === 'admin'
                    ? 'text-amber-200 bg-amber-500/20 border border-amber-400/45'
                    : 'text-blue-100 bg-blue-500/20 border border-blue-400/45'
                }`}>
                  {userRole === 'admin' ? 'SUPER ADMIN' : 'POLSEK'}
                </span>
                <p className="text-xs text-slate-200 truncate min-w-0" title={operatorRole}>
                  {operatorRole.replace('Piket SPKT • ', '')}
                </p>
              </div>
            </div>
          </div>
          <ChevronRight className="w-4 h-4 text-slate-300 group-hover:text-amber-300 group-hover:translate-x-0.5 transition-all shrink-0" />
        </button>

        {/* Tombol Logout */}
        <LogoutButton variant="sidebar" className="mb-3 rounded-xl" />

        {/* Telemetry Status Bar */}
        <div className="flex items-center justify-between text-xs sm:text-[13px] text-slate-200 px-1 pt-0.5">
          <span className="flex items-center gap-1.5 text-slate-100 font-medium">
            <ShieldCheck className="w-4 h-4 text-amber-400" />
            <span>Server Realtime</span>
          </span>
          <span className="text-emerald-200 font-mono text-[11px] font-bold flex items-center gap-1.5 bg-emerald-500/20 px-2.5 py-0.5 rounded-full border border-emerald-400/45 shadow-[0_0_10px_rgba(52,211,153,0.15)]">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse"></span>
            TERKONEKSI
          </span>
        </div>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex w-[296px] h-full bg-[#071320] text-white flex-col border-r border-white/10 shrink-0 select-none shadow-[8px_0_32px_rgba(0,0,0,0.45)] z-30 relative overflow-hidden">
        {renderContent(false)}
      </aside>

      {/* Mobile Sidebar Drawer Overlay */}
      {isMobileOpen && (
        <div className="fixed inset-0 z-[100] flex lg:hidden">
          {/* Backdrop Blur Gelap */}
          <div
            className="fixed inset-0 bg-[#020812]/85 backdrop-blur-xs transition-opacity animate-in fade-in duration-200"
            onClick={onCloseMobile}
            aria-label="Tutup menu"
          />

          {/* Drawer Panel */}
          <div className="relative w-80 max-w-[85vw] bg-[#051324] text-white flex flex-col h-full shadow-2xl overflow-hidden z-10 animate-in slide-in-from-left duration-200 border-r border-[#143256]">
            {renderContent(true)}
          </div>
        </div>
      )}

      {/* Modal Profil & Tentang Saya */}
      <ProfileModal
        isOpen={isProfileOpen}
        onClose={() => setIsProfileOpen(false)}
        operatorName={operatorName}
        operatorRole={operatorRole}
        operatorEmail={operatorEmail}
        userRole={userRole}
        onUpdateName={onUpdateName}
      />
    </>
  );
};
