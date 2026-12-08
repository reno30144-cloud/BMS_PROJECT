'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import Image from 'next/image';
import {
  Mail,
  Lock,
  Eye,
  EyeOff,
  AlertCircle,
  Loader2,
  X,
} from 'lucide-react';
import { supabase, setAuthCookie } from '@/lib/supabase';

export default function LoginPage() {
  const router = useRouter();

  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [infoMessage, setInfoMessage] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isGoogleLoading, setIsGoogleLoading] = useState(false);
  const [modalMode, setModalMode] = useState<'forgot' | 'signup' | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setInfoMessage(null);

    const trimmedId = identifier.trim();
    if (!trimmedId) {
      setErrorMessage('Please enter your email address or username.');
      return;
    }
    if (!password) {
      setErrorMessage('Please enter your password.');
      return;
    }
    if (password.length < 6) {
      setErrorMessage('Password must be at least 6 characters.');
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
          result?.message || 'Invalid email or password. Please check your credentials.'
        );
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

      router.push('/');
      router.refresh();
    } catch {
      setErrorMessage('Unable to connect to authentication server. Please try again.');
      setIsLoading(false);
    }
  };

  const handleGoogleLogin = async () => {
    setErrorMessage(null);
    setInfoMessage(null);

    if (!supabase) {
      setErrorMessage('Google authentication is not configured on this server.');
      return;
    }

    setIsGoogleLoading(true);
    try {
      const { data, error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo: `${window.location.origin}/`,
        },
      });

      if (error || !data?.url) {
        setErrorMessage(
          error?.message || 'Google login is currently unavailable. Please log in with your email and password.'
        );
        setIsGoogleLoading(false);
      }
    } catch {
      setErrorMessage('Failed to start Google sign-in. Please use email and password.');
      setIsGoogleLoading(false);
    }
  };

  return (
    <div className="min-h-[100dvh] w-full relative overflow-hidden bg-[#071320] font-sans select-none flex flex-col">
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
        {/* Efek kabur sisi kiri & kanan dengan warna Midnight Navy (#071320) seragam dengan Boot Splash */}
        <div
          className="hidden lg:block absolute inset-0 backdrop-blur-md bg-[#071320]/70"
          style={{
            WebkitMaskImage: 'linear-gradient(to right, rgba(0,0,0,1) 0%, rgba(0,0,0,0.92) 32%, rgba(0,0,0,0) 60%)',
            maskImage: 'linear-gradient(to right, rgba(0,0,0,1) 0%, rgba(0,0,0,0.92) 32%, rgba(0,0,0,0) 60%)',
          }}
        />
        <div
          className="hidden lg:block absolute inset-0 backdrop-blur-md bg-[#071320]/65"
          style={{
            WebkitMaskImage: 'linear-gradient(to left, rgba(0,0,0,1) 0%, rgba(0,0,0,0.85) 26%, rgba(0,0,0,0) 52%)',
            maskImage: 'linear-gradient(to left, rgba(0,0,0,1) 0%, rgba(0,0,0,0.85) 26%, rgba(0,0,0,0) 52%)',
          }}
        />
        {/* Pendar aksen lembut kiri (amber) & kanan (biru) selaras dengan halaman splash (#071320) */}
        <div className="hidden lg:block absolute top-1/3 left-16 w-80 h-80 bg-amber-500/10 rounded-full blur-[100px] pointer-events-none" />
        <div className="hidden lg:block absolute bottom-1/4 right-16 w-80 h-80 bg-blue-600/15 rounded-full blur-[100px] pointer-events-none" />

        {/* Efek kabur Midnight Navy (#071320) untuk layar HP/Tablet */}
        <div className="lg:hidden absolute inset-0 backdrop-blur-[5px] bg-[#071320]/65" />

        {/* Gradasi vignette samping kiri & kanan (#071320) agar menyatu mulus sementara gedung tengah tetap jelas */}
        <div
          className="hidden lg:block absolute inset-0 pointer-events-none"
          style={{
            background:
              'linear-gradient(to right, rgba(7,19,32,0.88) 0%, rgba(7,19,32,0.52) 30%, rgba(7,19,32,0.08) 52%, rgba(7,19,32,0.38) 76%, rgba(7,19,32,0.82) 100%)',
          }}
        />
      </div>

      {/* =====================================================================
          TWO-COLUMN RESPONSIVE CONTENT AREA
         ===================================================================== */}
      <main className="relative z-10 flex-1 w-full max-w-[1440px] mx-auto px-5 py-6 sm:px-10 sm:py-10 lg:px-14 lg:py-10 flex flex-col lg:grid lg:grid-cols-12 lg:items-center gap-8 lg:gap-10">
        {/* SISI KIRI: Brand Serif di Pojok Kiri Atas & Headline 2 Baris */}
        <section className="lg:col-span-6 xl:col-span-7 flex flex-col justify-between lg:h-full lg:py-4">
          {/* Pojok Kiri Atas: Logo Polri + BEMS Polresta & Polisi Bersama Masyarakat */}
          <div className="flex items-center gap-4 sm:gap-5">
            <div className="w-16 h-16 sm:w-20 sm:h-20 lg:w-24 lg:h-24 shrink-0 flex items-center justify-center">
              <Image
                src="/polri-logo.png"
                alt="Lambang Kepolisian Negara Republik Indonesia"
                width={96}
                height={96}
                priority
                className="w-full h-full object-contain filter drop-shadow-[0_3px_10px_rgba(25,22,20,0.5)]"
              />
            </div>
            <div className="flex flex-col">
              <span className="font-serif font-bold text-[#FFFFFF] text-xl sm:text-2xl lg:text-[30px] xl:text-[34px] leading-tight tracking-tight drop-shadow-[0_2px_10px_rgba(25,22,20,0.5)]">
                BEMS Polresta Bandar Lampung
              </span>
              <span className="text-xs sm:text-sm lg:text-base font-medium italic text-[#FFFFFF]/95 tracking-wide mt-0.5 drop-shadow-[0_1px_6px_rgba(25,22,20,0.5)]">
                Polisi Bersama Masyarakat
              </span>
            </div>
          </div>

          {/* Tengah-Kiri: Headline 2 Baris tentang BMS + Sub-headline */}
          <div className="mt-6 sm:mt-10 lg:my-auto lg:pb-24 max-w-xl">
            <h1 className="text-3xl sm:text-5xl lg:text-[50px] xl:text-[54px] font-bold text-[#FFFFFF] leading-[1.08] tracking-tight drop-shadow-[0_2px_12px_rgba(25,22,20,0.45)]">
              <span className="block">Bank Emergency</span>
              <span className="block">Monitoring System</span>
            </h1>
            <p className="mt-3 sm:mt-4 text-sm sm:text-base lg:text-lg text-[#FFFFFF]/95 font-normal leading-relaxed drop-shadow-[0_1px_6px_rgba(25,22,20,0.45)]">
              Sistem pemantauan tombol darurat perbankan terintegrasi langsung dengan Ruang Komando SPKT Polresta Bandar Lampung.
            </p>
          </div>

          <div className="hidden lg:block" />
        </section>

        {/* SISI KANAN: Floating Warm Cream Login Card */}
        <section className="lg:col-span-6 xl:col-span-5 flex items-center justify-center lg:justify-end">
          <div className="w-full max-w-[440px] sm:max-w-[470px] bg-[#FAF3EB] rounded-[24px] shadow-[0_22px_55px_rgba(45,41,38,0.22)] px-6 py-8 sm:px-10 sm:py-11 lg:px-11 lg:py-12">
            {/* Title Centered */}
            <h2 className="text-xl sm:text-[26px] font-medium text-[#2D2926] text-center tracking-tight mb-7 sm:mb-8">
              Log in to your account
            </h2>

            {/* Error Alert */}
            {errorMessage && (
              <div
                role="alert"
                className="mb-5 p-3 rounded-lg bg-red-50 border border-red-200 text-red-800 text-xs flex items-start gap-2"
              >
                <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                <span className="leading-relaxed">{errorMessage}</span>
              </div>
            )}

            {/* Info Alert */}
            {infoMessage && (
              <div className="mb-5 p-3 rounded-lg bg-[#569E1E]/10 border border-[#569E1E]/30 text-[#2D2926] text-xs leading-relaxed">
                {infoMessage}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4 sm:space-y-5">
              {/* Email Address Field */}
              <div>
                <label
                  htmlFor="warm-login-email"
                  className="block text-xs font-medium text-[#2D2926] mb-1.5"
                >
                  Email address
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none">
                    <Mail className="w-4 h-4 text-[#2D2926]" strokeWidth={1.5} />
                  </div>
                  <input
                    id="warm-login-email"
                    type="text"
                    inputMode="email"
                    required
                    autoComplete="username"
                    value={identifier}
                    onChange={(e) => setIdentifier(e.target.value)}
                    placeholder="Enter your email"
                    className="w-full h-11 sm:h-12 pl-10 pr-4 bg-[#FFFFFF] border border-[#E6DFD6] rounded-lg text-sm text-[#2D2926] placeholder-[#8C8580] focus:outline-none focus:border-[#569E1E] focus:ring-1 focus:ring-[#569E1E] transition-colors"
                  />
                </div>
              </div>

              {/* Password Field */}
              <div>
                <label
                  htmlFor="warm-login-password"
                  className="block text-xs font-medium text-[#2D2926] mb-1.5"
                >
                  Password
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none">
                    <Lock className="w-4 h-4 text-[#2D2926]" strokeWidth={1.5} />
                  </div>
                  <input
                    id="warm-login-password"
                    type={showPassword ? 'text' : 'password'}
                    required
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter your password"
                    className="w-full h-11 sm:h-12 pl-10 pr-11 bg-[#FFFFFF] border border-[#E6DFD6] rounded-lg text-sm text-[#2D2926] placeholder-[#8C8580] focus:outline-none focus:border-[#569E1E] focus:ring-1 focus:ring-[#569E1E] transition-colors"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-[#2D2926]/70 hover:text-[#2D2926] transition-colors cursor-pointer"
                  >
                    {showPassword ? (
                      <Eye className="w-4 h-4" strokeWidth={1.5} />
                    ) : (
                      <EyeOff className="w-4 h-4" strokeWidth={1.5} />
                    )}
                  </button>
                </div>

                {/* Forgot your password? Right-aligned */}
                <div className="flex justify-end mt-2">
                  <button
                    type="button"
                    onClick={() => setModalMode('forgot')}
                    className="text-xs font-medium text-[#2D2926] hover:text-[#569E1E] transition-colors cursor-pointer"
                  >
                    Forgot your password?
                  </button>
                </div>
              </div>

              {/* Primary Log in Button */}
              <button
                type="submit"
                disabled={isLoading}
                className="w-full h-11 sm:h-12 mt-2 bg-[#569E1E] hover:bg-[#468317] active:bg-[#3B7013] text-[#FFFFFF] text-sm font-medium rounded-lg transition-colors flex items-center justify-center gap-2 disabled:opacity-65 disabled:cursor-not-allowed cursor-pointer"
              >
                {isLoading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin text-[#FFFFFF]" />
                    <span>Logging in...</span>
                  </>
                ) : (
                  <span>Log in</span>
                )}
              </button>
            </form>

            {/* Thin Divider with 'or' */}
            <div className="relative my-5 sm:my-6 flex items-center">
              <div className="flex-1 border-t border-[#DED6CC]" />
              <span className="px-3 text-xs text-[#8C8580]">or</span>
              <div className="flex-1 border-t border-[#DED6CC]" />
            </div>

            {/* Continue with Google Button */}
            <button
              type="button"
              onClick={handleGoogleLogin}
              disabled={isGoogleLoading}
              className="w-full h-11 sm:h-12 bg-[#FFFFFF] hover:bg-stone-50 border border-[#E6DFD6] rounded-lg text-sm font-medium text-[#2D2926] transition-colors flex items-center justify-center gap-2.5 disabled:opacity-65 cursor-pointer"
            >
              {isGoogleLoading ? (
                <Loader2 className="w-4 h-4 animate-spin text-[#2D2926]" />
              ) : (
                <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                  <path
                    fill="#4285F4"
                    d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17z"
                  />
                  <path
                    fill="#34A853"
                    d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14z"
                  />
                  <path
                    fill="#EA4335"
                    d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96z"
                  />
                </svg>
              )}
              <span>Continue with Google</span>
            </button>

            {/* Bottom Footer Text */}
            <p className="mt-6 sm:mt-7 text-center text-xs text-[#2D2926]">
              Don&apos;t have an account?{' '}
              <button
                type="button"
                onClick={() => setModalMode('signup')}
                className="font-medium text-[#569E1E] hover:text-[#468317] hover:underline transition-colors cursor-pointer"
              >
                Sign in
              </button>
            </p>
          </div>
        </section>
      </main>

      {/* =====================================================================
          WARM MINIMALIST DIALOG (FORGOT PASSWORD / ACCOUNT ACCESS)
         ===================================================================== */}
      {modalMode && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#2D2926]/50 backdrop-blur-[2px]">
          <div className="w-full max-w-md bg-[#FAF3EB] rounded-2xl border border-[#E6DFD6] shadow-2xl overflow-hidden">
            <div className="px-6 py-4 border-b border-[#E6DFD6] flex items-center justify-between">
              <h3 className="text-base font-medium text-[#2D2926]">
                {modalMode === 'forgot' ? 'Reset your password' : 'Request Operator Account'}
              </h3>
              <button
                type="button"
                onClick={() => setModalMode(null)}
                className="text-[#8C8580] hover:text-[#2D2926] cursor-pointer"
                aria-label="Close modal"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-6 space-y-4 text-xs sm:text-sm text-[#2D2926]/85 leading-relaxed">
              {modalMode === 'forgot' ? (
                <p>
                  To reset your operator password, please contact the SPKT Polresta Bandar Lampung administrator with your registered email or NRP.
                </p>
              ) : (
                <p>
                  Operator accounts are provisioned directly by the Command Center administrator. Please contact SPKT Polresta Bandar Lampung to register your access.
                </p>
              )}
              <div className="flex justify-end pt-1">
                <button
                  type="button"
                  onClick={() => setModalMode(null)}
                  className="px-4 py-2 bg-[#569E1E] hover:bg-[#468317] text-[#FFFFFF] text-xs font-medium rounded-lg transition-colors cursor-pointer"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
