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
      {/* Total Card (Indigo-Blue Highlight Card Gaya Referensi) */}
      <div
        onClick={() => onSelectFilter('ALL')}
        className={`bg-gradient-to-br from-[#142D5C] via-[#0F2349] to-[#091630] p-3.5 sm:p-5 rounded-3xl border transition-all cursor-pointer shadow-[0_14px_34px_rgba(0,0,0,0.45)] hover:shadow-[0_16px_40px_rgba(34,211,238,0.16)] min-h-[104px] sm:min-h-[126px] flex flex-col justify-between active:scale-[0.98] ${
          selectedFilter === 'ALL'
            ? 'ring-2 ring-cyan-400 border-cyan-400/70 shadow-[0_0_24px_rgba(34,211,238,0.25)]'
            : 'border-[#254A85] hover:border-cyan-400/50'
        }`}
      >
        <div className="flex items-center justify-between gap-1">
          <span className="text-[10px] sm:text-xs font-bold text-[#9ABCE0] uppercase tracking-wider truncate">
            Total Bank
          </span>
          <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-xl sm:rounded-2xl bg-cyan-400/15 border border-cyan-300/30 flex items-center justify-center text-cyan-300 shrink-0 shadow-[0_0_12px_rgba(34,211,238,0.2)]">
            <Building2 className="w-4 h-4 sm:w-5 sm:h-5" />
          </div>
        </div>
        <div className="mt-1.5 sm:mt-2.5">
          <div className="flex items-baseline justify-between gap-1 sm:gap-2">
            <div className="flex items-baseline gap-1.5">
              <span className="text-2xl sm:text-3xl font-extrabold text-white font-mono leading-none">{total}</span>
              <span className="text-[10px] sm:text-xs text-[#9ABCE0] font-medium truncate">Titik Pasang</span>
            </div>
            <span className="hidden sm:inline text-[10px] font-mono font-bold text-cyan-300">100%</span>
          </div>
          <div className="mt-2.5 w-full h-1.5 rounded-full bg-[#071329] overflow-hidden border border-white/5">
            <div className="h-full rounded-full bg-gradient-to-r from-blue-500 via-cyan-400 to-teal-300 w-full shadow-[0_0_10px_rgba(34,211,238,0.6)]" />
          </div>
        </div>
      </div>

      {/* Standby Card (Glowing Aqua / Teal Gaya Referensi) */}
      <div
        onClick={() => onSelectFilter('STANDBY')}
        className={`bg-gradient-to-br from-[#0B223D] via-[#081A30] to-[#061324] p-3.5 sm:p-5 rounded-3xl border transition-all cursor-pointer shadow-[0_14px_34px_rgba(0,0,0,0.45)] hover:shadow-[0_16px_40px_rgba(45,212,191,0.16)] min-h-[104px] sm:min-h-[126px] flex flex-col justify-between active:scale-[0.98] ${
          selectedFilter === 'STANDBY'
            ? 'ring-2 ring-teal-400 border-teal-400/70 shadow-[0_0_24px_rgba(45,212,191,0.25)]'
            : 'border-[#18385E] hover:border-teal-400/50'
        }`}
      >
        <div className="flex items-center justify-between gap-1">
          <span className="text-[10px] sm:text-xs font-bold text-teal-300 uppercase tracking-wider truncate">
            Standby <span className="hidden xs:inline">(Aman)</span>
          </span>
          <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-xl sm:rounded-2xl bg-teal-400/15 border border-teal-300/30 text-teal-300 flex items-center justify-center shrink-0 shadow-[0_0_12px_rgba(45,212,191,0.2)]">
            <ShieldCheck className="w-4 h-4 sm:w-5 sm:h-5" />
          </div>
        </div>
        <div className="mt-1.5 sm:mt-2.5">
          <div className="flex items-baseline justify-between gap-1 sm:gap-2">
            <div className="flex items-baseline gap-1.5">
              <span className="text-2xl sm:text-3xl font-extrabold text-teal-300 font-mono leading-none">{standbyCount}</span>
              <span className="text-[10px] sm:text-xs text-[#85A6C7] font-medium truncate">Alat Siaga</span>
            </div>
            <span className="hidden sm:inline text-[10px] font-mono font-bold text-teal-300">{standbyPct}%</span>
          </div>
          <div className="mt-2.5 w-full h-1.5 rounded-full bg-[#05101F] overflow-hidden border border-white/5">
            <div
              className="h-full rounded-full bg-gradient-to-r from-teal-400 to-cyan-300 transition-all duration-500 shadow-[0_0_10px_rgba(45,212,191,0.6)]"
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
            ? 'bg-gradient-to-br from-rose-950/95 via-[#280A17] to-[#16060E] border-rose-500 ring-2 ring-rose-500 shadow-[0_0_30px_rgba(244,63,94,0.38)] animate-pulse'
            : selectedFilter === 'TRIGGERED'
            ? 'bg-gradient-to-br from-[#0B223D] to-[#061324] ring-2 ring-rose-500 border-rose-500/70 shadow-[0_0_22px_rgba(244,63,94,0.2)]'
            : 'bg-gradient-to-br from-[#0B223D] via-[#081A30] to-[#061324] border-[#18385E] hover:border-rose-400/50 shadow-[0_14px_34px_rgba(0,0,0,0.45)]'
        }`}
      >
        <div className="flex items-center justify-between gap-1">
          <span className={`text-[10px] sm:text-xs font-bold uppercase tracking-wider truncate ${triggeredCount > 0 ? 'text-rose-300' : 'text-[#85A6C7]'}`}>
            Bahaya
          </span>
          <div className={`w-8 h-8 sm:w-10 sm:h-10 rounded-xl sm:rounded-2xl flex items-center justify-center shrink-0 ${triggeredCount > 0 ? 'bg-rose-600 text-white animate-bounce shadow-[0_0_16px_rgba(244,63,94,0.6)]' : 'bg-rose-500/15 border border-rose-400/25 text-rose-400'}`}>
            <AlertTriangle className="w-4 h-4 sm:w-5 sm:h-5" />
          </div>
        </div>
        <div className="mt-1.5 sm:mt-2.5">
          <div className="flex items-baseline justify-between gap-1 sm:gap-2">
            <div className="flex items-baseline gap-1.5">
              <span className={`text-2xl sm:text-3xl font-extrabold font-mono leading-none ${triggeredCount > 0 ? 'text-rose-300' : 'text-white'}`}>
                {triggeredCount}
              </span>
              <span className={`text-[10px] sm:text-xs font-bold truncate ${triggeredCount > 0 ? 'text-rose-300 font-extrabold' : 'text-[#6E90B2]'}`}>
                {triggeredCount > 0 ? 'DARURAT!' : 'Nihil'}
              </span>
            </div>
            <span className={`hidden sm:inline text-[10px] font-mono font-bold ${triggeredCount > 0 ? 'text-rose-300' : 'text-[#5E81A2]'}`}>{triggeredPct}%</span>
          </div>
          <div className="mt-2.5 w-full h-1.5 rounded-full bg-[#05101F] overflow-hidden border border-white/5">
            <div
              className="h-full rounded-full bg-gradient-to-r from-rose-500 to-amber-400 transition-all duration-500"
              style={{ width: `${triggeredPct}%` }}
            />
          </div>
        </div>
      </div>

      {/* Offline Card */}
      <div
        onClick={() => onSelectFilter('OFFLINE')}
        className={`bg-gradient-to-br from-[#0B223D] via-[#081A30] to-[#061324] p-3.5 sm:p-5 rounded-3xl border transition-all cursor-pointer shadow-[0_14px_34px_rgba(0,0,0,0.45)] hover:shadow-[0_16px_38px_rgba(99,102,241,0.15)] min-h-[104px] sm:min-h-[126px] flex flex-col justify-between active:scale-[0.98] ${
          selectedFilter === 'OFFLINE'
            ? 'ring-2 ring-indigo-400 border-indigo-400/70 shadow-[0_0_22px_rgba(99,102,241,0.22)]'
            : 'border-[#18385E] hover:border-indigo-400/45'
        }`}
      >
        <div className="flex items-center justify-between gap-1">
          <span className="text-[10px] sm:text-xs font-bold text-[#85A6C7] uppercase tracking-wider truncate">
            Offline
          </span>
          <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-xl sm:rounded-2xl bg-[#102947] border border-[#1E436E] text-[#8EB0D0] flex items-center justify-center shrink-0">
            <WifiOff className="w-4 h-4 sm:w-5 sm:h-5" />
          </div>
        </div>
        <div className="mt-1.5 sm:mt-2.5">
          <div className="flex items-baseline justify-between gap-1 sm:gap-2">
            <div className="flex items-baseline gap-1.5">
              <span className="text-2xl sm:text-3xl font-extrabold text-[#D0E2F5] font-mono leading-none">{offlineCount}</span>
              <span className="text-[10px] sm:text-xs text-[#6E90B2] font-medium truncate">&gt; 15s Ping</span>
            </div>
            <span className="hidden sm:inline text-[10px] font-mono font-bold text-[#7F9FBF]">{offlinePct}%</span>
          </div>
          <div className="mt-2.5 w-full h-1.5 rounded-full bg-[#05101F] overflow-hidden border border-white/5">
            <div
              className="h-full rounded-full bg-gradient-to-r from-indigo-400 to-blue-400 transition-all duration-500"
              style={{ width: `${offlinePct}%` }}
            />
          </div>
        </div>
      </div>
    </div>
  );
};
