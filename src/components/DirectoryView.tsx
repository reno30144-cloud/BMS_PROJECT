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
      <div className="bg-gradient-to-br from-[#0B223D] to-[#071527] p-6 rounded-3xl border border-[#18385E] shadow-[0_14px_36px_rgba(0,0,0,0.45)] flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5 mb-1.5">
            <div className="w-9 h-9 rounded-2xl bg-cyan-500/15 text-cyan-300 flex items-center justify-center shadow-[0_0_12px_rgba(34,211,238,0.2)] border border-cyan-400/35">
              <Building2 className="w-4 h-4 text-cyan-300" />
            </div>
            <h3 className="text-lg font-bold text-white">
              Direktori Bank Mitra Polresta
            </h3>
            <span className="text-[10px] font-bold bg-cyan-500/15 text-cyan-300 px-2.5 py-0.5 rounded-full border border-cyan-400/35 font-mono">
              {devices.length} BANK MITRA
            </span>
          </div>
          <p className="text-xs text-[#85A6C7]">
            Daftar kantor cabang perbankan mitra yang telah terpasang tombol darurat BEMS terintegrasi SPKT Polresta Bandar Lampung
          </p>
        </div>

        {/* Kolom Pencarian */}
        <div className="relative w-full sm:w-72">
          <Search className="w-4 h-4 text-[#6B8FB2] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari bank, cabang, alamat, UID..."
            className="w-full pl-10 pr-4 py-2.5 rounded-2xl border border-[#18385E] text-xs text-white placeholder-[#5E81A2] bg-[#061324] focus:bg-[#091D36] focus:outline-hidden focus:ring-2 focus:ring-cyan-400/35 focus:border-cyan-400/60 shadow-inner"
          />
        </div>
      </div>

      {/* Grid Kartu Bank Mitra */}
      {filteredBanks.length === 0 ? (
        <div className="bg-gradient-to-br from-[#0A1E36] to-[#061324] rounded-3xl p-12 text-center border border-[#17365B] shadow-[0_14px_36px_rgba(0,0,0,0.45)]">
          <Building2 className="w-10 h-10 text-[#4F7396] mx-auto mb-2" />
          <p className="text-sm font-semibold text-white">Tidak ada bank mitra yang cocok</p>
          <p className="text-xs text-[#7F9FBF] mt-1">Coba gunakan kata kunci pencarian yang lain.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredBanks.map((d) => (
            <div
              key={d.id}
              className="bg-gradient-to-br from-[#0B223E] via-[#081A30] to-[#061324] p-6 rounded-3xl border border-[#18395F] shadow-[0_14px_34px_rgba(0,0,0,0.45)] hover:shadow-[0_16px_38px_rgba(34,211,238,0.16)] hover:border-cyan-400/50 transition-all flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between mb-3">
                  <span className="font-mono text-xs font-bold text-cyan-300 bg-[#0D2746] px-2.5 py-1 rounded-lg border border-cyan-400/25">
                    {d.deviceUid}
                  </span>
                  <span
                    className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full ${
                      d.status === 'STANDBY'
                        ? 'bg-teal-500/15 text-teal-300 border border-teal-400/40'
                        : d.status === 'TRIGGERED'
                        ? 'bg-rose-600 text-white border border-rose-400 animate-pulse'
                        : 'bg-[#0E233C] text-[#89A8C7] border border-[#1B3B62]'
                    }`}
                  >
                    {d.status === 'STANDBY' ? 'AMAN (STANDBY)' : d.status === 'TRIGGERED' ? '🚨 BAHAYA' : 'OFFLINE'}
                  </span>
                </div>
                <h4 className="text-base font-bold text-white">{d.bank.name}</h4>
                <p className="text-xs font-semibold text-cyan-300/90 mb-3">{d.bank.branchName}</p>

                <div className="space-y-2 text-xs text-[#9AB8D6]">
                  <div className="flex items-start gap-2">
                    <MapPin className="w-4 h-4 text-[#6387AB] shrink-0 mt-0.5" />
                    <span className="leading-relaxed">{d.bank.address}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Phone className="w-4 h-4 text-teal-400 shrink-0" />
                    <a
                      href={`tel:${d.bank.emergencyContact.split('/')[0].trim()}`}
                      className="font-mono text-teal-300 hover:text-cyan-200 transition-colors"
                      title="Klik untuk menghubungi kontak darurat"
                    >
                      {d.bank.emergencyContact}
                    </a>
                  </div>
                  <div className="flex items-center gap-2">
                    <UserCheck className="w-4 h-4 text-[#6387AB] shrink-0" />
                    <span>Pimpinan: <strong className="text-[#D2E4F6]">{d.bank.branchManager}</strong></span>
                  </div>
                </div>
              </div>

              <div className="mt-5 pt-3.5 border-t border-[#143050] flex items-center justify-between text-[11px] text-[#7D9EC0]">
                <span className="flex items-center gap-1.5 text-cyan-300/90 font-medium">
                  <Shield className="w-3.5 h-3.5 text-cyan-400" />
                  {d.bank.policeSector}
                </span>
                <button
                  type="button"
                  onClick={() => setEditingDevice(d)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-semibold text-cyan-200 bg-[#0E2847] hover:bg-[#133863] border border-cyan-400/35 hover:border-cyan-400/65 transition-all cursor-pointer"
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
