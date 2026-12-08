'use client';

import React, { useState } from 'react';
import { Search, Building2, MapPin, Phone, UserCheck, Shield, Edit3 } from 'lucide-react';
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
      <div className="bg-gradient-to-br from-white via-[#F6FAFF] to-[#E6F0FC] p-6 rounded-3xl border border-white/90 shadow-[0_14px_34px_rgba(8,25,48,0.18)] flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5 mb-1.5">
            <div className="w-9 h-9 rounded-2xl bg-gradient-to-br from-cyan-50 to-sky-100 text-cyan-700 flex items-center justify-center shadow-2xs border border-cyan-200/80">
              <Building2 className="w-4 h-4 text-cyan-700" />
            </div>
            <h3 className="text-lg font-bold text-[#0B223D]">
              Direktori Bank Mitra Polresta
            </h3>
            <span className="text-[10px] font-bold bg-gradient-to-r from-cyan-50 to-teal-50 text-teal-800 px-2.5 py-0.5 rounded-full border border-teal-300 font-mono">
              {devices.length} BANK MITRA
            </span>
          </div>
          <p className="text-xs text-slate-600">
            Daftar kantor cabang perbankan mitra yang telah terpasang tombol darurat BEMS terintegrasi SPKT Polresta Bandar Lampung
          </p>
        </div>

        {/* Kolom Pencarian */}
        <div className="relative w-full sm:w-72">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari bank, cabang, alamat, UID..."
            className="w-full pl-10 pr-4 py-2.5 rounded-2xl border border-[#CEE0F2] text-xs text-[#0B223D] placeholder-slate-400 bg-white/90 focus:bg-white focus:outline-hidden focus:ring-2 focus:ring-cyan-400/50 shadow-inner"
          />
        </div>
      </div>

      {/* Grid Kartu Bank Mitra */}
      {filteredBanks.length === 0 ? (
        <div className="bg-gradient-to-br from-white via-[#F6FAFF] to-[#E6F0FC] rounded-3xl p-12 text-center border border-white/90 shadow-[0_14px_34px_rgba(8,25,48,0.18)]">
          <Building2 className="w-10 h-10 text-slate-300 mx-auto mb-2" />
          <p className="text-sm font-semibold text-[#0B223D]">Tidak ada bank mitra yang cocok</p>
          <p className="text-xs text-slate-500 mt-1">Coba gunakan kata kunci pencarian yang lain.</p>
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
              className="bg-gradient-to-br from-white via-[#F6FAFF] to-[#E6F0FC] p-6 rounded-3xl border border-white/90 shadow-[0_14px_34px_rgba(8,25,48,0.18)] hover:shadow-[0_18px_42px_rgba(8,25,48,0.26)] hover:border-cyan-300 transition-all flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between mb-3">
                  <span className="font-mono text-xs font-bold text-[#0D2B4E] bg-gradient-to-r from-[#EAF3FD] to-[#DFF0FE] px-2.5 py-1 rounded-lg border border-[#C5DCF2]">
                    {d.deviceUid}
                  </span>
                  <span
                    className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full ${
                      d.status === 'STANDBY'
                        ? 'bg-gradient-to-r from-teal-50 to-cyan-50 text-teal-800 border border-teal-300'
                        : d.status === 'TRIGGERED'
                        ? 'bg-red-600 text-white border border-red-400 animate-pulse'
                        : 'bg-slate-100 text-slate-600 border border-slate-200'
                    }`}
                  >
                    {d.status === 'STANDBY' ? 'AMAN (STANDBY)' : d.status === 'TRIGGERED' ? '🚨 BAHAYA' : 'OFFLINE'}
                  </span>
                </div>
                <h4 className="text-base font-bold text-[#0B223D]">{d.bank.name}</h4>
                <p className="text-xs font-semibold text-cyan-700 mb-3">{d.bank.branchName}</p>

                <div className="space-y-2 text-xs text-slate-600">
                  <div className="flex items-start gap-2">
                    <MapPin className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
                    <span className="leading-relaxed">{d.bank.address}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Phone className="w-4 h-4 text-teal-600 shrink-0" />
                    <a
                      href={`tel:${d.bank.emergencyContact.split('/')[0].trim()}`}
                      className="font-mono font-semibold text-teal-700 hover:text-cyan-700 transition-colors"
                      title="Klik untuk menghubungi kontak darurat"
                    >
                      {d.bank.emergencyContact}
                    </a>
                  </div>
                  <div className="flex items-center gap-2">
                    <UserCheck className="w-4 h-4 text-slate-400 shrink-0" />
                    <span>Pimpinan: <strong className="text-[#0B223D]">{d.bank.branchManager}</strong></span>
                  </div>
                </div>
              </div>

              <div className="mt-5 pt-3.5 border-t border-[#DCE8F6] flex items-center justify-between text-[11px] text-slate-500">
                <span className="flex items-center gap-1.5 text-cyan-800 font-medium">
                  <Shield className="w-3.5 h-3.5 text-cyan-600" />
                  {d.bank.policeSector}
                </span>
                <button
                  type="button"
                  onClick={() => setEditingDevice(d)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-semibold text-white bg-gradient-to-r from-[#0F2C4D] to-[#194A7A] hover:from-[#153A63] hover:to-[#1E5992] border border-[#1F5387] shadow-xs transition-all cursor-pointer"
                  title={`Edit data ${d.bank.name}`}
                >
                  <Edit3 className="w-3.5 h-3.5 text-cyan-300" />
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
