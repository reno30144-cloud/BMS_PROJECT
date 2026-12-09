export const dynamic = 'force-dynamic';

import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import { supabaseAdmin, isSupabaseConfigured } from '@/lib/supabase';
import { resolveUserProfile, primeVerifiedTokenCache } from '@/lib/rbac';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || '';

// Reuse satu client Supabase non-persisten agar login lebih cepat tanpa alokasi berulang
const authClient = isSupabaseConfigured && supabaseUrl && supabaseAnonKey
  ? createClient(supabaseUrl, supabaseAnonKey, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
      },
    })
  : null;

export async function GET() {
  return NextResponse.json(
    {
      success: true,
      online: true,
      databaseConfigured: isSupabaseConfigured,
      timestamp: new Date().toISOString(),
    },
    {
      headers: {
        'Cache-Control': 'no-store, no-cache, must-revalidate',
      },
    }
  );
}

/**
 * Resolve Username / NRP / Email input into the canonical database user email
 */
async function resolveLoginEmail(identifier: string): Promise<string> {
  const clean = identifier.trim().toLowerCase();
  if (clean.includes('@')) {
    return clean;
  }

  if (isSupabaseConfigured && supabaseAdmin) {
    // 1. Cek di tabel public.profiles berdasarkan username / polsek_id / prefix email
    try {
      const { data: profiles } = await supabaseAdmin
        .from('profiles')
        .select('email, polsek_id, full_name')
        .or(`email.ilike.${clean}@%,polsek_id.eq.${clean}`)
        .limit(1);

      if (profiles && profiles.length > 0 && profiles[0]?.email) {
        return profiles[0].email.toLowerCase();
      }
    } catch {
      // Lanjut ke pemeriksaan auth.users
    }

    // 2. Cek di auth.users berdasarkan prefix email atau metadata NRP / username
    try {
      const { data: userList } = await supabaseAdmin.auth.admin.listUsers({
        page: 1,
        perPage: 200,
      });

      const users = userList?.users || [];
      const matched = users.find((u) => {
        const emailPrefix = (u.email || '').split('@')[0].toLowerCase();
        const metaNrp = String(u.user_metadata?.nrp || '').trim().toLowerCase();
        const metaUsername = String(u.user_metadata?.username || '').trim().toLowerCase();
        return emailPrefix === clean || (metaNrp && metaNrp === clean) || (metaUsername && metaUsername === clean);
      });

      if (matched?.email) {
        return matched.email.toLowerCase();
      }
    } catch {
      // Gunakan domain default instansi
    }
  }

  return `${clean}@polresta.id`;
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const identifier = typeof body?.identifier === 'string' ? body.identifier.trim() : '';
    const password = typeof body?.password === 'string' ? body.password : '';

    if (!identifier || !password) {
      return NextResponse.json(
        { success: false, message: 'Username / NRP dan kata sandi wajib diisi.' },
        { status: 400 }
      );
    }

    if (password.length < 6) {
      return NextResponse.json(
        { success: false, message: 'Kata sandi minimal 6 karakter.' },
        { status: 400 }
      );
    }

    if (!isSupabaseConfigured || !authClient) {
      return NextResponse.json(
        { success: false, message: 'Layanan database autentikasi belum terkonfigurasi pada server.' },
        { status: 503 }
      );
    }

    const resolvedEmail = await resolveLoginEmail(identifier);

    const { data, error } = await authClient.auth.signInWithPassword({
      email: resolvedEmail,
      password,
    });

    if (error || !data?.session || !data?.user) {
      let message = 'Username / NRP atau kata sandi salah. Silakan periksa kembali kredensial Anda.';
      if (error?.message?.includes('Email not confirmed')) {
        message = 'Akun belum terverifikasi oleh administrator sistem.';
      }
      return NextResponse.json(
        { success: false, message },
        { status: 401 }
      );
    }

    // Gunakan user_metadata terlebih dahulu; hanya query tabel profiles jika metadata belum lengkap
    let profileRecord = null;
    const meta = data.user.user_metadata || {};
    if (supabaseAdmin && (!meta.role || (!meta.full_name && !meta.name))) {
      try {
        const { data: prof } = await supabaseAdmin
          .from('profiles')
          .select('*')
          .eq('id', data.user.id)
          .maybeSingle();
        profileRecord = prof;
      } catch {
        // Fallback ke user_metadata
      }
    }

    const profile = resolveUserProfile(data.user, profileRecord);

    // Prime cache token API agar request dashboard (/api/v1/devices & /api/v1/polsek) langsung instan
    primeVerifiedTokenCache(
      data.session.access_token,
      data.user,
      profile.role,
      data.session.expires_in
    );

    const response = NextResponse.json({
      success: true,
      session: {
        access_token: data.session.access_token,
        refresh_token: data.session.refresh_token,
        expires_in: data.session.expires_in,
      },
      profile,
    });

    response.cookies.set('sb-access-token', data.session.access_token, {
      path: '/',
      maxAge: data.session.expires_in ?? 60 * 60 * 24 * 7,
      sameSite: 'lax',
    });

    return response;
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : 'Gagal menghubungi server autentikasi.';
    return NextResponse.json(
      { success: false, message: msg },
      { status: 500 }
    );
  }
}
