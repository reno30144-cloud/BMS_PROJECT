class AppConfig {
  AppConfig._();

  static const String supabaseUrl = String.fromEnvironment(
    'SUPABASE_URL',
    defaultValue: 'https://ilzxhtuuvofrwsnzvfhp.supabase.co',
  );

  static const String supabaseAnonKey = String.fromEnvironment(
    'SUPABASE_ANON_KEY',
    defaultValue: 'sb_publishable_-BSpdi20b-1qFcLgIb-EAg_wFFTeaqU',
  );

  /// Opsional: URL server Next.js jika ingin memanggil `/api/v1/*` secara langsung
  /// Contoh untuk emulator Android: http://10.0.2.2:3000
  /// Jika kosong, aplikasi terhubung langsung ke Supabase Realtime + REST + Fallback lokal.
  static const String defaultApiBaseUrl = String.fromEnvironment(
    'BEMS_API_URL',
    defaultValue: '',
  );

  static const String deviceAuthSecret = 'b3m5-p0lr35t4-53cr3t-t0k3n';

  static bool get isSupabaseConfigured =>
      supabaseUrl.isNotEmpty && supabaseAnonKey.isNotEmpty;
}
