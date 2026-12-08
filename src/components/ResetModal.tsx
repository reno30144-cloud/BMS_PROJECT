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
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-[#020812]/80 backdrop-blur-xs animate-in fade-in duration-200">
      <div className="bg-gradient-to-br from-[#0B223D] to-[#061324] rounded-3xl max-w-lg w-full overflow-hidden shadow-2xl border border-[#193A60] animate-in zoom-in-95 duration-200 max-h-[92dvh] flex flex-col text-white">
        {/* Modal Header */}
        <div className="bg-[#07172C] text-white p-4 sm:p-6 flex items-center justify-between border-b border-[#153254] shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-rose-600 flex items-center justify-center shadow-lg shadow-rose-600/30 shrink-0">
              <ShieldAlert className="w-5 h-5 text-white" />
            </div>
            <div>
              <h3 className="text-sm sm:text-base font-bold text-white">Form Tindak Lanjut Insiden</h3>
              <p className="text-[11px] sm:text-xs text-[#8EB0D0]">Konfirmasi penyelesaian darurat perbankan</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-[#7F9FBF] hover:text-white hover:bg-white/10 transition-all cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Content */}
        <form onSubmit={handleSubmit} className="p-4 sm:p-6 space-y-3.5 sm:space-y-4 overflow-y-auto flex-1">
          {/* Target Bank Card Info */}
          <div className="bg-[#061324] border border-[#18385E] rounded-2xl p-4">
            <div className="flex items-center justify-between text-xs text-[#85A6C7] mb-1">
              <span>Lokasi Bank:</span>
              <span className="font-mono font-bold text-cyan-300">{device.deviceUid}</span>
            </div>
            <h4 className="text-sm font-bold text-white">{device.bank.name}</h4>
            <p className="text-xs text-cyan-300/85">{device.bank.branchName}</p>
            <p className="text-[11px] text-[#85A6C7] mt-1">{device.bank.address}</p>
          </div>

          {/* Form Operator Input */}
          <div>
            <label className="block text-xs font-bold text-[#9AB8D6] uppercase tracking-wider mb-1.5">
              Nama Operator Penanggung Jawab
            </label>
            <input
              type="text"
              required
              value={operatorName}
              onChange={(e) => setOperatorName(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#1A3B62] text-sm text-white placeholder-[#5E81A2] focus:outline-hidden focus:ring-2 focus:ring-cyan-400/35 focus:border-cyan-400/60 bg-[#05101F]"
              placeholder="Contoh: Admin SPKT"
            />
          </div>

          {/* Form Notes Input */}
          <div>
            <label className="block text-xs font-bold text-[#9AB8D6] uppercase tracking-wider mb-1.5">
              Catatan Disposisi & Penanganan Lapangan
            </label>
            <textarea
              required
              rows={3}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#1A3B62] text-sm text-white placeholder-[#5E81A2] focus:outline-hidden focus:ring-2 focus:ring-cyan-400/35 focus:border-cyan-400/60 bg-[#05101F]"
              placeholder="Jelaskan tindakan yang telah diambil petugas..."
            />
          </div>

          {/* Quick Notes Selector */}
          <div>
            <span className="text-[11px] font-semibold text-[#85A6C7] block mb-1.5">
              Pilihan Cepat Catatan:
            </span>
            <div className="space-y-1.5">
              {quickTemplates.map((template, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setNotes(template)}
                  className="w-full text-left text-[11px] p-2 rounded-xl bg-[#071629] hover:bg-[#0D2542] border border-[#17365B] hover:border-cyan-400/50 text-[#A8C5E2] hover:text-white transition-all truncate cursor-pointer"
                >
                  • {template}
                </button>
              ))}
            </div>
          </div>

          {/* Action Buttons */}
          <div className="pt-3 border-t border-[#143050] flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="px-4 py-2.5 rounded-xl border border-[#193A60] text-xs font-semibold text-[#9AB8D6] hover:text-white hover:bg-[#0F2947] transition-all cursor-pointer"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="px-5 py-2.5 rounded-full bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-white text-xs font-bold flex items-center gap-2 shadow-[0_0_18px_rgba(6,182,212,0.35)] transition-all border border-cyan-300/35 cursor-pointer"
            >
              {isSubmitting ? (
                <span>Menyimpan...</span>
              ) : (
                <>
                  <CheckCircle2 className="w-4 h-4 text-white" />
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
