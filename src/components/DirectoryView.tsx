'use client';

import React, { useState } from 'react';
import { Search, Building2, MapPin, Phone, UserCheck, Shield, Edit3, X } from 'lucide-react';
import { Device, PoliceStation } from '@/types/bems';
import { EditBankModal } from '@/components/EditBankModal';

interface DirectoryViewProps {
  devices: Device[];
  policeStations?: PoliceStation[];
  onRefresh?: () => void;
}

export const DirectoryView: React.FC<DirectoryViewProps> = ({
  devices,
  onRefresh,
}) => {
  const [search, setSearch] = useState('');
  const [editingDevice, setEditingDevice] = useState<Device | null>(null);

  const filteredBanks = devices.filter(
    (d) =>
      d.bank.name.toLowerCase().includes(search.toLowerCase()) ||
      d.bank.branchName.toLowerCase().includes(search.toLowerCase()) ||
      d.bank.address.toLowerCase().includes(search.toLowerCase()) ||
      d.deviceUid.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      {/* Top Banner & Search */}
      <div className="bg-gradient-to-br from-[#0C2139] via-[#091B2E] to-[#061322] p-6 rounded-3xl border border-white/15 shadow-[0_14px_34px_rgba(0,0,0,0.45)] flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5 mb-1.5">
            <div className="w-9 h-9 rounded-2xl bg-amber-500/15 text-amber-400 flex items-center justify-center border border-amber-400/35">
              <Building2 className="w-4 h-4 text-amber-400" />
            </div>
            <h3 className="text-lg sm:text-xl font-bold text-white">
              <span className="text-amber-300">Direktori</span> Bank Mitra Polresta
            </h3>
            <span className="text-xs font-bold bg-amber-500/20 text-amber-200 px-3 py-0.5 rounded-full border border-amber-400/35 font-mono">
              {devices.length} BANK MITRA
            </span>
          </div>
          <p className="text-xs sm:text-sm text-slate-200">
            Daftar kantor cabang perbankan mitra yang telah terpasang tombol darurat BEMS terintegrasi SPKT Polresta Bandar Lampung
          </p>
        </div>

        {/* Kolom Pencarian */}
        <div className="relative w-full sm:w-80">
          <Search className="w-4 h-4 sm:w-5 sm:h-5 text-slate-300 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari bank, cabang, alamat, UID..."
            className="w-full pl-11 pr-10 py-3 rounded-xl border border-white/20 text-sm text-white placeholder-slate-400 bg-[#061322] focus:outline-hidden focus:ring-2 focus:ring-amber-400 focus:border-amber-400 shadow-inner"
          />
          {search && (
            <button
              type="button"
              onClick={() => setSearch('')}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 rounded-lg text-slate-300 hover:text-white hover:bg-white/10 transition-all cursor-pointer active:scale-90"
              title="Bersihkan pencarian"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* Grid Kartu Bank Mitra */}
      {filteredBanks.length === 0 ? (
        <div className="bg-gradient-to-br from-[#0C2139] via-[#091B2E] to-[#061322] rounded-3xl p-12 text-center border border-white/20 shadow-[0_14px_34px_rgba(0,0,0,0.45)]">
          <Building2 className="w-10 h-10 text-amber-300/60 mx-auto mb-2" />
          <p className="text-lg font-bold text-white">Tidak ada bank mitra yang cocok</p>
          <p className="text-sm text-slate-200 mt-1">Coba gunakan kata kunci pencarian yang lain.</p>
        </div>
      ) : (
        <div
          className={`grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 ${
            filteredBanks.length > 3 ? '2xl:grid-cols-4' : ''
          } gap-5`}
        >
          {filteredBanks.map((d) => (
            <div
              key={d.id}
              className="bg-gradient-to-br from-[#0C2139] via-[#091B2E] to-[#061322] p-6 rounded-3xl border border-white/20 shadow-[0_14px_34px_rgba(0,0,0,0.45)] hover:-translate-y-0.5 hover:shadow-[0_18px_42px_rgba(245,158,11,0.2)] hover:border-amber-400/60 transition-all duration-150 flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between mb-3.5">
                  <span className="font-mono text-xs sm:text-[13px] font-bold text-amber-200 bg-[#061322] px-2.5 py-1 rounded-lg border border-amber-400/45">
                    {d.deviceUid}
                  </span>
                  <span
                    className={`text-xs font-bold px-3 py-0.5 rounded-full ${
                      d.status === 'STANDBY'
                        ? 'bg-emerald-500/20 text-emerald-200 border border-emerald-400/45'
                        : d.status === 'TRIGGERED'
                        ? 'bg-red-600 text-white border border-red-400 animate-pulse'
                        : 'bg-[#061322] text-slate-100 border border-white/25'
                    }`}
                  >
                    {d.status === 'STANDBY' ? 'AMAN (STANDBY)' : d.status === 'TRIGGERED' ? '🚨 BAHAYA' : 'OFFLINE'}
                  </span>
                </div>
                <h4 className="text-lg sm:text-xl font-extrabold text-white">{d.bank.name}</h4>
                <p className="text-sm sm:text-[15px] font-semibold text-amber-300 mb-3.5">{d.bank.branchName}</p>

                <div className="space-y-2.5 text-sm sm:text-[15px] text-slate-100">
                  <div className="flex items-start gap-2.5">
                    <MapPin className="w-4 h-4 sm:w-5 sm:h-5 text-amber-300 shrink-0 mt-0.5" />
                    <span className="leading-relaxed">{d.bank.address}</span>
                  </div>
                  <div className="flex items-center gap-2.5">
                    <Phone className="w-4 h-4 sm:w-5 sm:h-5 text-emerald-400 shrink-0" />
                    {d.bank.emergencyContact && d.bank.emergencyContact.trim() !== '-' ? (
                      <a
                        href={`tel:${d.bank.emergencyContact.split('/')[0].trim()}`}
                        className="font-mono font-semibold text-emerald-300 hover:text-amber-300 transition-colors"
                        title="Klik untuk menghubungi kontak darurat"
                      >
                        {d.bank.emergencyContact}
                      </a>
                    ) : (
                      <span className="font-mono text-slate-300 italic">Kontak belum diisi</span>
                    )}
                  </div>
                  <div className="flex items-center gap-2.5">
                    <UserCheck className="w-4 h-4 sm:w-5 sm:h-5 text-amber-300 shrink-0" />
                    <span className="text-slate-200">Pimpinan: <strong className="text-white">{d.bank.branchManager}</strong></span>
                  </div>
                </div>
              </div>

              <div className="mt-5 pt-4 border-t border-white/15 flex items-center justify-between text-xs sm:text-sm text-slate-200">
                <span className="flex items-center gap-1.5 text-amber-200 font-semibold">
                  <Shield className="w-4 h-4 text-amber-300" />
                  {d.bank.policeSector}
                </span>
                <button
                  type="button"
                  onClick={() => setEditingDevice(d)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs sm:text-sm font-black text-slate-950 bg-amber-500 hover:bg-amber-400 border border-amber-300 shadow-xs transition-all cursor-pointer"
                  title={`Edit data ${d.bank.name}`}
                >
                  <Edit3 className="w-4 h-4 text-slate-950" />
                  <span>Edit</span>
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Modal Edit Bank */}
      <EditBankModal
        device={editingDevice}
        isOpen={Boolean(editingDevice)}
        onClose={() => setEditingDevice(null)}
        onSuccess={() => {
          if (onRefresh) onRefresh();
        }}
      />
    </div>
  );
};

export default DirectoryView;
