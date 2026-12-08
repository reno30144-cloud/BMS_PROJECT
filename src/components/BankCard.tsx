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
      className={`relative rounded-3xl transition-all duration-300 flex flex-col justify-between overflow-hidden ${
        isTriggered
          ? 'bg-gradient-to-br from-[#2B0B19] via-[#1B0812] to-[#0E0714] border-2 border-rose-500 shadow-[0_0_32px_rgba(244,63,94,0.35)]'
          : isOffline
          ? 'bg-gradient-to-br from-[#091A2E] to-[#061120] border border-[#142F50] shadow-[0_12px_30px_rgba(0,0,0,0.4)] opacity-85 hover:opacity-100 hover:border-[#1E4472]'
          : 'bg-gradient-to-br from-[#0B223E] via-[#081A30] to-[#061324] border border-[#18395F] shadow-[0_14px_34px_rgba(0,0,0,0.48)] hover:shadow-[0_16px_40px_rgba(34,211,238,0.18)] hover:border-cyan-400/55'
      }`}
    >
      {/* Top Banner Ribbon for Triggered state */}
      {isTriggered && (
        <div className="bg-gradient-to-r from-rose-600 to-red-700 text-white text-xs font-black tracking-widest px-4 py-2 flex items-center justify-between uppercase border-b border-rose-500/60 shadow-xs">
          <span className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-white animate-pulse"></span>
            PERINGATAN BAHAYA TELLER AKTIF
          </span>
          <span className="font-mono text-rose-100">{exactTriggerTime}</span>
        </div>
      )}

      {/* Main Content Area */}
      <div className="p-4 sm:p-6">
        {/* Baris Meta Atas: UID & Status & Aksi */}
        <div className="flex items-center justify-between gap-1.5 mb-3 pb-2.5 border-b border-[#153254]">
          <div className="flex items-center gap-1 sm:gap-1.5 min-w-0">
            <span className="text-[10px] sm:text-[11px] font-mono font-bold text-cyan-300 bg-[#0D2746] px-2 sm:px-2.5 py-0.5 rounded-lg border border-cyan-400/25 shrink-0">
              {deviceUid}
            </span>
            <span className="text-[11px] sm:text-xs font-semibold text-[#6F92B5] truncate max-w-[90px] sm:max-w-none">
              • {bank.code}
            </span>
          </div>

          {/* Status Indicator Pill & Action Buttons */}
          <div className="flex items-center gap-1 shrink-0">
            {isStandby && (
              <span className="inline-flex items-center gap-1 sm:gap-1.5 px-2.5 sm:px-3 py-0.5 rounded-full text-[10px] sm:text-[11px] font-bold bg-teal-500/15 text-teal-300 border border-teal-400/40 shadow-[0_0_12px_rgba(45,212,191,0.18)] whitespace-nowrap">
                <span className="w-1.5 h-1.5 sm:w-2 sm:h-2 rounded-full bg-teal-400 animate-ping-slow"></span>
                STANDBY
              </span>
            )}
            {isTriggered && (
              <span className="inline-flex items-center gap-1 sm:gap-1.5 px-2.5 sm:px-3 py-0.5 sm:py-1 rounded-full text-[10px] sm:text-[11px] font-black bg-rose-600 text-white shadow-[0_0_16px_rgba(244,63,94,0.45)] animate-bounce whitespace-nowrap">
                <AlertOctagon className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
                BAHAYA
              </span>
            )}
            {isOffline && (
              <span className="inline-flex items-center gap-1 sm:gap-1.5 px-2.5 sm:px-3 py-0.5 rounded-full text-[10px] sm:text-[11px] font-bold bg-[#0E233C] text-[#89A8C7] border border-[#1B3B62] whitespace-nowrap">
                <WifiOff className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-[#6487AA]" />
                OFFLINE
              </span>
            )}

            <div className="flex items-center gap-0.5 pl-1 sm:pl-1.5 border-l border-[#17365A] ml-0.5">
              {/* Tombol Edit Bank */}
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setIsEditModalOpen(true);
                }}
                className="p-1 sm:p-1.5 rounded-lg text-[#7093B6] hover:text-cyan-300 hover:bg-cyan-500/15 transition-colors cursor-pointer min-w-[28px] min-h-[28px] sm:min-w-[32px] sm:min-h-[32px] flex items-center justify-center active:scale-95"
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
                  className="p-1 sm:p-1.5 rounded-lg text-[#7093B6] hover:text-rose-400 hover:bg-rose-500/15 transition-colors cursor-pointer min-w-[28px] min-h-[28px] sm:min-w-[32px] sm:min-h-[32px] flex items-center justify-center active:scale-95"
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
          <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-2xl bg-[#0D2644] border border-[#1D426E] p-1.5 flex items-center justify-center shrink-0 shadow-inner">
            <img
              src="/bank-marker.png"
              alt="Logo Bank"
              className={`w-full h-full object-contain filter transition-all ${
                isTriggered
                  ? 'hue-rotate(145deg) saturate(2) drop-shadow-[0_0_10px_rgba(239,68,68,0.8)] animate-pulse'
                  : 'drop-shadow-[0_2px_6px_rgba(34,211,238,0.2)]'
              }`}
            />
          </div>
          <div className="min-w-0 flex-1">
            <h3 className="text-sm sm:text-base font-bold text-white leading-snug line-clamp-1" title={bank.name}>
              {bank.name}
            </h3>
            <p className="text-xs sm:text-sm font-semibold text-cyan-300/90 mt-0.5 truncate" title={bank.branchName}>
              {bank.branchName}
            </p>
          </div>
        </div>

        {/* Emergency Detail Banner if Triggered */}
        {isTriggered && (
          <div className="bg-rose-950/70 border border-rose-500/50 rounded-2xl p-3.5 mb-4 shadow-inner space-y-1.5">
            <div className="flex items-center justify-between text-xs">
              <div className="flex items-center gap-1.5 text-rose-200 font-bold uppercase tracking-wide">
                <Clock className="w-4 h-4 text-rose-400 shrink-0" />
                <span>Terjadi: {exactTriggerTime}</span>
              </div>
              <div className="flex items-center gap-1 text-rose-200 font-mono font-bold text-[11px]">
                <Car className="w-3.5 h-3.5 text-rose-400" />
                <span>{roadDistKm} km (~{etaMinutes} min)</span>
              </div>
            </div>
            <p className="text-xs text-rose-100/90 font-medium">
              Sinyal tombol darurat aktif di counter teller. Segera konfirmasi telepon cabang dan arahkan regu patroli.
            </p>
          </div>
        )}

        {/* Detail Alamat & Kontak */}
        <div className="space-y-2.5 text-xs text-[#9AB8D6] pt-1">
          <div className="flex items-start gap-2.5">
            <MapPin className="w-4 h-4 text-[#6387AB] shrink-0 mt-0.5" />
            <span className="line-clamp-2 leading-relaxed">{bank.address}</span>
          </div>

          <div className="flex items-center gap-2.5">
            <Phone className="w-4 h-4 text-teal-400 shrink-0" />
            <a
              href={`tel:${bank.emergencyContact.split('/')[0].trim()}`}
              className="font-mono font-bold text-teal-300 hover:text-cyan-200 hover:underline"
              title="Klik untuk langsung memanggil kontak darurat"
            >
              {bank.emergencyContact}
            </a>
          </div>

          <div className="flex items-center justify-between pt-2 border-t border-[#143050] text-[11px] text-[#7D9EC0]">
            <span className="flex items-center gap-1">
              <UserCheck className="w-3.5 h-3.5 text-[#5E82A6]" />
              Pimpinan: <strong className="text-[#D2E4F6]">{bank.branchManager}</strong>
            </span>
            <span className="text-cyan-300/90 font-semibold">{bank.policeSector}</span>
          </div>
        </div>

        {/* Telemetry / Ping Bar */}
        <div className="mt-4 pt-3 border-t border-[#143050] flex items-center justify-between text-[11px] text-[#7D9EC0]">
          <div className="flex items-center gap-1.5" title="Detak jantung terakhir diterima server">
            <Clock className="w-3.5 h-3.5 text-[#5E82A6]" />
            <span>Ping: </span>
            <strong className={`${isOffline ? 'text-rose-400 font-bold' : 'text-[#D2E4F6]'}`}>
              {relativeTime}
            </strong>
          </div>

          <div className="flex items-center gap-3">
            {rssi && (
              <span className="flex items-center gap-1 text-[#9AB8D6] font-mono" title={`Kekuatan Sinyal Wi-Fi: ${rssi} dBm`}>
                <Wifi className="w-3.5 h-3.5 text-cyan-400" />
                {rssi} dBm
              </span>
            )}
            {batteryLevel && (
              <span className="flex items-center gap-1 text-[#9AB8D6] font-mono" title={`Kapasitas Daya Alat: ${batteryLevel}%`}>
                <BatteryCharging className="w-3.5 h-3.5 text-teal-400" />
                {batteryLevel}%
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Action Footer */}
      <div className={`p-3 sm:p-4 border-t flex items-center justify-between gap-2 ${
        isTriggered ? 'bg-rose-950/60 border-rose-500/40' : 'bg-[#05101E]/65 border-[#132E4E]'
      }`}>
        {isTriggered ? (
          <div className="flex items-center gap-2 w-full">
            <button
              onClick={() => onReset(device)}
              className="flex-1 bg-gradient-to-r from-rose-600 to-red-700 hover:from-rose-500 hover:to-red-600 text-white font-bold min-h-[42px] sm:min-h-[44px] py-2 sm:py-2.5 px-3 rounded-xl text-xs sm:text-sm flex items-center justify-center gap-1.5 shadow-[0_0_20px_rgba(244,63,94,0.35)] transition-all hover:scale-[1.01] active:scale-[0.99] border border-rose-400/50 cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Tangani & Reset</span>
            </button>
            <a
              href={googleMapsUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="bg-[#0B223D] hover:bg-[#113158] text-white font-bold min-h-[42px] sm:min-h-[44px] py-2 sm:py-2.5 px-3 sm:px-3.5 rounded-xl text-xs sm:text-sm flex items-center justify-center gap-1.5 shadow-md transition-all shrink-0 border border-cyan-400/35 active:scale-95"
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
              className={`min-h-[38px] sm:min-h-[42px] px-3.5 sm:px-4 py-1.5 sm:py-2 rounded-full text-xs sm:text-sm font-bold border active:scale-95 transition-all flex items-center justify-center shrink-0 ${
                isTriggering || isTriggered
                  ? 'bg-[#0A1A2E] text-[#4E6E8E] border-[#152E4D] cursor-not-allowed opacity-60'
                  : 'text-cyan-200 bg-[#0D2847] hover:bg-[#123760] hover:text-white border-cyan-400/35 hover:border-cyan-400/70 shadow-[0_0_12px_rgba(34,211,238,0.12)] cursor-pointer'
              }`}
            >
              {isTriggering ? 'Memproses...' : 'Tes Tombol'}
            </button>
            <span className={`text-[11px] sm:text-xs font-semibold truncate text-right ${isStandby ? 'text-teal-300/90' : 'text-[#7F9FBF]'}`}>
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
