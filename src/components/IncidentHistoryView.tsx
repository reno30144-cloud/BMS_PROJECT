'use client';

import React, { useState } from 'react';
import { History, CheckCircle2, Clock, ShieldAlert, Trash2, AlertTriangle, Loader2, X } from 'lucide-react';
import { EmergencyLog } from '@/types/bems';

interface IncidentHistoryViewProps {
  logs: EmergencyLog[];
  onClearLogs?: () => Promise<void> | void;
  canDelete?: boolean;
}

export const IncidentHistoryView: React.FC<IncidentHistoryViewProps> = ({
  logs,
  onClearLogs,
  canDelete = false,
}) => {
  const [isConfirmOpen, setIsConfirmOpen] = useState(false);
  const [isClearing, setIsClearing] = useState(false);

  const formatTime = (iso?: string | null) => {
    if (!iso) return '-';
    return new Date(iso).toLocaleString('id-ID', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    }) + ' WIB';
  };

  const handleConfirmClear = async () => {
    if (!onClearLogs || !canDelete) return;
    setIsClearing(true);
    try {
      await onClearLogs();
      setIsConfirmOpen(false);
    } catch (err) {
      console.error('Gagal membersihkan log:', err);
    } finally {
      setIsClearing(false);
    }
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      {/* Header Jejak Audit */}
      <div className="bg-gradient-to-br from-[#0B223D] to-[#071527] p-6 rounded-3xl border border-[#18385E] shadow-[0_14px_36px_rgba(0,0,0,0.45)] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h3 className="text-lg font-bold text-white">Jejak Audit & Log Insiden Darurat</h3>
          <p className="text-xs text-[#85A6C7]">
            Rekam jejak setiap sinyal panic button yang masuk dan disposisi penanganan oleh petugas SPKT Polresta
          </p>
        </div>

        <div className="flex items-center gap-2.5 self-start sm:self-auto">
          <div className="bg-[#0D2746] text-cyan-300 border border-cyan-400/30 px-3.5 py-1.5 rounded-full text-xs font-mono font-bold">
            {logs.length} Total Catatan
          </div>

          {/* Tombol Hapus Log: Hanya untuk Admin Command Center (Polsek Tidak Bisa Hapus Apapun) */}
          {logs.length > 0 && onClearLogs && canDelete && (
            <button
              type="button"
              onClick={() => setIsConfirmOpen(true)}
              disabled={isClearing}
              className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-rose-950/50 hover:bg-rose-900/60 text-rose-300 hover:text-white border border-rose-500/45 text-xs font-bold transition-all active:scale-95 cursor-pointer disabled:opacity-50"
              title="Bersihkan / Hapus semua riwayat catatan log insiden"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Bersihkan Log</span>
            </button>
          )}
        </div>
      </div>

      {/* Tabel Riwayat Log */}
      <div className="bg-gradient-to-br from-[#0A1E36] to-[#061324] rounded-3xl border border-[#18385E] shadow-[0_14px_36px_rgba(0,0,0,0.45)] overflow-hidden">
        {logs.length === 0 ? (
          <div className="p-12 text-center text-[#7F9FBF]">
            <History className="w-12 h-12 mx-auto mb-3 text-[#466B8F]" />
            <p className="text-sm font-semibold text-white">Belum ada riwayat insiden darurat</p>
            <p className="text-xs text-[#7F9FBF] mt-1">
              Catatan log bersih. Setiap kali tombol bahaya ditekan, log insiden akan dicatat secara otomatis di sini.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#07172C] text-[#85A6C7] font-semibold border-b border-[#17365B] uppercase tracking-wider text-[11px]">
                <tr>
                  <th className="py-3.5 px-4 sm:px-6">Status / Insiden</th>
                  <th className="py-3.5 px-4 sm:px-6">Objek Vital & Lokasi</th>
                  <th className="py-3.5 px-4 sm:px-6">Waktu Kejadian</th>
                  <th className="py-3.5 px-4 sm:px-6">Penyelesaian</th>
                  <th className="py-3.5 px-4 sm:px-6">Petugas Piket</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#122C4B]">
                {logs.map((log) => {
                  const isResolved = Boolean(log.resolvedAt);

                  return (
                    <tr key={log.id} className="hover:bg-[#0D2542]/60 transition-colors">
                      <td className="py-4 px-4 sm:px-6">
                        {isResolved ? (
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold bg-teal-500/15 text-teal-300 border border-teal-400/40">
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            SELESAI DITANGANI
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold bg-rose-600/20 text-rose-300 border border-rose-500/50 animate-pulse">
                            <ShieldAlert className="w-3.5 h-3.5" />
                            SEDANG BERLANGSUNG
                          </span>
                        )}
                      </td>

                      <td className="py-4 px-4 sm:px-6">
                        <div className="font-bold text-white text-sm">{log.bankName}</div>
                        <div className="text-cyan-300/85 font-medium">{log.branchName}</div>
                      </td>

                      <td className="py-4 px-4 sm:px-6 text-[#9AB8D6] font-mono">
                        <div className="flex items-center gap-1.5">
                          <Clock className="w-3.5 h-3.5 text-cyan-400" />
                          <span>{formatTime(log.triggeredAt)}</span>
                        </div>
                      </td>

                      <td className="py-4 px-4 sm:px-6 text-[#9AB8D6]">
                        {log.resolvedAt ? (
                          <div>
                            <div className="font-mono text-xs text-white">
                              {formatTime(log.resolvedAt)}
                            </div>
                            {log.resolutionNotes && (
                              <div className="text-[11px] text-[#7D9EC0] italic mt-0.5">
                                "{log.resolutionNotes}"
                              </div>
                            )}
                          </div>
                        ) : (
                          <span className="text-[#6284A6] italic">Belum direset</span>
                        )}
                      </td>

                      <td className="py-4 px-4 sm:px-6">
                        <div className="font-semibold text-white">
                          {log.operatorName || 'Petugas SPKT'}
                        </div>
                        <div className="text-[10px] text-[#7D9EC0]">Command Center</div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Modal Konfirmasi Bersihkan Semua Log */}
      {isConfirmOpen && canDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#020812]/80 backdrop-blur-xs animate-in fade-in duration-200">
          <div className="bg-gradient-to-br from-[#0B213B] to-[#071425] rounded-3xl max-w-md w-full p-6 shadow-2xl border border-[#193A60] animate-in zoom-in-95 duration-200 text-white">
            <div className="flex items-center justify-between mb-4">
              <div className="w-10 h-10 rounded-xl bg-rose-500/20 border border-rose-500/40 text-rose-400 flex items-center justify-center">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <button
                type="button"
                onClick={() => setIsConfirmOpen(false)}
                className="p-1 rounded-lg text-[#7F9FBF] hover:text-white hover:bg-white/10 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <h4 className="text-base font-bold text-white mb-1">
              Bersihkan Seluruh Riwayat Log Insiden?
            </h4>
            <p className="text-xs text-[#8EB0D0] leading-relaxed mb-6">
              Tindakan ini akan menghapus <strong className="text-white">{logs.length} catatan log insiden</strong> secara permanen dari basis data sistem. Riwayat yang sudah dihapus tidak dapat dipulihkan kembali.
            </p>

            <div className="flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => setIsConfirmOpen(false)}
                disabled={isClearing}
                className="px-4 py-2.5 rounded-xl text-xs font-semibold text-[#9AB8D6] hover:text-white hover:bg-[#102B4C] border border-[#193A60] transition-colors cursor-pointer"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={handleConfirmClear}
                disabled={isClearing}
                className="px-4 py-2.5 rounded-xl text-xs font-bold text-white bg-rose-600 hover:bg-rose-500 flex items-center gap-2 transition-all shadow-md shadow-rose-600/30 active:scale-95 cursor-pointer disabled:opacity-50"
              >
                {isClearing ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin text-white" />
                    <span>Menghapus...</span>
                  </>
                ) : (
                  <>
                    <Trash2 className="w-4 h-4 text-white" />
                    <span>Ya, Bersihkan Log</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
