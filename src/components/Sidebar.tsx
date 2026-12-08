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
    <div className="flex flex-col h-full justify-between bg-gradient-to-b from-[#02283F] via-[#011B32] to-[#02172A] text-white select-none">
      {/* Bagian Atas: Header Brand & Navigasi (Bisa scroll jika layar pendek) */}
      <div className="flex-1 min-h-0 overflow-y-auto">
        {/* Header Identitas Institusi Polresta */}
        <div className="p-5 border-b border-[#113D5E] bg-[#022137]/85">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3.5 min-w-0">
              {/* Lambang Polri Polresta */}
              <img
                src="/polri-logo.png"
                alt="Lambang Polri Polresta Bandar Lampung"
                className="h-14 w-14 object-contain shrink-0 transition-transform duration-200 hover:scale-105 drop-shadow-[0_2px_10px_rgba(34,211,238,0.22)] cursor-pointer"
              />

              <div className="min-w-0">
                {/* Badge BEMS */}
                <div className="flex items-center gap-1.5 mb-1">
                  <span className="text-[10px] font-black tracking-widest uppercase bg-gradient-to-r from-cyan-500 to-blue-600 text-white px-2.5 py-0.5 rounded-full font-mono shadow-[0_0_12px_rgba(6,182,212,0.35)]">
                    BEMS
                  </span>
                </div>

                <h1 className="text-lg font-black text-white tracking-wider leading-none truncate">
                  POLRESTA
                </h1>
                <p className="text-xs font-semibold text-cyan-300 tracking-wide truncate mt-1">
                  Bandar Lampung
                </p>
              </div>
            </div>

            {/* Tombol Tutup Khusus Mobile Drawer */}
            {isMobileView && (
              <button
                type="button"
                onClick={onCloseMobile}
                className="p-2 rounded-xl text-[#8EB0D0] hover:text-white hover:bg-[#0F2A4A] min-w-[40px] min-h-[40px] flex items-center justify-center transition-colors cursor-pointer shrink-0 border border-[#18385E]"
                title="Tutup Menu Navigasi"
              >
                <X className="w-5 h-5" />
              </button>
            )}
          </div>

          {/* Status Kesiagaan 24/7 & Posko */}
          <div className="mt-4 pt-3 border-t border-[#113D5E] flex items-center justify-between text-[11px]">
            <span className="flex items-center gap-2 text-[#A7C4E0]">
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-cyan-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2 w-2 bg-cyan-400"></span>
              </span>
              <span className="font-semibold text-[#B8D2EA] tracking-wide">
                {userRole === 'admin' ? 'Command Center SPKT' : 'Node Polsek Wilayah'}
              </span>
            </span>
            <span className="text-[10px] font-bold text-cyan-300 bg-cyan-500/15 border border-cyan-400/35 px-2.5 py-0.5 rounded-full font-mono tracking-wider shadow-[0_0_10px_rgba(34,211,238,0.15)]">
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
                className={`w-full flex items-center justify-between px-4 py-3 rounded-2xl font-medium text-sm transition-all duration-200 cursor-pointer group active:scale-[0.98] ${
                  isActive
                    ? 'bg-gradient-to-r from-[#0C3F63] to-[#082B47] text-white font-bold border border-cyan-400/50 shadow-[0_0_20px_rgba(34,211,238,0.18)]'
                    : 'text-[#89AECB] hover:text-white hover:bg-[#052E4A]/80 border border-transparent hover:border-[#144365]'
                }`}
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  <Icon
                    className={`w-5 h-5 shrink-0 transition-transform duration-200 group-hover:scale-110 ${
                      isActive ? 'text-cyan-400 stroke-[2.4]' : 'text-[#6D8FAE] group-hover:text-cyan-300 stroke-[2]'
                    }`}
                  />
                  <span className={`truncate ${isActive ? 'font-bold text-white' : 'font-medium'}`}>
                    {item.label}
                  </span>
                </div>

                {/* Badge atau Indikator */}
                <div className="flex items-center gap-1.5 shrink-0 ml-2">
                  {item.badge && item.isEmergency && (
                    <span className="bg-rose-600 text-white text-[10px] font-black px-2.5 py-0.5 rounded-full animate-pulse shadow-md shadow-rose-600/50 flex items-center gap-1 border border-rose-400">
                      <span className="w-1.5 h-1.5 rounded-full bg-white animate-ping"></span>
                      {item.badge}
                    </span>
                  )}
                  {item.badge && !item.isEmergency && (
                    <span
                      className={`text-[9px] font-mono font-bold px-2 py-0.5 rounded-full ${
                        isActive
                          ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-400/40'
                          : 'bg-[#0D2542] text-[#8EB0D0] border border-[#193A60]'
                      }`}
                    >
                      {item.badge}
                    </span>
                  )}
                  {isActive && !item.badge && (
                    <ChevronRight className="w-4 h-4 text-cyan-400 stroke-[2.5]" />
                  )}
                </div>
              </button>
            );
          })}
        </nav>
      </div>

      {/* Bagian Bawah: Profil Operator & Status Konektivitas */}
      <div className="shrink-0 p-4 border-t border-[#113D5E] bg-[#02192C]/95 backdrop-blur-xs">
        {/* Tombol Profil Operator */}
        <button
          onClick={() => setIsProfileOpen(true)}
          type="button"
          className="w-full text-left p-2.5 bg-gradient-to-br from-[#042D4B] to-[#022036] hover:from-[#06385C] hover:to-[#032842] rounded-2xl border border-[#144365] hover:border-cyan-400/45 mb-3 transition-all duration-200 cursor-pointer group flex items-center justify-between gap-2 shadow-md active:scale-[0.98]"
          title="Klik untuk melihat Profil & Tentang Sistem"
        >
          <div className="flex items-center gap-2.5 min-w-0 flex-1">
            {/* Avatar Lingkaran Cyan-Blue */}
            <div className="w-9 h-9 rounded-full bg-gradient-to-br from-cyan-400 to-blue-600 text-white flex items-center justify-center font-extrabold text-xs shrink-0 shadow-[0_0_12px_rgba(34,211,238,0.3)] border border-cyan-300/60 group-hover:scale-105 transition-transform">
              {initials}
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1.5">
                <p className="text-xs font-bold text-white truncate group-hover:text-cyan-300 transition-colors" title={operatorName}>
                  {operatorName}
                </p>
                <span className="w-1.5 h-1.5 rounded-full bg-cyan-400 shrink-0"></span>
              </div>
              <div className="flex items-center gap-1.5 mt-1 min-w-0">
                <span className={`text-[9px] font-bold px-1.5 py-0.5 rounded-md whitespace-nowrap shrink-0 ${
                  userRole === 'admin'
                    ? 'text-cyan-200 bg-cyan-500/20 border border-cyan-400/40'
                    : 'text-indigo-200 bg-indigo-500/20 border border-indigo-400/40'
                }`}>
                  {userRole === 'admin' ? 'SUPER ADMIN' : 'POLSEK'}
                </span>
                <p className="text-[10px] text-[#8EB0D0] truncate min-w-0" title={operatorRole}>
                  {operatorRole.replace('Piket SPKT • ', '')}
                </p>
              </div>
            </div>
          </div>
          <ChevronRight className="w-4 h-4 text-[#6D8FAE] group-hover:text-cyan-400 group-hover:translate-x-0.5 transition-all shrink-0" />
        </button>

        {/* Tombol Logout */}
        <LogoutButton variant="sidebar" className="mb-3 rounded-xl" />

        {/* Telemetry Status Bar */}
        <div className="flex items-center justify-between text-[11px] text-[#7F9FBF] px-1 pt-0.5">
          <span className="flex items-center gap-1.5 text-[#9AB8D6] font-medium">
            <ShieldCheck className="w-3.5 h-3.5 text-cyan-400" />
            <span>Server Realtime</span>
          </span>
          <span className="text-teal-300 font-mono text-[10px] font-bold flex items-center gap-1.5 bg-teal-500/15 px-2 py-0.5 rounded-full border border-teal-400/35 shadow-[0_0_10px_rgba(45,212,191,0.15)]">
            <span className="w-1.5 h-1.5 rounded-full bg-teal-400 animate-pulse"></span>
            TERKONEKSI
          </span>
        </div>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex w-72 h-full bg-[#011B32] text-white flex-col border-r border-[#0F3959] shrink-0 select-none shadow-[8px_0_32px_rgba(0,0,0,0.4)] z-30 relative overflow-hidden">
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
