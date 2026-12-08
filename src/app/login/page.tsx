'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import Image from 'next/image';
import {
  User,
  Lock,
  Eye,
  EyeOff,
  AlertCircle,
  Loader2,
  Clock,
  Shield,
  LogIn,
  X,
  PhoneCall,
} from 'lucide-react';
import { supabase, setAuthCookie } from '@/lib/supabase';

type ServerStatus = 'checking' | 'online' | 'offline';

export default function LoginPage() {
  const router = useRouter();

  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isForgotOpen, setIsForgotOpen] = useState(false);

  // Real-time WIB digital clock
  const [wibTime, setWibTime] = useState<string>('--:--:-- WIB');

  // Actual server health status
  const [serverStatus, setServerStatus] = useState<ServerStatus>('checking');

  // Load saved Username / NRP safely (never stores password)
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const savedRemember = localStorage.getItem('bems_remember_me') === 'true';
      const savedId = localStorage.getItem('bems_saved_identifier') || '';
      if (savedRemember && savedId) {
        setRememberMe(true);
        setIdentifier(savedId);
      }
    }
  }, []);

  // WIB real-time digital clock
  useEffect(() => {
    const updateClock = () => {
      const now = new Date();
      const formatted = now
        .toLocaleTimeString('id-ID', {
          timeZone: 'Asia/Jakarta',
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit',
          hour12: false,
        })
        .replace(/\./g, ':');
      setWibTime(`${formatted} WIB`);
    };

    updateClock();
    const timer = setInterval(updateClock, 1000);
    return () => clearInterval(timer);
  }, []);

  // Check real server connectivity status
  const checkServerStatus = useCallback(async () => {
    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      setServerStatus('offline');
      return;
    }

    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 5000);
      const res = await fetch(`/api/v1/auth/login?_t=${Date.now()}`, {
        method: 'GET',
        cache: 'no-store',
        signal: controller.signal,
      });
      clearTimeout(timeout);

      if (res.ok) {
        const data = await res.json();
        setServerStatus(data?.online ? 'online' : 'offline');
      } else {
        setServerStatus('offline');
      }
    } catch {
      setServerStatus('offline');
    }
  }, []);

  useEffect(() => {
    checkServerStatus();
    const interval = setInterval(checkServerStatus, 25000);

    const handleOnline = () => checkServerStatus();
    const handleOffline = () => setServerStatus('offline');
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      clearInterval(interval);
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, [checkServerStatus]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    const trimmedId = identifier.trim();
    if (!trimmedId) {
      setErrorMessage('Username atau NRP wajib diisi.');
      return;
    }
    if (!password) {
      setErrorMessage('Kata sandi wajib diisi.');
      return;
    }
    if (password.length < 6) {
      setErrorMessage('Kata sandi minimal 6 karakter.');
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
          rememberMe,
        }),
      });

      const result = await res.json();

      if (!res.ok || !result?.success || !result?.session) {
        setErrorMessage(
          result?.message || 'Username / NRP atau kata sandi salah. Silakan periksa kembali.'
        );
        setIsLoading(false);
        return;
      }

      // Simpan preferensi Ingat Saya dengan aman (hanya username/NRP, tidak pernah menyimpan sandi)
      if (typeof window !== 'undefined') {
        localStorage.setItem('bems_remember_me', rememberMe ? 'true' : 'false');
        if (rememberMe) {
          localStorage.setItem('bems_saved_identifier', trimmedId);
        } else {
          localStorage.removeItem('bems_saved_identifier');
        }

        // Simpan profil operator sesuai akun terdaftar untuk UI dashboard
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

      // Set session cookie sesuai opsi Ingat Saya
      const maxAge = rememberMe ? result.session.expires_in ?? 60 * 60 * 24 * 7 : null;
      setAuthCookie(result.session.access_token, maxAge);

      // Sinkronkan sesi Supabase di browser agar realtime subscription aktif
      if (supabase && result.session.refresh_token) {
        await supabase.auth.setSession({
          access_token: result.session.access_token,
          refresh_token: result.session.refresh_token,
        });
      }

      router.push('/');
      router.refresh();
    } catch {
      setErrorMessage('Gagal terhubung ke server autentikasi. Periksa koneksi jaringan Anda.');
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-[100dvh] flex flex-col bg-[#081529] text-slate-900 font-sans select-none">
      {/* =====================================================================
          1. HEADER WEBSITE RESMI KEPOLISIAN
         ===================================================================== */}
      <header className="w-full bg-[#0B1E36] border-b-2 border-[#D4A017] text-white z-20 shrink-0">
        <div className="w-full max-w-[1600px] mx-auto px-4 sm:px-8 lg:px-12 h-16 sm:h-[78px] flex items-center justify-between gap-4">
          {/* Kiri: Lambang Polri + Nama Instansi + Slogan */}
          <div className="flex items-center gap-3 sm:gap-4 min-w-0">
            <div className="w-11 h-11 sm:w-14 sm:h-14 relative shrink-0 flex items-center justify-center">
              <Image
                src="/polri-logo.png"
                alt="Lambang Kepolisian Negara Republik Indonesia"
                width={56}
                height={56}
                priority
                className="w-full h-full object-contain"
              />
            </div>

            <div className="hidden xs:block w-px h-9 sm:h-10 bg-white/30 shrink-0" />

            <div className="min-w-0">
              <h1 className="text-sm sm:text-lg lg:text-xl font-extrabold tracking-wide text-white leading-tight truncate">
                POLRESTA BANDAR LAMPUNG
              </h1>
              <p className="text-[11px] sm:text-xs lg:text-sm text-slate-300 font-normal italic leading-tight truncate mt-0.5">
                Polisi Bersama Masyarakat
              </p>
            </div>
          </div>

          {/* Kanan: Status Sistem Online + Jam Digital WIB */}
          <div className="flex items-center gap-2.5 sm:gap-4 shrink-0 text-xs sm:text-sm">
            <div
              className="flex items-center gap-2"
              title={
                serverStatus === 'online'
                  ? 'Server BEMS terhubung dan aktif'
                  : serverStatus === 'checking'
                  ? 'Memeriksa koneksi server'
                  : 'Koneksi ke server terputus'
              }
            >
              <span
                className={`w-2.5 h-2.5 rounded-full shrink-0 ${
                  serverStatus === 'online'
                    ? 'bg-emerald-500'
                    : serverStatus === 'checking'
                    ? 'bg-amber-400'
                    : 'bg-red-500'
                }`}
              />
              <span className="font-medium text-slate-100 hidden sm:inline">
                {serverStatus === 'online'
                  ? 'Sistem Online'
                  : serverStatus === 'checking'
                  ? 'Memeriksa...'
                  : 'Sistem Offline'}
              </span>
              <span className="font-medium text-slate-100 sm:hidden text-[11px]">
                {serverStatus === 'online' ? 'Online' : serverStatus === 'checking' ? '...' : 'Offline'}
              </span>
            </div>

            <span className="text-white/25 hidden sm:inline">|</span>

            <div className="flex items-center gap-2 font-mono text-xs sm:text-sm font-semibold text-slate-100 bg-[#081529]/65 border border-white/15 px-3 py-1.5 rounded">
              <Clock className="w-4 h-4 text-[#D4A017] shrink-0" />
              <span>{wibTime}</span>
            </div>
          </div>
        </div>
      </header>

      {/* =====================================================================
          2. KONTEN UTAMA DUA KOLOM
         ===================================================================== */}
      <main className="flex-1 relative flex flex-col lg:grid lg:grid-cols-[1.08fr_1fr] xl:grid-cols-[1.15fr_1fr] overflow-hidden">
        {/* Background Foto Gedung Polresta Bandar Lampung */}
        <div className="absolute inset-0 z-0">
          <Image
            src="/polresta-building.jpg"
            alt="Gedung Polresta Bandar Lampung"
            fill
            priority
            className="object-cover object-[center_35%]"
          />
          {/* Overlay Biru Navy Transparan Formal */}
          <div className="absolute inset-0 bg-[#0A1C34]/55" />
          <div className="absolute inset-0 bg-gradient-to-t from-[#071426]/95 via-[#0B1E36]/60 to-[#0B1E36]/45" />
          <div className="absolute inset-0 bg-gradient-to-r from-[#081529]/80 via-transparent to-[#081529]/85" />
        </div>

        {/* Aksen Garis Sudut Kiri Bawah Sederhana */}
        <div className="hidden lg:block absolute bottom-0 left-0 w-44 h-24 overflow-hidden pointer-events-none z-10">
          <div className="absolute -bottom-8 -left-10 w-44 h-3 bg-[#E5A91A] rotate-[34deg]" />
          <div className="absolute -bottom-12 -left-10 w-44 h-4 bg-[#0D2340] border-t border-[#E5A91A]/60 rotate-[34deg]" />
        </div>

        {/* KOLOM KIRI: Identitas BEMS Command Center di atas Gedung */}
        <section className="relative z-10 flex flex-col justify-end px-6 py-8 sm:px-10 sm:py-12 lg:px-14 lg:py-20">
          <div className="max-w-2xl border-l-[6px] border-[#E5A91A] pl-5 sm:pl-6 py-1.5">
            <h2 className="text-3xl sm:text-4xl lg:text-[44px] xl:text-[52px] font-black text-white tracking-tight leading-tight">
              BEMS COMMAND CENTER
            </h2>
            <p className="text-sm sm:text-lg lg:text-xl text-slate-100 font-normal mt-2.5 leading-relaxed">
              Sistem Pemantauan Darurat Bank &amp; Ruang Komando SPKT
            </p>
          </div>
        </section>

        {/* KOLOM KANAN: Panel Login Putih & Biru Navy */}
        <section className="relative z-10 flex items-center justify-center px-4 pb-8 pt-2 sm:px-8 lg:px-8 xl:px-12 lg:py-8">
          <div className="w-full max-w-[480px] sm:max-w-[540px] lg:max-w-[560px] xl:max-w-[580px] bg-white rounded-xl shadow-[0_24px_55px_-12px_rgba(4,12,26,0.75)] border border-slate-300/90 overflow-hidden">
            {/* Garis Aksen Emas Atas Panel */}
            <div className="h-[3px] w-full bg-gradient-to-r from-[#B8860B] via-[#F2C14E] to-[#B8860B]" />

            {/* Header Panel Navy Blue */}
            <div className="bg-gradient-to-b from-[#0E2544] to-[#0A1B33] px-7 py-8 sm:px-10 sm:py-9 lg:py-10 text-center border-b-2 border-[#D4A017]">
              <div className="w-24 h-24 sm:w-28 sm:h-28 lg:w-32 lg:h-32 mx-auto mb-4 flex items-center justify-center">
                <Image
                  src="/polri-logo.png"
                  alt="Lambang Polri"
                  width={128}
                  height={128}
                  priority
                  className="w-full h-full object-contain"
                />
              </div>

              <h3 className="text-2xl sm:text-[26px] lg:text-[28px] font-extrabold text-white tracking-wide leading-tight">
                BEMS COMMAND CENTER
              </h3>
              <div className="w-44 h-[2px] bg-[#E5A91A] mx-auto my-3" />
              <p className="text-xs sm:text-sm lg:text-[15px] font-semibold tracking-[0.2em] text-slate-200 uppercase">
                POLRESTA BANDAR LAMPUNG
              </p>
            </div>

            {/* Body Form Login (Putih & Abu-abu Muda) */}
            <div className="p-6 sm:p-9 lg:px-11 lg:py-10 bg-white">
              {/* Alert Error jika Username/NRP atau Kata Sandi Salah */}
              {errorMessage && (
                <div
                  role="alert"
                  className="mb-6 p-3.5 rounded-md bg-red-50 border border-red-300 text-red-800 text-xs sm:text-sm flex items-start gap-2.5"
                >
                  <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                  <span className="font-medium leading-relaxed">{errorMessage}</span>
                </div>
              )}

              <form onSubmit={handleSubmit} className="space-y-5 sm:space-y-6">
                {/* Input Username / NRP */}
                <div>
                  <label
                    htmlFor="login-identifier"
                    className="flex items-center gap-2 text-sm sm:text-[15px] font-bold text-[#0D2340] mb-2"
                  >
                    <User className="w-4 h-4 text-[#0D2340]" />
                    <span>Username / NRP</span>
                  </label>
                  <input
                    id="login-identifier"
                    type="text"
                    required
                    autoComplete="username"
                    value={identifier}
                    onChange={(e) => setIdentifier(e.target.value)}
                    placeholder="Masukkan username atau NRP"
                    className="w-full h-[48px] sm:h-[54px] px-4 bg-[#F3F5F8] border border-slate-300 rounded-md text-sm sm:text-base text-slate-900 placeholder-slate-400 focus:bg-white focus:outline-none focus:border-[#0D2340] focus:ring-2 focus:ring-[#0D2340]/15 transition-colors"
                  />
                </div>

                {/* Input Kata Sandi */}
                <div>
                  <label
                    htmlFor="login-password"
                    className="flex items-center gap-2 text-sm sm:text-[15px] font-bold text-[#0D2340] mb-2"
                  >
                    <Lock className="w-4 h-4 text-[#0D2340]" />
                    <span>Kata Sandi</span>
                  </label>
                  <div className="relative">
                    <input
                      id="login-password"
                      type={showPassword ? 'text' : 'password'}
                      required
                      autoComplete="current-password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Masukkan kata sandi"
                      className="w-full h-[48px] sm:h-[54px] pl-4 pr-12 bg-[#F3F5F8] border border-slate-300 rounded-md text-sm sm:text-base text-slate-900 placeholder-slate-400 focus:bg-white focus:outline-none focus:border-[#0D2340] focus:ring-2 focus:ring-[#0D2340]/15 transition-colors"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      aria-label={showPassword ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'}
                      className="absolute inset-y-0 right-0 px-4 flex items-center text-slate-500 hover:text-[#0D2340] transition-colors cursor-pointer"
                    >
                      {showPassword ? (
                        <EyeOff className="w-5 h-5" />
                      ) : (
                        <Eye className="w-5 h-5" />
                      )}
                    </button>
                  </div>
                </div>

                {/* Baris Ingat Saya & Lupa Kata Sandi */}
                <div className="flex items-center justify-between pt-0.5 text-xs sm:text-sm">
                  <label className="flex items-center gap-2.5 text-slate-700 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={rememberMe}
                      onChange={(e) => setRememberMe(e.target.checked)}
                      className="w-4 h-4 rounded border-slate-300 text-[#0D2340] focus:ring-[#0D2340] cursor-pointer"
                    />
                    <span className="font-medium">Ingat Saya</span>
                  </label>

                  <button
                    type="button"
                    onClick={() => setIsForgotOpen(true)}
                    className="font-semibold text-[#B8860B] hover:text-[#8F6500] hover:underline transition-colors cursor-pointer"
                  >
                    Lupa Kata Sandi?
                  </button>
                </div>

                {/* Tombol LOGIN Emas */}
                <button
                  type="submit"
                  disabled={isLoading}
                  className="w-full h-[50px] sm:h-[56px] px-5 bg-gradient-to-b from-[#F0B429] to-[#DF9E0F] hover:from-[#E5A91A] hover:to-[#C98C07] active:from-[#D4970D] active:to-[#B87E04] text-[#0B1E36] font-extrabold text-base sm:text-[17px] tracking-wide rounded-md border border-[#C68906] shadow-md transition-all flex items-center justify-center gap-2.5 disabled:opacity-65 disabled:cursor-not-allowed cursor-pointer"
                >
                  {isLoading ? (
                    <>
                      <Loader2 className="w-5 h-5 animate-spin text-[#0B1E36]" />
                      <span>MEMVERIFIKASI...</span>
                    </>
                  ) : (
                    <>
                      <LogIn className="w-5 h-5 text-[#0B1E36]" />
                      <span>Login</span>
                    </>
                  )}
                </button>
              </form>

              {/* Informasi Kecil Keamanan */}
              <div className="mt-6 pt-5 border-t border-slate-200 flex items-center justify-center gap-2 text-xs sm:text-sm text-slate-500">
                <Shield className="w-4 h-4 text-slate-400 shrink-0" />
                <span>Akses hanya untuk petugas terdaftar</span>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* =====================================================================
          3. BAGIAN FOOTER RESMI
         ===================================================================== */}
      <footer className="w-full bg-[#071324] border-t border-white/10 text-slate-300 py-3.5 px-4 sm:px-6 lg:px-10 z-20 shrink-0">
        <div className="max-w-[1440px] mx-auto flex flex-col sm:flex-row items-center justify-between gap-1.5 text-[11px] sm:text-xs text-center sm:text-left">
          <span className="font-semibold text-white">
            BEMS Command Center - Polresta Bandar Lampung
          </span>
          <span className="text-[#E5B83B] font-medium">
            Polisi Bersama Masyarakat
          </span>
          <span className="text-slate-400">
            Sistem Informasi Internal Kepolisian
          </span>
        </div>
      </footer>

      {/* =====================================================================
          DIALOG BANTUAN LUPA KATA SANDI
         ===================================================================== */}
      {isForgotOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70">
          <div className="w-full max-w-md bg-white rounded-md border border-slate-300 shadow-2xl overflow-hidden">
            <div className="bg-[#0D2340] px-5 py-4 flex items-center justify-between border-b-2 border-[#D4A017] text-white">
              <div className="flex items-center gap-2">
                <Shield className="w-4 h-4 text-[#D4A017]" />
                <h4 className="text-sm font-bold">Pemulihan Akses Petugas</h4>
              </div>
              <button
                type="button"
                onClick={() => setIsForgotOpen(false)}
                className="text-slate-300 hover:text-white cursor-pointer"
                aria-label="Tutup dialog"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 space-y-3 text-xs text-slate-700 leading-relaxed">
              <p>
                Untuk menjaga keamanan Sistem Informasi Internal Kepolisian, pengaturan ulang kata sandi hanya dapat dilakukan melalui verifikasi Administrator SPKT atau Subbag Teknologi Informasi Polresta Bandar Lampung.
              </p>
              <div className="p-3 bg-slate-100 border border-slate-200 rounded flex items-start gap-2.5">
                <PhoneCall className="w-4 h-4 text-[#0D2340] shrink-0 mt-0.5" />
                <div>
                  <p className="font-bold text-[#0D2340]">Pusat Komando SPKT Polresta Bandar Lampung</p>
                  <p className="text-slate-600 mt-0.5">
                    Sertakan NRP / Username unit serta surat tugas piket yang aktif saat menghubungi operator admin.
                  </p>
                </div>
              </div>
              <div className="pt-2 flex justify-end">
                <button
                  type="button"
                  onClick={() => setIsForgotOpen(false)}
                  className="px-4 py-2 bg-[#0D2340] hover:bg-[#13325B] text-white font-semibold rounded text-xs transition-colors cursor-pointer"
                >
                  Mengerti
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
