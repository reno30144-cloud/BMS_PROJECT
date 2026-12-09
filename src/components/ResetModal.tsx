'use client';

import React, { useState } from 'react';
import { X, ShieldAlert, CheckCircle2 } from 'lucide-react';
import { Device } from '@/types/bems';

interface ResetModalProps {
  device: Device | null;
  isOpen: boolean;
  onClose: () => void;
  onConfirm: (deviceUid: string, operatorName: string, notes: string) => Promise<void>;
  defaultOperatorName?: string;
}

export const ResetModal: React.FC<ResetModalProps> = ({
  device,
  isOpen,
  onClose,
  onConfirm,
  defaultOperatorName = 'Admin',
}) => {
  const [operatorName, setOperatorName] = useState(defaultOperatorName);
  const [notes, setNotes] = useState('Unit Patroli Samapta tiba di lokasi, situasi telah dipastikan aman terkendali.');
  const [isSubmitting, setIsSubmitting] = useState(false);

  React.useEffect(() => {
    if (defaultOperatorName) {
      queueMicrotask(() => {
        setOperatorName(defaultOperatorName);
      });
    }
  }, [defaultOperatorName]);

  React.useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen && !isSubmitting) onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, isSubmitting, onClose]);

  if (!isOpen || !device) return null;

  const quickTemplates = [
    'Unit Patroli Samapta tiba di lokasi, situasi telah dipastikan aman terkendali.',
    'Konfirmasi via telepon darurat: Tombol tersenggol tidak sengaja oleh teller.',
    'Uji coba simulasi kesiapsiagaan internal bank dan Polresta.',
  ];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    try {
      await onConfirm(device.deviceUid, operatorName, notes);
      onClose();
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/75 backdrop-blur-xs animate-in fade-in duration-150"
      onClick={() => {
        if (!isSubmitting) onClose();
      }}
    >
      <div
        className="bg-[#091B2E] rounded-3xl max-w-lg w-full overflow-hidden shadow-2xl border border-white/15 animate-in zoom-in-95 duration-150 max-h-[92dvh] flex flex-col text-white"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div className="bg-[#061322] text-white p-4 sm:p-6 flex items-center justify-between border-b border-white/10 shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-red-600 flex items-center justify-center shadow-lg shadow-red-600/30 shrink-0">
              <ShieldAlert className="w-5 h-5 text-white" />
            </div>
            <div>
              <h3 className="text-base sm:text-lg font-bold text-white">Form Tindak Lanjut Insiden</h3>
              <p className="text-xs sm:text-sm text-slate-200">Konfirmasi penyelesaian darurat perbankan</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-white/10 transition-all cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Content */}
        <form onSubmit={handleSubmit} className="p-4 sm:p-6 space-y-3.5 sm:space-y-4 overflow-y-auto flex-1">
          {/* Target Bank Card Info */}
          <div className="bg-[#061322] border border-white/20 rounded-2xl p-4">
            <div className="flex items-center justify-between text-xs sm:text-sm text-slate-200 mb-1">
              <span>Lokasi Bank:</span>
              <span className="font-mono font-bold text-amber-300">{device.deviceUid}</span>
            </div>
            <h4 className="text-base font-bold text-white">{device.bank.name}</h4>
            <p className="text-sm font-semibold text-amber-300">{device.bank.branchName}</p>
            <p className="text-xs sm:text-sm text-slate-200 mt-1">{device.bank.address}</p>
          </div>

          {/* Form Operator Input */}
          <div>
            <label className="block text-xs sm:text-sm font-bold text-slate-200 uppercase tracking-wider mb-1.5">
              Nama Operator Penanggung Jawab
            </label>
            <input
              type="text"
              required
              value={operatorName}
              onChange={(e) => setOperatorName(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-white/20 text-sm sm:text-base text-white placeholder-slate-400 focus:outline-hidden focus:ring-2 focus:ring-amber-400 focus:border-amber-400 bg-[#061322]"
              placeholder="Contoh: Admin SPKT"
            />
          </div>

          {/* Form Notes Input */}
          <div>
            <label className="block text-xs sm:text-sm font-bold text-slate-200 uppercase tracking-wider mb-1.5">
              Catatan Disposisi &amp; Penanganan Lapangan
            </label>
            <textarea
              required
              rows={3}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-white/20 text-sm sm:text-base text-white placeholder-slate-400 focus:outline-hidden focus:ring-2 focus:ring-amber-400 focus:border-amber-400 bg-[#061322]"
              placeholder="Jelaskan tindakan yang telah diambil petugas..."
            />
          </div>

          {/* Quick Notes Selector */}
          <div>
            <span className="text-xs sm:text-sm font-semibold text-slate-200 block mb-1.5">
              Pilihan Cepat Catatan:
            </span>
            <div className="space-y-1.5">
              {quickTemplates.map((template, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setNotes(template)}
                  className="w-full text-left text-xs sm:text-sm p-2.5 rounded-xl bg-[#061322] hover:bg-[#0E253E] border border-white/20 hover:border-amber-400/50 text-slate-100 hover:text-white transition-all truncate cursor-pointer"
                >
                  • {template}
                </button>
              ))}
            </div>
          </div>

          {/* Action Buttons */}
          <div className="pt-3 border-t border-white/15 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="px-5 py-2.5 rounded-xl border border-white/20 text-xs sm:text-sm font-semibold text-slate-100 hover:text-white bg-[#061322] hover:bg-[#102A45] transition-all cursor-pointer"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="px-5 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs sm:text-sm font-black flex items-center gap-2 shadow-lg shadow-amber-500/20 transition-all border border-amber-300 cursor-pointer"
            >
              {isSubmitting ? (
                <span>Menyimpan...</span>
              ) : (
                <>
                  <CheckCircle2 className="w-4 h-4 text-slate-950" />
                  <span>Selesaikan &amp; Reset ke Standby</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
