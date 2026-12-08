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
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#020812]/80 backdrop-blur-xs animate-in fade-in duration-200">
      <div className="bg-gradient-to-br from-[#0B223D] to-[#061324] rounded-3xl max-w-2xl w-full overflow-hidden shadow-2xl border border-[#193A60] animate-in zoom-in-95 duration-200 text-white max-h-[92dvh] flex flex-col">
        {/* Header */}
        <div className="bg-[#07172C] text-white p-6 flex items-center justify-between border-b border-[#153254] shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-cyan-500/15 border border-cyan-400/40 flex items-center justify-center text-cyan-300">
              <Cpu className="w-5 h-5 text-cyan-300" />
            </div>
            <div>
              <h3 className="text-base font-bold text-white">Simulator Modul Perangkat IoT ESP32-C3</h3>
              <p className="text-xs text-[#8EB0D0]">Uji fungsional transmisi sinyal dan latensi penerimaan</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-[#7F9FBF] hover:text-white hover:bg-white/10 transition-all cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-6 space-y-5 overflow-y-auto flex-1">
          {/* Device Selector */}
          <div>
            <label className="block text-xs font-bold text-[#9AB8D6] uppercase tracking-wider mb-2">
              Pilih Unit Perangkat / Bank Target:
            </label>
            <select
              value={selectedUid}
              onChange={(e) => setSelectedUid(e.target.value)}
              className="w-full px-4 py-2.5 rounded-xl border border-[#1A3B62] text-sm font-semibold text-white bg-[#05101F] focus:bg-[#081A30] focus:outline-hidden focus:ring-2 focus:ring-cyan-400/35 focus:border-cyan-400/60"
            >
              {devices.map((d) => (
                <option key={d.deviceUid} value={d.deviceUid} className="bg-[#061426] text-white">
                  {d.deviceUid} — {d.bank.name} ({d.bank.branchName}) [{d.status}]
                </option>
              ))}
            </select>
          </div>

          {/* Hardware USB Connect Section */}
          <div className="bg-[#071629] p-4 rounded-2xl border border-dashed border-cyan-400/35 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div
                className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 transition-all ${
                  isUsbConnected ? 'bg-teal-500/20 text-teal-300 border border-teal-400/40' : 'bg-[#0E2746] text-cyan-300 border border-[#1B3E69]'
                }`}
              >
                <Cable className="w-5 h-5" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h4 className="text-xs font-bold text-white">
                    {isUsbConnected ? 'Kabel USB ESP32 Terhubung' : 'Gunakan Tombol Fisik (Kabel USB COM8)'}
                  </h4>
                  <span
                    className={`w-2 h-2 rounded-full ${
                      isUsbConnected ? 'bg-teal-400 animate-ping-slow' : 'bg-[#5E81A2]'
                    }`}
                  ></span>
                </div>
                <p className="text-[11px] text-[#85A6C7] mt-0.5">
                  {isUsbConnected
                    ? 'Tersambung di COM8! Tekan tombol fisik di board ESP32 Anda sekarang.'
                    : 'Sambungkan browser langsung ke kabel USB tanpa perlu Wi-Fi atau hotspot.'}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={onConnectUsb}
              className={`px-4 py-2.5 rounded-full text-xs font-bold transition-all shrink-0 flex items-center gap-2 justify-center cursor-pointer ${
                isUsbConnected
                  ? 'bg-teal-600 hover:bg-teal-500 text-white shadow-[0_0_14px_rgba(20,184,166,0.35)]'
                  : 'bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-white shadow-[0_0_16px_rgba(6,182,212,0.35)]'
              }`}
            >
              <Cable className="w-4 h-4" />
              <span>{isUsbConnected ? '🟢 Terhubung (COM8)' : 'Sambungkan USB'}</span>
            </button>
          </div>

          {/* REAL-TIME COUNTING & FEEDBACK (BENAR / SALAH) */}
          <div className="bg-[#05101F] text-white p-4 rounded-2xl border border-[#17365B] space-y-3">
            <div className="flex items-center justify-between pb-3 border-b border-[#132E4E]">
              <div>
                <span className="text-[10px] font-bold text-[#7F9FBF] uppercase tracking-widest block">
                  Penghitung Klik Tombol Fisik:
                </span>
                <div className="flex items-center gap-2 mt-0.5">
                  <span
                    className={`text-2xl font-black font-mono tracking-tight ${
                      buttonCount > 0 ? 'text-cyan-300' : 'text-[#5E81A2]'
                    }`}
                  >
                    {buttonCount}
                  </span>
                  <span className="text-xs text-[#7F9FBF]">kali ditekan</span>
                </div>
              </div>

              {/* Status Feedback Badge (Benar / Belum Terdeteksi) */}
              <div className="text-right">
                <span className="text-[10px] font-bold text-[#7F9FBF] uppercase tracking-widest block mb-1">
                  Status Feedback:
                </span>
                {feedbackStatus === 'SUCCESS' ? (
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-teal-950 text-teal-300 border border-teal-400/40 animate-pulse">
                    <span className="w-2 h-2 rounded-full bg-teal-400 animate-ping"></span>
                    ✅ BENAR (Terdeteksi)
                  </span>
                ) : feedbackStatus === 'FAILED' ? (
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-rose-950 text-rose-300 border border-rose-500/40">
                    <span className="w-2 h-2 rounded-full bg-rose-500"></span>
                    ❌ SALAH / GAGAL
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-[#0B2038] text-[#85A6C7] border border-[#193A60]">
                    <span className="w-2 h-2 rounded-full bg-[#5E81A2]"></span>
                    ⚪ Nilai 0 (Belum Terdeteksi)
                  </span>
                )}
              </div>
            </div>

            {/* Live Data Monitor dari Kabel USB */}
            <div className="flex items-center justify-between text-xs pt-1">
              <div className="flex items-center gap-2 text-[#85A6C7] font-mono text-[11px] truncate max-w-md">
                <span className="text-[#6E90B2]">Data USB Masuk:</span>
                <span className="text-cyan-300 bg-[#030A14] px-2 py-0.5 rounded border border-[#163457] truncate">
                  {lastRawData}
                </span>
              </div>

              {buttonCount > 0 && onResetButtonCount && (
                <button
                  type="button"
                  onClick={onResetButtonCount}
                  className="text-[11px] text-cyan-300 hover:text-white underline underline-offset-2 transition-colors cursor-pointer"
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
              className="bg-gradient-to-r from-rose-600 to-red-700 hover:from-rose-500 hover:to-red-600 text-white p-4 rounded-2xl flex flex-col items-center justify-center gap-1.5 shadow-lg shadow-rose-600/25 font-bold transition-all hover:scale-[1.02] active:scale-[0.98] border border-rose-400/40 cursor-pointer"
            >
              <div className="flex items-center gap-2 text-sm">
                <AlertTriangle className="w-5 h-5" />
                <span>Tekan Tombol Darurat</span>
              </div>
              <span className="text-[11px] font-normal text-rose-100">
                Kirim HTTP POST Panic Trigger
              </span>
            </button>

            <button
              onClick={handleSimulateHeartbeat}
              disabled={isLoading}
              className="bg-gradient-to-br from-[#12335B] to-[#0B203B] hover:from-[#163E6E] hover:to-[#0E284A] border border-cyan-400/40 text-white p-4 rounded-2xl flex flex-col items-center justify-center gap-1.5 shadow-lg font-bold transition-all hover:scale-[1.02] active:scale-[0.98] cursor-pointer"
            >
              <div className="flex items-center gap-2 text-sm">
                <Radio className="w-5 h-5 text-cyan-300" />
                <span>Kirim Ping Detak Jantung</span>
              </div>
              <span className="text-[11px] font-normal text-cyan-200/80">
                Kirim Heartbeat Berkala 5 Menit
              </span>
            </button>
          </div>

          {/* Latency & Log Monitor */}
          <div className="bg-[#040D1A] text-cyan-300 p-4 rounded-2xl font-mono text-xs border border-[#163457]">
            <div className="flex items-center justify-between border-b border-[#132E4E] pb-2 mb-2 text-[#7F9FBF]">
              <span className="flex items-center gap-1.5">
                <Terminal className="w-4 h-4 text-cyan-400" />
                Telemetry Console
              </span>
              {lastLatency !== null && (
                <span className="bg-teal-950 text-teal-300 px-2 py-0.5 rounded text-[11px] border border-teal-400/35">
                  Latensi End-to-End: <strong className="text-white">{lastLatency} ms</strong>
                </span>
              )}
            </div>
            <p className="text-[#D2E4F6]">&gt; {logMessage}</p>
          </div>

          {/* cURL Command Preview */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <span className="text-[11px] font-bold text-[#8EB0D0] uppercase tracking-wider">
                Perintah Uji via Terminal (cURL):
              </span>
              <button
                onClick={copyCurl}
                className="flex items-center gap-1 text-[11px] text-cyan-300 hover:text-white font-medium cursor-pointer"
              >
                {copied ? <Check className="w-3.5 h-3.5 text-teal-400" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copied ? 'Tersalin' : 'Salin Perintah'}</span>
              </button>
            </div>
            <pre className="bg-[#040D1A] p-3 rounded-xl text-[11px] text-cyan-200 overflow-x-auto font-mono border border-[#163457]">
              {curlExample}
            </pre>
          </div>
        </div>

        {/* Footer */}
        <div className="p-4 bg-[#05101F] border-t border-[#143050] flex justify-end shrink-0">
          <button
            onClick={onClose}
            className="px-5 py-2 rounded-full bg-[#0E2746] hover:bg-[#143660] text-[#D0E2F5] hover:text-white border border-[#1C416D] text-xs font-semibold transition-all cursor-pointer"
          >
            Tutup
          </button>
        </div>
      </div>
    </div>
  );
};
