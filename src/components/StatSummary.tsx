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
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-4 mb-3.5 sm:mb-6">
      {/* Total Card (Midnight Navy & Amber Gold Card) */}
      <div
        onClick={() => onSelectFilter('ALL')}
        className={`bg-gradient-to-br from-[#0C2139] via-[#091B2E] to-[#061322] p-3.5 sm:p-5 rounded-3xl border transition-all cursor-pointer shadow-[0_14px_34px_rgba(0,0,0,0.45)] hover:shadow-[0_18px_40px_rgba(245,158,11,0.16)] min-h-[104px] sm:min-h-[126px] flex flex-col justify-between active:scale-[0.98] ${
          selectedFilter === 'ALL'
            ? 'ring-2 ring-amber-400 border-amber-400/60 shadow-[0_14px_34px_rgba(245,158,11,0.22)]'
            : 'border-white/15 hover:border-amber-400/45'
        }`}
      >
        <div className="flex items-center justify-between gap-1">
          <span className="text-[10px] sm:text-xs font-bold text-amber-300 uppercase tracking-wider truncate">
            Total Bank
          </span>
          <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-xl sm:rounded-2xl bg-amber-500/15 border border-amber-400/35 flex items-center justify-center text-amber-400 shrink-0">
            <Building2 className="w-4 h-4 sm:w-5 sm:h-5 text-amber-400" />
          </div>
        </div>
        <div className="mt-1.5 sm:mt-2.5">
          <div className="flex items-baseline justify-between gap-1 sm:gap-2">
            <div className="flex items-baseline gap-1.5">
              <span className="text-2xl sm:text-3xl font-extrabold text-white font-mono leading-none">{total}</span>
              <span className="text-[10px] sm:text-xs text-blue-200/75 font-medium truncate">Titik Pasang</span>
            </div>
            <span className="hidden sm:inline text-[10px] font-mono font-bold text-amber-400">100%</span>
          </div>
          <div className="mt-2.5 w-full h-1.5 rounded-full bg-[#061322] border border-white/10 overflow-hidden">
            <div className="h-full rounded-full bg-gradient-to-r from-amber-500 via-amber-400 to-yellow-300 w-full" />
          </div>
        </div>
      </div>

      {/* Standby Card (Midnight Navy & Emerald Card) */}
      <div
        onClick={() => onSelectFilter('STANDBY')}
        className={`bg-gradient-to-br from-[#0C2139] via-[#091B2E] to-[#061322] p-3.5 sm:p-5 rounded-3xl border transition-all cursor-pointer shadow-[0_14px_34px_rgba(0,0,0,0.45)] hover:shadow-[0_18px_40px_rgba(16,185,129,0.16)] min-h-[104px] sm:min-h-[126px] flex flex-col justify-between active:scale-[0.98] ${
          selectedFilter === 'STANDBY'
            ? 'ring-2 ring-emerald-400 border-emerald-400/60 shadow-[0_14px_34px_rgba(16,185,129,0.22)]'
            : 'border-white/15 hover:border-emerald-400/45'
        }`}
      >
        <div className="flex items-center justify-between gap-1">
          <span className="text-[10px] sm:text-xs font-bold text-emerald-300 uppercase tracking-wider truncate">
            Standby <span className="hidden xs:inline">(Aman)</span>
          </span>
          <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-xl sm:rounded-2xl bg-emerald-500/15 border border-emerald-400/35 text-emerald-400 flex items-center justify-center shrink-0">
            <ShieldCheck className="w-4 h-4 sm:w-5 sm:h-5" />
          </div>
        </div>
        <div className="mt-1.5 sm:mt-2.5">
          <div className="flex items-baseline justify-between gap-1 sm:gap-2">
            <div className="flex items-baseline gap-1.5">
              <span className="text-2xl sm:text-3xl font-extrabold text-emerald-400 font-mono leading-none">{standbyCount}</span>
              <span className="text-[10px] sm:text-xs text-emerald-200/75 font-medium truncate">Alat Siaga</span>
            </div>
            <span className="hidden sm:inline text-[10px] font-mono font-bold text-emerald-400">{standbyPct}%</span>
          </div>
          <div className="mt-2.5 w-full h-1.5 rounded-full bg-[#061322] border border-white/10 overflow-hidden">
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
        className={`p-3.5 sm:p-5 rounded-3xl border transition-all cursor-pointer min-h-[104px] sm:min-h-[126px] flex flex-col justify-between active:scale-[0.98] ${
          triggeredCount > 0
            ? 'bg-gradient-to-br from-rose-950/95 via-[#220B13] to-[#13060B] border-red-500 ring-2 ring-red-500 shadow-[0_14px_34px_rgba(220,38,38,0.35)] animate-pulse'
            : selectedFilter === 'TRIGGERED'
            ? 'bg-gradient-to-br from-[#0C2139] via-[#091B2E] to-[#061322] ring-2 ring-rose-400 border-rose-400/60 shadow-[0_14px_34px_rgba(244,63,94,0.22)]'
            : 'bg-gradient-to-br from-[#0C2139] via-[#091B2E] to-[#061322] border-white/15 hover:border-rose-400/45 shadow-[0_14px_34px_rgba(0,0,0,0.45)]'
        }`}
      >
        <div className="flex items-center justify-between gap-1">
          <span className={`text-[10px] sm:text-xs font-bold uppercase tracking-wider truncate ${triggeredCount > 0 ? 'text-rose-200' : 'text-rose-300'}`}>
            Bahaya
          </span>
          <div className={`w-8 h-8 sm:w-10 sm:h-10 rounded-xl sm:rounded-2xl flex items-center justify-center shrink-0 ${triggeredCount > 0 ? 'bg-red-600 text-white animate-bounce shadow-md shadow-red-600/40' : 'bg-rose-500/15 border border-rose-400/35 text-rose-400'}`}>
            <AlertTriangle className="w-4 h-4 sm:w-5 sm:h-5" />
          </div>
        </div>
        <div className="mt-1.5 sm:mt-2.5">
          <div className="flex items-baseline justify-between gap-1 sm:gap-2">
            <div className="flex items-baseline gap-1.5">
              <span className={`text-2xl sm:text-3xl font-extrabold font-mono leading-none ${triggeredCount > 0 ? 'text-rose-300' : 'text-white'}`}>
                {triggeredCount}
              </span>
              <span className={`text-[10px] sm:text-xs font-bold truncate ${triggeredCount > 0 ? 'text-rose-200 font-extrabold' : 'text-blue-200/75'}`}>
                {triggeredCount > 0 ? 'DARURAT!' : 'Nihil'}
              </span>
            </div>
            <span className={`hidden sm:inline text-[10px] font-mono font-bold ${triggeredCount > 0 ? 'text-rose-300' : 'text-rose-300/80'}`}>{triggeredPct}%</span>
          </div>
          <div className="mt-2.5 w-full h-1.5 rounded-full bg-[#061322] border border-white/10 overflow-hidden">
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
        className={`bg-gradient-to-br from-[#0C2139] via-[#091B2E] to-[#061322] p-3.5 sm:p-5 rounded-3xl border transition-all cursor-pointer shadow-[0_14px_34px_rgba(0,0,0,0.45)] hover:shadow-[0_18px_40px_rgba(148,163,184,0.14)] min-h-[104px] sm:min-h-[126px] flex flex-col justify-between active:scale-[0.98] ${
          selectedFilter === 'OFFLINE'
            ? 'ring-2 ring-slate-300 border-slate-300/60 shadow-[0_14px_34px_rgba(148,163,184,0.22)]'
            : 'border-white/15 hover:border-slate-400/45'
        }`}
      >
        <div className="flex items-center justify-between gap-1">
          <span className="text-[10px] sm:text-xs font-bold text-slate-300 uppercase tracking-wider truncate">
            Offline
          </span>
          <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-xl sm:rounded-2xl bg-white/5 border border-white/15 text-slate-300 flex items-center justify-center shrink-0">
            <WifiOff className="w-4 h-4 sm:w-5 sm:h-5" />
          </div>
        </div>
        <div className="mt-1.5 sm:mt-2.5">
          <div className="flex items-baseline justify-between gap-1 sm:gap-2">
            <div className="flex items-baseline gap-1.5">
              <span className="text-2xl sm:text-3xl font-extrabold text-white font-mono leading-none">{offlineCount}</span>
              <span className="text-[10px] sm:text-xs text-blue-200/75 font-medium truncate">&gt; 15s Ping</span>
            </div>
            <span className="hidden sm:inline text-[10px] font-mono font-bold text-slate-300">{offlinePct}%</span>
          </div>
          <div className="mt-2.5 w-full h-1.5 rounded-full bg-[#061322] border border-white/10 overflow-hidden">
            <div
              className="h-full rounded-full bg-gradient-to-r from-slate-400 to-amber-400/70 transition-all duration-500"
              style={{ width: `${offlinePct}%` }}
            />
          </div>
        </div>
      </div>
    </div>
  );
};
