'use client';

import React, { useState } from 'react';
import {
  AlertTriangle,
  Trash2,
  X,
  Loader2,
  ShieldAlert,
  CheckCircle2,
  MapPin,
  Server,
} from 'lucide-react';
import { PoliceStation } from '@/types/bems';

interface DeletePolsekModalProps {
  polsek: PoliceStation | null;
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

export const DeletePolsekModal: React.FC<DeletePolsekModalProps> = ({
  polsek,
  isOpen,
  onClose,
  onSuccess,
}) => {
  const [isDeleting, setIsDeleting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  if (!isOpen || !polsek) return null;

  const handleDelete = async () => {
    setIsDeleting(true);
    setErrorMsg(null);
    setSuccessMsg(null);

    try {
      const res = await fetch(`/api/v1/polsek?id=${encodeURIComponent(polsek.id)}`, {
        method: 'DELETE',
      });

      const json = await res.json().catch(() => ({}));
      if (!res.ok || !json.success) {
        throw new Error(json.message || 'Gagal menghapus server polsek dari sistem.');
      }

      setSuccessMsg(`Kantor ${polsek.name} berhasil dihapus dari sistem.`);
      setTimeout(() => {
        onSuccess();
        onClose();
        setSuccessMsg(null);
      }, 900);
    } catch (err: unknown) {
      const error = err as Error;
      console.error('Error saat delete polsek:', error);
      setErrorMsg(error.message || 'Terjadi kesalahan sistem saat menghapus data.');
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#020812]/80 backdrop-blur-xs animate-in fade-in duration-200">
      <div className="bg-gradient-to-br from-[#0B223D] to-[#061324] rounded-3xl max-w-md w-full overflow-hidden shadow-2xl border border-[#193A60] text-white animate-in zoom-in-95 duration-200">
        {/* Header Modal */}
        <div className="bg-[#07172C] text-white p-6 flex items-center justify-between border-b border-[#153254]">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-rose-500/15 flex items-center justify-center border border-rose-500/35 text-rose-400">
              <ShieldAlert className="w-6 h-6 text-rose-400" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold tracking-widest uppercase text-rose-400">
                  KONFIRMASI PENGHAPUSAN
                </span>
              </div>
              <h3 className="text-base font-bold text-white tracking-tight">
                Hapus Simpul Server Polsek
              </h3>
            </div>
          </div>
          <button
            onClick={onClose}
            disabled={isDeleting}
            className="w-8 h-8 rounded-full flex items-center justify-center text-[#7F9FBF] hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Konten & Peringatan */}
        <div className="p-6 space-y-5">
          {errorMsg && (
            <div className="p-3.5 rounded-xl bg-rose-950/60 border border-rose-500/45 flex items-start gap-2.5 text-xs text-rose-200">
              <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
              <div className="flex-1">
                <p className="font-bold">Gagal Menghapus</p>
                <p className="mt-0.5">{errorMsg}</p>
              </div>
            </div>
          )}

          {successMsg && (
            <div className="p-3.5 rounded-xl bg-teal-950/60 border border-teal-400/45 flex items-start gap-2.5 text-xs text-teal-200">
              <CheckCircle2 className="w-4 h-4 text-teal-400 shrink-0 mt-0.5" />
              <div className="flex-1">
                <p className="font-bold">Berhasil Dihapus</p>
                <p className="mt-0.5">{successMsg}</p>
              </div>
            </div>
          )}

          {/* Kartu Ringkasan Polsek yang Akan Dihapus */}
          <div className="p-4 rounded-2xl bg-[#05101F] border border-[#18385E] space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-mono font-bold text-cyan-300 bg-[#0D2746] px-2 py-0.5 rounded border border-cyan-400/25">
                {polsek.code || 'POLSEK-NODE'}
              </span>
              <span className="flex items-center gap-1 text-[10px] font-bold text-cyan-300 bg-cyan-500/15 px-2 py-0.5 rounded-full border border-cyan-400/35">
                <Server className="w-3 h-3 text-cyan-400" />
                SIMPUL SERVER
              </span>
            </div>
            <h4 className="text-base font-bold text-white leading-snug">
              {polsek.name}
            </h4>
            <div className="flex items-start gap-1.5 text-xs text-[#9AB8D6]">
              <MapPin className="w-3.5 h-3.5 text-[#6387AB] shrink-0 mt-0.5" />
              <span className="leading-relaxed">{polsek.address}</span>
            </div>
          </div>

          <div className="bg-rose-950/50 border border-rose-500/40 rounded-2xl p-3.5 text-xs text-rose-200 flex items-start gap-3">
            <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
            <p className="leading-relaxed">
              Tindakan ini akan <strong className="text-white">menghapus simpul server</strong> dari sistem BEMS dan menghilangkan penanda radar lokasi Polsek pada peta GIS Polresta.
            </p>
          </div>

          {/* Tombol Aksi */}
          <div className="pt-2 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              disabled={isDeleting}
              className="px-5 py-2.5 rounded-full border border-[#193A60] text-xs font-semibold text-[#9AB8D6] hover:text-white hover:bg-[#0F2947] transition-colors disabled:opacity-50 cursor-pointer"
            >
              Batal
            </button>
            <button
              type="button"
              onClick={handleDelete}
              disabled={isDeleting}
              className="flex items-center gap-2 px-5 py-2.5 rounded-full bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold transition-all shadow-md hover:shadow-lg disabled:opacity-50 active:scale-95 cursor-pointer"
            >
              {isDeleting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin text-white" />
                  <span>Menghapus...</span>
                </>
              ) : (
                <>
                  <Trash2 className="w-4 h-4 text-white" />
                  <span>Ya, Hapus Server Polsek</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default DeletePolsekModal;

