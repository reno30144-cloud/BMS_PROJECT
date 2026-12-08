'use client';

import React, { useState } from 'react';
import {
  Search,
  ShieldCheck,
  Server,
  MapPin,
  Compass,
  ExternalLink,
  Edit3,
  Trash2,
  PlusCircle,
} from 'lucide-react';
import { PoliceStation, UserRole } from '@/types/bems';
import { EditPolsekModal } from '@/components/EditPolsekModal';
import { DeletePolsekModal } from '@/components/DeletePolsekModal';

interface PolsekViewProps {
  policeStations: PoliceStation[];
  onRefresh: () => void;
  onOpenAddPolsek: () => void;
  userRole?: UserRole;
}

export const PolsekView: React.FC<PolsekViewProps> = ({
  policeStations,
  onRefresh,
  onOpenAddPolsek,
  userRole = 'admin',
}) => {
  const [search, setSearch] = useState('');
  const [editingPolsek, setEditingPolsek] = useState<PoliceStation | null>(null);
  const [deletingPolsek, setDeletingPolsek] = useState<PoliceStation | null>(null);

  const canDelete = userRole === 'admin';

  const filtered = policeStations.filter(
    (p) =>
      p.name.toLowerCase().includes(search.toLowerCase()) ||
      p.address.toLowerCase().includes(search.toLowerCase()) ||
      (p.code && p.code.toLowerCase().includes(search.toLowerCase()))
  );

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      {/* Top Banner & Aksi Cepat */}
      <div className="bg-gradient-to-br from-white via-[#F6FAFF] to-[#E6F0FC] p-6 rounded-3xl border border-white/90 shadow-[0_14px_34px_rgba(8,25,48,0.18)] flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5 mb-1.5">
            <div className="w-9 h-9 rounded-2xl bg-gradient-to-br from-cyan-50 to-sky-100 text-cyan-700 flex items-center justify-center shadow-2xs border border-cyan-200/80">
              <ShieldCheck className="w-4 h-4 text-cyan-700" />
            </div>
            <h3 className="text-lg font-bold text-[#0B223D]">
              Server Polsek Wilayah Hukum Polresta
            </h3>
            <span className="text-[10px] font-bold bg-gradient-to-r from-cyan-50 to-teal-50 text-teal-800 px-2.5 py-0.5 rounded-full border border-teal-300 font-mono">
              {policeStations.length} NODE
            </span>
          </div>
          <p className="text-xs text-slate-600">
            Daftar simpul server kendali kepolisian sektor penanggung jawab pengawasan perbankan di Kota Bandar Lampung
          </p>
        </div>

        {/* Tombol Tambah & Kolom Pencarian */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
          {/* Tombol Tambah hanya untuk Admin atau bisa diakses */}
          <button
            type="button"
            onClick={onOpenAddPolsek}
            className="flex items-center justify-center gap-2 px-4 py-2.5 rounded-full bg-gradient-to-r from-[#0B2442] to-[#154374] hover:from-[#10325A] hover:to-[#1B5390] text-white text-xs font-bold transition-all shadow-md active:scale-95 whitespace-nowrap border border-cyan-300/35 cursor-pointer"
            title="Tambah Kantor Polsek Baru (Server Wilayah)"
          >
            <PlusCircle className="w-4 h-4 text-cyan-300" />
            <span>Tambah Server Polsek</span>
          </button>

          <div className="relative w-full sm:w-64">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari nama polsek, alamat..."
              className="w-full pl-10 pr-4 py-2.5 rounded-2xl border border-[#CEE0F2] text-xs text-[#0B223D] placeholder-slate-400 bg-white/90 focus:bg-white focus:outline-hidden focus:ring-2 focus:ring-cyan-400/50 shadow-inner"
            />
          </div>
        </div>
      </div>

      {/* Grid Kartu Kantor Polsek */}
      {policeStations.length === 0 ? (
        <div className="bg-gradient-to-br from-white via-[#F6FAFF] to-[#E6F0FC] rounded-3xl p-12 text-center border border-white/90 shadow-[0_14px_34px_rgba(8,25,48,0.18)]">
          <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-cyan-50 to-sky-100 text-cyan-700 border border-cyan-200 flex items-center justify-center mx-auto mb-3 shadow-xs">
            <ShieldCheck className="w-7 h-7 text-cyan-700" />
          </div>
          <h4 className="text-base font-bold text-[#0B223D]">Belum Ada Server Polsek Terdaftar</h4>
          <p className="text-xs text-slate-600 max-w-md mx-auto mt-1 mb-6 leading-relaxed">
            Data server Polsek saat ini kosong. Silakan tambahkan kantor polsek baru secara manual untuk memetakan simpul server wilayah hukum Polresta Bandar Lampung.
          </p>
          <button
            type="button"
            onClick={onOpenAddPolsek}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-gradient-to-r from-[#0B2442] to-[#154374] hover:from-[#10325A] hover:to-[#1B5390] text-white text-xs font-bold shadow-md transition-all border border-cyan-300/35 cursor-pointer active:scale-95"
          >
            <PlusCircle className="w-4 h-4 text-cyan-300" />
            <span>Tambah Server Polsek Sekarang</span>
          </button>
        </div>
      ) : filtered.length === 0 ? (
        <div className="bg-gradient-to-br from-white via-[#F6FAFF] to-[#E6F0FC] rounded-3xl p-12 text-center border border-white/90 shadow-[0_14px_34px_rgba(8,25,48,0.18)]">
          <ShieldCheck className="w-10 h-10 text-slate-300 mx-auto mb-2" />
          <p className="text-sm font-semibold text-[#0B223D]">Tidak ada kantor polsek yang cocok</p>
          <p className="text-xs text-slate-500 mt-1">
            Coba gunakan kata kunci pencarian yang lain atau daftarkan kantor polsek baru.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4 gap-5">
          {filtered.map((polsek) => (
            <div
              key={polsek.id}
              className="bg-gradient-to-br from-white via-[#F6FAFF] to-[#E6F0FC] p-6 rounded-3xl border border-white/90 shadow-[0_14px_34px_rgba(8,25,48,0.18)] hover:shadow-[0_18px_42px_rgba(8,25,48,0.26)] hover:border-cyan-300 transition-all flex flex-col justify-between"
            >
              <div>
                {/* Header Kartu: Status & Badges */}
                <div className="flex items-center justify-between mb-3">
                  <span className="flex items-center gap-1.5 text-[11px] font-bold text-[#0D2B4E] bg-gradient-to-r from-[#EAF3FD] to-[#DFF0FE] px-2.5 py-0.5 rounded-full border border-[#C5DCF2]">
                    <Server className="w-3 h-3 text-cyan-700" />
                    SIMPUL SERVER
                  </span>
                  <div className="flex items-center gap-1.5">
                    <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-gradient-to-r from-teal-50 to-cyan-50 text-teal-800 border border-teal-300">
                      <span className="w-1.5 h-1.5 rounded-full bg-teal-500 animate-pulse"></span>
                      ONLINE
                    </span>
                    <span className="text-[10px] font-mono text-slate-600 bg-white/80 px-2 py-0.5 rounded-md border border-[#D4E3F3]">
                      {polsek.code || 'NODE'}
                    </span>
                  </div>
                </div>

                {/* Nama & Identitas */}
                <h4 className="text-base font-bold text-[#0B223D] leading-snug">
                  {polsek.name}
                </h4>
                <p className="text-xs font-semibold text-cyan-700 mb-3.5">
                  Kepolisian Sektor Wilayah Bandar Lampung
                </p>

                {/* Detail Lokasi & Geospasial */}
                <div className="space-y-2.5 text-xs text-slate-600">
                  <div className="flex items-start gap-2">
                    <MapPin className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
                    <span className="leading-relaxed">{polsek.address}</span>
                  </div>
                  <div className="flex items-center gap-2 text-slate-500 font-mono text-[11px]">
                    <Compass className="w-3.5 h-3.5 text-cyan-600 shrink-0" />
                    <span>
                      {polsek.latitude.toFixed(6)}, {polsek.longitude.toFixed(6)}
                    </span>
                  </div>
                </div>
              </div>

              {/* Baris Tombol Aksi: Maps, Edit, dan Hapus (Khusus Admin) */}
              <div className="mt-5 pt-3.5 border-t border-[#DCE8F6] flex items-center justify-between gap-2">
                <a
                  href={`https://www.google.com/maps/search/${encodeURIComponent(
                    `${polsek.name} ${polsek.address}`
                  )}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold text-[#0B223D] bg-white hover:bg-[#EAF3FC] border border-[#CFE0F2] transition-all"
                  title="Lihat titik lokasi di Google Maps"
                >
                  <ExternalLink className="w-3 h-3 text-cyan-700" />
                  <span>Maps</span>
                </a>

                <div className="flex items-center gap-1.5">
                  {/* Tombol Edit */}
                  <button
                    type="button"
                    onClick={() => setEditingPolsek(polsek)}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-semibold text-white bg-gradient-to-r from-[#0F2C4D] to-[#194A7A] hover:from-[#153A63] hover:to-[#1E5992] border border-[#1F5387] transition-all cursor-pointer"
                    title={`Edit data ${polsek.name}`}
                  >
                    <Edit3 className="w-3 h-3 text-cyan-300" />
                    <span>Edit</span>
                  </button>

                  {/* Tombol Hapus: HANYA TAMPIL UNTUK ADMIN (Polsek TIDAK BISA delete apapun) */}
                  {canDelete && (
                    <button
                      type="button"
                      onClick={() => setDeletingPolsek(polsek)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-semibold text-red-600 bg-red-50 hover:bg-red-100 border border-red-200 transition-all cursor-pointer"
                      title={`Hapus server ${polsek.name}`}
                    >
                      <Trash2 className="w-3 h-3 text-red-600" />
                      <span>Hapus</span>
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Modal Edit Polsek */}
      <EditPolsekModal
        polsek={editingPolsek}
        isOpen={Boolean(editingPolsek)}
        onClose={() => setEditingPolsek(null)}
        onSuccess={onRefresh}
      />

      {/* Modal Hapus Polsek (Hanya bisa dipicu Admin) */}
      {canDelete && (
        <DeletePolsekModal
          polsek={deletingPolsek}
          isOpen={Boolean(deletingPolsek)}
          onClose={() => setDeletingPolsek(null)}
          onSuccess={onRefresh}
        />
      )}
    </div>
  );
};

export default PolsekView;
