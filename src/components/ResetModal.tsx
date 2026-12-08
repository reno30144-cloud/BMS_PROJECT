'use client';

import React, { useState } from 'react';
import { RotateCcw, X, ShieldAlert, CheckCircle2 } from 'lucide-react';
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
      setOperatorName(defaultOperatorName);
    }
  }, [defaultOperatorName]);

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
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-[#07182E]/70 backdrop-blur-xs animate-in fade-in duration-200">
      <div className="bg-gradient-to-br from-white via-[#F6FAFF] to-[#E6F0FC] rounded-3xl max-w-lg w-full overflow-hidden shadow-2xl border border-white/90 animate-in zoom-in-95 duration-200 max-h-[92dvh] flex flex-col text-[#0B223D]">
        {/* Modal Header */}
        <div className="bg-gradient-to-r from-[#09203B] to-[#123963] text-white p-4 sm:p-6 flex items-center justify-between border-b border-white/10 shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-red-600 flex items-center justify-center shadow-lg shadow-red-600/30 shrink-0">
              <ShieldAlert className="w-5 h-5 text-white" />
            </div>
            <div>
              <h3 className="text-sm sm:text-base font-bold text-white">Form Tindak Lanjut Insiden</h3>
              <p className="text-[11px] sm:text-xs text-blue-200/85">Konfirmasi penyelesaian darurat perbankan</p>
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
          <div className="bg-white/85 border border-[#D4E3F3] rounded-2xl p-4 shadow-2xs">
            <div className="flex items-center justify-between text-xs text-slate-500 mb-1">
              <span>Lokasi Bank:</span>
              <span className="font-mono font-bold text-cyan-700">{device.deviceUid}</span>
            </div>
            <h4 className="text-sm font-bold text-[#0B223D]">{device.bank.name}</h4>
            <p className="text-xs font-semibold text-cyan-700">{device.bank.branchName}</p>
            <p className="text-[11px] text-slate-500 mt-1">{device.bank.address}</p>
          </div>

          {/* Form Operator Input */}
          <div>
            <label className="block text-xs font-bold text-[#1D3E63] uppercase tracking-wider mb-1.5">
              Nama Operator Penanggung Jawab
            </label>
            <input
              type="text"
              required
              value={operatorName}
              onChange={(e) => setOperatorName(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#C8DCF0] text-sm text-[#0B223D] placeholder-slate-400 focus:outline-hidden focus:ring-2 focus:ring-cyan-400/50 bg-white/95"
              placeholder="Contoh: Admin SPKT"
            />
          </div>

          {/* Form Notes Input */}
          <div>
            <label className="block text-xs font-bold text-[#1D3E63] uppercase tracking-wider mb-1.5">
              Catatan Disposisi & Penanganan Lapangan
            </label>
            <textarea
              required
              rows={3}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#C8DCF0] text-sm text-[#0B223D] placeholder-slate-400 focus:outline-hidden focus:ring-2 focus:ring-cyan-400/50 bg-white/95"
              placeholder="Jelaskan tindakan yang telah diambil petugas..."
            />
          </div>

          {/* Quick Notes Selector */}
          <div>
            <span className="text-[11px] font-semibold text-slate-500 block mb-1.5">
              Pilihan Cepat Catatan:
            </span>
            <div className="space-y-1.5">
              {quickTemplates.map((template, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setNotes(template)}
                  className="w-full text-left text-[11px] p-2 rounded-xl bg-white/80 hover:bg-white border border-[#D4E3F3] hover:border-cyan-400 text-slate-700 hover:text-[#0B223D] transition-all truncate cursor-pointer"
                >
                  • {template}
                </button>
              ))}
            </div>
          </div>

          {/* Action Buttons */}
          <div className="pt-3 border-t border-[#D4E3F3] flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="px-4 py-2.5 rounded-full border border-[#C8DCF0] text-xs font-semibold text-slate-600 hover:text-[#0B223D] hover:bg-white transition-all cursor-pointer"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="px-5 py-2.5 rounded-full bg-gradient-to-r from-[#0F2C4D] to-[#194A7A] hover:from-[#153A63] hover:to-[#1E5992] text-white text-xs font-bold flex items-center gap-2 shadow-md transition-all border border-[#1F5387] cursor-pointer"
            >
              {isSubmitting ? (
                <span>Menyimpan...</span>
              ) : (
                <>
                  <CheckCircle2 className="w-4 h-4 text-cyan-300" />
                  <span>Selesaikan & Reset ke Standby</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
