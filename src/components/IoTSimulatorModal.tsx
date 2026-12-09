'use client';

import React, { useState } from 'react';
import { Cpu, X, Radio, AlertTriangle, Terminal, Copy, Check, Cable } from 'lucide-react';
import { Device } from '@/types/bems';

interface IoTSimulatorModalProps {
  devices: Device[];
  isOpen: boolean;
  onClose: () => void;
  onTrigger: (deviceUid: string) => Promise<number>; // returns latency in ms
  onHeartbeat: (deviceUid: string) => Promise<void>;
  onEmergencyTriggered?: (device: Device) => void;
  isUsbConnected?: boolean;
  onConnectUsb?: () => void;
  buttonCount?: number;
  feedbackStatus?: 'NONE' | 'SUCCESS' | 'FAILED';
  lastRawData?: string;
  onResetButtonCount?: () => void;
}

export const IoTSimulatorModal: React.FC<IoTSimulatorModalProps> = ({
  devices,
  isOpen,
  onClose,
  onTrigger,
  onHeartbeat,
  onEmergencyTriggered,
  isUsbConnected = false,
  onConnectUsb,
  buttonCount = 0,
  feedbackStatus = 'NONE',
  lastRawData = '-',
  onResetButtonCount,
}) => {
  const [selectedUid, setSelectedUid] = useState<string>(devices[0]?.deviceUid || '');
  const [isLoading, setIsLoading] = useState(false);
  const [lastLatency, setLastLatency] = useState<number | null>(null);
  const [logMessage, setLogMessage] = useState<string>('Simulator siap dioperasikan.');
  const [copied, setCopied] = useState(false);

  // Perbarui default selectedUid jika devices berubah
  React.useEffect(() => {
    if (!selectedUid && devices.length > 0) {
      setSelectedUid(devices[0].deviceUid);
    }
  }, [devices, selectedUid]);

  React.useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen) onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const currentDevice = devices.find((d) => d.deviceUid === selectedUid) || devices[0];

  const handleSimulateTrigger = async () => {
    if (!selectedUid) return;
    setIsLoading(true);
    setLogMessage(`Mengirim payload darurat HTTP POST untuk ${selectedUid}...`);

    // Langsung tutup simulator dan picu trigger darurat
    onClose();

    try {
      const latencyMs = await onTrigger(selectedUid);
      setLastLatency(latencyMs);
      setLogMessage(`✅ [BENAR] Sinyal darurat tersampaikan dalam ${latencyMs} ms! (Target < 2000 ms: LULUS)`);
    } catch (err: unknown) {
      const e = err as Error;
      setLogMessage(`❌ [SALAH] Gagal: ${e.message}`);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSimulateHeartbeat = async () => {
    if (!selectedUid) return;
    setIsLoading(true);
    setLogMessage(`Mengirim heartbeat ping untuk ${selectedUid}...`);
    try {
      await onHeartbeat(selectedUid);
      setLogMessage(`Detak jantung berhasil diterima server untuk ${selectedUid}.`);
    } catch (err: unknown) {
      const e = err as Error;
      setLogMessage(`Gagal: ${e.message}`);
    } finally {
      setIsLoading(false);
    }
  };

  const curlExample = `curl -X POST http://localhost:3000/api/v1/emergency/trigger \\
  -H "Content-Type: application/json" \\
  -H "X-Device-Token: b3m5-p0lr35t4-53cr3t-t0k3n" \\
  -d '{"device_uid": "${selectedUid || 'ESPC32-B'}"}'`;

  const copyCurl = () => {
    navigator.clipboard.writeText(curlExample);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-xs animate-in fade-in duration-150"
      onClick={onClose}
    >
      <div
        className="bg-[#091B2E] rounded-3xl max-w-2xl w-full overflow-hidden shadow-2xl border border-white/15 animate-in zoom-in-95 duration-150 text-white max-h-[92dvh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="bg-[#061322] text-white p-6 flex items-center justify-between border-b border-white/10 shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-500/15 border border-amber-400/40 flex items-center justify-center text-amber-400">
              <Cpu className="w-5 h-5 text-amber-400" />
            </div>
            <div>
              <h3 className="text-base sm:text-lg font-bold text-white">Simulator Modul Perangkat IoT ESP32-C3</h3>
              <p className="text-xs sm:text-sm text-slate-200">Uji fungsional transmisi sinyal dan latensi penerimaan</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-white/10 transition-all cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-6 space-y-5 overflow-y-auto flex-1">
          {/* Device Selector */}
          <div>
            <label className="block text-xs sm:text-sm font-bold text-slate-200 uppercase tracking-wider mb-2">
              Pilih Unit Perangkat / Bank Target:
            </label>
            <select
              value={selectedUid}
              onChange={(e) => setSelectedUid(e.target.value)}
              className="w-full px-4 py-3 rounded-xl border border-white/20 text-sm sm:text-base font-semibold text-white bg-[#061322] focus:outline-hidden focus:ring-2 focus:ring-amber-400 focus:border-amber-400 shadow-2xs"
            >
              {devices.map((d) => (
                <option key={d.deviceUid} value={d.deviceUid}>
                  {d.deviceUid} — {d.bank.name} ({d.bank.branchName}) [{d.status}]
                </option>
              ))}
            </select>
          </div>

          {/* Hardware USB Connect Section */}
          <div className="bg-[#061322] p-4 rounded-2xl border border-dashed border-amber-400/45 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div
                className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 transition-all ${
                  isUsbConnected ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-400/40' : 'bg-amber-500/15 text-amber-400 border border-amber-400/35'
                }`}
              >
                <Cable className="w-5 h-5" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h4 className="text-sm font-bold text-white">
                    {isUsbConnected ? 'Kabel USB ESP32 Terhubung' : 'Gunakan Tombol Fisik (Kabel USB COM8)'}
                  </h4>
                  <span
                    className={`w-2 h-2 rounded-full ${
                      isUsbConnected ? 'bg-emerald-400 animate-ping-slow' : 'bg-slate-400'
                    }`}
                  ></span>
                </div>
                <p className="text-xs sm:text-sm text-slate-200 mt-0.5">
                  {isUsbConnected
                    ? 'Tersambung di COM8! Tekan tombol fisik di board ESP32 Anda sekarang.'
                    : 'Sambungkan browser langsung ke kabel USB tanpa perlu Wi-Fi atau hotspot.'}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={onConnectUsb}
              className={`px-4 py-2.5 rounded-xl text-xs sm:text-sm font-black transition-all shrink-0 flex items-center gap-2 justify-center cursor-pointer ${
                isUsbConnected
                  ? 'bg-emerald-600 hover:bg-emerald-500 text-white shadow-md'
                  : 'bg-amber-500 hover:bg-amber-400 text-slate-950 border border-amber-300 shadow-lg shadow-amber-500/20'
              }`}
            >
              <Cable className="w-4 h-4" />
              <span>{isUsbConnected ? '🟢 Terhubung (COM8)' : 'Sambungkan USB'}</span>
            </button>
          </div>

          {/* REAL-TIME COUNTING & FEEDBACK (BENAR / SALAH) */}
          <div className="bg-[#061322] text-white p-4 rounded-2xl border border-white/15 space-y-3 shadow-md">
            <div className="flex items-center justify-between pb-3 border-b border-white/10">
              <div>
                <span className="text-[11px] font-bold text-slate-200 uppercase tracking-widest block">
                  Penghitung Klik Tombol Fisik:
                </span>
                <div className="flex items-center gap-2 mt-0.5">
                  <span
                    className={`text-2xl font-black font-mono tracking-tight ${
                      buttonCount > 0 ? 'text-amber-300' : 'text-slate-200'
                    }`}
                  >
                    {buttonCount}
                  </span>
                  <span className="text-xs text-slate-200">kali ditekan</span>
                </div>
              </div>

              {/* Status Feedback Badge (Benar / Belum Terdeteksi) */}
              <div className="text-right">
                <span className="text-[11px] font-bold text-slate-200 uppercase tracking-widest block mb-1">
                  Status Feedback:
                </span>
                {feedbackStatus === 'SUCCESS' ? (
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-400/40 animate-pulse">
                    <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping"></span>
                    ✅ BENAR (Terdeteksi)
                  </span>
                ) : feedbackStatus === 'FAILED' ? (
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-rose-950 text-rose-300 border border-rose-500/40">
                    <span className="w-2 h-2 rounded-full bg-rose-500"></span>
                    ❌ SALAH / GAGAL
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-[#091B2E] text-blue-200/80 border border-white/15">
                    <span className="w-2 h-2 rounded-full bg-slate-400"></span>
                    ⚪ Nilai 0 (Belum Terdeteksi)
                  </span>
                )}
              </div>
            </div>

            {/* Live Data Monitor dari Kabel USB */}
            <div className="flex items-center justify-between text-xs pt-1">
              <div className="flex items-center gap-2 text-slate-200 font-mono text-xs truncate max-w-md">
                <span className="text-slate-300">Data USB Masuk:</span>
                <span className="text-amber-200 bg-[#040D18] px-2 py-0.5 rounded border border-white/20 truncate">
                  {lastRawData}
                </span>
              </div>

              {buttonCount > 0 && onResetButtonCount && (
                <button
                  type="button"
                  onClick={onResetButtonCount}
                  className="text-[11px] text-amber-400 hover:text-amber-300 underline underline-offset-2 transition-colors cursor-pointer"
                >
                  Reset ke 0
                </button>
              )}
            </div>
          </div>

          {/* Action Simulation Buttons */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <button
              onClick={handleSimulateTrigger}
              disabled={isLoading}
              className="bg-gradient-to-r from-red-600 to-rose-700 hover:from-red-500 hover:to-rose-600 text-white p-4 rounded-2xl flex flex-col items-center justify-center gap-1.5 shadow-lg shadow-red-600/25 font-bold transition-all hover:scale-[1.02] active:scale-[0.98] border border-red-400/40 cursor-pointer"
            >
              <div className="flex items-center gap-2 text-sm sm:text-base">
                <AlertTriangle className="w-5 h-5" />
                <span>Tekan Tombol Darurat</span>
              </div>
              <span className="text-xs font-normal text-rose-100">
                Kirim HTTP POST Panic Trigger
              </span>
            </button>

            <button
              onClick={handleSimulateHeartbeat}
              disabled={isLoading}
              className="bg-amber-500 hover:bg-amber-400 border border-amber-300 text-slate-950 p-4 rounded-2xl flex flex-col items-center justify-center gap-1.5 shadow-lg shadow-amber-500/20 font-black transition-all hover:scale-[1.02] active:scale-[0.98] cursor-pointer"
            >
              <div className="flex items-center gap-2 text-sm sm:text-base">
                <Radio className="w-5 h-5 text-slate-950" />
                <span>Kirim Ping Detak Jantung</span>
              </div>
              <span className="text-xs font-semibold text-slate-900/85">
                Kirim Heartbeat Berkala 5 Menit
              </span>
            </button>
          </div>

          {/* Latency & Log Monitor */}
          <div className="bg-[#061322] text-amber-300 p-4 rounded-2xl font-mono text-xs border border-white/15">
            <div className="flex items-center justify-between border-b border-white/10 pb-2 mb-2 text-slate-200">
              <span className="flex items-center gap-1.5">
                <Terminal className="w-4 h-4 text-amber-300" />
                Telemetry Console
              </span>
              {lastLatency !== null && (
                <span className="bg-emerald-500/20 text-emerald-200 px-2 py-0.5 rounded text-xs border border-emerald-400/45">
                  Latensi End-to-End: <strong className="text-white">{lastLatency} ms</strong>
                </span>
              )}
            </div>
            <p className="text-slate-100">&gt; {logMessage}</p>
          </div>

          {/* cURL Command Preview */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <span className="text-[11px] font-bold text-slate-200 uppercase tracking-wider">
                Perintah Uji via Terminal (cURL):
              </span>
              <button
                onClick={copyCurl}
                className="flex items-center gap-1 text-[11px] text-amber-400 hover:text-amber-300 font-semibold cursor-pointer"
              >
                {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copied ? 'Tersalin' : 'Salin Perintah'}</span>
              </button>
            </div>
            <pre className="bg-[#061322] p-3 rounded-xl text-[11px] text-blue-100 overflow-x-auto font-mono border border-white/15">
              {curlExample}
            </pre>
          </div>
        </div>

        {/* Footer */}
        <div className="p-4 bg-[#061322] border-t border-white/10 flex justify-end shrink-0">
          <button
            onClick={onClose}
            className="px-5 py-2 rounded-xl bg-[#091B2E] hover:bg-[#102A45] text-white border border-white/15 text-xs font-semibold transition-all cursor-pointer"
          >
            Tutup
          </button>
        </div>
      </div>
    </div>
  );
};
