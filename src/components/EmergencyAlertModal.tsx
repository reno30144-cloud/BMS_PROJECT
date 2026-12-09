'use client';

import React, { useState, useEffect } from 'react';
import { Device } from '@/types/bems';
import {
  AlertTriangle,
  PhoneCall,
  MapPin,
  ShieldAlert,
  Radio,
  X,
  Clock,
  Building2,
  Navigation,
  ExternalLink,
  Volume2,
  VolumeX,
  Car,
  Compass,
  Flame,
  ShieldCheck,
  CheckCircle2,
} from 'lucide-react';
import { POLRESTA_HQ_POSITION, calculateDistanceKm } from '@/lib/geo-utils';
import { alarmAudio, SirenMode } from '@/lib/audio-alert';

interface EmergencyAlertModalProps {
  device: Device | null;
  isOpen: boolean;
  onClose: () => void;
  onOpenReset: (device: Device) => void;
  onViewMap?: () => void;
  variant?: 'modal' | 'panel';
}

export const EmergencyAlertModal: React.FC<EmergencyAlertModalProps> = ({
  device,
  isOpen,
  onClose,
  onOpenReset,
  onViewMap,
  variant = 'modal',
}) => {
  const [nowWib, setNowWib] = useState<string>('');
  const [elapsedSec, setElapsedSec] = useState<number>(0);
  const [sirenMode, setSirenMode] = useState<SirenMode>('wail');
  const [isMuted, setIsMuted] = useState<boolean>(false);

  // Subscribe to alarm audio state
  useEffect(() => {
    const unsubscribe = alarmAudio.subscribe((state) => {
      setSirenMode(state.mode);
      setIsMuted(state.isMuted);
    });
    return () => unsubscribe();
  }, []);

  // Update real-time clock & elapsed time
  useEffect(() => {
    const updateTime = () => {
      setNowWib(
        new Date().toLocaleTimeString('id-ID', {
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit',
        }) + ' WIB'
      );

      if (device?.lastTriggeredAt) {
        const diff = Math.max(0, Math.floor((Date.now() - new Date(device.lastTriggeredAt).getTime()) / 1000));
        setElapsedSec(diff);
      }
    };

    updateTime();
    const timer = setInterval(updateTime, 1000);
    return () => clearInterval(timer);
  }, [device?.lastTriggeredAt]);

  useEffect(() => {
    if (variant !== 'modal') return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen) onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose, variant]);

  if (!isOpen || !device) return null;

  // Koordinat bank & kalkulasi rute dari Mako Polresta
  const bankLat = device.bank?.latitude ?? -5.429;
  const bankLng = device.bank?.longitude ?? 105.261;
  const straightDist = calculateDistanceKm(POLRESTA_HQ_POSITION, [bankLat, bankLng]);
  const roadDistKm = Math.round(straightDist * 1.28 * 10) / 10;
  const etaMinutes = Math.max(2, Math.round((roadDistKm / 48) * 60));

  const googleMapsUrl = `https://www.google.com/maps/dir/?api=1&origin=${POLRESTA_HQ_POSITION[0]},${POLRESTA_HQ_POSITION[1]}&destination=${bankLat},${bankLng}&travelmode=driving`;

  const formatElapsed = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${m > 0 ? `${m}m ` : ''}${s}s yang lalu`;
  };

  const isPanel = variant === 'panel';

  const cardContent = (
      <div
        className={`relative w-full bg-[#091B2E] rounded-3xl shadow-2xl border-2 border-red-500 overflow-hidden text-white flex flex-col ${
          isPanel
            ? 'h-full lg:max-h-[clamp(650px,calc(100dvh-185px),980px)] animate-in fade-in duration-150'
            : 'max-w-2xl transform animate-in zoom-in-95 duration-150 max-h-[92dvh]'
        }`}
        onClick={(e) => e.stopPropagation()}
      >
        
        {/* Top Header: Solid Police Red Alert */}
        <div className="relative bg-red-600 text-white p-4 sm:p-6 border-b border-red-700 overflow-hidden shrink-0">
          <div className="relative z-10 flex items-start justify-between gap-3 sm:gap-4">
            <div className="flex items-center gap-3 sm:gap-3.5 min-w-0">
              {/* Radar Beacon Icon */}
              <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-xl sm:rounded-2xl bg-white text-red-600 flex items-center justify-center shadow-lg shadow-black/10 shrink-0">
                <AlertTriangle className="w-5 h-5 sm:w-6 sm:h-6 text-red-600 animate-bounce" />
              </div>

              <div className="min-w-0">
                <div className="flex items-center gap-1.5 sm:gap-2 flex-wrap">
                  <span className="px-2 sm:px-2.5 py-0.5 rounded-full text-[9px] sm:text-[10px] font-black uppercase tracking-wider bg-red-800 text-white shadow-xs flex items-center gap-1">
                    <span className="w-1.5 h-1.5 rounded-full bg-white"></span>
                    PERINGATAN DARURAT
                  </span>
                  <span className="text-[10px] sm:text-xs font-mono font-bold text-red-100 bg-red-700 px-1.5 sm:px-2 py-0.5 rounded border border-red-500">
                    UID: {device.deviceUid}
                  </span>
                </div>
                <h3 className="text-base sm:text-xl font-black text-white tracking-wide mt-1 truncate">
                  SINYAL PANIC BUTTON TERVERIFIKASI
                </h3>
                <p className="text-xs sm:text-sm text-red-100 font-medium truncate">
                  Pusat Komando SPKT • Polresta Bandar Lampung
                </p>
              </div>
            </div>

            <button
              onClick={onClose}
              className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-white/10 hover:bg-white/20 text-white flex items-center justify-center transition-colors shrink-0 border border-white/20 cursor-pointer"
              title="Tutup Notifikasi"
            >
              <X className="w-4 h-4 sm:w-5 sm:h-5" />
            </button>
          </div>

          {/* Siren Status & Audio Mode Controls */}
          <div className="relative z-10 mt-4 pt-3 border-t border-red-500/50 flex flex-wrap items-center justify-between gap-2.5 text-xs">
            {/* Live Audio Visualizer */}
            <div className="flex items-center gap-2 text-white">
              <div className="flex items-end gap-1 h-3.5">
                <span className="w-1 bg-white rounded-full animate-[pulse_0.4s_ease-in-out_infinite] h-2.5" />
                <span className="w-1 bg-white rounded-full animate-[pulse_0.6s_ease-in-out_infinite] h-3.5" />
                <span className="w-1 bg-white rounded-full animate-[pulse_0.3s_ease-in-out_infinite] h-2" />
                <span className="w-1 bg-white rounded-full animate-[pulse_0.5s_ease-in-out_infinite] h-3.5" />
              </div>
              <span className="font-semibold text-red-100 flex items-center gap-1.5 text-[11px]">
                <Volume2 className="w-3.5 h-3.5 text-white" />
                Sirene Polisi: <strong className="text-white uppercase font-mono">{sirenMode === 'wail' ? 'Wail (Panjang)' : 'Yelp (Cepat)'}</strong>
              </span>
            </div>

            {/* Siren Mode Switcher (Wail / Yelp) */}
            <div className="flex items-center gap-1.5 bg-red-700/80 p-1 rounded-xl border border-red-500/60">
              <button
                type="button"
                onClick={() => alarmAudio.setMode('wail')}
                className={`px-2.5 py-1 rounded-lg text-[10px] font-bold transition-all ${
                  sirenMode === 'wail'
                    ? 'bg-white text-red-700 shadow-sm'
                    : 'text-red-100 hover:text-white'
                }`}
                title="Sirene Nada Panjang Patroli (Wail ~6.7s)"
              >
                🚓 Wail
              </button>
              <button
                type="button"
                onClick={() => alarmAudio.setMode('yelp')}
                className={`px-2.5 py-1 rounded-lg text-[10px] font-bold transition-all ${
                  sirenMode === 'yelp'
                    ? 'bg-white text-red-700 shadow-sm'
                    : 'text-red-100 hover:text-white'
                }`}
                title="Sirene Cepat Respon Taktis (Yelp)"
              >
                🚨 Yelp
              </button>
              <button
                type="button"
                onClick={() => alarmAudio.setMuted(!isMuted)}
                className={`p-1 rounded-lg text-[10px] font-bold transition-all ${
                  isMuted ? 'bg-amber-400 text-slate-900' : 'text-red-100 hover:text-white'
                }`}
                title={isMuted ? 'Sirine Dibisukan' : 'Sirine Menyala'}
              >
                {isMuted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
              </button>
            </div>
          </div>
        </div>

        {/* Modal Body: Midnight Navy & Amber Gold Theme */}
        <div className="overflow-y-auto flex-1 p-4 sm:p-6 space-y-4 bg-[#071320]">
          
          {/* Main Bank Details Card */}
          <div className="bg-[#091B2E] rounded-2xl p-5 border border-white/15 shadow-xs relative overflow-hidden">
            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 pb-3 border-b border-white/10">
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-[11px] font-mono font-bold text-amber-300 bg-[#061322] border border-amber-400/35 px-2 py-0.5 rounded">
                    {device.bank.code}
                  </span>
                  <span className="text-xs text-slate-200 font-medium">
                    Terpicu: <strong className="text-rose-300 font-mono">{formatElapsed(elapsedSec)}</strong>
                  </span>
                </div>
                <h4 className="text-xl font-black text-white mt-1.5 flex items-center gap-2">
                  <Building2 className="w-5 h-5 text-red-500 shrink-0" />
                  <span>{device.bank.name}</span>
                </h4>
                <p className="text-sm font-bold text-amber-300 mt-0.5">
                  {device.bank.branchName}
                </p>
              </div>

              {/* Rute Navigasi Quick Badge */}
              <div className="bg-rose-950/70 border border-rose-500/40 rounded-xl p-3 text-right shrink-0">
                <div className="flex items-center justify-end gap-1.5 text-rose-200 text-xs font-bold font-mono">
                  <Car className="w-4 h-4 text-rose-400" />
                  <span>{roadDistKm} KM dari Mako</span>
                </div>
                <div className="text-xs text-blue-100 font-semibold mt-1">
                  Estimasi Tiba: <strong className="text-amber-300">~{etaMinutes} Menit</strong>
                </div>
              </div>
            </div>

            {/* Grid Alamat & Telepon */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-3.5 text-sm">
              <div className="space-y-1">
                <span className="text-xs font-bold text-slate-300 uppercase tracking-wide block">
                  Lokasi Alamat Cabang:
                </span>
                <p className="text-slate-100 font-medium flex items-start gap-1.5 leading-relaxed">
                  <MapPin className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                  <span>{device.bank.address}</span>
                </p>
              </div>

              <div className="space-y-1.5">
                <span className="text-xs font-bold text-slate-300 uppercase tracking-wide block">
                  Hotline Darurat Teller / Cabang:
                </span>
                <div className="flex items-center gap-2">
                  {device.bank.emergencyContact && device.bank.emergencyContact.trim() !== '-' ? (
                    <a
                      href={`tel:${device.bank.emergencyContact.split('/')[0].trim()}`}
                      className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-400/45 text-emerald-200 text-sm sm:text-base font-bold font-mono transition-all hover:scale-[1.01] active:scale-95"
                      title="Klik untuk langsung memanggil nomor darurat"
                    >
                      <PhoneCall className="w-4 h-4 text-emerald-300" />
                      <span>{device.bank.emergencyContact}</span>
                    </a>
                  ) : (
                    <span className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-[#061322] border border-white/15 text-slate-300 text-xs font-mono italic">
                      <PhoneCall className="w-4 h-4 text-slate-400" />
                      <span>Kontak belum diatur</span>
                    </span>
                  )}
                </div>
                {device.bank.branchManager && (
                  <p className="text-xs sm:text-sm text-slate-200">
                    Pimpinan Cabang: <span className="font-semibold text-white">{device.bank.branchManager}</span>
                  </p>
                )}
              </div>
            </div>

            {/* Sektor Wilayah */}
            <div className="mt-4 pt-3 border-t border-white/15 flex items-center justify-between text-xs sm:text-sm text-slate-200">
              <span className="flex items-center gap-1.5">
                <ShieldAlert className="w-4 h-4 text-amber-300" />
                Sektor Pengamanan: <strong className="text-white">{device.bank.policeSector || 'Polresta Bandar Lampung'}</strong>
              </span>
              <span className="font-mono text-emerald-200 text-xs font-bold flex items-center gap-1 bg-emerald-500/20 px-2.5 py-0.5 rounded-full border border-emerald-400/45">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-300" /> SIAGA PENUH
              </span>
            </div>
          </div>

          {/* SOP Petugas SPKT */}
          <div className="bg-[#091B2E] p-4 rounded-2xl border border-amber-400/35 text-xs sm:text-sm text-slate-100 space-y-1.5">
            <div className="font-bold flex items-center gap-2 text-amber-300 text-sm">
              <AlertTriangle className="w-4 h-4 text-amber-300" />
              <span>Standar Operasional Prosedur (SOP) Operator SPKT:</span>
            </div>
            <ol className="list-decimal list-inside text-xs sm:text-sm text-slate-200 space-y-1.5 pl-1 leading-relaxed">
              <li>Lakukan verifikasi instan dengan menekan tombol hotline darurat di atas.</li>
              <li>Kerahkan Unit Patroli Samapta / Sat Reskrim Polresta terdekat menuju titik koordinat.</li>
              <li>Buka rute GPS navigasi untuk memandu personel lapangan di jalan raya.</li>
              <li>Setelah situasi dipastikan aman terkendali, klik <strong className="text-white">"Tangani &amp; Reset Status"</strong> untuk menonaktifkan sirine.</li>
            </ol>
          </div>

          {/* Action Buttons Grid */}
          <div className="flex flex-col sm:flex-row items-center gap-2.5 pt-2">
            {/* Tombol Utama: Tangani & Reset */}
            <button
              type="button"
              onClick={() => {
                if (!isPanel) onClose();
                onOpenReset(device);
              }}
              className="w-full sm:flex-1 min-h-[46px] py-3 px-4 rounded-xl bg-gradient-to-r from-red-600 to-rose-700 hover:from-red-500 hover:to-rose-600 active:scale-95 text-white font-bold text-xs sm:text-sm shadow-lg shadow-red-600/30 flex items-center justify-center gap-2 transition-all cursor-pointer"
            >
              <ShieldCheck className="w-4 h-4" />
              <span>Tangani &amp; Reset Status Insiden</span>
            </button>

            {/* Tombol Buka Rute Google Maps GPS */}
            <a
              href={googleMapsUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full sm:w-auto min-h-[46px] py-3 px-4 rounded-xl bg-amber-500 hover:bg-amber-400 border border-amber-300 active:scale-95 text-slate-950 font-black text-xs sm:text-sm flex items-center justify-center gap-2 transition-all shadow-md shrink-0 cursor-pointer"
              title="Buka rute Google Maps panduan turn-by-turn mengarah ke bank"
            >
              <Navigation className="w-4 h-4 text-slate-950" />
              <span>Navigasi GPS ({roadDistKm} km)</span>
              <ExternalLink className="w-3.5 h-3.5 opacity-80" />
            </a>

            {/* Tombol Lihat Rute di Peta GIS (Hanya saat tampil sebagai modal di tab lain) */}
            {onViewMap && !isPanel && (
              <button
                type="button"
                onClick={() => {
                  onViewMap();
                }}
                className="w-full sm:w-auto min-h-[46px] py-3 px-3.5 rounded-xl bg-[#091B2E] hover:bg-[#102A45] active:scale-95 text-white font-bold text-xs sm:text-sm border border-white/15 hover:border-amber-400/45 flex items-center justify-center gap-1.5 transition-all shrink-0 cursor-pointer"
              >
                <Compass className="w-4 h-4 text-amber-400" />
                <span>Peta Radar</span>
              </button>
            )}

            <button
              type="button"
              onClick={onClose}
              className="w-full sm:w-auto min-h-[46px] py-3 px-4 rounded-xl bg-[#061322] hover:bg-[#102A45] text-blue-200 hover:text-white border border-white/15 font-bold text-xs sm:text-sm transition-colors shrink-0 cursor-pointer"
            >
              Tutup
            </button>
          </div>

        </div>
      </div>
  );

  if (isPanel) {
    return cardContent;
  }

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center p-2.5 sm:p-5 bg-black/75 backdrop-blur-xs animate-in fade-in duration-150"
      onClick={onClose}
    >
      {cardContent}
    </div>
  );
};

export default EmergencyAlertModal;

