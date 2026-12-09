'use client';

import React, { Component, useState } from 'react';
import dynamic from 'next/dynamic';
import { Radio, AlertTriangle, RotateCcw } from 'lucide-react';
import type { BankMarkerData } from './MapDashboard';
import { PoliceStation } from '@/types/bems';

interface MapWrapperProps {
  banks?: BankMarkerData[];
  policeStations?: PoliceStation[];
  height?: string;
  className?: string;
}

class MapErrorBoundary extends Component<
  { children: React.ReactNode; onRetry: () => void },
  { hasError: boolean }
> {
  constructor(props: { children: React.ReactNode; onRetry: () => void }) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(error: Error) {
    console.error('Map rendering error:', error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="relative w-full h-[78vh] min-h-[640px] rounded-2xl overflow-hidden border border-rose-500/40 bg-[#071320] flex flex-col items-center justify-center p-6 text-center select-none shadow-2xl">
          <div className="w-12 h-12 rounded-2xl bg-rose-500/20 border border-rose-400/40 flex items-center justify-center mb-4">
            <AlertTriangle className="w-6 h-6 text-rose-400" />
          </div>
          <h3 className="text-lg font-bold text-white">Gagal Memuat Peta GIS Radar</h3>
          <p className="text-xs sm:text-sm text-slate-200 max-w-md mt-1.5 mb-5">
            Terjadi gangguan saat memuat modul peta. Klik tombol di bawah untuk memuat ulang peta secara langsung.
          </p>
          <button
            type="button"
            onClick={() => {
              this.setState({ hasError: false });
              this.props.onRetry();
            }}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-sm border border-amber-300 transition-all cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
            <span>Muat Ulang Peta</span>
          </button>
        </div>
      );
    }
    return this.props.children;
  }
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
  const [retryKey, setRetryKey] = useState(0);

  return (
    <MapErrorBoundary onRetry={() => setRetryKey((k) => k + 1)}>
      <DynamicMapDashboard
        key={retryKey}
        banks={banks}
        policeStations={policeStations}
        height={height}
        className={className}
      />
    </MapErrorBoundary>
  );
};

export default MapWrapper;
