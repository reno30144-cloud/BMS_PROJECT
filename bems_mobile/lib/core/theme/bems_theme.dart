import 'package:flutter/material.dart';

class BemsColors {
  BemsColors._();

  static const Color police950 = Color(0xFF0B1F33);
  static const Color police900 = Color(0xFF102A43);
  static const Color police850 = Color(0xFF163456);
  static const Color police800 = Color(0xFF1C416B);
  static const Color police700 = Color(0xFF244F81);
  static const Color police600 = Color(0xFF336699);
  static const Color police100 = Color(0xFFE2E8F0);
  static const Color police50 = Color(0xFFF0F4F8);

  static const Color bootBg = Color(0xFF071320);
  static const Color sidebarBorder = Color(0xFF0D2338);
  static const Color background = Color(0xFFEEF2F6);

  static const Color amber300 = Color(0xFFFCD34D);
  static const Color amber400 = Color(0xFFFBBF24);
  static const Color amber500 = Color(0xFFF59E0B);
  static const Color amber600 = Color(0xFFD97706);
  static const Color amber800 = Color(0xFF92400E);
  static const Color amber50 = Color(0xFFFFFBEB);

  static const Color emerald300 = Color(0xFF6EE7B7);
  static const Color emerald400 = Color(0xFF34D399);
  static const Color emerald500 = Color(0xFF10B981);
  static const Color emerald600 = Color(0xFF059669);
  static const Color emerald700 = Color(0xFF047857);
  static const Color emerald800 = Color(0xFF065F46);
  static const Color emerald950 = Color(0xFF022C22);
  static const Color emerald50 = Color(0xFFECFDF5);

  static const Color red400 = Color(0xFFF87171);
  static const Color red500 = Color(0xFFEF4444);
  static const Color red600 = Color(0xFFDC2626);
  static const Color red700 = Color(0xFFB91C1C);
  static const Color red800 = Color(0xFF991B1B);
  static const Color red950 = Color(0xFF450A0A);
  static const Color red50 = Color(0xFFFEF2F2);
  static const Color red100 = Color(0xFFFEE2E2);

  static const Color sky300 = Color(0xFF7DD3FC);
  static const Color sky400 = Color(0xFF38BDF8);
  static const Color sky800 = Color(0xFF075985);
  static const Color sky50 = Color(0xFFF0F9FF);

  static const Color slate50 = Color(0xFFF8FAFC);
  static const Color slate100 = Color(0xFFF1F5F9);
  static const Color slate200 = Color(0xFFE2E8F0);
  static const Color slate300 = Color(0xFFCBD5E1);
  static const Color slate400 = Color(0xFF94A3B8);
  static const Color slate500 = Color(0xFF64748B);
  static const Color slate600 = Color(0xFF475569);
  static const Color slate700 = Color(0xFF334155);
  static const Color slate800 = Color(0xFF1E293B);
  static const Color slate900 = Color(0xFF0F172A);
  static const Color slate950 = Color(0xFF020617);
}

ThemeData buildBemsTheme() {
  return ThemeData(
    useMaterial3: true,
    scaffoldBackgroundColor: BemsColors.background,
    colorScheme: ColorScheme.fromSeed(
      seedColor: BemsColors.police900,
      primary: BemsColors.police900,
      secondary: BemsColors.amber500,
      error: BemsColors.red600,
      surface: Colors.white,
    ),
    appBarTheme: const AppBarTheme(
      backgroundColor: Colors.white,
      foregroundColor: BemsColors.slate900,
      elevation: 0,
      scrolledUnderElevation: 0,
    ),
    fontFamily: 'Roboto',
    dialogTheme: DialogThemeData(
      backgroundColor: Colors.white,
      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(24)),
    ),
  );
}
