import { UserProfile, UserRole } from '@/types/bems';
import { supabaseAdmin, isSupabaseConfigured } from '@/lib/supabase';
import { deviceStore } from '@/lib/device-store';

export interface SeedAccount {
  email: string;
  fullName: string;
  name: string;
  role: UserRole;
  password?: string;
  polsekId?: string | null;
  polsekName?: string | null;
}

export const ADMIN_ACCOUNT: SeedAccount = {
  email: 'admin@polresta.id',
  fullName: 'Admin Command Center SPKT',
  name: 'Admin Command Center SPKT',
  role: 'admin',
  password: 'Polresta123!',
  polsekId: null,
  polsekName: null,
};

export const POLSEK_ACCOUNTS: SeedAccount[] = [
  {
    email: 'polsek.tkb@polresta.id',
    fullName: 'Piket Polsek Tanjung Karang Barat',
    name: 'Piket Polsek Tanjung Karang Barat',
    role: 'polsek',
    password: 'Polresta123!',
    polsekId: 'polsek-tkb',
    polsekName: 'Polsek Tanjung Karang Barat',
  },
  {
    email: 'polsek.tkt@polresta.id',
    fullName: 'Piket Polsek Tanjung Karang Timur',
    name: 'Piket Polsek Tanjung Karang Timur',
    role: 'polsek',
    password: 'Polresta123!',
    polsekId: 'polsek-tkt',
    polsekName: 'Polsek Tanjung Karang Timur',
  },
  {
    email: 'polsek.labuhanratu@polresta.id',
    fullName: 'Piket Polsek Labuhan Ratu',
    name: 'Piket Polsek Labuhan Ratu',
    role: 'polsek',
    password: 'Polresta123!',
    polsekId: 'polsek-labuhanratu',
    polsekName: 'Polsek Labuhan Ratu',
  },
  {
    email: 'polsek.sukarame@polresta.id',
    fullName: 'Piket Polsek Sukarame',
    name: 'Piket Polsek Sukarame',
    role: 'polsek',
    password: 'Polresta123!',
    polsekId: 'polsek-skr',
    polsekName: 'Polsek Sukarame',
  },
  {
    email: 'polsek.panjang@polresta.id',
    fullName: 'Piket Polsek Panjang',
    name: 'Piket Polsek Panjang',
    role: 'polsek',
    password: 'Polresta123!',
    polsekId: 'polsek-panjang',
    polsekName: 'Polsek Panjang',
  },
  {
    email: 'polsek.tbu@polresta.id',
    fullName: 'Piket Polsek Teluk Betung Utara',
    name: 'Piket Polsek Teluk Betung Utara',
    role: 'polsek',
    password: 'Polresta123!',
    polsekId: 'polsek-tbu',
    polsekName: 'Polsek Teluk Betung Utara',
  },
  {
    email: 'polsek.bumiwaras@polresta.id',
    fullName: 'Piket Polsek Bumi Waras',
    name: 'Piket Polsek Bumi Waras',
    role: 'polsek',
    password: 'Polresta123!',
    polsekId: 'polsek-bumiwaras',
    polsekName: 'Polsek Bumi Waras',
  },
  {
    email: 'polsek.tbt@polresta.id',
    fullName: 'Piket Polsek Teluk Betung Timur',
    name: 'Piket Polsek Teluk Betung Timur',
    role: 'polsek',
    password: 'Polresta123!',
    polsekId: 'polsek-tbt',
    polsekName: 'Polsek Teluk Betung Timur',
  },
  {
    email: 'polsek.kemiling@polresta.id',
    fullName: 'Piket Polsek Kemiling',
    name: 'Piket Polsek Kemiling',
    role: 'polsek',
    password: 'Polresta123!',
    polsekId: 'polsek-kml',
    polsekName: 'Polsek Kemiling',
  },
  {
    email: 'polsek.tanjungsenang@polresta.id',
    fullName: 'Piket Polsek Tanjung Senang',
    name: 'Piket Polsek Tanjung Senang',
    role: 'polsek',
    password: 'Polresta123!',
    polsekId: 'polsek-tanjungsenang',
    polsekName: 'Polsek Tanjung Senang',
  },
  {
    email: 'kskp.panjang@polresta.id',
    fullName: 'Piket KSKP Panjang',
    name: 'Piket KSKP Panjang',
    role: 'polsek',
    password: 'Polresta123!',
    polsekId: 'kskp-panjang',
    polsekName: 'KSKP Panjang',
  },
];

