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
    <div className="min-h-[100dvh] flex flex-col bg-[#122E25] text-[#252A28] font-sans select-none">
      {/* =====================================================================
          1. HEADER WEBSITE RESMI KEPOLISIAN (HIJAU TUA + AKSEN EMAS CHAMPAGNE)
         ===================================================================== */}
      <header className="w-full bg-[#183D32] border-b-2 border-[#C6A15B] text-[#F5F2E9] z-20 shrink-0">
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

            <div className="hidden xs:block w-px h-9 sm:h-10 bg-[#D5D5D0]/35 shrink-0" />

            <div className="min-w-0">
              <h1 className="text-sm sm:text-lg lg:text-xl font-extrabold tracking-wide text-[#F5F2E9] leading-tight truncate">
                POLRESTA BANDAR LAMPUNG
              </h1>
              <p className="text-[11px] sm:text-xs lg:text-sm text-[#D5D5D0] font-normal italic leading-tight truncate mt-0.5">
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
                    ? 'bg-emerald-400'
                    : serverStatus === 'checking'
                    ? 'bg-[#C6A15B]'
                    : 'bg-red-500'
                }`}
              />
              <span className="font-medium text-[#F5F2E9] hidden sm:inline">
                {serverStatus === 'online'
                  ? 'Sistem Online'
                  : serverStatus === 'checking'
                  ? 'Memeriksa...'
                  : 'Sistem Offline'}
              </span>
              <span className="font-medium text-[#F5F2E9] sm:hidden text-[11px]">
                {serverStatus === 'online' ? 'Online' : serverStatus === 'checking' ? '...' : 'Offline'}
              </span>
            </div>

            <span className="text-[#D5D5D0]/35 hidden sm:inline">|</span>

            <div className="flex items-center gap-2 font-mono text-xs sm:text-sm font-semibold text-[#F5F2E9] bg-[#122E25] border border-[#C6A15B]/45 px-3 py-1.5 rounded">
              <Clock className="w-4 h-4 text-[#C6A15B] shrink-0" />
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
          {/* Overlay Hijau Tua Transparan Formal */}
          <div className="absolute inset-0 bg-[#183D32]/60" />
          <div className="absolute inset-0 bg-gradient-to-t from-[#0F271F]/95 via-[#183D32]/55 to-[#183D32]/40" />
          <div className="absolute inset-0 bg-gradient-to-r from-[#102921]/80 via-transparent to-[#102921]/80" />
        </div>

        {/* Aksen Garis Sudut Kiri Bawah Sederhana */}
        <div className="hidden lg:block absolute bottom-0 left-0 w-44 h-24 overflow-hidden pointer-events-none z-10">
          <div className="absolute -bottom-8 -left-10 w-44 h-3 bg-[#C6A15B] rotate-[34deg]" />
          <div className="absolute -bottom-12 -left-10 w-44 h-4 bg-[#183D32] border-t border-[#C6A15B]/60 rotate-[34deg]" />
        </div>

        {/* KOLOM KIRI: Identitas BEMS Command Center di atas Gedung */}
        <section className="relative z-10 flex flex-col justify-end px-6 py-8 sm:px-10 sm:py-12 lg:px-14 lg:py-20">
          <div className="max-w-2xl border-l-[6px] border-[#C6A15B] pl-5 sm:pl-6 py-1.5">
            <h2 className="text-3xl sm:text-4xl lg:text-[44px] xl:text-[52px] font-black text-[#F5F2E9] tracking-tight leading-tight">
              BEMS COMMAND CENTER
            </h2>
            <p className="text-sm sm:text-lg lg:text-xl text-[#D5D5D0] font-normal mt-2.5 leading-relaxed">
              Sistem Pemantauan Darurat Bank &amp; Ruang Komando SPKT
            </p>
          </div>
        </section>

        {/* KOLOM KANAN: Panel Login Putih Tulang & Hijau Tua */}
        <section className="relative z-10 flex items-center justify-center px-4 pb-8 pt-2 sm:px-8 lg:px-8 xl:px-12 lg:py-8">
          <div className="w-full max-w-[480px] sm:max-w-[540px] lg:max-w-[560px] xl:max-w-[580px] bg-[#F5F2E9] rounded-md shadow-[0_20px_48px_-12px_rgba(12,31,25,0.7)] border border-[#D5D5D0] overflow-hidden">
            {/* Garis Aksen Emas Champagne Atas Panel */}
            <div className="h-[3px] w-full bg-[#C6A15B]" />

            {/* Header Panel Hijau Tua */}
            <div className="bg-[#183D32] px-7 py-8 sm:px-10 sm:py-9 lg:py-10 text-center border-b-2 border-[#C6A15B]">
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

              <h3 className="text-2xl sm:text-[26px] lg:text-[28px] font-extrabold text-[#F5F2E9] tracking-wide leading-tight">
                BEMS COMMAND CENTER
              </h3>
              <div className="w-44 h-[2px] bg-[#C6A15B] mx-auto my-3" />
              <p className="text-xs sm:text-sm lg:text-[15px] font-semibold tracking-[0.2em] text-[#D5D5D0] uppercase">
                POLRESTA BANDAR LAMPUNG
              </p>
            </div>

            {/* Body Form Login (Putih Tulang & Hitam Arang) */}
            <div className="p-6 sm:p-9 lg:px-11 lg:py-10 bg-[#F5F2E9]">
              {/* Alert Error jika Username/NRP atau Kata Sandi Salah */}
              {errorMessage && (
                <div
                  role="alert"
                  className="mb-6 p-3.5 rounded bg-red-50 border border-red-300 text-red-900 text-xs sm:text-sm flex items-start gap-2.5"
                >
                  <AlertCircle className="w-4 h-4 text-red-700 shrink-0 mt-0.5" />
                  <span className="font-medium leading-relaxed">{errorMessage}</span>
                </div>
              )}

              <form onSubmit={handleSubmit} className="space-y-5 sm:space-y-6">
                {/* Input Username / NRP */}
                <div>
                  <label
                    htmlFor="login-identifier"
                    className="flex items-center gap-2 text-sm sm:text-[15px] font-bold text-[#252A28] mb-2"
                  >
                    <User className="w-4 h-4 text-[#183D32]" />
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
                    className="w-full h-[48px] sm:h-[54px] px-4 bg-white border border-[#D5D5D0] rounded text-sm sm:text-base text-[#252A28] placeholder-[#252A28]/45 focus:outline-none focus:border-[#183D32] focus:ring-1 focus:ring-[#183D32] transition-colors"
                  />
                </div>

                {/* Input Kata Sandi */}
                <div>
                  <label
                    htmlFor="login-password"
                    className="flex items-center gap-2 text-sm sm:text-[15px] font-bold text-[#252A28] mb-2"
                  >
                    <Lock className="w-4 h-4 text-[#183D32]" />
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
                      className="w-full h-[48px] sm:h-[54px] pl-4 pr-12 bg-white border border-[#D5D5D0] rounded text-sm sm:text-base text-[#252A28] placeholder-[#252A28]/45 focus:outline-none focus:border-[#183D32] focus:ring-1 focus:ring-[#183D32] transition-colors"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      aria-label={showPassword ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'}
                      className="absolute inset-y-0 right-0 px-4 flex items-center text-[#252A28]/60 hover:text-[#183D32] transition-colors cursor-pointer"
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
                  <label className="flex items-center gap-2.5 text-[#252A28] cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={rememberMe}
                      onChange={(e) => setRememberMe(e.target.checked)}
                      className="w-4 h-4 rounded border-[#D5D5D0] accent-[#183D32] cursor-pointer"
                    />
                    <span className="font-medium">Ingat Saya</span>
                  </label>

                  <button
                    type="button"
                    onClick={() => setIsForgotOpen(true)}
                    className="font-semibold text-[#8F6F30] hover:text-[#183D32] hover:underline transition-colors cursor-pointer"
                  >
                    Lupa Kata Sandi?
                  </button>
                </div>

                {/* Tombol LOGIN Emas Champagne */}
                <button
                  type="submit"
                  disabled={isLoading}
                  className="w-full h-[50px] sm:h-[56px] px-5 bg-[#C6A15B] hover:bg-[#B48E48] active:bg-[#A37F3B] text-[#252A28] font-extrabold text-base sm:text-[17px] tracking-wide rounded border border-[#A88440] transition-colors flex items-center justify-center gap-2.5 disabled:opacity-65 disabled:cursor-not-allowed cursor-pointer"
                >
                  {isLoading ? (
                    <>
                      <Loader2 className="w-5 h-5 animate-spin text-[#252A28]" />
                      <span>MEMVERIFIKASI...</span>
                    </>
                  ) : (
                    <>
                      <LogIn className="w-5 h-5 text-[#252A28]" />
                      <span>Login</span>
                    </>
                  )}
                </button>
              </form>

              {/* Informasi Kecil Keamanan */}
              <div className="mt-6 pt-5 border-t border-[#D5D5D0] flex items-center justify-center gap-2 text-xs sm:text-sm text-[#252A28]/75">
                <Shield className="w-4 h-4 text-[#183D32] shrink-0" />
                <span>Akses hanya untuk petugas terdaftar</span>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* =====================================================================
          3. BAGIAN FOOTER RESMI (HIJAU TUA + GARIS EMAS CHAMPAGNE)
         ===================================================================== */}
      <footer className="w-full bg-[#183D32] border-t-2 border-[#C6A15B] text-[#D5D5D0] py-3.5 px-4 sm:px-8 lg:px-12 z-20 shrink-0">
        <div className="w-full max-w-[1600px] mx-auto flex flex-col sm:flex-row items-center justify-between gap-1.5 text-[11px] sm:text-xs text-center sm:text-left">
          <span className="font-semibold text-[#F5F2E9]">
            BEMS Command Center - Polresta Bandar Lampung
          </span>
          <span className="text-[#C6A15B] font-medium">
            Polisi Bersama Masyarakat
          </span>
          <span className="text-[#D5D5D0]">
            Sistem Informasi Internal Kepolisian
          </span>
        </div>
      </footer>

      {/* =====================================================================
          DIALOG BANTUAN LUPA KATA SANDI
         ===================================================================== */}
      {isForgotOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/65">
          <div className="w-full max-w-md bg-[#F5F2E9] rounded-md border border-[#D5D5D0] shadow-2xl overflow-hidden">
            <div className="bg-[#183D32] px-5 py-4 flex items-center justify-between border-b-2 border-[#C6A15B] text-[#F5F2E9]">
              <div className="flex items-center gap-2">
                <Shield className="w-4 h-4 text-[#C6A15B]" />
                <h4 className="text-sm font-bold">Pemulihan Akses Petugas</h4>
              </div>
              <button
                type="button"
                onClick={() => setIsForgotOpen(false)}
                className="text-[#D5D5D0] hover:text-[#F5F2E9] cursor-pointer"
                aria-label="Tutup dialog"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 space-y-3 text-xs text-[#252A28] leading-relaxed">
              <p>
                Untuk menjaga keamanan Sistem Informasi Internal Kepolisian, pengaturan ulang kata sandi hanya dapat dilakukan melalui verifikasi Administrator SPKT atau Subbag Teknologi Informasi Polresta Bandar Lampung.
              </p>
              <div className="p-3 bg-white border border-[#D5D5D0] rounded flex items-start gap-2.5">
                <PhoneCall className="w-4 h-4 text-[#183D32] shrink-0 mt-0.5" />
                <div>
                  <p className="font-bold text-[#183D32]">Pusat Komando SPKT Polresta Bandar Lampung</p>
                  <p className="text-[#252A28]/80 mt-0.5">
                    Sertakan NRP / Username unit serta surat tugas piket yang aktif saat menghubungi operator admin.
                  </p>
                </div>
              </div>
              <div className="pt-2 flex justify-end">
                <button
                  type="button"
                  onClick={() => setIsForgotOpen(false)}
                  className="px-4 py-2 bg-[#183D32] hover:bg-[#122E25] text-[#F5F2E9] font-semibold rounded text-xs transition-colors cursor-pointer"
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
