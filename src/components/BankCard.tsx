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
          ? 'bg-gradient-to-br from-white via-rose-50 to-red-100 border-2 border-red-500 shadow-[0_14px_34px_rgba(220,38,38,0.28)]'
          : isOffline
          ? 'bg-gradient-to-br from-[#F8FAFD] via-[#EFF4FA] to-[#E3ECF6] border border-white/80 shadow-[0_12px_30px_rgba(8,25,48,0.16)] opacity-95 hover:opacity-100'
          : 'bg-gradient-to-br from-white via-[#F6FAFF] to-[#E6F0FC] border border-white/90 shadow-[0_14px_34px_rgba(8,25,48,0.18)] hover:shadow-[0_18px_42px_rgba(8,25,48,0.26)] hover:border-cyan-300'
      }`}
    >
      {/* Top Banner Ribbon for Triggered state */}
      {isTriggered && (
        <div className="bg-gradient-to-r from-red-600 to-rose-700 text-white text-xs font-black tracking-widest px-4 py-2 flex items-center justify-between uppercase border-b border-red-700 shadow-xs">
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
          <div className="flex items-center justify-between gap-1.5 mb-3 pb-2.5 border-b border-[#DCE8F6]">
            <div className="flex items-center gap-1 sm:gap-1.5 min-w-0">
              <span className="text-[10px] sm:text-[11px] font-mono font-bold text-[#0D2B4E] bg-gradient-to-r from-[#EAF3FD] to-[#DFF0FE] px-2 sm:px-2.5 py-0.5 rounded-lg border border-[#C5DCF2] shrink-0">
                {deviceUid}
              </span>
              <span className="text-[11px] sm:text-xs font-semibold text-slate-500 truncate" title={bank.code}>
                • {bank.code}
              </span>
            </div>

          {/* Status Indicator Pill & Action Buttons */}
          <div className="flex items-center gap-1 shrink-0">
            {isStandby && (
              <span className="inline-flex items-center gap-1 sm:gap-1.5 px-2.5 sm:px-3 py-0.5 rounded-full text-[10px] sm:text-[11px] font-bold bg-gradient-to-r from-teal-50 to-cyan-50 text-teal-800 border border-teal-300 shadow-2xs whitespace-nowrap">
                <span className="w-1.5 h-1.5 sm:w-2 sm:h-2 rounded-full bg-teal-500 animate-ping-slow"></span>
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
              <span className="inline-flex items-center gap-1 sm:gap-1.5 px-2.5 sm:px-3 py-0.5 rounded-full text-[10px] sm:text-[11px] font-bold bg-slate-100 text-slate-600 border border-slate-200 whitespace-nowrap">
                <WifiOff className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-slate-400" />
                OFFLINE
              </span>
            )}

            <div className="flex items-center gap-0.5 pl-1 sm:pl-1.5 border-l border-[#D5E3F2] ml-0.5">
              {/* Tombol Edit Bank */}
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setIsEditModalOpen(true);
                }}
                className="p-1 sm:p-1.5 rounded-lg text-slate-400 hover:text-cyan-700 hover:bg-cyan-50 transition-colors cursor-pointer min-w-[28px] min-h-[28px] sm:min-w-[32px] sm:min-h-[32px] flex items-center justify-center active:scale-95"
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
                  className="p-1 sm:p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 transition-colors cursor-pointer min-w-[28px] min-h-[28px] sm:min-w-[32px] sm:min-h-[32px] flex items-center justify-center active:scale-95"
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
          <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-2xl bg-gradient-to-br from-white to-[#E8F2FC] border border-[#CFE0F2] p-1.5 flex items-center justify-center shrink-0 shadow-xs">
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
            <h3 className="text-sm sm:text-base font-bold text-[#0B223D] leading-snug line-clamp-1" title={bank.name}>
              {bank.name}
            </h3>
            <p className="text-xs sm:text-sm font-semibold text-cyan-700 mt-0.5 truncate" title={bank.branchName}>
              {bank.branchName}
            </p>
          </div>
        </div>

        {/* Emergency Detail Banner if Triggered */}
        {isTriggered && (
          <div className="bg-red-50 border border-red-200 rounded-2xl p-3.5 mb-4 shadow-xs space-y-1.5">
            <div className="flex items-center justify-between text-xs">
              <div className="flex items-center gap-1.5 text-red-900 font-bold uppercase tracking-wide">
                <Clock className="w-4 h-4 text-red-600 shrink-0" />
                <span>Terjadi: {exactTriggerTime}</span>
              </div>
              <div className="flex items-center gap-1 text-red-800 font-mono font-bold text-[11px]">
                <Car className="w-3.5 h-3.5 text-red-600" />
                <span>{roadDistKm} km (~{etaMinutes} min)</span>
              </div>
            </div>
            <p className="text-xs text-red-900/90 font-medium">
              Sinyal tombol darurat aktif di counter teller. Segera konfirmasi telepon cabang dan arahkan regu patroli.
            </p>
          </div>
        )}

        {/* Detail Alamat & Kontak */}
        <div className="space-y-2.5 text-xs text-slate-600 pt-1">
          <div className="flex items-start gap-2.5 min-h-[2.5rem]">
            <MapPin className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
            <span className="line-clamp-2 leading-relaxed">{bank.address}</span>
          </div>

          <div className="flex items-center gap-2.5">
            <Phone className="w-4 h-4 text-teal-600 shrink-0" />
            {bank.emergencyContact && bank.emergencyContact.trim() !== '-' ? (
              <a
                href={`tel:${bank.emergencyContact.split('/')[0].trim()}`}
                className="font-mono font-bold text-teal-700 hover:text-cyan-700 hover:underline truncate"
                title="Klik untuk langsung memanggil kontak darurat"
              >
                {bank.emergencyContact}
              </a>
            ) : (
              <span className="font-mono text-slate-400 italic">Kontak belum diisi</span>
            )}
          </div>

          <div className="flex items-center justify-between gap-2 pt-2 border-t border-[#DCE8F6] text-[11px] text-slate-500">
            <span className="flex items-center gap-1 min-w-0 truncate">
              <UserCheck className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              <span className="truncate">
                Pimpinan: <strong className="text-[#0B223D]">{bank.branchManager}</strong>
              </span>
            </span>
            <span className="text-cyan-800 font-semibold shrink-0">{bank.policeSector}</span>
          </div>
        </div>
        </div>

        {/* Telemetry / Ping Bar */}
        <div className="mt-4 pt-3 border-t border-[#DCE8F6] flex items-center justify-between text-[11px] text-slate-500">
          <div className="flex items-center gap-1.5" title="Detak jantung terakhir diterima server">
            <Clock className="w-3.5 h-3.5 text-slate-400" />
            <span>Ping: </span>
            <strong className={`${isOffline ? 'text-red-500 font-bold' : 'text-[#0B223D]'}`}>
              {relativeTime}
            </strong>
          </div>

          <div className="flex items-center gap-3">
            {rssi && (
              <span className="flex items-center gap-1 text-slate-600 font-mono" title={`Kekuatan Sinyal Wi-Fi: ${rssi} dBm`}>
                <Wifi className="w-3.5 h-3.5 text-cyan-600" />
                {rssi} dBm
              </span>
            )}
            {batteryLevel && (
              <span className="flex items-center gap-1 text-slate-600 font-mono" title={`Kapasitas Daya Alat: ${batteryLevel}%`}>
                <BatteryCharging className="w-3.5 h-3.5 text-teal-600" />
                {batteryLevel}%
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Action Footer */}
      <div className={`p-3 sm:p-4 border-t flex items-center justify-between gap-2 ${
        isTriggered
          ? 'bg-red-100/75 border-red-200'
          : 'bg-gradient-to-r from-[#EEF5FC] to-[#E3EFFA] border-[#D5E4F3]'
      }`}>
        {isTriggered ? (
          <div className="flex items-center gap-2 w-full">
            <button
              onClick={() => onReset(device)}
              className="flex-1 bg-gradient-to-r from-red-600 to-rose-700 hover:from-red-500 hover:to-rose-600 text-white font-bold min-h-[42px] sm:min-h-[44px] py-2 sm:py-2.5 px-3 rounded-full text-xs sm:text-sm flex items-center justify-center gap-1.5 shadow-lg shadow-red-600/30 transition-all hover:scale-[1.01] active:scale-[0.99] border border-red-400/40 cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Tangani & Reset</span>
            </button>
            <a
              href={googleMapsUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="bg-[#0B223D] hover:bg-[#13355C] text-white font-bold min-h-[42px] sm:min-h-[44px] py-2 sm:py-2.5 px-3 sm:px-3.5 rounded-full text-xs sm:text-sm flex items-center justify-center gap-1.5 shadow-md transition-all shrink-0 border border-[#1E4572] active:scale-95"
              title="Buka rute panduan navigasi Google Maps GPS"
            >
              <Navigation className="w-4 h-4 text-cyan-400" />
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
              className={`min-h-[38px] sm:min-h-[42px] px-4 sm:px-5 py-1.5 sm:py-2 rounded-full text-xs sm:text-sm font-bold border active:scale-95 transition-all flex items-center justify-center shrink-0 ${
                isTriggering || isTriggered
                  ? 'bg-slate-100 text-slate-400 border-slate-200 cursor-not-allowed opacity-60'
                  : 'text-white bg-gradient-to-r from-[#0F2C4D] to-[#194A7A] hover:from-[#153A63] hover:to-[#1E5992] border-[#1F5387] shadow-sm cursor-pointer'
              }`}
            >
              {isTriggering ? 'Memproses...' : 'Tes Tombol'}
            </button>
            <span className={`text-[11px] sm:text-xs font-semibold truncate text-right ${isStandby ? 'text-teal-700' : 'text-slate-500'}`}>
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