export const ALL_SEED_ACCOUNTS: SeedAccount[] = [
  ADMIN_ACCOUNT,
  ...POLSEK_ACCOUNTS,
];

/**
 * Aturan RBAC:
 * - Role 'admin': Akses penuh (Tambah, Edit, Hapus Bank, Hapus Polsek, Reset Darurat, Bersihkan Log)
 * - Role 'polsek': Akses pantau & operasional polsek wilayah. TIDAK BISA HAPUS APAPUN.
 */
export function canDelete(role: UserRole | undefined | null): boolean {
  return role === 'admin';
}

interface AuthUserLike {
  id?: string;
  email?: string;
  user_metadata?: Record<string, unknown>;
}

interface ProfileRecordLike {
  id?: string;
  email?: string;
  role?: string;
  full_name?: string;
  polsek_id?: string | null;
  polsek_name?: string | null;
}

/**
 * Helper untuk mendeteksi profil dan role pengguna secara tangguh (Supabase Profile -> User Metadata -> Email Pattern fallback)
 */
export function resolveUserProfile(user?: AuthUserLike | null, profileRecord?: ProfileRecordLike | null): UserProfile {
  if (!user && !profileRecord) {
    return {
      email: 'admin@polresta.id',
      name: 'Admin Command Center SPKT',
      role: 'admin',
    };
  }

  const email = (user?.email || profileRecord?.email || 'admin@polresta.id').toLowerCase();

  // 1. Prioritaskan data dari tabel database public.profiles
  if (profileRecord) {
    const role: UserRole = profileRecord.role === 'polsek' ? 'polsek' : 'admin';
    return {
      id: profileRecord.id || user?.id,
      email: profileRecord.email || email,
      name: profileRecord.full_name || 'Petugas SPKT',
      role,
      polsekId: profileRecord.polsek_id ?? undefined,
      polsekName: profileRecord.polsek_name ?? undefined,
    };
  }

  // 2. Cek user_metadata dari auth.users
  const meta = user?.user_metadata || {};
  const metaRole = typeof meta.role === 'string' ? meta.role : undefined;
  const metaFullName = typeof meta.full_name === 'string' ? meta.full_name : undefined;
  const metaName = typeof meta.name === 'string' ? meta.name : undefined;
  const metaPolsekId = typeof meta.polsek_id === 'string' ? meta.polsek_id : undefined;
  const metaPolsekName = typeof meta.polsek_name === 'string' ? meta.polsek_name : undefined;

  if (metaRole === 'polsek' || metaRole === 'admin') {
    return {
      id: user?.id,
      email,
      name: metaFullName || metaName || (metaRole === 'admin' ? 'Admin Command Center SPKT' : 'Operator Polsek'),
      role: metaRole as UserRole,
      polsekId: metaPolsekId,
      polsekName: metaPolsekName,
    };
  }

  // 3. Fallback deteksi cerdas berdasarkan email
  if (email.startsWith('polsek.') || email.startsWith('kskp.')) {
    const slug = email.split('@')[0].replace(/^(polsek|kskp)\./, '');
    const matched = POLSEK_ACCOUNTS.find(
      (p) =>
        p.email.toLowerCase() === email ||
        p.polsekId?.toLowerCase().includes(slug) ||
        p.email.toLowerCase().includes(slug) ||
        p.polsekName?.toLowerCase().includes(slug)
    );

    return {
      id: user?.id,
      email,
      name: matched ? matched.fullName : `Operator Polsek (${slug.toUpperCase()})`,
      role: 'polsek',
      polsekId: matched?.polsekId || undefined,
      polsekName: matched?.polsekName || undefined,
    };
  }

  // Default: Admin Polresta
  return {
    id: user?.id,
    email,
    name: metaFullName || metaName || 'Admin Command Center SPKT',
    role: 'admin',
  };
}

/**
 * Ambil access token dari header Authorization Bearer atau cookie sb-access-token
 */
export function extractRequestToken(req: Request): string | null {
  const authHeader = req.headers.get('authorization');
  if (authHeader && authHeader.toLowerCase().startsWith('bearer ')) {
    const bearer = authHeader.slice(7).trim();
    if (bearer) return bearer;
  }

  const cookieHeader = req.headers.get('cookie') || '';
  if (cookieHeader.includes('sb-access-token=')) {
    const match = cookieHeader.match(/(?:^|;\s*)sb-access-token=([^;]+)/);
    if (match && match[1]) return decodeURIComponent(match[1]).trim();
  }

  return null;
}

type CachedAuthEntry = {
  user: AuthUserLike;
  role: UserRole;
  expiresAt: number;
};

