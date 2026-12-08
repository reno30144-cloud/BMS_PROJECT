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
      <div className="bg-gradient-to-br from-[#0B223D] to-[#071527] p-6 rounded-3xl border border-[#18385E] shadow-[0_14px_36px_rgba(0,0,0,0.45)] flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5 mb-1.5">
            <div className="w-9 h-9 rounded-2xl bg-cyan-500/15 text-cyan-300 flex items-center justify-center shadow-[0_0_12px_rgba(34,211,238,0.2)] border border-cyan-400/35">
              <ShieldCheck className="w-4 h-4 text-cyan-300" />
            </div>
            <h3 className="text-lg font-bold text-white">
              Server Polsek Wilayah Hukum Polresta
            </h3>
            <span className="text-[10px] font-bold bg-cyan-500/15 text-cyan-300 px-2.5 py-0.5 rounded-full border border-cyan-400/35 font-mono">
              {policeStations.length} NODE
            </span>
          </div>
          <p className="text-xs text-[#85A6C7]">
            Daftar simpul server kendali kepolisian sektor penanggung jawab pengawasan perbankan di Kota Bandar Lampung
          </p>
        </div>

        {/* Tombol Tambah & Kolom Pencarian */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
          {/* Tombol Tambah hanya untuk Admin atau bisa diakses */}
          <button
            type="button"
            onClick={onOpenAddPolsek}
            className="flex items-center justify-center gap-2 px-4 py-2.5 rounded-full bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-white text-xs font-bold transition-all shadow-[0_0_18px_rgba(6,182,212,0.32)] active:scale-95 whitespace-nowrap border border-cyan-300/30 cursor-pointer"
            title="Tambah Kantor Polsek Baru (Server Wilayah)"
          >
            <PlusCircle className="w-4 h-4 text-white" />
            <span>Tambah Server Polsek</span>
          </button>

          <div className="relative w-full sm:w-64">
            <Search className="w-4 h-4 text-[#6B8FB2] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari nama polsek, alamat..."
              className="w-full pl-10 pr-4 py-2.5 rounded-2xl border border-[#18385E] text-xs text-white placeholder-[#5E81A2] bg-[#061324] focus:bg-[#091D36] focus:outline-hidden focus:ring-2 focus:ring-cyan-400/35 focus:border-cyan-400/60 shadow-inner"
            />
          </div>
        </div>
      </div>

      {/* Grid Kartu Kantor Polsek */}
      {policeStations.length === 0 ? (
        <div className="bg-gradient-to-br from-[#0A1E36] to-[#061324] rounded-3xl p-12 text-center border border-[#17365B] shadow-[0_14px_36px_rgba(0,0,0,0.45)]">
          <div className="w-14 h-14 rounded-2xl bg-cyan-500/15 text-cyan-300 border border-cyan-400/35 flex items-center justify-center mx-auto mb-3 shadow-[0_0_16px_rgba(34,211,238,0.2)]">
            <ShieldCheck className="w-7 h-7 text-cyan-300" />
          </div>
          <h4 className="text-base font-bold text-white">Belum Ada Server Polsek Terdaftar</h4>
          <p className="text-xs text-[#85A6C7] max-w-md mx-auto mt-1 mb-6 leading-relaxed">
            Data server Polsek saat ini kosong. Silakan tambahkan kantor polsek baru secara manual untuk memetakan simpul server wilayah hukum Polresta Bandar Lampung.
          </p>
          <button
            type="button"
            onClick={onOpenAddPolsek}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-white text-xs font-bold shadow-[0_0_18px_rgba(6,182,212,0.32)] transition-all border border-cyan-300/30 cursor-pointer active:scale-95"
          >
            <PlusCircle className="w-4 h-4 text-white" />
            <span>Tambah Server Polsek Sekarang</span>
          </button>
        </div>
      ) : filtered.length === 0 ? (
        <div className="bg-gradient-to-br from-[#0A1E36] to-[#061324] rounded-3xl p-12 text-center border border-[#17365B] shadow-[0_14px_36px_rgba(0,0,0,0.45)]">
          <ShieldCheck className="w-10 h-10 text-[#4F7396] mx-auto mb-2" />
          <p className="text-sm font-semibold text-white">Tidak ada kantor polsek yang cocok</p>
          <p className="text-xs text-[#7F9FBF] mt-1">
            Coba gunakan kata kunci pencarian yang lain atau daftarkan kantor polsek baru.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filtered.map((polsek) => (
            <div
              key={polsek.id}
              className="bg-gradient-to-br from-[#0B223E] via-[#081A30] to-[#061324] p-6 rounded-3xl border border-[#18395F] shadow-[0_14px_34px_rgba(0,0,0,0.45)] hover:shadow-[0_16px_38px_rgba(34,211,238,0.16)] hover:border-cyan-400/50 transition-all flex flex-col justify-between"
            >
              <div>
                {/* Header Kartu: Status & Badges */}
                <div className="flex items-center justify-between mb-3">
                  <span className="flex items-center gap-1.5 text-[11px] font-bold text-cyan-300 bg-cyan-500/15 px-2.5 py-0.5 rounded-full border border-cyan-400/35">
                    <Server className="w-3 h-3 text-cyan-400" />
                    SIMPUL SERVER
                  </span>
                  <div className="flex items-center gap-1.5">
                    <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-teal-500/15 text-teal-300 border border-teal-400/40">
                      <span className="w-1.5 h-1.5 rounded-full bg-teal-400 animate-pulse"></span>
                      ONLINE
                    </span>
                    <span className="text-[10px] font-mono text-[#9AB8D6] bg-[#0D2746] px-2 py-0.5 rounded-md border border-[#1B3F6B]">
                      {polsek.code || 'NODE'}
                    </span>
                  </div>
                </div>

                {/* Nama & Identitas */}
                <h4 className="text-base font-bold text-white leading-snug">
                  {polsek.name}
                </h4>
                <p className="text-xs font-semibold text-cyan-300/85 mb-3.5">
                  Kepolisian Sektor Wilayah Bandar Lampung
                </p>

                {/* Detail Lokasi & Geospasial */}
                <div className="space-y-2.5 text-xs text-[#9AB8D6]">
                  <div className="flex items-start gap-2">
                    <MapPin className="w-4 h-4 text-[#6387AB] shrink-0 mt-0.5" />
                    <span className="leading-relaxed">{polsek.address}</span>
                  </div>
                  <div className="flex items-center gap-2 text-[#7D9EC0] font-mono text-[11px]">
                    <Compass className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
                    <span>
                      {polsek.latitude.toFixed(6)}, {polsek.longitude.toFixed(6)}
                    </span>
                  </div>
                </div>
              </div>

              {/* Baris Tombol Aksi: Maps, Edit, dan Hapus (Khusus Admin) */}
              <div className="mt-5 pt-3.5 border-t border-[#143050] flex items-center justify-between gap-2">
                <a
                  href={`https://www.google.com/maps/search/${encodeURIComponent(
                    `${polsek.name} ${polsek.address}`
                  )}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold text-[#A8C5E2] hover:text-white bg-[#0A1F38] hover:bg-[#113158] border border-[#193A60] hover:border-cyan-400/45 transition-all"
                  title="Lihat titik lokasi di Google Maps"
                >
                  <ExternalLink className="w-3 h-3 text-cyan-400" />
                  <span>Maps</span>
                </a>

                <div className="flex items-center gap-1.5">
                  {/* Tombol Edit */}
                  <button
                    type="button"
                    onClick={() => setEditingPolsek(polsek)}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-semibold text-cyan-200 bg-[#0E2847] hover:bg-[#133863] border border-cyan-400/35 hover:border-cyan-400/65 transition-all cursor-pointer"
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
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-semibold text-rose-300 bg-rose-950/40 hover:bg-rose-900/55 border border-rose-500/40 transition-all cursor-pointer"
                      title={`Hapus server ${polsek.name}`}
                    >
                      <Trash2 className="w-3 h-3 text-rose-400" />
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
