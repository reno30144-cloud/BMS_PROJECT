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
      <div className="bg-gradient-to-br from-[#0C2139] via-[#091B2E] to-[#061322] p-6 rounded-3xl border border-white/15 shadow-[0_14px_34px_rgba(0,0,0,0.45)] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h3 className="text-lg sm:text-xl font-bold text-white">
            <span className="text-amber-300">Jejak Audit</span> &amp; Log Insiden Darurat
          </h3>
          <p className="text-xs sm:text-sm text-slate-200 mt-0.5">
            Rekam jejak setiap sinyal panic button yang masuk dan disposisi penanganan oleh petugas SPKT Polresta
          </p>
        </div>

        <div className="flex items-center gap-2.5 self-start sm:self-auto">
          <div className="bg-[#061322] text-amber-200 border border-amber-400/45 px-4 py-2 rounded-full text-xs sm:text-sm font-mono font-bold">
            {logs.length} Total Catatan
          </div>

          {/* Tombol Hapus Log: Hanya untuk Admin Command Center (Polsek Tidak Bisa Hapus Apapun) */}
          {logs.length > 0 && onClearLogs && canDelete && (
            <button
              type="button"
              onClick={() => setIsConfirmOpen(true)}
              disabled={isClearing}
              className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-rose-950/60 hover:bg-rose-900/70 text-rose-200 hover:text-white border border-rose-500/45 text-xs sm:text-sm font-bold transition-all active:scale-95 cursor-pointer disabled:opacity-50"
              title="Bersihkan / Hapus semua riwayat catatan log insiden"
            >
              <Trash2 className="w-4 h-4" />
              <span>Bersihkan Log</span>
            </button>
          )}
        </div>
      </div>

      {/* Tabel Riwayat Log */}
      <div className="bg-gradient-to-br from-[#0C2139] via-[#091B2E] to-[#061322] rounded-3xl border border-white/20 shadow-[0_14px_34px_rgba(0,0,0,0.45)] overflow-hidden">
        {logs.length === 0 ? (
          <div className="p-12 text-center text-slate-200">
            <History className="w-12 h-12 mx-auto mb-3 text-amber-300/60" />
            <p className="text-lg font-bold text-white">Belum ada riwayat insiden darurat</p>
            <p className="text-sm text-slate-200 mt-1">
              Catatan log bersih. Setiap kali tombol bahaya ditekan, log insiden akan dicatat secara otomatis di sini.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-[#061322] text-amber-200 font-bold border-b border-white/15 uppercase tracking-wider text-xs sm:text-[13px]">
                <tr>
                  <th className="py-4 px-4 sm:px-6">Status / Insiden</th>
                  <th className="py-4 px-4 sm:px-6">Objek Vital &amp; Lokasi</th>
                  <th className="py-4 px-4 sm:px-6">Waktu Kejadian</th>
                  <th className="py-4 px-4 sm:px-6">Penyelesaian</th>
                  <th className="py-4 px-4 sm:px-6">Petugas Piket</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/10">
                {logs.map((log) => {
                  const isResolved = Boolean(log.resolvedAt);

                  return (
                    <tr key={log.id} className="hover:bg-white/5 transition-colors">
                      <td className="py-4 px-4 sm:px-6">
                        {isResolved ? (
                          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-emerald-500/20 text-emerald-200 border border-emerald-400/45">
                            <CheckCircle2 className="w-4 h-4" />
                            SELESAI DITANGANI
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-rose-950/80 text-rose-200 border border-rose-500/50 animate-pulse">
                            <ShieldAlert className="w-4 h-4 text-rose-300" />
                            SEDANG BERLANGSUNG
                          </span>
                        )}
                      </td>

                      <td className="py-4 px-4 sm:px-6">
                        <div className="font-bold text-white text-base">{log.bankName}</div>
                        <div className="text-amber-300 font-semibold text-sm">{log.branchName}</div>
                      </td>

                      <td className="py-4 px-4 sm:px-6 text-slate-100 font-mono text-xs sm:text-sm">
                        <div className="flex items-center gap-1.5">
                          <Clock className="w-4 h-4 text-amber-300" />
                          <span>{formatTime(log.triggeredAt)}</span>
                        </div>
                      </td>

                      <td className="py-4 px-4 sm:px-6 text-slate-100">
                        {log.resolvedAt ? (
                          <div>
                            <div className="font-mono text-xs sm:text-sm text-white">
                              {formatTime(log.resolvedAt)}
                            </div>
                            {log.resolutionNotes && (
                              <div className="text-xs sm:text-[13px] text-slate-200 italic mt-0.5">
                                &ldquo;{log.resolutionNotes}&rdquo;
                              </div>
                            )}
                          </div>
                        ) : (
                          <span className="text-slate-300 italic">Belum direset</span>
                        )}
                      </td>

                      <td className="py-4 px-4 sm:px-6">
                        <div className="font-semibold text-white text-sm">
                          {log.operatorName || 'Petugas SPKT'}
                        </div>
                        <div className="text-xs text-amber-200">Command Center</div>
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
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-xs animate-in fade-in duration-200">
          <div className="bg-[#091B2E] rounded-3xl max-w-md w-full p-6 shadow-2xl border border-white/20 animate-in zoom-in-95 duration-200 text-white">
            <div className="flex items-center justify-between mb-4">
              <div className="w-10 h-10 rounded-xl bg-rose-500/20 border border-rose-400/40 text-rose-300 flex items-center justify-center">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <button
                type="button"
                onClick={() => setIsConfirmOpen(false)}
                className="p-1 rounded-lg text-slate-300 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <h4 className="text-base font-bold text-white mb-1">
              Bersihkan Seluruh Riwayat Log Insiden?
            </h4>
            <p className="text-xs sm:text-[13px] text-slate-200 leading-relaxed mb-6">
              Tindakan ini akan menghapus <strong className="text-amber-300">{logs.length} catatan log insiden</strong> secara permanen dari basis data sistem. Riwayat yang sudah dihapus tidak dapat dipulihkan kembali.
            </p>

            <div className="flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => setIsConfirmOpen(false)}
                disabled={isClearing}
                className="px-4 py-2.5 rounded-xl text-xs font-semibold text-slate-100 hover:text-white bg-[#061322] hover:bg-[#102A45] border border-white/20 transition-colors cursor-pointer"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={handleConfirmClear}
                disabled={isClearing}
                className="px-4 py-2.5 rounded-xl text-xs font-bold text-white bg-red-600 hover:bg-red-700 flex items-center gap-2 transition-all shadow-md shadow-red-600/30 active:scale-95 cursor-pointer disabled:opacity-50"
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