const AUTH_CACHE_TTL_MS = 60_000;
const globalForAuthCache = globalThis as unknown as {
  __bemsTokenAuthCache?: Map<string, CachedAuthEntry>;
  __bemsPendingTokenChecks?: Map<string, Promise<{ authenticated: boolean; status: number; user?: AuthUserLike; role?: UserRole; message?: string }>>;
};

const tokenAuthCache =
  globalForAuthCache.__bemsTokenAuthCache || new Map<string, CachedAuthEntry>();
const pendingTokenChecks =
  globalForAuthCache.__bemsPendingTokenChecks ||
  new Map<string, Promise<{ authenticated: boolean; status: number; user?: AuthUserLike; role?: UserRole; message?: string }>>();

if (!globalForAuthCache.__bemsTokenAuthCache) {
  globalForAuthCache.__bemsTokenAuthCache = tokenAuthCache;
}
if (!globalForAuthCache.__bemsPendingTokenChecks) {
  globalForAuthCache.__bemsPendingTokenChecks = pendingTokenChecks;
}

function getJwtExpMs(token: string): number {
  try {
    const parts = token.split('.');
    if (parts.length !== 3) return Date.now() + AUTH_CACHE_TTL_MS;
    const base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
    const padded = base64.padEnd(base64.length + ((4 - (base64.length % 4)) % 4), '=');
    const payload = JSON.parse(Buffer.from(padded, 'base64').toString('utf8')) as { exp?: number };
    if (typeof payload.exp === 'number') {
      return Math.min(payload.exp * 1000, Date.now() + AUTH_CACHE_TTL_MS);
    }
  } catch {}
  return Date.now() + AUTH_CACHE_TTL_MS;
}

/**
 * Simpan sesi terverifikasi ke cache memori server agar endpoint dashboard (/api/v1/devices, /api/v1/polsek)
 * langsung merespons dalam < 1ms setelah login tanpa mengulang autentikasi Supabase.
 */
export function primeVerifiedTokenCache(
  token: string,
  user: AuthUserLike,
  role: UserRole,
  expiresInSeconds?: number
): void {
  if (!token) return;
  if (tokenAuthCache.size > 500) {
    tokenAuthCache.clear();
  }
  const ttlMs = typeof expiresInSeconds === 'number'
    ? Math.min(expiresInSeconds * 1000, AUTH_CACHE_TTL_MS)
    : AUTH_CACHE_TTL_MS;
  tokenAuthCache.set(token, {
    user,
    role,
    expiresAt: Math.min(getJwtExpMs(token), Date.now() + ttlMs),
  });
}

/**
 * Validasi sesi operator terautentikasi langsung terhadap Supabase Auth database.
 * Menggunakan cache TTL 60 detik & deduplikasi in-flight untuk mempercepat dashboard & polling.
 */
export async function verifyAuthenticatedRequest(req: Request): Promise<{
  authenticated: boolean;
  status: number;
  user?: AuthUserLike;
  role?: UserRole;
  message?: string;
}> {
  const token = extractRequestToken(req);
  if (!token) {
    return {
      authenticated: false,
      status: 401,
      message: 'Akses ditolak: Silakan login terlebih dahulu.',
    };
  }

  if (!isSupabaseConfigured || !supabaseAdmin) {
    return {
      authenticated: false,
      status: 503,
      message: 'Layanan autentikasi database belum terkonfigurasi.',
    };
  }

  const cached = tokenAuthCache.get(token);
  if (cached && cached.expiresAt > Date.now()) {
    return {
      authenticated: true,
      status: 200,
      user: cached.user,
      role: cached.role,
    };
  }

  const inFlight = pendingTokenChecks.get(token);
  if (inFlight) {
    return inFlight;
  }

  const verifyPromise = (async () => {
    try {
      const {
        data: { user },
        error,
      } = await supabaseAdmin!.auth.getUser(token);

      if (error || !user) {
        tokenAuthCache.delete(token);
        return {
          authenticated: false,
          status: 401,
          message: 'Sesi login tidak valid atau telah berakhir. Silakan login ulang.',
        };
      }

      const metaRole = user.user_metadata?.role;
      let profileRecord = null;
      if (metaRole !== 'admin' && metaRole !== 'polsek') {
        try {
          const { data: prof } = await supabaseAdmin!
            .from('profiles')
            .select('role')
            .eq('id', user.id)
            .maybeSingle();
          profileRecord = prof;
        } catch {
          // Abaikan jika tabel profiles belum ada
        }
      }

      const resolved = resolveUserProfile(user, profileRecord);
      primeVerifiedTokenCache(token, user, resolved.role);
      return {
        authenticated: true,
        status: 200,
        user,
        role: resolved.role,
      };
    } catch {
      return {
        authenticated: false,
        status: 401,
        message: 'Gagal memverifikasi sesi login.',
      };
    } finally {
      pendingTokenChecks.delete(token);
    }
  })();

  pendingTokenChecks.set(token, verifyPromise);
  return verifyPromise;
}

