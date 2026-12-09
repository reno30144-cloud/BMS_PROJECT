import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:supabase_flutter/supabase_flutter.dart';

import 'core/config/app_config.dart';
import 'core/theme/bems_theme.dart';
import 'screens/system_boot_splash.dart';
import 'services/bems_api_service.dart';

Future<void> main() async {
  WidgetsFlutterBinding.ensureInitialized();

  await SystemChrome.setPreferredOrientations([
    DeviceOrientation.portraitUp,
    DeviceOrientation.landscapeLeft,
    DeviceOrientation.landscapeRight,
  ]);

  if (AppConfig.isSupabaseConfigured) {
    try {
      await Supabase.initialize(
        url: AppConfig.supabaseUrl,
        publishableKey: AppConfig.supabaseAnonKey,
      );
    } catch (e) {
      debugPrint('Supabase initialization notice: $e');
    }
  }

  await BemsApiService.instance.init();

  runApp(const BemsApp());
}

class BemsApp extends StatelessWidget {
  const BemsApp({super.key});

  @override
  Widget build(BuildContext context) {
    return MaterialApp(
      title: 'BEMS Polresta Bandar Lampung',
      debugShowCheckedModeBanner: false,
      theme: buildBemsTheme(),
      home: const SystemBootSplashScreen(),
    );
  }
}
