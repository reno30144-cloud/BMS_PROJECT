'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import Image from 'next/image';
import {
  ShieldCheck,
  Mail,
  Lock,
  Eye,
  EyeOff,
  AlertCircle,
  ArrowRight,
  Loader2,
  Radio,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Play,
  Pause,
  Image as ImageIcon,
} from 'lucide-react';
import { supabase, setAuthCookie } from '@/lib/supabase';

const LOGIN_BACKGROUNDS = [
  {
    id: 'command-center',
    src: '/login-bg-command.jpg',
    title: 'Ruang Komando BMS',
    subtitle: 'Pusat Dispatch & Radar Node Bandar Lampung',
  },
  {
    id: 'diorama-3d',
    src: '/login-bg-diorama.jpg',
    title: 'Kota 3D Bandar Lampung',
    subtitle: 'Visualisasi Tugu Adipura, Siger & Titik Bank',
  },
  {
    id: 'mako-polresta',
    src: '/polresta-building-bg.jpg',
    title: 'Mako Polresta BDL',
    subtitle: 'Gedung Kepolisian Resor Kota Bandar Lampung',
  },
] as const;

export default function LoginPage() {
  const router = useRouter();

  const [activeBgIndex, setActiveBgIndex] = useState(0);
  const [isAutoPlay, setIsAutoPlay] = useState(true);
  const [parallax, setParallax] = useState({ x: 0, y: 0 });
  const rafRef = React.useRef<number | null>(null);

  React.useEffect(() => {
    router.prefetch('/');
  }, [router]);

  // Muat pilihan background tersimpan (opsional jika pernah dipilih manual)
  React.useEffect(() => {
    try {
      const savedIdx = localStorage.getItem('bems_login_bg_index');
      if (savedIdx !== null) {
        const parsed = Number(savedIdx);
        if (!Number.isNaN(parsed) && parsed >= 0 && parsed < LOGIN_BACKGROUNDS.length) {
          setActiveBgIndex(parsed);
        }
      }
    } catch {}
  }, []);

  // Auto-rotasi background yang mulus setiap 5.5 detik
  React.useEffect(() => {
    if (!isAutoPlay) return;
    const timer = setInterval(() => {
      setActiveBgIndex((prev) => (prev + 1) % LOGIN_BACKGROUNDS.length);
    }, 5500);
    return () => clearInterval(timer);
  }, [isAutoPlay]);

  // Navigasi keyboard panah kiri/kanan (saat tidak sedang mengetik di kolom input)
  React.useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;
      if (e.key === 'ArrowRight') {
        setActiveBgIndex((prev) => (prev + 1) % LOGIN_BACKGROUNDS.length);
      } else if (e.key === 'ArrowLeft') {
        setActiveBgIndex((prev) => (prev - 1 + LOGIN_BACKGROUNDS.length) % LOGIN_BACKGROUNDS.length);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const handleSelectBg = (index: number) => {
    setActiveBgIndex(index);
    try {
      localStorage.setItem('bems_login_bg_index', String(index));
    } catch {}
  };

  const handlePrevBg = () => {
    const nextIdx = (activeBgIndex - 1 + LOGIN_BACKGROUNDS.length) % LOGIN_BACKGROUNDS.length;
    handleSelectBg(nextIdx);
  };

  const handleNextBg = () => {
    const nextIdx = (activeBgIndex + 1) % LOGIN_BACKGROUNDS.length;
    handleSelectBg(nextIdx);
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const { clientX, clientY, currentTarget } = e;
    const { width, height } = currentTarget.getBoundingClientRect();
    if (!width || !height) return;
    const normX = (clientX / width - 0.5) * -14;
    const normY = (clientY / height - 0.5) * -10;
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    rafRef.current = requestAnimationFrame(() => {
      setParallax({ x: normX, y: normY });
    });
  };

  const handleMouseLeave = () => {
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    setParallax({ x: 0, y: 0 });
  };

  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isShaking, setIsShaking] = useState(false);

  // Transisi Otorisasi Komando setelah login berhasil
  const [isAuthorized, setIsAuthorized] = useState(false);
  const [authProgress, setAuthProgress] = useState(0);
  const [isTransitioningOut, setIsTransitioningOut] = useState(false);

  const triggerShake = () => {
    setIsShaking(true);
    setTimeout(() => setIsShaking(false), 500);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    const trimmedId = identifier.trim();
    if (!trimmedId) {
      setErrorMessage('Email atau username operator wajib diisi.');
      triggerShake();
      return;
    }
    if (!password) {
      setErrorMessage('Kata sandi wajib diisi.');
      triggerShake();
      return;
    }
    if (password.length < 6) {
      setErrorMessage('Kata sandi minimal 6 karakter.');
      triggerShake();
      return;
    }

    setIsLoading(true);

    try {
      const res = await fetch('/api/v1/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          identifier: trimmedId,
          password,
          rememberMe: true,
        }),
      });

      const result = await res.json();

      if (!res.ok || !result?.success || !result?.session) {
        setErrorMessage(
          result?.message || 'Email atau kata sandi salah. Silakan periksa kembali kredensial Anda.'
        );
        triggerShake();
        setIsLoading(false);
        return;
      }

      if (typeof window !== 'undefined') {
        localStorage.setItem('bems_remember_me', 'true');
        const profile = result.profile || {};
        localStorage.setItem('bems_operator_email', profile.email || '');
        localStorage.setItem('bems_operator_name', profile.name || 'Operator SPKT');
        localStorage.setItem('bems_operator_role', profile.role || 'polsek');
        if (profile.polsekId) {
          localStorage.setItem('bems_operator_polsek_id', profile.polsekId);
        } else {
          localStorage.removeItem('bems_operator_polsek_id');
        }
        if (profile.polsekName) {
          localStorage.setItem('bems_operator_polsek_name', profile.polsekName);
        } else {
          localStorage.removeItem('bems_operator_polsek_name');
        }
      }

      setAuthCookie(result.session.access_token, result.session.expires_in ?? 60 * 60 * 24 * 7);

      if (supabase && result.session.refresh_token) {
        void supabase.auth
          .setSession({
            access_token: result.session.access_token,
            refresh_token: result.session.refresh_token,
          })
          .catch(() => {});
      }

      if (typeof window !== 'undefined') {
        try {
          sessionStorage.setItem('bems_boot_shown', 'true');
        } catch {}
      }

      setIsAuthorized(true);
      setIsLoading(false);

      const startTime = Date.now();
      const authDuration = 220;
      const progressTimer = setInterval(() => {
        const elapsed = Date.now() - startTime;
        const currentProgress = Math.min(100, Math.round((elapsed / authDuration) * 100));
        setAuthProgress(currentProgress);

        if (currentProgress >= 100) {
          clearInterval(progressTimer);
          setIsTransitioningOut(true);
          router.push('/');
        }
      }, 20);
    } catch {
      setErrorMessage('Gagal terhubung ke server autentikasi. Periksa koneksi jaringan Anda.');
      triggerShake();
      setIsLoading(false);
    }
  };

  return (
    <div
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      className={`min-h-[100dvh] w-full relative overflow-hidden bg-[#071320] font-sans select-none flex flex-col transition-all duration-500 ease-out ${
        isTransitioningOut ? 'opacity-0 scale-105 blur-sm' : 'opacity-100 scale-100'
      }`}
    >
      {/* =====================================================================
          INTERACTIVE MULTI-SCENE FULL-BLEED BACKGROUND WITH PARALLAX
         ===================================================================== */}
      <div
        className="absolute inset-0 z-0 overflow-hidden transition-transform duration-300 ease-out will-change-transform"
        style={{
          transform: `translate3d(${parallax.x}px, ${parallax.y}px, 0) scale(1.03)`,
        }}
      >
        {LOGIN_BACKGROUNDS.map((bg, idx) => {
          const isActive = idx === activeBgIndex;
          return (
            <Image
              key={bg.id}
              src={bg.src}
              alt={bg.title}
              fill
              priority
              className={`object-cover object-center transition-all duration-700 ease-out ${
                isActive ? 'opacity-100 scale-100' : 'opacity-0 scale-[1.03] pointer-events-none'
              }`}
            />
          );
        })}
        {/* Efek kabur & rona Midnight Navy (#071320) seimbang di belakang area tulisan kiri & tepi kanan */}
        <div
          className="hidden lg:block absolute inset-0 backdrop-blur-[5px] bg-[#071320]/55"
          style={{
            WebkitMaskImage:
              'linear-gradient(to right, rgba(0,0,0,0.96) 0%, rgba(0,0,0,0.78) 25%, rgba(0,0,0,0.32) 40%, rgba(0,0,0,0) 54%)',
            maskImage:
              'linear-gradient(to right, rgba(0,0,0,0.96) 0%, rgba(0,0,0,0.78) 25%, rgba(0,0,0,0.32) 40%, rgba(0,0,0,0) 54%)',
          }}
        />
        <div
          className="hidden lg:block absolute inset-0 backdrop-blur-[4px] bg-[#071320]/45"
          style={{
            WebkitMaskImage:
              'linear-gradient(to left, rgba(0,0,0,0.9) 0%, rgba(0,0,0,0.55) 18%, rgba(0,0,0,0) 36%)',
            maskImage:
              'linear-gradient(to left, rgba(0,0,0,0.9) 0%, rgba(0,0,0,0.55) 18%, rgba(0,0,0,0) 36%)',
          }}
        />

        {/* Vignette #071320 untuk layar HP/Tablet agar tulisan atas jelas terbaca */}
        <div
          className="lg:hidden absolute inset-0 pointer-events-none"
          style={{
            background:
              'linear-gradient(to bottom, rgba(7,19,32,0.72) 0%, rgba(7,19,32,0.48) 38%, rgba(7,19,32,0.22) 64%, rgba(7,19,32,0.58) 100%)',
          }}
        />

        {/* Gradasi warna Midnight Navy (#071320) seimbang di sisi kiri & kanan agar teks putih & amber tetap tajam */}
        <div
          className="hidden lg:block absolute inset-0 pointer-events-none"
          style={{
            background:
              'linear-gradient(to right, rgba(7,19,32,0.78) 0%, rgba(7,19,32,0.52) 24%, rgba(7,19,32,0.22) 40%, rgba(7,19,32,0.08) 54%, rgba(7,19,32,0.12) 70%, rgba(7,19,32,0.32) 86%, rgba(7,19,32,0.62) 100%)',
          }}
        />
      </div>

      {/* =====================================================================
          TWO-COLUMN RESPONSIVE CONTENT AREA
         ===================================================================== */}
      <main className="relative z-10 flex-1 w-full max-w-[1520px] mx-auto px-5 py-6 sm:px-10 sm:py-10 lg:px-14 lg:py-10 flex flex-col lg:grid lg:grid-cols-12 lg:items-center gap-8 lg:gap-10">
        {/* SISI KIRI: Logo Polri + Brand & Headline BMS */}
        <section className="lg:col-span-6 xl:col-span-6 flex flex-col justify-between lg:h-full lg:py-4">
          {/* Pojok Kiri Atas: Logo Polri + BEMS Polresta Bandar Lampung & Polisi Bersama Masyarakat */}
          <div className="flex items-center gap-4 sm:gap-5">
            <div className="w-16 h-16 sm:w-20 sm:h-20 lg:w-24 lg:h-24 shrink-0 flex items-center justify-center">
              <Image
                src="/polri-logo.png"
                alt="Lambang Kepolisian Negara Republik Indonesia"
                width={96}
                height={96}
                priority
                className="w-full h-full object-contain filter drop-shadow-[0_3px_10px_rgba(7,19,32,0.65)]"
              />
            </div>
            <div className="flex flex-col">
              <span className="font-sans font-extrabold uppercase text-lg sm:text-2xl lg:text-[26px] xl:text-[30px] leading-tight tracking-tight drop-shadow-[0_2px_10px_rgba(7,19,32,0.8)]">
                <span className="text-amber-400">BEMS</span>{' '}
                <span className="text-white">POLRESTA BANDAR LAMPUNG</span>
              </span>
              <span className="text-xs sm:text-sm lg:text-[15px] font-semibold uppercase tracking-[0.12em] text-amber-200/90 mt-1 drop-shadow-[0_1px_6px_rgba(7,19,32,0.8)]">
                Polisi Bersama Masyarakat
              </span>
            </div>
          </div>

          {/* Tengah-Kiri: Headline 2 Baris Dual-Tone Amber & Putih tentang BMS + Sub-headline */}
          <div className="mt-6 sm:mt-10 lg:my-auto lg:pb-10 max-w-2xl">
            <h1 className="font-sans text-3xl sm:text-4xl lg:text-[42px] xl:text-[48px] font-extrabold uppercase leading-[1.08] tracking-tight drop-shadow-[0_3px_14px_rgba(7,19,32,0.8)]">
              <span className="block text-amber-400">BANK EMERGENCY</span>
              <span className="block text-white">MONITORING SYSTEM.</span>
            </h1>
            <p className="mt-3.5 sm:mt-4 max-w-xl text-sm sm:text-base lg:text-lg text-slate-100 font-medium leading-relaxed drop-shadow-[0_2px_8px_rgba(7,19,32,0.85)]">
              Sistem pemantauan tombol darurat perbankan terintegrasi langsung dengan Ruang Komando SPKT Polresta Bandar Lampung.
            </p>
          </div>

          {/* Kontrol Interaktif Pergantian Latar Belakang */}
          <div className="mt-4 lg:mt-0 w-full max-w-xl">
            <div className="bg-[#091B2E]/90 backdrop-blur-md border border-white/15 rounded-2xl p-3 sm:p-3.5 shadow-[0_14px_34px_rgba(0,0,0,0.55)]">
              <div className="flex items-center justify-between gap-2 mb-2.5">
                <div className="flex items-center gap-2 min-w-0">
                  <span className="w-7 h-7 rounded-lg bg-amber-500/20 border border-amber-400/40 flex items-center justify-center text-amber-300 shrink-0">
                    <ImageIcon className="w-4 h-4" />
                  </span>
                  <div className="min-w-0">
                    <p className="text-xs sm:text-sm font-bold text-white truncate">
                      {LOGIN_BACKGROUNDS[activeBgIndex].title}
                    </p>
                    <p className="text-[11px] text-slate-300 truncate">
                      {LOGIN_BACKGROUNDS[activeBgIndex].subtitle}
                    </p>
                  </div>
                </div>

                {/* Tombol Navigasi Slide & Auto-Play */}
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={handlePrevBg}
                    className="p-1.5 rounded-lg bg-[#061322] hover:bg-[#102A45] text-slate-200 hover:text-amber-300 border border-white/15 hover:border-amber-400/50 transition-all cursor-pointer active:scale-90"
                    title="Latar Sebelumnya (Panah Kiri)"
                    aria-label="Latar Sebelumnya"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setIsAutoPlay((prev) => !prev)}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border transition-all flex items-center gap-1 cursor-pointer active:scale-95 ${
                      isAutoPlay
                        ? 'bg-amber-500/20 text-amber-200 border-amber-400/45 hover:bg-amber-500/30'
                        : 'bg-[#061322] text-slate-300 border-white/15 hover:text-white'
                    }`}
                    title={isAutoPlay ? 'Jeda pergantian otomatis' : 'Putar pergantian otomatis'}
                  >
                    {isAutoPlay ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3" />}
                    <span>{isAutoPlay ? 'Auto' : 'Jeda'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleNextBg}
                    className="p-1.5 rounded-lg bg-[#061322] hover:bg-[#102A45] text-slate-200 hover:text-amber-300 border border-white/15 hover:border-amber-400/50 transition-all cursor-pointer active:scale-90"
                    title="Latar Berikutnya (Panah Kanan)"
                    aria-label="Latar Berikutnya"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Pilihan Thumbnail & Indikator Cepat */}
              <div className="grid grid-cols-3 gap-2">
                {LOGIN_BACKGROUNDS.map((bg, idx) => {
                  const isActive = idx === activeBgIndex;
                  return (
                    <button
                      key={bg.id}
                      type="button"
                      onClick={() => handleSelectBg(idx)}
                      className={`group relative rounded-xl overflow-hidden border text-left transition-all duration-150 cursor-pointer active:scale-[0.97] ${
                        isActive
                          ? 'border-amber-400 ring-2 ring-amber-400/60 shadow-[0_0_14px_rgba(245,158,11,0.3)]'
                          : 'border-white/15 hover:border-amber-400/50 opacity-80 hover:opacity-100'
                      }`}
                    >
                      <div className="relative h-12 sm:h-14 w-full bg-[#061322]">
                        <Image
                          src={bg.src}
                          alt={bg.title}
                          fill
                          sizes="160px"
                          className="object-cover group-hover:scale-105 transition-transform duration-200"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-[#071320]/90 via-[#071320]/30 to-transparent" />
                        <span
                          className={`absolute bottom-1 left-1.5 right-1.5 text-[10px] sm:text-[11px] font-bold truncate ${
                            isActive ? 'text-amber-300' : 'text-slate-100'
                          }`}
                        >
                          {idx + 1}. {bg.title}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </section>

        {/* SISI KANAN: Kartu Login Navy Pekat & Besar (Tanpa Logo Siger & Tanpa Nama Polsek) */}
        <section className="lg:col-span-6 xl:col-span-6 flex items-center justify-center lg:justify-end">
          <div
            className={`w-full max-w-[490px] sm:max-w-[530px] lg:max-w-[550px] transition-all duration-500 animate-card-entrance ${
              isShaking ? 'animate-shake-soft' : ''
            }`}
          >
            <div
              className={`bg-[#091B2E] border border-white/15 rounded-3xl p-8 sm:p-11 lg:p-12 shadow-[0_28px_70px_rgba(0,0,0,0.9)] transition-all duration-500 ${
                isAuthorized ? 'border-emerald-500/50 shadow-emerald-950/60' : ''
              }`}
            >
              {isAuthorized ? (
                /* Transisi Otorisasi Komando */
                <div className="flex flex-col items-center text-center py-6 animate-clearance-pop">
                  <div className="relative w-24 h-24 mb-6 flex items-center justify-center">
                    <div className="absolute inset-0 rounded-full border-2 border-emerald-400/40 animate-ping-slow" />
                    <div className="absolute -inset-4 rounded-full bg-emerald-500/15 blur-2xl animate-pulse" />
                    <div className="w-20 h-20 rounded-2xl bg-gradient-to-br from-emerald-500/25 to-teal-900/40 border border-emerald-400/60 flex items-center justify-center shadow-xl shadow-emerald-500/25">
                      <ShieldCheck className="w-10 h-10 text-emerald-400" />
                    </div>
                  </div>

                  <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/15 border border-emerald-400/40 text-emerald-300 text-[11px] font-mono font-bold tracking-wider uppercase mb-2">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                    <span>AKSES DITERIMA • SPKT</span>
                  </div>

                  <h2 className="text-xl sm:text-2xl font-black text-white tracking-tight mb-1">
                    OTORISASI KOMANDO
                  </h2>
                  <p className="text-xs text-blue-200/80 mb-6 font-mono truncate max-w-xs">
                    {identifier.trim()}
                  </p>

                  <div className="w-full bg-[#061322] rounded-2xl p-4 border border-white/10 shadow-inner">
                    <div className="flex justify-between items-center text-xs font-mono mb-2.5">
                      <span className="text-emerald-400 flex items-center gap-2 font-medium">
                        <Loader2 className="w-3.5 h-3.5 animate-spin text-emerald-400" />
                        <span>Membuka Ruang Komando BEMS...</span>
                      </span>
                      <span className="font-bold text-white">{authProgress}%</span>
                    </div>

                    <div className="w-full bg-slate-900 rounded-full h-2.5 p-0.5 border border-white/10 overflow-hidden relative">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-emerald-500 via-teal-400 to-amber-400 transition-all duration-75 ease-out relative"
                        style={{ width: `${authProgress}%` }}
                      >
                        <div className="absolute right-0 top-0 bottom-0 w-2 bg-white rounded-full shadow-[0_0_8px_#ffffff]" />
                      </div>
                    </div>

                    <p className="text-[10px] text-slate-400 mt-3 font-mono text-center">
                      Protokol Keamanan Aktif • Terenkripsi TLS 256-Bit
                    </p>
                  </div>
                </div>
              ) : (
                <>
                  {/* Header Identitas BEMS & Polresta (Tanpa Logo Siger) */}
                  <div className="flex flex-col items-center text-center mb-9">
                    <div className="flex items-center gap-2.5 mb-2.5">
                      <span className="text-xs font-bold tracking-widest uppercase text-amber-400 bg-amber-500/20 px-3 py-1 rounded-full border border-amber-400/35 font-mono">
                        BEMS COMMAND CENTER
                      </span>
                      <span className="flex items-center gap-1.5 text-[11px] text-amber-300 font-mono font-semibold">
                        <Radio className="w-3.5 h-3.5 text-amber-400 animate-pulse" />
                        SIAGA 24/7
                      </span>
                    </div>

                    <h2 className="text-2xl sm:text-[28px] font-extrabold uppercase tracking-tight leading-tight">
                      <span className="text-amber-400">POLRESTA</span>{' '}
                      <span className="text-white">BANDAR LAMPUNG</span>
                    </h2>
                    <p className="text-xs sm:text-sm text-blue-200/85 mt-1.5 font-medium">
                      Sistem Pemantauan Darurat Bank &amp; Ruang Komando SPKT
                    </p>
                  </div>

                  {/* Alert Box Error */}
                  {errorMessage && (
                    <div
                      role="alert"
                      className="mb-6 p-4 rounded-2xl bg-rose-950/70 border border-rose-600/50 text-rose-200 text-xs sm:text-sm flex items-start gap-3 animate-in fade-in duration-200"
                    >
                      <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                      <div className="flex-1 leading-relaxed font-medium">
                        {errorMessage}
                      </div>
                    </div>
                  )}

                  {/* Form Login Operator */}
                  <form onSubmit={handleSubmit} className="space-y-5 sm:space-y-6">
                    {/* Email Operator Field */}
                    <div>
                      <label
                        htmlFor="bems-login-email"
                        className="block text-xs sm:text-[13px] font-bold text-slate-200 mb-2 uppercase tracking-wider"
                      >
                        Email Operator
                      </label>
                      <div className="relative">
                        <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-slate-400">
                          <Mail className="w-4 h-4 sm:w-5 sm:h-5 text-slate-400" />
                        </div>
                        <input
                          id="bems-login-email"
                          type="text"
                          inputMode="email"
                          required
                          autoComplete="username"
                          value={identifier}
                          onChange={(e) => setIdentifier(e.target.value)}
                          placeholder="operator@polresta-balam.go.id"
                          className="w-full pl-11 sm:pl-12 pr-4 py-3.5 sm:py-4 bg-[#061322] border border-white/15 text-sm sm:text-base text-white placeholder-slate-500 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-amber-400 focus:border-amber-400 transition-all font-sans"
                        />
                      </div>
                    </div>

                    {/* Kata Sandi Field */}
                    <div>
                      <label
                        htmlFor="bems-login-password"
                        className="block text-xs sm:text-[13px] font-bold text-slate-200 mb-2 uppercase tracking-wider"
                      >
                        Kata Sandi
                      </label>
                      <div className="relative">
                        <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-slate-400">
                          <Lock className="w-4 h-4 sm:w-5 sm:h-5 text-slate-400" />
                        </div>
                        <input
                          id="bems-login-password"
                          type={showPassword ? 'text' : 'password'}
                          required
                          autoComplete="current-password"
                          value={password}
                          onChange={(e) => setPassword(e.target.value)}
                          placeholder="••••••••••••"
                          className="w-full pl-11 sm:pl-12 pr-12 py-3.5 sm:py-4 bg-[#061322] border border-white/15 text-sm sm:text-base text-white placeholder-slate-500 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-amber-400 focus:border-amber-400 transition-all font-sans"
                        />
                        <button
                          type="button"
                          onClick={() => setShowPassword(!showPassword)}
                          aria-label={showPassword ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'}
                          className="absolute inset-y-0 right-0 pr-4 flex items-center text-slate-500 hover:text-slate-300 transition-colors cursor-pointer"
                        >
                          {showPassword ? (
                            <EyeOff className="w-5 h-5" />
                          ) : (
                            <Eye className="w-5 h-5" />
                          )}
                        </button>
                      </div>
                    </div>

                    {/* Submit Button */}
                    <button
                      type="submit"
                      disabled={isLoading}
                      className="w-full mt-2 py-4 px-5 bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-sm sm:text-base rounded-xl shadow-lg shadow-amber-500/25 border border-amber-300 transition-all flex items-center justify-center gap-2.5 group disabled:opacity-70 disabled:cursor-not-allowed cursor-pointer active:scale-[0.99]"
                    >
                      {isLoading ? (
                        <>
                          <Loader2 className="w-5 h-5 animate-spin text-slate-950" />
                          <span>Memverifikasi Akses...</span>
                        </>
                      ) : (
                        <>
                          <span>Masuk ke Ruang Kendali</span>
                          <ArrowRight className="w-5 h-5 text-slate-950 group-hover:translate-x-1 transition-transform" />
                        </>
                      )}
                    </button>
                  </form>

                  {/* Footer Security Badges */}
                  <div className="mt-9 pt-6 border-t border-white/10 text-center space-y-2">
                    <p className="text-xs text-blue-200/85 flex items-center justify-center gap-2">
                      <span className="w-1.5 h-1.5 rounded-full bg-amber-400 animate-pulse" />
                      Akses Terenkripsi TLS 256-bit • Otentikasi Supabase
                    </p>
                    <p className="text-[11px] text-slate-400">
                      Khusus Anggota &amp; Operator Terdaftar SPKT Polresta Bandar Lampung
                    </p>
                  </div>
                </>
              )}
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}
