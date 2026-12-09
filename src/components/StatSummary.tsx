'use client';

import React from 'react';
import { ShieldCheck, AlertTriangle, WifiOff, Building2 } from 'lucide-react';
import { Device } from '@/types/bems';

interface StatSummaryProps {
  devices: Device[];
  selectedFilter: 'ALL' | 'STANDBY' | 'TRIGGERED' | 'OFFLINE';
  onSelectFilter: (filter: 'ALL' | 'STANDBY' | 'TRIGGERED' | 'OFFLINE') => void;
}

export const StatSummary: React.FC<StatSummaryProps> = ({
  devices,
  selectedFilter,
  onSelectFilter,
}) => {
  const total = devices.length;
  const standbyCount = devices.filter((d) => d.status === 'STANDBY').length;
  const triggeredCount = devices.filter((d) => d.status === 'TRIGGERED').length;
  const offlineCount = devices.filter((d) => d.status === 'OFFLINE').length;

  const safeBase = Math.max(total, 1);
  const standbyPct = Math.round((standbyCount / safeBase) * 100);
  const triggeredPct = Math.round((triggeredCount / safeBase) * 100);
  const offlinePct = Math.round((offlineCount / safeBase) * 100);

  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 mb-4 sm:mb-6">
      {/* Total Card (Midnight Navy & Amber Gold Card) */}
      <div
        onClick={() => onSelectFilter('ALL')}
        className={`bg-gradient-to-br from-[#0C2139] via-[#091B2E] to-[#061322] p-4 sm:p-5 rounded-3xl border transition-all duration-150 cursor-pointer shadow-[0_14px_34px_rgba(0,0,0,0.45)] hover:-translate-y-0.5 hover:shadow-[0_18px_40px_rgba(245,158,11,0.22)] min-h-[116px] sm:min-h-[136px] flex flex-col justify-between active:scale-[0.97] ${
          selectedFilter === 'ALL'
            ? 'ring-2 ring-amber-400 border-amber-400/70 shadow-[0_14px_34px_rgba(245,158,11,0.22)]'
            : 'border-white/20 hover:border-amber-400/50'
        }`}
      >
        <div className="flex items-center justify-between gap-1.5">
          <span className="text-xs sm:text-sm font-bold text-amber-300 uppercase tracking-wider truncate">
            Total Bank
          </span>
          <div className="w-9 h-9 sm:w-11 sm:h-11 rounded-xl sm:rounded-2xl bg-amber-500/15 border border-amber-400/40 flex items-center justify-center text-amber-300 shrink-0">
            <Building2 className="w-4 h-4 sm:w-5 sm:h-5 text-amber-300" />
          </div>
        </div>
        <div className="mt-2 sm:mt-3">
          <div className="flex items-baseline justify-between gap-1.5 sm:gap-2">
            <div className="flex items-baseline gap-2">
              <span className="text-3xl sm:text-4xl font-extrabold text-white font-mono leading-none">{total}</span>
              <span className="text-xs sm:text-sm text-slate-200 font-medium truncate">Titik Pasang</span>
            </div>
            <span className="hidden sm:inline text-xs sm:text-sm font-mono font-bold text-amber-300">100%</span>
          </div>
          <div className="mt-3 w-full h-1.5 rounded-full bg-[#061322] border border-white/15 overflow-hidden">
            <div className="h-full rounded-full bg-gradient-to-r from-amber-500 via-amber-400 to-yellow-300 w-full" />
          </div>
        </div>
      </div>

      {/* Standby Card (Midnight Navy & Emerald Card) */}
      <div
        onClick={() => onSelectFilter('STANDBY')}
        className={`bg-gradient-to-br from-[#0C2139] via-[#091B2E] to-[#061322] p-4 sm:p-5 rounded-3xl border transition-all duration-150 cursor-pointer shadow-[0_14px_34px_rgba(0,0,0,0.45)] hover:-translate-y-0.5 hover:shadow-[0_18px_40px_rgba(16,185,129,0.22)] min-h-[116px] sm:min-h-[136px] flex flex-col justify-between active:scale-[0.97] ${
          selectedFilter === 'STANDBY'
            ? 'ring-2 ring-emerald-400 border-emerald-400/70 shadow-[0_14px_34px_rgba(16,185,129,0.22)]'
            : 'border-white/20 hover:border-emerald-400/50'
        }`}
      >
        <div className="flex items-center justify-between gap-1.5">
          <span className="text-xs sm:text-sm font-bold text-emerald-300 uppercase tracking-wider truncate">
            Standby <span className="hidden xs:inline">(Aman)</span>
          </span>
          <div className="w-9 h-9 sm:w-11 sm:h-11 rounded-xl sm:rounded-2xl bg-emerald-500/15 border border-emerald-400/40 text-emerald-300 flex items-center justify-center shrink-0">
            <ShieldCheck className="w-4 h-4 sm:w-5 sm:h-5" />
          </div>
        </div>
        <div className="mt-2 sm:mt-3">
          <div className="flex items-baseline justify-between gap-1.5 sm:gap-2">
            <div className="flex items-baseline gap-2">
              <span className="text-3xl sm:text-4xl font-extrabold text-emerald-300 font-mono leading-none">{standbyCount}</span>
              <span className="text-xs sm:text-sm text-slate-200 font-medium truncate">Alat Siaga</span>
            </div>
            <span className="hidden sm:inline text-xs sm:text-sm font-mono font-bold text-emerald-300">{standbyPct}%</span>
          </div>
          <div className="mt-3 w-full h-1.5 rounded-full bg-[#061322] border border-white/15 overflow-hidden">
            <div
              className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-teal-400 transition-all duration-500"
              style={{ width: `${standbyPct}%` }}
            />
          </div>
        </div>
      </div>

      {/* Triggered Card */}
      <div
        onClick={() => onSelectFilter('TRIGGERED')}
        className={`p-4 sm:p-5 rounded-3xl border transition-all duration-150 cursor-pointer min-h-[116px] sm:min-h-[136px] flex flex-col justify-between hover:-translate-y-0.5 active:scale-[0.97] ${
          triggeredCount > 0
            ? 'bg-gradient-to-br from-rose-950/95 via-[#220B13] to-[#13060B] border-red-500 ring-2 ring-red-500 shadow-[0_14px_34px_rgba(220,38,38,0.35)] animate-pulse'
            : selectedFilter === 'TRIGGERED'
            ? 'bg-gradient-to-br from-[#0C2139] via-[#091B2E] to-[#061322] ring-2 ring-rose-400 border-rose-400/70 shadow-[0_14px_34px_rgba(244,63,94,0.22)]'
            : 'bg-gradient-to-br from-[#0C2139] via-[#091B2E] to-[#061322] border-white/20 hover:border-rose-400/50 shadow-[0_14px_34px_rgba(0,0,0,0.45)]'
        }`}
      >
        <div className="flex items-center justify-between gap-1.5">
          <span className={`text-xs sm:text-sm font-bold uppercase tracking-wider truncate ${triggeredCount > 0 ? 'text-rose-200' : 'text-rose-300'}`}>
            Bahaya
          </span>
          <div className={`w-9 h-9 sm:w-11 sm:h-11 rounded-xl sm:rounded-2xl flex items-center justify-center shrink-0 ${triggeredCount > 0 ? 'bg-red-600 text-white animate-bounce shadow-md shadow-red-600/40' : 'bg-rose-500/15 border border-rose-400/40 text-rose-300'}`}>
            <AlertTriangle className="w-4 h-4 sm:w-5 sm:h-5" />
          </div>
        </div>
        <div className="mt-2 sm:mt-3">
          <div className="flex items-baseline justify-between gap-1.5 sm:gap-2">
            <div className="flex items-baseline gap-2">
              <span className={`text-3xl sm:text-4xl font-extrabold font-mono leading-none ${triggeredCount > 0 ? 'text-rose-200' : 'text-white'}`}>
                {triggeredCount}
              </span>
              <span className={`text-xs sm:text-sm font-bold truncate ${triggeredCount > 0 ? 'text-rose-200 font-extrabold' : 'text-slate-200'}`}>
                {triggeredCount > 0 ? 'DARURAT!' : 'Nihil'}
              </span>
            </div>
            <span className={`hidden sm:inline text-xs sm:text-sm font-mono font-bold ${triggeredCount > 0 ? 'text-rose-200' : 'text-rose-300'}`}>{triggeredPct}%</span>
          </div>
          <div className="mt-3 w-full h-1.5 rounded-full bg-[#061322] border border-white/15 overflow-hidden">
            <div
              className="h-full rounded-full bg-gradient-to-r from-rose-500 to-red-600 transition-all duration-500"
              style={{ width: `${triggeredPct}%` }}
            />
          </div>
        </div>
      </div>

      {/* Offline Card */}
      <div
        onClick={() => onSelectFilter('OFFLINE')}
        className={`bg-gradient-to-br from-[#0C2139] via-[#091B2E] to-[#061322] p-4 sm:p-5 rounded-3xl border transition-all duration-150 cursor-pointer shadow-[0_14px_34px_rgba(0,0,0,0.45)] hover:-translate-y-0.5 hover:shadow-[0_18px_40px_rgba(148,163,184,0.2)] min-h-[116px] sm:min-h-[136px] flex flex-col justify-between active:scale-[0.97] ${
          selectedFilter === 'OFFLINE'
            ? 'ring-2 ring-slate-300 border-slate-300/70 shadow-[0_14px_34px_rgba(148,163,184,0.22)]'
            : 'border-white/20 hover:border-slate-300/50'
        }`}
      >
        <div className="flex items-center justify-between gap-1.5">
          <span className="text-xs sm:text-sm font-bold text-slate-200 uppercase tracking-wider truncate">
            Offline
          </span>
          <div className="w-9 h-9 sm:w-11 sm:h-11 rounded-xl sm:rounded-2xl bg-white/10 border border-white/20 text-slate-200 flex items-center justify-center shrink-0">
            <WifiOff className="w-4 h-4 sm:w-5 sm:h-5" />
          </div>
        </div>
        <div className="mt-2 sm:mt-3">
          <div className="flex items-baseline justify-between gap-1.5 sm:gap-2">
            <div className="flex items-baseline gap-2">
              <span className="text-3xl sm:text-4xl font-extrabold text-white font-mono leading-none">{offlineCount}</span>
              <span className="text-xs sm:text-sm text-slate-200 font-medium truncate">&gt; 15s Ping</span>
            </div>
            <span className="hidden sm:inline text-xs sm:text-sm font-mono font-bold text-slate-200">{offlinePct}%</span>
          </div>
          <div className="mt-3 w-full h-1.5 rounded-full bg-[#061322] border border-white/15 overflow-hidden">
            <div
              className="h-full rounded-full bg-gradient-to-r from-slate-300 to-amber-400/80 transition-all duration-500"
              style={{ width: `${offlinePct}%` }}
            />
          </div>
        </div>
      </div>
    </div>
  );
};
