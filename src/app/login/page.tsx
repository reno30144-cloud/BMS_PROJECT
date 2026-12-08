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
} from 'lucide-react';
import { supabase, setAuthCookie } from '@/lib/supabase';

export default function LoginPage() {
  const router = useRouter();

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
        await supabase.auth.setSession({
          access_token: result.session.access_token,
          refresh_token: result.session.refresh_token,
        });
      }

      setIsAuthorized(true);
      setIsLoading(false);

      const startTime = Date.now();
      const authDuration = 750;
      const progressTimer = setInterval(() => {
        const elapsed = Date.now() - startTime;
        const currentProgress = Math.min(100, Math.round((elapsed / authDuration) * 100));
        setAuthProgress(currentProgress);

        if (currentProgress >= 100) {
          clearInterval(progressTimer);
          setTimeout(() => {
            setIsTransitioningOut(true);
            setTimeout(() => {
              router.push('/');
              router.refresh();
            }, 300);
          }, 120);
        }
      }, 25);
    } catch {
      setErrorMessage('Gagal terhubung ke server autentikasi. Periksa koneksi jaringan Anda.');
      triggerShake();
      setIsLoading(false);
    }
  };

  return (
    <div
      className={`min-h-[100dvh] w-full relative overflow-hidden bg-[#071320] font-sans select-none flex flex-col transition-all duration-500 ease-out ${
        isTransitioningOut ? 'opacity-0 scale-105 blur-sm' : 'opacity-100 scale-100'
      }`}
    >
      {/* =====================================================================
          FULL-BLEED POLRESTA BANDAR LAMPUNG BUILDING BACKGROUND
         ===================================================================== */}
      <div className="absolute inset-0 z-0 overflow-hidden">
        <Image
          src="/polresta-building-bg.jpg"
          alt="Gedung Polresta Bandar Lampung"
          fill
          priority
          className="object-cover object-center scale-[1.01]"
        />
        {/* Efek kabur & rona Midnight Navy (#071320) seimbang di belakang area tulisan kiri & tepi kanan */}
        <div
          className="hidden lg:block absolute inset-0 backdrop-blur-[6px] bg-[#071320]/50"
          style={{
            WebkitMaskImage:
              'linear-gradient(to right, rgba(0,0,0,0.95) 0%, rgba(0,0,0,0.75) 22%, rgba(0,0,0,0.28) 36%, rgba(0,0,0,0) 48%)',
            maskImage:
              'linear-gradient(to right, rgba(0,0,0,0.95) 0%, rgba(0,0,0,0.75) 22%, rgba(0,0,0,0.28) 36%, rgba(0,0,0,0) 48%)',
          }}
        />
        <div
          className="hidden lg:block absolute inset-0 backdrop-blur-[5px] bg-[#071320]/40"
          style={{
            WebkitMaskImage:
              'linear-gradient(to left, rgba(0,0,0,0.9) 0%, rgba(0,0,0,0.55) 14%, rgba(0,0,0,0) 32%)',
            maskImage:
              'linear-gradient(to left, rgba(0,0,0,0.9) 0%, rgba(0,0,0,0.55) 14%, rgba(0,0,0,0) 32%)',
          }}
        />

        {/* Vignette #071320 untuk layar HP/Tablet agar tulisan atas jelas terbaca */}
        <div
          className="lg:hidden absolute inset-0 pointer-events-none"
          style={{
            background:
              'linear-gradient(to bottom, rgba(7,19,32,0.65) 0%, rgba(7,19,32,0.42) 34%, rgba(7,19,32,0.14) 62%, rgba(7,19,32,0.48) 100%)',
          }}
        />

        {/* Gradasi warna Midnight Navy (#071320) seimbang di sisi kiri & kanan agar teks putih kontras tanpa menutup gedung tengah */}
        <div
          className="hidden lg:block absolute inset-0 pointer-events-none"
          style={{
            background:
              'linear-gradient(to right, rgba(7,19,32,0.72) 0%, rgba(7,19,32,0.48) 22%, rgba(7,19,32,0.20) 37%, rgba(7,19,32,0) 50%, rgba(7,19,32,0) 70%, rgba(7,19,32,0.24) 86%, rgba(7,19,32,0.58) 100%)',
          }}
        />
      </div>

      {/* =====================================================================
          TWO-COLUMN RESPONSIVE CONTENT AREA
         ===================================================================== */}
      <main className="relative z-10 flex-1 w-full max-w-[1440px] mx-auto px-5 py-6 sm:px-10 sm:py-10 lg:px-14 lg:py-10 flex flex-col lg:grid lg:grid-cols-12 lg:items-center gap-8 lg:gap-10">
        {/* SISI KIRI: Logo Polri + Brand & Headline BMS */}
        <section className="lg:col-span-6 xl:col-span-7 flex flex-col justify-between lg:h-full lg:py-4">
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
              <span className="font-serif font-bold text-[#FFFFFF] text-xl sm:text-2xl lg:text-[30px] xl:text-[34px] leading-tight tracking-tight drop-shadow-[0_2px_10px_rgba(7,19,32,0.65)]">
                BEMS Polresta Bandar Lampung
              </span>
              <span className="text-xs sm:text-sm lg:text-base font-medium italic text-[#FFFFFF]/95 tracking-wide mt-0.5 drop-shadow-[0_1px_6px_rgba(7,19,32,0.65)]">
                Polisi Bersama Masyarakat
              </span>
            </div>
          </div>

          {/* Tengah-Kiri: Headline 2 Baris tentang BMS + Sub-headline */}
          <div className="mt-6 sm:mt-10 lg:my-auto lg:pb-24 max-w-xl">
            <h1 className="text-3xl sm:text-5xl lg:text-[50px] xl:text-[54px] font-bold text-[#FFFFFF] leading-[1.08] tracking-tight drop-shadow-[0_2px_12px_rgba(7,19,32,0.65)]">
              <span className="block">Bank Emergency</span>
              <span className="block">Monitoring System</span>
            </h1>
            <p className="mt-3 sm:mt-4 text-sm sm:text-base lg:text-lg text-[#FFFFFF]/95 font-normal leading-relaxed drop-shadow-[0_1px_6px_rgba(7,19,32,0.65)]">
              Sistem pemantauan tombol darurat perbankan terintegrasi langsung dengan Ruang Komando SPKT Polresta Bandar Lampung.
            </p>
          </div>

          <div className="hidden lg:block" />
        </section>

        {/* SISI KANAN: Kartu Login Navy & Amber (Tanpa Daftar Nama Polsek) */}
        <section className="lg:col-span-6 xl:col-span-5 flex items-center justify-center lg:justify-end">
          <div
            className={`w-full max-w-[440px] sm:max-w-[460px] transition-all duration-500 animate-card-entrance ${
              isShaking ? 'animate-shake-soft' : ''
            }`}
          >
            <div
              className={`bg-[#102A43]/95 backdrop-blur-xl border border-white/10 rounded-3xl p-7 sm:p-9 lg:p-10 shadow-2xl shadow-black/80 transition-all duration-500 ${
                isAuthorized ? 'border-emerald-500/40 shadow-emerald-950/40' : ''
              }`}
            >
              {isAuthorized ? (
                /* Transisi Otorisasi Komando */
                <div className="flex flex-col items-center text-center py-4 animate-clearance-pop">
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

                  <div className="w-full bg-[#0B1F33]/90 rounded-2xl p-4 border border-white/10 shadow-inner">
                    <div className="flex justify-between items-center text-xs font-mono mb-2.5">
                      <span className="text-emerald-400 flex items-center gap-2 font-medium">
                        <Loader2 className="w-3.5 h-3.5 animate-spin text-emerald-400" />
                        <span>Membuka Ruang Komando BEMS...</span>
                      </span>
                      <span className="font-bold text-white">{authProgress}%</span>
                    </div>

                    <div className="w-full bg-slate-900/90 rounded-full h-2.5 p-0.5 border border-white/10 overflow-hidden relative">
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
                  {/* Header Identitas BEMS & Polresta */}
                  <div className="flex flex-col items-center text-center mb-8">
                    <div className="w-36 h-22 mb-3 flex items-center justify-center group transition-transform relative">
                      <Image
                        src="/logo.png"
                        alt="Logo Siger Polresta Bandar Lampung"
                        width={144}
                        height={88}
                        priority
                        className="w-full h-full object-contain filter drop-shadow-[0_8px_20px_rgba(251,191,36,0.35)] group-hover:scale-105 transition-transform"
                      />
                    </div>

                    <div className="flex items-center gap-2 mb-1.5">
                      <span className="text-[11px] font-bold tracking-widest uppercase text-amber-400 bg-amber-500/20 px-2.5 py-0.5 rounded-full border border-amber-400/30 font-mono">
                        BEMS COMMAND CENTER
                      </span>
                      <span className="flex items-center gap-1 text-[10px] text-amber-300 font-mono">
                        <Radio className="w-3 h-3 text-amber-400 animate-pulse" />
                        SIAGA 24/7
                      </span>
                    </div>

                    <h2 className="text-xl sm:text-2xl font-black text-white tracking-tight">
                      POLRESTA BANDAR LAMPUNG
                    </h2>
                    <p className="text-xs text-blue-200/80 mt-1 font-medium">
                      Sistem Pemantauan Darurat Bank &amp; Ruang Komando SPKT
                    </p>
                  </div>

                  {/* Alert Box Error */}
                  {errorMessage && (
                    <div
                      role="alert"
                      className="mb-6 p-3.5 rounded-2xl bg-rose-950/50 border border-rose-600/50 text-rose-200 text-xs flex items-start gap-3 animate-in fade-in duration-200"
                    >
                      <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                      <div className="flex-1 leading-relaxed font-medium">
                        {errorMessage}
                      </div>
                    </div>
                  )}

                  {/* Form Login Operator (Tanpa Pilihan Akun Cepat / Nama Polsek) */}
                  <form onSubmit={handleSubmit} className="space-y-4">
                    {/* Email Operator Field */}
                    <div>
                      <label
                        htmlFor="bems-login-email"
                        className="block text-xs font-semibold text-slate-300 mb-1.5 uppercase tracking-wider"
                      >
                        Email Operator
                      </label>
                      <div className="relative">
                        <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-500">
                          <Mail className="w-4 h-4 text-slate-400" />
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
                          className="w-full pl-10 pr-4 py-3 bg-[#0B1F33]/80 border border-white/15 text-sm text-white placeholder-slate-500 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-amber-400 focus:border-amber-400 transition-all font-sans"
                        />
                      </div>
                    </div>

                    {/* Kata Sandi Field */}
                    <div>
                      <label
                        htmlFor="bems-login-password"
                        className="block text-xs font-semibold text-slate-300 mb-1.5 uppercase tracking-wider"
                      >
                        Kata Sandi
                      </label>
                      <div className="relative">
                        <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-500">
                          <Lock className="w-4 h-4 text-slate-400" />
                        </div>
                        <input
                          id="bems-login-password"
                          type={showPassword ? 'text' : 'password'}
                          required
                          autoComplete="current-password"
                          value={password}
                          onChange={(e) => setPassword(e.target.value)}
                          placeholder="••••••••••••"
                          className="w-full pl-10 pr-11 py-3 bg-[#0B1F33]/80 border border-white/15 text-sm text-white placeholder-slate-500 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-amber-400 focus:border-amber-400 transition-all font-sans"
                        />
                        <button
                          type="button"
                          onClick={() => setShowPassword(!showPassword)}
                          aria-label={showPassword ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'}
                          className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-slate-500 hover:text-slate-300 transition-colors cursor-pointer"
                        >
                          {showPassword ? (
                            <EyeOff className="w-4 h-4" />
                          ) : (
                            <Eye className="w-4 h-4" />
                          )}
                        </button>
                      </div>
                    </div>

                    {/* Submit Button */}
                    <button
                      type="submit"
                      disabled={isLoading}
                      className="w-full mt-3 py-3.5 px-4 bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-sm rounded-xl shadow-lg shadow-amber-500/25 border border-amber-300 transition-all flex items-center justify-center gap-2 group disabled:opacity-70 disabled:cursor-not-allowed cursor-pointer active:scale-[0.99]"
                    >
                      {isLoading ? (
                        <>
                          <Loader2 className="w-4 h-4 animate-spin text-slate-950" />
                          <span>Memverifikasi Akses...</span>
                        </>
                      ) : (
                        <>
                          <span>Masuk ke Ruang Kendali</span>
                          <ArrowRight className="w-4 h-4 text-slate-950 group-hover:translate-x-1 transition-transform" />
                        </>
                      )}
                    </button>
                  </form>

                  {/* Footer Security Badges */}
                  <div className="mt-8 pt-5 border-t border-white/10 text-center space-y-2">
                    <p className="text-[11px] text-blue-200/80 flex items-center justify-center gap-1.5">
                      <span className="w-1.5 h-1.5 rounded-full bg-amber-400 animate-pulse" />
                      Akses Terenkripsi TLS 256-bit • Otentikasi Supabase
                    </p>
                    <p className="text-[10px] text-slate-500">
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
