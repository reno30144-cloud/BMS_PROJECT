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
  X,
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
      <div className="bg-gradient-to-br from-[#0C2139] via-[#091B2E] to-[#061322] p-6 rounded-3xl border border-white/15 shadow-[0_14px_34px_rgba(0,0,0,0.45)] flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5 mb-1.5">
            <div className="w-9 h-9 rounded-2xl bg-amber-500/15 text-amber-400 flex items-center justify-center border border-amber-400/35">
              <ShieldCheck className="w-4 h-4 text-amber-400" />
            </div>
            <h3 className="text-lg sm:text-xl font-bold text-white">
              <span className="text-amber-300">Server Polsek</span> Wilayah Hukum Polresta
            </h3>
            <span className="text-xs font-bold bg-amber-500/20 text-amber-200 px-3 py-0.5 rounded-full border border-amber-400/35 font-mono">
              {policeStations.length} NODE
            </span>
          </div>
          <p className="text-xs sm:text-sm text-slate-200">
            Daftar simpul server kendali kepolisian sektor penanggung jawab pengawasan perbankan di Kota Bandar Lampung
          </p>
        </div>

        {/* Tombol Tambah & Kolom Pencarian */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
          {/* Tombol Tambah hanya untuk Admin atau bisa diakses */}
          <button
            type="button"
            onClick={onOpenAddPolsek}
            className="flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-sm font-black transition-all shadow-lg shadow-amber-500/20 active:scale-95 whitespace-nowrap border border-amber-300 cursor-pointer"
            title="Tambah Kantor Polsek Baru (Server Wilayah)"
          >
            <PlusCircle className="w-4 h-4 text-slate-950" />
            <span>Tambah Server Polsek</span>
          </button>

          <div className="relative w-full sm:w-72">
            <Search className="w-4 h-4 sm:w-5 sm:h-5 text-slate-300 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari nama polsek, alamat..."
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
      </div>

      {/* Grid Kartu Kantor Polsek */}
      {policeStations.length === 0 ? (
        <div className="bg-gradient-to-br from-[#0C2139] via-[#091B2E] to-[#061322] rounded-3xl p-12 text-center border border-white/20 shadow-[0_14px_34px_rgba(0,0,0,0.45)]">
          <div className="w-14 h-14 rounded-2xl bg-amber-500/15 text-amber-300 border border-amber-400/40 flex items-center justify-center mx-auto mb-3">
            <ShieldCheck className="w-7 h-7 text-amber-300" />
          </div>
          <h4 className="text-lg font-bold text-white">Belum Ada Server Polsek Terdaftar</h4>
          <p className="text-sm text-slate-200 max-w-md mx-auto mt-1 mb-6 leading-relaxed">
            Data server Polsek saat ini kosong. Silakan tambahkan kantor polsek baru secara manual untuk memetakan simpul server wilayah hukum Polresta Bandar Lampung.
          </p>
          <button
            type="button"
            onClick={onOpenAddPolsek}
            className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-sm font-black shadow-lg shadow-amber-500/20 transition-all border border-amber-300 cursor-pointer active:scale-95"
          >
            <PlusCircle className="w-4 h-4 text-slate-950" />
            <span>Tambah Server Polsek Sekarang</span>
          </button>
        </div>
      ) : filtered.length === 0 ? (
        <div className="bg-gradient-to-br from-[#0C2139] via-[#091B2E] to-[#061322] rounded-3xl p-12 text-center border border-white/20 shadow-[0_14px_34px_rgba(0,0,0,0.45)]">
          <ShieldCheck className="w-10 h-10 text-amber-300/60 mx-auto mb-2" />
          <p className="text-lg font-bold text-white">Tidak ada kantor polsek yang cocok</p>
          <p className="text-sm text-slate-200 mt-1">
            Coba gunakan kata kunci pencarian yang lain atau daftarkan kantor polsek baru.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4 gap-5">
          {filtered.map((polsek) => (
            <div
              key={polsek.id}
              className="bg-gradient-to-br from-[#0C2139] via-[#091B2E] to-[#061322] p-6 rounded-3xl border border-white/20 shadow-[0_14px_34px_rgba(0,0,0,0.45)] hover:-translate-y-0.5 hover:shadow-[0_18px_42px_rgba(245,158,11,0.2)] hover:border-amber-400/60 transition-all duration-150 flex flex-col justify-between"
            >
              <div>
                {/* Header Kartu: Status & Badges */}
                <div className="flex items-center justify-between mb-3.5">
                  <span className="flex items-center gap-1.5 text-xs font-bold text-amber-200 bg-[#061322] px-2.5 py-0.5 rounded-full border border-amber-400/45">
                    <Server className="w-3.5 h-3.5 text-amber-300" />
                    SIMPUL SERVER
                  </span>
                  <div className="flex items-center gap-1.5">
                    <span className="inline-flex items-center gap-1 text-xs font-bold px-2.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-200 border border-emerald-400/45">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse"></span>
                      ONLINE
                    </span>
                    <span className="text-xs font-mono text-slate-200 bg-[#061322] px-2 py-0.5 rounded-md border border-white/20">
                      {polsek.code || 'NODE'}
                    </span>
                  </div>
                </div>

                {/* Nama & Identitas */}
                <h4 className="text-lg sm:text-xl font-extrabold text-white leading-snug">
                  {polsek.name}
                </h4>
                <p className="text-sm sm:text-[15px] font-semibold text-amber-300 mb-3.5">
                  Kepolisian Sektor Wilayah Bandar Lampung
                </p>

                {/* Detail Lokasi & Geospasial */}
                <div className="space-y-2.5 text-sm sm:text-[15px] text-slate-100">
                  <div className="flex items-start gap-2.5">
                    <MapPin className="w-4 h-4 sm:w-5 sm:h-5 text-amber-300 shrink-0 mt-0.5" />
                    <span className="leading-relaxed">{polsek.address}</span>
                  </div>
                  <div className="flex items-center gap-2 text-slate-200 font-mono text-xs sm:text-sm">
                    <Compass className="w-4 h-4 text-amber-300 shrink-0" />
                    <span>
                      {polsek.latitude.toFixed(6)}, {polsek.longitude.toFixed(6)}
                    </span>
                  </div>
                </div>
              </div>

              {/* Baris Tombol Aksi: Maps, Edit, dan Hapus (Khusus Admin) */}
              <div className="mt-5 pt-4 border-t border-white/15 flex items-center justify-between gap-2">
                <a
                  href={`https://www.google.com/maps/search/${encodeURIComponent(
                    `${polsek.name} ${polsek.address}`
                  )}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs sm:text-sm font-semibold text-white bg-[#061322] hover:bg-[#102A45] border border-white/20 hover:border-amber-400/45 transition-all"
                  title="Lihat titik lokasi di Google Maps"
                >
                  <ExternalLink className="w-3.5 h-3.5 text-amber-300" />
                  <span>Maps</span>
                </a>

                <div className="flex items-center gap-1.5">
                  {/* Tombol Edit */}
                  <button
                    type="button"
                    onClick={() => setEditingPolsek(polsek)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs sm:text-sm font-black text-slate-950 bg-amber-500 hover:bg-amber-400 border border-amber-300 transition-all cursor-pointer"
                    title={`Edit data ${polsek.name}`}
                  >
                    <Edit3 className="w-3.5 h-3.5 text-slate-950" />
                    <span>Edit</span>
                  </button>

                  {/* Tombol Hapus: HANYA TAMPIL UNTUK ADMIN (Polsek TIDAK BISA delete apapun) */}
                  {canDelete && (
                    <button
                      type="button"
                      onClick={() => setDeletingPolsek(polsek)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs sm:text-sm font-semibold text-rose-200 bg-rose-950/60 hover:bg-rose-900/70 border border-rose-500/40 transition-all cursor-pointer"
                      title={`Hapus server ${polsek.name}`}
                    >
                      <Trash2 className="w-3.5 h-3.5 text-rose-300" />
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
