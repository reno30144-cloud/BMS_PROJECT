'use client';

import React from 'react';
import dynamic from 'next/dynamic';
import { Radio } from 'lucide-react';
import type { BankMarkerData } from './MapDashboard';
import { PoliceStation } from '@/types/bems';

interface MapWrapperProps {
  banks?: BankMarkerData[];
  policeStations?: PoliceStation[];
  height?: string;
  className?: string;
}

// ============================================================================
// Dynamic Import dengan SSR Disabled ({ ssr: false })
// ============================================================================
// React-Leaflet membutuhkan objek `window` dan DOM browser untuk inisialisasi.
// Memuatnya secara SSR di Node.js akan memicu error "window is not defined".
const DynamicMapDashboard = dynamic(
  () => import('./MapDashboard').then((mod) => mod.MapDashboard),
  {
    ssr: false,
    loading: () => (
      <div className="relative w-full h-[78vh] min-h-[640px] rounded-2xl overflow-hidden border border-white/15 bg-[#071320] flex flex-col items-center justify-center p-6 text-center select-none shadow-2xl">
        {/* Radar Pulse Effect */}
        <div className="relative flex items-center justify-center mb-5">
          <div className="w-16 h-16 rounded-full border border-amber-400/35 animate-ping absolute" />
          <div className="w-12 h-12 rounded-full border-2 border-amber-500/20 border-t-amber-400 animate-spin" />
          <div className="w-8 h-8 rounded-full bg-amber-500/15 flex items-center justify-center absolute">
            <Radio className="w-4 h-4 text-amber-400" />
          </div>
        </div>

        {/* Loading Texts */}
        <h3 className="text-base sm:text-lg font-bold text-white tracking-wide">
          Memuat Peta Pemantauan BEMS...
        </h3>
        <p className="text-xs sm:text-sm text-slate-200 max-w-sm mt-1.5 leading-relaxed">
          Menginisialisasi modul GIS, batas wilayah kecamatan Bandar Lampung, dan telemetri lokasi perbankan &amp; polsek.
        </p>

        {/* Skeleton Shimmer Pill */}
        <div className="mt-4 flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#091B2E] border border-amber-400/40 text-xs text-amber-200 font-mono">
          <span className="w-2 h-2 rounded-full bg-amber-400 animate-pulse" />
          Menyiapkan Map Engine...
        </div>
      </div>
    ),
  }
);

export const MapWrapper: React.FC<MapWrapperProps> = ({
  banks,
  policeStations,
  height,
  className,
}) => {
  return (
    <DynamicMapDashboard
      banks={banks}
      policeStations={policeStations}
      height={height}
      className={className}
    />
  );
};

export default MapWrapper;