/**
 * Validasi otorisasi admin di level API Route Server.
 * Memastikan request terautentikasi dan hanya boleh dijalankan oleh role 'admin'.
 */
export async function verifyAdminRequest(req: Request): Promise<{
  allowed: boolean;
  status: number;
  message?: string;
}> {
  const auth = await verifyAuthenticatedRequest(req);
  if (!auth.authenticated) {
    return {
      allowed: false,
      status: auth.status,
      message: auth.message,
    };
  }

  if (auth.role !== 'admin') {
    return {
      allowed: false,
      status: 403,
      message: 'Akses Ditolak: Akun Polsek tidak memiliki otoritas untuk menghapus data. Hubungi Admin SPKT.',
    };
  }

  return { allowed: true, status: 200 };
}

/**
 * Validasi ketat perangkat IoT (ESP32) atau operator web terautentikasi.
 * - Perangkat ESP32 wajib menyertakan X-Device-Token yang cocok dengan kolom auth_token di tabel devices Supabase.
 * - Device UID yang tidak terdaftar di database akan ditolak (403).
 */
export async function verifyIoTDeviceRequest(
  req: Request,
  deviceUid: string
): Promise<{ allowed: boolean; status: number; message?: string }> {
  const cleanUid = (deviceUid || '').trim();
  if (!cleanUid) {
    return {
      allowed: false,
      status: 400,
      message: 'Parameter device_uid wajib diisi.',
    };
  }

  // 1. Jika dipanggil oleh operator web yang sudah login (Tes Tombol / Simulator / USB Web Serial)
  const operatorAuth = await verifyAuthenticatedRequest(req);
  if (operatorAuth.authenticated) {
    if (isSupabaseConfigured && supabaseAdmin) {
      const { data: dev } = await supabaseAdmin
        .from('devices')
        .select('id')
        .ilike('device_uid', cleanUid)
        .maybeSingle();

      if (!dev) {
        return {
          allowed: false,
          status: 404,
          message: `Perangkat dengan UID '${cleanUid}' tidak terdaftar di database.`,
        };
      }
    }
    return { allowed: true, status: 200 };
  }

  // 2. Jika dipanggil langsung oleh hardware ESP32: WAJIB ada token perangkat yang cocok dengan database
  const deviceToken = (
    req.headers.get('x-device-token') ||
    req.headers.get('authorization')?.replace(/^Bearer\s+/i, '') ||
    ''
  ).trim();

  if (!deviceToken) {
    return {
      allowed: false,
      status: 401,
      message: 'Autentikasi perangkat gagal: Header X-Device-Token wajib disertakan.',
    };
  }

  if (isSupabaseConfigured && supabaseAdmin) {
    const { data: device, error } = await supabaseAdmin
      .from('devices')
      .select('id, device_uid, auth_token')
      .ilike('device_uid', cleanUid)
      .maybeSingle();

    if (error || !device) {
      return {
        allowed: false,
        status: 403,
        message: `Akses ditolak: Perangkat '${cleanUid}' tidak terdaftar di database BEMS.`,
      };
    }

    if (!device.auth_token || deviceToken !== device.auth_token) {
      return {
        allowed: false,
        status: 401,
        message: 'Autentikasi gagal: Token perangkat tidak cocok dengan database.',
      };
    }

    return { allowed: true, status: 200 };
  }

  // Fallback jika Supabase tidak dikonfigurasi (mode lokal offline murni)
  const fallbackSecret = process.env.DEVICE_AUTH_SECRET || 'b3m5-p0lr35t4-53cr3t-t0k3n';
  const localDev = deviceStore
    .getDevices()
    .find((d) => d.deviceUid.toLowerCase() === cleanUid.toLowerCase());

  if (!localDev) {
    return {
      allowed: false,
      status: 403,
      message: `Akses ditolak: Perangkat '${cleanUid}' tidak terdaftar.`,
    };
  }

  if (deviceToken !== fallbackSecret) {
    return {
      allowed: false,
      status: 401,
      message: 'Autentikasi gagal: Token perangkat tidak valid.',
    };
  }

  return { allowed: true, status: 200 };
}
