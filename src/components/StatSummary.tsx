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
      {/* Total Card (Pearl Ice-Blue Gradient Card) */}
      <div
        onClick={() => onSelectFilter('ALL')}
        className={`bg-gradient-to-br from-white via-[#F6FAFF] to-[#E5F0FC] p-3.5 sm:p-5 rounded-3xl border transition-all cursor-pointer shadow-[0_12px_30px_rgba(8,25,48,0.18)] hover:shadow-[0_16px_38px_rgba(8,25,48,0.24)] min-h-[104px] sm:min-h-[126px] flex flex-col justify-between active:scale-[0.98] ${
          selectedFilter === 'ALL'
            ? 'ring-2 ring-cyan-400 border-cyan-300 shadow-[0_14px_34px_rgba(6,182,212,0.28)]'
            : 'border-white/90 hover:border-cyan-300'
        }`}
      >
        <div className="flex items-center justify-between gap-1">
          <span className="text-[10px] sm:text-xs font-bold text-[#3C5878] uppercase tracking-wider truncate">
            Total Bank
          </span>
          <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-xl sm:rounded-2xl bg-gradient-to-br from-cyan-50 to-sky-100 border border-cyan-200/80 flex items-center justify-center text-[#0B2545] shrink-0 shadow-2xs">
            <Building2 className="w-4 h-4 sm:w-5 sm:h-5 text-cyan-700" />
          </div>
        </div>
        <div className="mt-1.5 sm:mt-2.5">
          <div className="flex items-baseline justify-between gap-1 sm:gap-2">
            <div className="flex items-baseline gap-1.5">
              <span className="text-2xl sm:text-3xl font-extrabold text-[#0B223D] font-mono leading-none">{total}</span>
              <span className="text-[10px] sm:text-xs text-slate-500 font-medium truncate">Titik Pasang</span>
            </div>
            <span className="hidden sm:inline text-[10px] font-mono font-bold text-cyan-700">100%</span>
          </div>
          <div className="mt-2.5 w-full h-1.5 rounded-full bg-[#DCE8F6] overflow-hidden">
            <div className="h-full rounded-full bg-gradient-to-r from-sky-500 via-cyan-400 to-teal-400 w-full" />
          </div>
        </div>
      </div>

      {/* Standby Card (Pearl Aqua-Teal Gradient Card) */}
      <div
        onClick={() => onSelectFilter('STANDBY')}
        className={`bg-gradient-to-br from-white via-[#F4FCFA] to-[#E1F6F1] p-3.5 sm:p-5 rounded-3xl border transition-all cursor-pointer shadow-[0_12px_30px_rgba(8,25,48,0.18)] hover:shadow-[0_16px_38px_rgba(20,184,166,0.22)] min-h-[104px] sm:min-h-[126px] flex flex-col justify-between active:scale-[0.98] ${
          selectedFilter === 'STANDBY'
            ? 'ring-2 ring-teal-400 border-teal-300 shadow-[0_14px_34px_rgba(20,184,166,0.28)]'
            : 'border-white/90 hover:border-teal-300'
        }`}
      >
        <div className="flex items-center justify-between gap-1">
          <span className="text-[10px] sm:text-xs font-bold text-teal-800 uppercase tracking-wider truncate">
            Standby <span className="hidden xs:inline">(Aman)</span>
          </span>
          <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-xl sm:rounded-2xl bg-gradient-to-br from-teal-50 to-cyan-100 border border-teal-200/80 text-teal-700 flex items-center justify-center shrink-0 shadow-2xs">
            <ShieldCheck className="w-4 h-4 sm:w-5 sm:h-5" />
          </div>
        </div>
        <div className="mt-1.5 sm:mt-2.5">
          <div className="flex items-baseline justify-between gap-1 sm:gap-2">
            <div className="flex items-baseline gap-1.5">
              <span className="text-2xl sm:text-3xl font-extrabold text-teal-700 font-mono leading-none">{standbyCount}</span>
              <span className="text-[10px] sm:text-xs text-teal-700/80 font-medium truncate">Alat Siaga</span>
            </div>
            <span className="hidden sm:inline text-[10px] font-mono font-bold text-teal-700">{standbyPct}%</span>
          </div>
          <div className="mt-2.5 w-full h-1.5 rounded-full bg-[#D7ECE8] overflow-hidden">
            <div
              className="h-full rounded-full bg-gradient-to-r from-teal-500 to-cyan-400 transition-all duration-500"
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
            ? 'bg-gradient-to-br from-white via-rose-50 to-red-100 border-red-500 ring-2 ring-red-500 shadow-[0_12px_32px_rgba(220,38,38,0.28)] animate-pulse'
            : selectedFilter === 'TRIGGERED'
            ? 'bg-gradient-to-br from-white via-[#F6FAFF] to-[#E5F0FC] ring-2 ring-rose-400 border-rose-300 shadow-[0_14px_34px_rgba(244,63,94,0.2)]'
            : 'bg-gradient-to-br from-white via-[#F8FAFD] to-[#E9F1FA] border-white/90 hover:border-rose-300 shadow-[0_12px_30px_rgba(8,25,48,0.18)]'
        }`}
      >
        <div className="flex items-center justify-between gap-1">
          <span className={`text-[10px] sm:text-xs font-bold uppercase tracking-wider truncate ${triggeredCount > 0 ? 'text-red-700' : 'text-[#3C5878]'}`}>
            Bahaya
          </span>
          <div className={`w-8 h-8 sm:w-10 sm:h-10 rounded-xl sm:rounded-2xl flex items-center justify-center shrink-0 ${triggeredCount > 0 ? 'bg-red-600 text-white animate-bounce shadow-md shadow-red-600/35' : 'bg-gradient-to-br from-rose-50 to-red-100 border border-rose-200/80 text-rose-600'}`}>
            <AlertTriangle className="w-4 h-4 sm:w-5 sm:h-5" />
          </div>
        </div>
        <div className="mt-1.5 sm:mt-2.5">
          <div className="flex items-baseline justify-between gap-1 sm:gap-2">
            <div className="flex items-baseline gap-1.5">
              <span className={`text-2xl sm:text-3xl font-extrabold font-mono leading-none ${triggeredCount > 0 ? 'text-red-700' : 'text-[#0B223D]'}`}>
                {triggeredCount}
              </span>
              <span className={`text-[10px] sm:text-xs font-bold truncate ${triggeredCount > 0 ? 'text-red-700 font-extrabold' : 'text-slate-500'}`}>
                {triggeredCount > 0 ? 'DARURAT!' : 'Nihil'}
              </span>
            </div>
            <span className={`hidden sm:inline text-[10px] font-mono font-bold ${triggeredCount > 0 ? 'text-red-700' : 'text-slate-500'}`}>{triggeredPct}%</span>
          </div>
          <div className="mt-2.5 w-full h-1.5 rounded-full bg-[#DCE6F3] overflow-hidden">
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
        className={`bg-gradient-to-br from-white via-[#F6FAFF] to-[#E6EFF9] p-3.5 sm:p-5 rounded-3xl border transition-all cursor-pointer shadow-[0_12px_30px_rgba(8,25,48,0.18)] hover:shadow-[0_16px_38px_rgba(8,25,48,0.24)] min-h-[104px] sm:min-h-[126px] flex flex-col justify-between active:scale-[0.98] ${
          selectedFilter === 'OFFLINE'
            ? 'ring-2 ring-slate-400 border-slate-300 shadow-[0_14px_34px_rgba(100,116,139,0.25)]'
            : 'border-white/90 hover:border-slate-300'
        }`}
      >
        <div className="flex items-center justify-between gap-1">
          <span className="text-[10px] sm:text-xs font-bold text-[#3C5878] uppercase tracking-wider truncate">
            Offline
          </span>
          <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-xl sm:rounded-2xl bg-gradient-to-br from-slate-100 to-blue-50 border border-slate-200 text-slate-600 flex items-center justify-center shrink-0">
            <WifiOff className="w-4 h-4 sm:w-5 sm:h-5" />
          </div>
        </div>
        <div className="mt-1.5 sm:mt-2.5">
          <div className="flex items-baseline justify-between gap-1 sm:gap-2">
            <div className="flex items-baseline gap-1.5">
              <span className="text-2xl sm:text-3xl font-extrabold text-[#1E3756] font-mono leading-none">{offlineCount}</span>
              <span className="text-[10px] sm:text-xs text-slate-500 font-medium truncate">&gt; 15s Ping</span>
            </div>
            <span className="hidden sm:inline text-[10px] font-mono font-bold text-slate-500">{offlinePct}%</span>
          </div>
          <div className="mt-2.5 w-full h-1.5 rounded-full bg-[#DCE6F3] overflow-hidden">
            <div
              className="h-full rounded-full bg-gradient-to-r from-slate-400 to-blue-400 transition-all duration-500"
              style={{ width: `${offlinePct}%` }}
            />
          </div>
        </div>
      </div>
    </div>
  );
};
