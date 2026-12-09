'use client';

import React, { useState, useEffect } from 'react';
import {
  AlertOctagon,
  WifiOff,
  Phone,
  MapPin,
  Clock,
  Wifi,
  BatteryCharging,
  RotateCcw,
  UserCheck,
  Trash2,
  Navigation,
  ExternalLink,
  Car,
  Flame,
  Edit3,
} from 'lucide-react';
import { Device } from '@/types/bems';
import { DeleteConfirmModal } from '@/components/DeleteConfirmModal';
import { EditBankModal } from '@/components/EditBankModal';
import { POLRESTA_HQ_POSITION, calculateDistanceKm } from '@/lib/geo-utils';

interface BankCardProps {
  device: Device;
  onReset: (device: Device) => void;
  onSimulateTrigger: (deviceUid: string) => void;
  onDelete?: (device: Device) => void;
  onRefresh?: () => void;
  canDelete?: boolean;
}

export const BankCard: React.FC<BankCardProps> = ({
  device,
  onReset,
  onSimulateTrigger,
  onDelete,
  onRefresh,
  canDelete = false,
}) => {
  const { bank, status, lastHeartbeatAt, lastTriggeredAt, deviceUid, rssi, batteryLevel } = device;

  const [relativeTime, setRelativeTime] = useState<string>('Memeriksa...');
  const [exactTriggerTime, setExactTriggerTime] = useState<string>('-');
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [isTriggering, setIsTriggering] = useState(false);

  const handleSimulateClick = async () => {
    if (isTriggering || status === 'TRIGGERED') return;
    setIsTriggering(true);
    try {
      await onSimulateTrigger(deviceUid);
    } finally {
      setTimeout(() => setIsTriggering(false), 2500);
    }
  };

  useEffect(() => {
    const updateRelative = () => {
      if (!lastHeartbeatAt) {
        setRelativeTime('-');
        return;
      }
      const diffSeconds = Math.max(0, Math.floor((Date.now() - new Date(lastHeartbeatAt).getTime()) / 1000));
      if (diffSeconds < 60) {
        setRelativeTime(`${diffSeconds} detik lalu`);
      } else {
        const diffMinutes = Math.floor(diffSeconds / 60);
        if (diffMinutes < 60) {
          setRelativeTime(`${diffMinutes} menit lalu`);
        } else {
          const diffHours = Math.floor(diffMinutes / 60);
          setRelativeTime(`${diffHours} jam lalu`);
        }
      }
    };

    updateRelative();
    const interval = setInterval(updateRelative, 5000);
    return () => clearInterval(interval);
  }, [lastHeartbeatAt]);

  useEffect(() => {
    if (!lastTriggeredAt) {
      setExactTriggerTime('-');
      return;
    }
    setExactTriggerTime(
      new Date(lastTriggeredAt).toLocaleTimeString('id-ID', {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
      }) + ' WIB'
    );
  }, [lastTriggeredAt]);

  const isTriggered = status === 'TRIGGERED';
  const isOffline = status === 'OFFLINE';
  const isStandby = status === 'STANDBY';

  // Kalkulasi rute GPS dari Mako Polresta
  const bankLat = bank.latitude ?? -5.429;
  const bankLng = bank.longitude ?? 105.261;
  const straightDist = calculateDistanceKm(POLRESTA_HQ_POSITION, [bankLat, bankLng]);
  const roadDistKm = Math.round(straightDist * 1.28 * 10) / 10;
  const etaMinutes = Math.max(2, Math.round((roadDistKm / 48) * 60));
  const googleMapsUrl = `https://www.google.com/maps/dir/?api=1&origin=${POLRESTA_HQ_POSITION[0]},${POLRESTA_HQ_POSITION[1]}&destination=${bankLat},${bankLng}&travelmode=driving`;

  return (
    <div
      className={`relative h-full rounded-3xl transition-all duration-300 flex flex-col justify-between overflow-hidden ${
        isTriggered
          ? 'bg-gradient-to-br from-rose-950/95 via-[#220B13] to-[#13060B] border-2 border-red-500 shadow-[0_14px_34px_rgba(220,38,38,0.35)]'
          : isOffline
          ? 'bg-gradient-to-br from-[#0B1E33] via-[#091B2E] to-[#061322] border border-white/15 shadow-[0_14px_34px_rgba(0,0,0,0.45)] hover:border-amber-400/40'
          : 'bg-gradient-to-br from-[#0D233B] via-[#091B2E] to-[#061322] border border-white/15 shadow-[0_14px_34px_rgba(0,0,0,0.45)] hover:shadow-[0_18px_42px_rgba(245,158,11,0.16)] hover:border-amber-400/50'
      }`}
    >
      {/* Top Banner Ribbon for Triggered state */}
      {isTriggered && (
        <div className="bg-gradient-to-r from-red-600 to-rose-700 text-white text-xs font-black tracking-widest px-4 py-2 flex items-center justify-between uppercase border-b border-red-500 shadow-xs">
          <span className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-white animate-pulse"></span>
            PERINGATAN BAHAYA TELLER AKTIF
          </span>
          <span className="font-mono text-rose-100">{exactTriggerTime}</span>
        </div>
      )}

      {/* Main Content Area */}
      <div className="p-4 sm:p-5 lg:p-6 flex-1 flex flex-col justify-between">
        <div>
          {/* Baris Meta Atas: UID & Status & Aksi */}
          <div className="flex items-center justify-between gap-1.5 mb-3 pb-2.5 border-b border-white/10">
            <div className="flex items-center gap-1 sm:gap-1.5 min-w-0">
              <span className="text-[10px] sm:text-[11px] font-mono font-bold text-amber-300 bg-[#061322] px-2 sm:px-2.5 py-0.5 rounded-lg border border-amber-400/35 shrink-0">
                {deviceUid}
              </span>
              <span className="text-[11px] sm:text-xs font-semibold text-blue-200/75 truncate" title={bank.code}>
                • {bank.code}
              </span>
            </div>

            {/* Status Indicator Pill & Action Buttons */}
            <div className="flex items-center gap-1 shrink-0">
              {isStandby && (
                <span className="inline-flex items-center gap-1 sm:gap-1.5 px-2.5 sm:px-3 py-0.5 rounded-full text-[10px] sm:text-[11px] font-bold bg-emerald-500/15 text-emerald-300 border border-emerald-400/35 shadow-2xs whitespace-nowrap">
                  <span className="w-1.5 h-1.5 sm:w-2 sm:h-2 rounded-full bg-emerald-400 animate-ping-slow"></span>
                  STANDBY
                </span>
              )}
              {isTriggered && (
                <span className="inline-flex items-center gap-1 sm:gap-1.5 px-2.5 sm:px-3 py-0.5 sm:py-1 rounded-full text-[10px] sm:text-[11px] font-black bg-red-600 text-white shadow-md shadow-red-600/30 animate-bounce whitespace-nowrap">
                  <AlertOctagon className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
                  BAHAYA
                </span>
              )}
              {isOffline && (
                <span className="inline-flex items-center gap-1 sm:gap-1.5 px-2.5 sm:px-3 py-0.5 rounded-full text-[10px] sm:text-[11px] font-bold bg-[#061322] text-slate-300 border border-white/15 whitespace-nowrap">
                  <WifiOff className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-slate-400" />
                  OFFLINE
                </span>
              )}

              <div className="flex items-center gap-0.5 pl-1 sm:pl-1.5 border-l border-white/15 ml-0.5">
                {/* Tombol Edit Bank */}
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setIsEditModalOpen(true);
                  }}
                  className="p-1 sm:p-1.5 rounded-lg text-blue-200/70 hover:text-amber-400 hover:bg-amber-500/15 transition-colors cursor-pointer min-w-[28px] min-h-[28px] sm:min-w-[32px] sm:min-h-[32px] flex items-center justify-center active:scale-95"
                  title={`Edit data ${bank.name} ${bank.branchName}`}
                >
                  <Edit3 className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                </button>

                {/* Tombol Hapus (Trash2): Khusus Admin Command Center */}
                {canDelete && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setIsDeleteModalOpen(true);
                      if (onDelete) onDelete(device);
                    }}
                    className="p-1 sm:p-1.5 rounded-lg text-blue-200/70 hover:text-rose-400 hover:bg-rose-500/15 transition-colors cursor-pointer min-w-[28px] min-h-[28px] sm:min-w-[32px] sm:min-h-[32px] flex items-center justify-center active:scale-95"
                    title={`Hapus ${bank.name} ${bank.branchName}`}
                  >
                    <Trash2 className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Baris Identitas Bank: Logo & Nama Bank */}
          <div className="flex items-center gap-3 sm:gap-3.5 mb-3 sm:mb-4">
            <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-2xl bg-[#061322] border border-white/15 p-1.5 flex items-center justify-center shrink-0 shadow-xs">
              <img
                src="/bank-marker.png"
                alt="Logo Bank"
                className={`w-full h-full object-contain filter transition-all ${
                  isTriggered
                    ? 'hue-rotate(145deg) saturate(2) drop-shadow-[0_0_10px_rgba(239,68,68,0.8)] animate-pulse'
                    : ''
                }`}
              />
            </div>
            <div className="min-w-0 flex-1">
              <h3 className="text-sm sm:text-base font-bold text-white leading-snug line-clamp-1" title={bank.name}>
                {bank.name}
              </h3>
              <p className="text-xs sm:text-sm font-semibold text-amber-400 mt-0.5 truncate" title={bank.branchName}>
                {bank.branchName}
              </p>
            </div>
          </div>

          {/* Emergency Detail Banner if Triggered */}
          {isTriggered && (
            <div className="bg-rose-950/70 border border-rose-500/50 rounded-2xl p-3.5 mb-4 shadow-xs space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <div className="flex items-center gap-1.5 text-rose-200 font-bold uppercase tracking-wide">
                  <Clock className="w-4 h-4 text-rose-400 shrink-0" />
                  <span>Terjadi: {exactTriggerTime}</span>
                </div>
                <div className="flex items-center gap-1 text-amber-300 font-mono font-bold text-[11px]">
                  <Car className="w-3.5 h-3.5 text-amber-400" />
                  <span>{roadDistKm} km (~{etaMinutes} min)</span>
                </div>
              </div>
              <p className="text-xs text-rose-100/90 font-medium">
                Sinyal tombol darurat aktif di counter teller. Segera konfirmasi telepon cabang dan arahkan regu patroli.
              </p>
            </div>
          )}

          {/* Detail Alamat & Kontak */}
          <div className="space-y-2.5 text-xs text-blue-100/85 pt-1">
            <div className="flex items-start gap-2.5 min-h-[2.5rem]">
              <MapPin className="w-4 h-4 text-amber-400/80 shrink-0 mt-0.5" />
              <span className="line-clamp-2 leading-relaxed">{bank.address}</span>
            </div>

            <div className="flex items-center gap-2.5">
              <Phone className="w-4 h-4 text-emerald-400 shrink-0" />
              {bank.emergencyContact && bank.emergencyContact.trim() !== '-' ? (
                <a
                  href={`tel:${bank.emergencyContact.split('/')[0].trim()}`}
                  className="font-mono font-bold text-emerald-300 hover:text-amber-300 hover:underline truncate"
                  title="Klik untuk langsung memanggil kontak darurat"
                >
                  {bank.emergencyContact}
                </a>
              ) : (
                <span className="font-mono text-slate-400 italic">Kontak belum diisi</span>
              )}
            </div>

            <div className="flex items-center justify-between gap-2 pt-2 border-t border-white/10 text-[11px] text-blue-200/75">
              <span className="flex items-center gap-1 min-w-0 truncate">
                <UserCheck className="w-3.5 h-3.5 text-amber-400/80 shrink-0" />
                <span className="truncate">
                  Pimpinan: <strong className="text-white">{bank.branchManager}</strong>
                </span>
              </span>
              <span className="text-amber-300/90 font-semibold shrink-0">{bank.policeSector}</span>
            </div>
          </div>
        </div>

        {/* Telemetry / Ping Bar */}
        <div className="mt-4 pt-3 border-t border-white/10 flex items-center justify-between text-[11px] text-blue-200/75">
          <div className="flex items-center gap-1.5" title="Detak jantung terakhir diterima server">
            <Clock className="w-3.5 h-3.5 text-slate-400" />
            <span>Ping: </span>
            <strong className={`${isOffline ? 'text-rose-400 font-bold' : 'text-white'}`}>
              {relativeTime}
            </strong>
          </div>

          <div className="flex items-center gap-3">
            {rssi && (
              <span className="flex items-center gap-1 text-blue-100/85 font-mono" title={`Kekuatan Sinyal Wi-Fi: ${rssi} dBm`}>
                <Wifi className="w-3.5 h-3.5 text-amber-400" />
                {rssi} dBm
              </span>
            )}
            {batteryLevel && (
              <span className="flex items-center gap-1 text-blue-100/85 font-mono" title={`Kapasitas Daya Alat: ${batteryLevel}%`}>
                <BatteryCharging className="w-3.5 h-3.5 text-emerald-400" />
                {batteryLevel}%
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Action Footer */}
      <div className={`p-3 sm:p-4 border-t flex items-center justify-between gap-2 ${
        isTriggered
          ? 'bg-rose-950/60 border-rose-500/40'
          : 'bg-[#061322]/90 border-white/10'
      }`}>
        {isTriggered ? (
          <div className="flex items-center gap-2 w-full">
            <button
              onClick={() => onReset(device)}
              className="flex-1 bg-gradient-to-r from-red-600 to-rose-700 hover:from-red-500 hover:to-rose-600 text-white font-bold min-h-[42px] sm:min-h-[44px] py-2 sm:py-2.5 px-3 rounded-xl text-xs sm:text-sm flex items-center justify-center gap-1.5 shadow-lg shadow-red-600/30 transition-all hover:scale-[1.01] active:scale-[0.99] border border-red-400/40 cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Tangani &amp; Reset</span>
            </button>
            <a
              href={googleMapsUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="bg-[#091B2E] hover:bg-[#102A45] text-white font-bold min-h-[42px] sm:min-h-[44px] py-2 sm:py-2.5 px-3 sm:px-3.5 rounded-xl text-xs sm:text-sm flex items-center justify-center gap-1.5 shadow-md transition-all shrink-0 border border-white/15 hover:border-amber-400/45 active:scale-95"
              title="Buka rute panduan navigasi Google Maps GPS"
            >
              <Navigation className="w-4 h-4 text-amber-400" />
              <span>GPS</span>
              <ExternalLink className="w-3.5 h-3.5 opacity-70" />
            </a>
          </div>
        ) : (
          <div className="flex items-center justify-between w-full gap-2">
            <button
              onClick={handleSimulateClick}
              disabled={isTriggering || isTriggered}
              title="Uji simulasi trigger bahaya"
              className={`min-h-[38px] sm:min-h-[42px] px-4 sm:px-5 py-1.5 sm:py-2 rounded-xl text-xs sm:text-sm font-black border active:scale-95 transition-all flex items-center justify-center shrink-0 ${
                isTriggering || isTriggered
                  ? 'bg-[#091B2E] text-slate-400 border-white/10 cursor-not-allowed opacity-60'
                  : 'text-slate-950 bg-amber-500 hover:bg-amber-400 border-amber-300 shadow-md shadow-amber-500/20 cursor-pointer'
              }`}
            >
              {isTriggering ? 'Memproses...' : 'Tes Tombol'}
            </button>
            <span className={`text-[11px] sm:text-xs font-semibold truncate text-right ${isStandby ? 'text-emerald-400' : 'text-amber-300/90'}`}>
              {isStandby ? '✓ Monitoring Aktif' : '⚠️ Perlu Pengecekan'}
            </span>
          </div>
        )}
      </div>

      {/* Modal Edit Data Bank */}
      <EditBankModal
        device={device}
        isOpen={isEditModalOpen}
        onClose={() => setIsEditModalOpen(false)}
        onSuccess={() => {
          if (onRefresh) onRefresh();
        }}
      />

      {/* Modal Konfirmasi Hapus (Hanya untuk Admin) */}
      {canDelete && (
        <DeleteConfirmModal
          device={device}
          isOpen={isDeleteModalOpen}
          onClose={() => setIsDeleteModalOpen(false)}
          onRefresh={onRefresh}
          onSuccess={onRefresh}
        />
      )}
    </div>
  );
};
