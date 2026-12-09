import 'dart:async';
import 'dart:math' as math;
import 'package:flutter/material.dart';

import '../core/constants/seed_data.dart';
import '../core/theme/bems_theme.dart';
import '../models/bems_models.dart';
import '../services/bems_api_service.dart';
import 'dashboard_screen.dart';

class LoginScreen extends StatefulWidget {
  const LoginScreen({super.key});

  @override
  State<LoginScreen> createState() => _LoginScreenState();
}

class _LoginScreenState extends State<LoginScreen>
    with TickerProviderStateMixin {
  final TextEditingController _emailCtrl = TextEditingController();
  final TextEditingController _passwordCtrl = TextEditingController();

  bool _showPassword = false;
  String? _errorMessage;
  bool _isLoading = false;

  // Authorization Transition State
  bool _isAuthorized = false;
  int _authProgress = 0;
  bool _isTransitioningOut = false;

  late final AnimationController _shakeCtrl;
  late final AnimationController _glowCtrl;
  late final AnimationController _pingCtrl;
  Timer? _progressTimer;

  @override
  void initState() {
    super.initState();
    _shakeCtrl = AnimationController(
      vsync: this,
      duration: const Duration(milliseconds: 450),
    );
    _glowCtrl = AnimationController(
      vsync: this,
      duration: const Duration(milliseconds: 4000),
    )..repeat(reverse: true);
    _pingCtrl = AnimationController(
      vsync: this,
      duration: const Duration(milliseconds: 2000),
    )..repeat();
  }

  @override
  void dispose() {
    _progressTimer?.cancel();
    _emailCtrl.dispose();
    _passwordCtrl.dispose();
    _shakeCtrl.dispose();
    _glowCtrl.dispose();
    _pingCtrl.dispose();
    super.dispose();
  }

  void _triggerShake() {
    _shakeCtrl.forward(from: 0.0);
  }

  Future<void> _handleSubmit() async {
    FocusScope.of(context).unfocus();
    setState(() {
      _errorMessage = null;
      _isLoading = true;
    });

    final result = await BemsApiService.instance.login(
      _emailCtrl.text,
      _passwordCtrl.text,
    );

    if (!mounted) return;

    if (!result.success) {
      setState(() {
        _errorMessage = result.errorMessage ??
            'Email atau kata sandi salah. Silakan periksa kembali kredensial Anda.';
        _isLoading = false;
      });
      _triggerShake();
      return;
    }

    setState(() {
      _isAuthorized = true;
      _isLoading = false;
      _authProgress = 0;
    });

    final startMs = DateTime.now().millisecondsSinceEpoch;
    const int authDurationMs = 850;

    _progressTimer = Timer.periodic(const Duration(milliseconds: 25), (timer) {
      if (!mounted) {
        timer.cancel();
        return;
      }
      final elapsed = DateTime.now().millisecondsSinceEpoch - startMs;
      final current = ((elapsed / authDurationMs) * 100).round().clamp(0, 100);
      setState(() => _authProgress = current);

      if (current >= 100) {
        timer.cancel();
        Future.delayed(const Duration(milliseconds: 150), () {
          if (!mounted) return;
          setState(() => _isTransitioningOut = true);
          Future.delayed(const Duration(milliseconds: 350), () {
            if (!mounted) return;
            Navigator.of(context).pushReplacement(
              PageRouteBuilder(
                transitionDuration: const Duration(milliseconds: 350),
                pageBuilder: (_, __, ___) => const DashboardScreen(),
                transitionsBuilder: (_, animation, __, child) =>
                    FadeTransition(opacity: animation, child: child),
              ),
            );
          });
        });
      }
    });
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: BemsColors.police950,
      body: AnimatedOpacity(
        opacity: _isTransitioningOut ? 0.0 : 1.0,
        duration: const Duration(milliseconds: 350),
        child: Stack(
          children: [
            // Background Dot Grid
            Positioned.fill(child: CustomPaint(painter: _LoginDotPainter())),

            // Breathing Radial Glows
            AnimatedBuilder(
              animation: _glowCtrl,
              builder: (_, __) {
                final op = 0.25 + 0.3 * _glowCtrl.value;
                return Stack(
                  children: [
                    Positioned(
                      top: MediaQuery.of(context).size.height * 0.2,
                      left: -110,
                      child: Container(
                        width: 280,
                        height: 280,
                        decoration: BoxDecoration(
                          shape: BoxShape.circle,
                          gradient: RadialGradient(
                            colors: [
                              BemsColors.amber500.withValues(alpha: 0.16 * op),
                              Colors.transparent,
                            ],
                          ),
                        ),
                      ),
                    ),
                    Positioned(
                      bottom: MediaQuery.of(context).size.height * 0.15,
                      right: -110,
                      child: Container(
                        width: 280,
                        height: 280,
                        decoration: BoxDecoration(
                          shape: BoxShape.circle,
                          gradient: RadialGradient(
                            colors: [
                              Colors.blue.shade600.withValues(alpha: 0.22 * op),
                              Colors.transparent,
                            ],
                          ),
                        ),
                      ),
                    ),
                  ],
                );
              },
            ),

            // Main Scrollable Card
            SafeArea(
              child: Center(
                child: SingleChildScrollView(
                  padding: const EdgeInsets.all(16),
                  child: ConstrainedBox(
                    constraints: const BoxConstraints(maxWidth: 440),
                    child: Column(
                      mainAxisAlignment: MainAxisAlignment.center,
                      children: [
                        AnimatedBuilder(
                          animation: _shakeCtrl,
                          builder: (_, child) {
                            final dx =
                                math.sin(_shakeCtrl.value * math.pi * 6) *
                                    8.0 *
                                    (1.0 - _shakeCtrl.value);
                            return Transform.translate(
                              offset: Offset(dx, 0),
                              child: child,
                            );
                          },
                          child: Container(
                            padding: const EdgeInsets.symmetric(
                                horizontal: 24, vertical: 28),
                            decoration: BoxDecoration(
                              color:
                                  BemsColors.police900.withValues(alpha: 0.95),
                              borderRadius: BorderRadius.circular(24),
                              border: Border.all(
                                color: _isAuthorized
                                    ? BemsColors.emerald500
                                        .withValues(alpha: 0.45)
                                    : Colors.white.withValues(alpha: 0.12),
                              ),
                              boxShadow: [
                                BoxShadow(
                                  color: Colors.black.withValues(alpha: 0.7),
                                  blurRadius: 32,
                                  offset: const Offset(0, 16),
                                ),
                              ],
                            ),
                            child: _isAuthorized
                                ? _buildAuthorizedCard()
                                : _buildLoginForm(),
                          ),
                        ),
                        const SizedBox(height: 20),
                        const Text(
                          '© 2026 BEMS Polresta Bandar Lampung. All rights reserved.',
                          textAlign: TextAlign.center,
                          style: TextStyle(
                            fontSize: 11,
                            fontFamily: 'monospace',
                            color: BemsColors.slate600,
                          ),
                        ),
                      ],
                    ),
                  ),
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }

  Widget _buildAuthorizedCard() {
    return Column(
      mainAxisSize: MainAxisSize.min,
      children: [
        const SizedBox(height: 8),
        SizedBox(
          width: 96,
          height: 96,
          child: Stack(
            alignment: Alignment.center,
            children: [
              AnimatedBuilder(
                animation: _pingCtrl,
                builder: (_, __) {
                  return Transform.scale(
                    scale: 0.8 + 0.5 * _pingCtrl.value,
                    child: Opacity(
                      opacity: (1.0 - _pingCtrl.value).clamp(0.0, 1.0),
                      child: Container(
                        width: 92,
                        height: 92,
                        decoration: BoxDecoration(
                          shape: BoxShape.circle,
                          border: Border.all(
                            color: BemsColors.emerald400.withValues(alpha: 0.5),
                            width: 2,
                          ),
                        ),
                      ),
                    ),
                  );
                },
              ),
              Container(
                width: 80,
                height: 80,
                decoration: BoxDecoration(
                  borderRadius: BorderRadius.circular(20),
                  gradient: LinearGradient(
                    begin: Alignment.topLeft,
                    end: Alignment.bottomRight,
                    colors: [
                      BemsColors.emerald500.withValues(alpha: 0.28),
                      Colors.teal.shade900.withValues(alpha: 0.45),
                    ],
                  ),
                  border: Border.all(
                    color: BemsColors.emerald400.withValues(alpha: 0.6),
                  ),
                ),
                child: const Icon(
                  Icons.verified_user_outlined,
                  size: 40,
                  color: BemsColors.emerald400,
                ),
              ),
            ],
          ),
        ),
        const SizedBox(height: 20),
        Container(
          padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 5),
          decoration: BoxDecoration(
            color: BemsColors.emerald500.withValues(alpha: 0.15),
            borderRadius: BorderRadius.circular(999),
            border:
                Border.all(color: BemsColors.emerald400.withValues(alpha: 0.4)),
          ),
          child: const Row(
            mainAxisSize: MainAxisSize.min,
            children: [
              Icon(Icons.check_circle_outline,
                  size: 14, color: BemsColors.emerald400),
              SizedBox(width: 6),
              Text(
                'AKSES DITERIMA • LEVEL 1 SPKT',
                style: TextStyle(
                  fontSize: 11,
                  fontFamily: 'monospace',
                  fontWeight: FontWeight.w800,
                  color: BemsColors.emerald300,
                  letterSpacing: 0.8,
                ),
              ),
            ],
          ),
        ),
        const SizedBox(height: 10),
        const Text(
          'OTORISASI KOMANDO',
          style: TextStyle(
            fontSize: 22,
            fontWeight: FontWeight.w900,
            color: Colors.white,
            letterSpacing: -0.3,
          ),
        ),
        const SizedBox(height: 4),
        Text(
          _emailCtrl.text.trim().isNotEmpty
              ? _emailCtrl.text.trim()
              : 'Operator SPKT Polresta',
          maxLines: 1,
          overflow: TextOverflow.ellipsis,
          style: TextStyle(
            fontSize: 12,
            fontFamily: 'monospace',
            color: Colors.blue.shade200.withValues(alpha: 0.85),
          ),
        ),
        const SizedBox(height: 22),

        // Progress Card
        Container(
          width: double.infinity,
          padding: const EdgeInsets.all(16),
          decoration: BoxDecoration(
            color: BemsColors.police950.withValues(alpha: 0.9),
            borderRadius: BorderRadius.circular(16),
            border: Border.all(color: Colors.white.withValues(alpha: 0.1)),
          ),
          child: Column(
            children: [
              Row(
                mainAxisAlignment: MainAxisAlignment.spaceBetween,
                children: [
                  const Row(
                    children: [
                      SizedBox(
                        width: 14,
                        height: 14,
                        child: CircularProgressIndicator(
                          strokeWidth: 2,
                          color: BemsColors.emerald400,
                        ),
                      ),
                      SizedBox(width: 8),
                      Text(
                        'Membuka Ruang Komando BEMS...',
                        style: TextStyle(
                          fontSize: 11,
                          fontFamily: 'monospace',
                          fontWeight: FontWeight.w600,
                          color: BemsColors.emerald400,
                        ),
                      ),
                    ],
                  ),
                  Text(
                    '$_authProgress%',
                    style: const TextStyle(
                      fontSize: 12,
                      fontFamily: 'monospace',
                      fontWeight: FontWeight.w800,
                      color: Colors.white,
                    ),
                  ),
                ],
              ),
              const SizedBox(height: 10),
              Container(
                height: 10,
                padding: const EdgeInsets.all(2),
                decoration: BoxDecoration(
                  color: BemsColors.slate900,
                  borderRadius: BorderRadius.circular(999),
                  border:
                      Border.all(color: Colors.white.withValues(alpha: 0.1)),
                ),
                child: FractionallySizedBox(
                  alignment: Alignment.centerLeft,
                  widthFactor: (_authProgress / 100).clamp(0.0, 1.0),
                  child: Container(
                    decoration: BoxDecoration(
                      borderRadius: BorderRadius.circular(999),
                      gradient: const LinearGradient(
                        colors: [
                          BemsColors.emerald500,
                          Colors.tealAccent,
                          BemsColors.amber400,
                        ],
                      ),
                    ),
                  ),
                ),
              ),
              const SizedBox(height: 12),
              const Text(
                'Protokol Keamanan Aktif • Terenkripsi TLS 256-Bit',
                textAlign: TextAlign.center,
                style: TextStyle(
                  fontSize: 10,
                  fontFamily: 'monospace',
                  color: BemsColors.slate400,
                ),
              ),
            ],
          ),
        ),
        const SizedBox(height: 8),
      ],
    );
  }

  Widget _buildLoginForm() {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        // Logo & Header
        Center(
          child: Container(
            width: 128,
            height: 80,
            margin: const EdgeInsets.only(bottom: 12),
            decoration: BoxDecoration(
              boxShadow: [
                BoxShadow(
                  color: BemsColors.amber400.withValues(alpha: 0.18),
                  blurRadius: 24,
                ),
              ],
            ),
            child: Image.asset(
              'assets/images/logo.png',
              fit: BoxFit.contain,
            ),
          ),
        ),
        Wrap(
          alignment: WrapAlignment.center,
          crossAxisAlignment: WrapCrossAlignment.center,
          spacing: 8,
          runSpacing: 4,
          children: [
            Container(
              padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 3),
              decoration: BoxDecoration(
                color: BemsColors.amber500.withValues(alpha: 0.2),
                borderRadius: BorderRadius.circular(999),
                border:
                    Border.all(color: BemsColors.amber400.withValues(alpha: 0.3)),
              ),
              child: const Text(
                'BEMS COMMAND CENTER',
                style: TextStyle(
                  fontSize: 10,
                  fontFamily: 'monospace',
                  fontWeight: FontWeight.w800,
                  letterSpacing: 1.0,
                  color: BemsColors.amber400,
                ),
              ),
            ),
            const Row(
              mainAxisSize: MainAxisSize.min,
              children: [
                Icon(Icons.podcasts, size: 12, color: BemsColors.amber400),
                SizedBox(width: 4),
                Text(
                  'SIAGA 24/7',
                  style: TextStyle(
                    fontSize: 10,
                    fontFamily: 'monospace',
                    color: BemsColors.amber300,
                  ),
                ),
              ],
            ),
          ],
        ),
        const SizedBox(height: 8),
        const Text(
          'POLRESTA BANDAR LAMPUNG',
          textAlign: TextAlign.center,
          style: TextStyle(
            fontSize: 20,
            fontWeight: FontWeight.w900,
            color: Colors.white,
            letterSpacing: -0.3,
          ),
        ),
        const SizedBox(height: 4),
        Text(
          'Sistem Pemantauan Darurat Bank & Ruang Komando SPKT',
          textAlign: TextAlign.center,
          style: TextStyle(
            fontSize: 12,
            color: Colors.blue.shade200.withValues(alpha: 0.8),
            fontWeight: FontWeight.w500,
          ),
        ),
        const SizedBox(height: 24),

        // Error Alert Box
        if (_errorMessage != null) ...[
          Container(
            padding: const EdgeInsets.all(12),
            margin: const EdgeInsets.only(bottom: 16),
            decoration: BoxDecoration(
              color: const Color(0xFF4C0519).withValues(alpha: 0.6),
              borderRadius: BorderRadius.circular(14),
              border: Border.all(
                  color: const Color(0xFFE11D48).withValues(alpha: 0.5)),
            ),
            child: Row(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                const Icon(Icons.error_outline,
                    size: 16, color: Color(0xFFFB7185)),
                const SizedBox(width: 10),
                Expanded(
                  child: Text(
                    _errorMessage!,
                    style: const TextStyle(
                      fontSize: 12,
                      color: Color(0xFFFECDD3),
                      fontWeight: FontWeight.w500,
                    ),
                  ),
                ),
              ],
            ),
          ),
        ],

        // Email Field
        const Text(
          'EMAIL OPERATOR',
          style: TextStyle(
            fontSize: 11,
            fontWeight: FontWeight.w700,
            color: BemsColors.slate300,
            letterSpacing: 0.8,
          ),
        ),
        const SizedBox(height: 6),
        TextField(
          controller: _emailCtrl,
          keyboardType: TextInputType.emailAddress,
          style: const TextStyle(fontSize: 14, color: Colors.white),
          decoration: InputDecoration(
            hintText: 'operator@polresta-balam.go.id',
            hintStyle: const TextStyle(color: BemsColors.slate500, fontSize: 13),
            prefixIcon: const Icon(Icons.mail_outline,
                size: 18, color: BemsColors.slate400),
            filled: true,
            fillColor: BemsColors.police950.withValues(alpha: 0.8),
            contentPadding:
                const EdgeInsets.symmetric(horizontal: 14, vertical: 14),
            enabledBorder: OutlineInputBorder(
              borderRadius: BorderRadius.circular(12),
              borderSide:
                  BorderSide(color: Colors.white.withValues(alpha: 0.15)),
            ),
            focusedBorder: OutlineInputBorder(
              borderRadius: BorderRadius.circular(12),
              borderSide: const BorderSide(color: BemsColors.amber400, width: 2),
            ),
          ),
        ),
        const SizedBox(height: 16),

        // Password Field
        const Text(
          'KATA SANDI',
          style: TextStyle(
            fontSize: 11,
            fontWeight: FontWeight.w700,
            color: BemsColors.slate300,
            letterSpacing: 0.8,
          ),
        ),
        const SizedBox(height: 6),
        TextField(
          controller: _passwordCtrl,
          obscureText: !_showPassword,
          style: const TextStyle(fontSize: 14, color: Colors.white),
          onSubmitted: (_) => _handleSubmit(),
          decoration: InputDecoration(
            hintText: '••••••••••••',
            hintStyle: const TextStyle(color: BemsColors.slate500, fontSize: 13),
            prefixIcon: const Icon(Icons.lock_outline,
                size: 18, color: BemsColors.slate400),
            suffixIcon: IconButton(
              onPressed: () => setState(() => _showPassword = !_showPassword),
              icon: Icon(
                _showPassword ? Icons.visibility_off : Icons.visibility,
                size: 18,
                color: BemsColors.slate400,
              ),
            ),
            filled: true,
            fillColor: BemsColors.police950.withValues(alpha: 0.8),
            contentPadding:
                const EdgeInsets.symmetric(horizontal: 14, vertical: 14),
            enabledBorder: OutlineInputBorder(
              borderRadius: BorderRadius.circular(12),
              borderSide:
                  BorderSide(color: Colors.white.withValues(alpha: 0.15)),
            ),
            focusedBorder: OutlineInputBorder(
              borderRadius: BorderRadius.circular(12),
              borderSide: const BorderSide(color: BemsColors.amber400, width: 2),
            ),
          ),
        ),
        const SizedBox(height: 16),

        // Quick Seed Account Picker (RBAC)
        Row(
          mainAxisAlignment: MainAxisAlignment.spaceBetween,
          children: const [
            Expanded(
              child: Row(
                children: [
                  Icon(Icons.shield_outlined,
                      size: 14, color: BemsColors.amber400),
                  SizedBox(width: 6),
                  Expanded(
                    child: Text(
                      'PILIH AKUN CEPAT (UJI COBA RBAC):',
                      overflow: TextOverflow.ellipsis,
                      style: TextStyle(
                        fontSize: 10,
                        fontWeight: FontWeight.w800,
                        color: BemsColors.slate400,
                        letterSpacing: 0.5,
                      ),
                    ),
                  ),
                ],
              ),
            ),
            Text(
              'Default: Polresta123!',
              style: TextStyle(
                fontSize: 10,
                fontFamily: 'monospace',
                color: BemsColors.amber300,
              ),
            ),
          ],
        ),
        const SizedBox(height: 8),
        Wrap(
          spacing: 6,
          runSpacing: 6,
          children: SeedData.allSeedAccounts.map((acc) {
            final isSelected =
                _emailCtrl.text.trim().toLowerCase() == acc.email.toLowerCase();
            final isAdmin = acc.role == UserRole.admin;
            return InkWell(
              onTap: () {
                setState(() {
                  _emailCtrl.text = acc.email;
                  _passwordCtrl.text = 'Polresta123!';
                });
              },
              borderRadius: BorderRadius.circular(8),
              child: Container(
                padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 5),
                decoration: BoxDecoration(
                  color: isSelected
                      ? BemsColors.amber500
                      : isAdmin
                          ? BemsColors.amber500.withValues(alpha: 0.15)
                          : Colors.white.withValues(alpha: 0.1),
                  borderRadius: BorderRadius.circular(8),
                  border: Border.all(
                    color: isSelected
                        ? BemsColors.amber300
                        : isAdmin
                            ? BemsColors.amber400.withValues(alpha: 0.3)
                            : Colors.white.withValues(alpha: 0.1),
                  ),
                ),
                child: Text(
                  isAdmin
                      ? '⭐ Admin SPKT'
                      : acc.name.replaceFirst('Piket ', ''),
                  style: TextStyle(
                    fontSize: 10,
                    fontWeight: isSelected ? FontWeight.w800 : FontWeight.w600,
                    color: isSelected
                        ? BemsColors.slate950
                        : isAdmin
                            ? BemsColors.amber300
                            : Colors.blue.shade200,
                  ),
                ),
              ),
            );
          }).toList(),
        ),
        const SizedBox(height: 18),

        // Submit Button
        SizedBox(
          height: 48,
          child: ElevatedButton(
            onPressed: _isLoading ? null : _handleSubmit,
            style: ElevatedButton.styleFrom(
              backgroundColor: BemsColors.amber500,
              foregroundColor: BemsColors.slate950,
              disabledBackgroundColor:
                  BemsColors.amber500.withValues(alpha: 0.7),
              shape: RoundedRectangleBorder(
                borderRadius: BorderRadius.circular(12),
                side: const BorderSide(color: BemsColors.amber300),
              ),
              elevation: 6,
            ),
            child: _isLoading
                ? const Row(
                    mainAxisAlignment: MainAxisAlignment.center,
                    children: [
                      SizedBox(
                        width: 16,
                        height: 16,
                        child: CircularProgressIndicator(
                          strokeWidth: 2,
                          color: BemsColors.slate950,
                        ),
                      ),
                      SizedBox(width: 8),
                      Text(
                        'Memverifikasi Akses...',
                        style: TextStyle(
                          fontSize: 13,
                          fontWeight: FontWeight.w900,
                        ),
                      ),
                    ],
                  )
                : const Row(
                    mainAxisAlignment: MainAxisAlignment.center,
                    children: [
                      Text(
                        'Masuk ke Ruang Kendali',
                        style: TextStyle(
                          fontSize: 14,
                          fontWeight: FontWeight.w900,
                        ),
                      ),
                      SizedBox(width: 8),
                      Icon(Icons.arrow_forward, size: 18),
                    ],
                  ),
          ),
        ),
        const SizedBox(height: 22),

        // Security Badges Footer
        Container(
          padding: const EdgeInsets.only(top: 16),
          decoration: BoxDecoration(
            border: Border(
              top: BorderSide(color: Colors.white.withValues(alpha: 0.1)),
            ),
          ),
          child: Column(
            children: [
              Row(
                mainAxisAlignment: MainAxisAlignment.center,
                children: [
                  Container(
                    width: 6,
                    height: 6,
                    decoration: const BoxDecoration(
                      color: BemsColors.amber400,
                      shape: BoxShape.circle,
                    ),
                  ),
                  const SizedBox(width: 6),
                  Flexible(
                    child: Text(
                      'Akses Terenkripsi TLS 256-bit • Otentikasi Supabase',
                      textAlign: TextAlign.center,
                      style: TextStyle(
                        fontSize: 11,
                        color: Colors.blue.shade200.withValues(alpha: 0.8),
                      ),
                    ),
                  ),
                ],
              ),
              const SizedBox(height: 4),
              const Text(
                'Khusus Anggota & Operator Terdaftar SPKT Polresta Bandar Lampung',
                textAlign: TextAlign.center,
                style: TextStyle(
                  fontSize: 10,
                  color: BemsColors.slate500,
                ),
              ),
            ],
          ),
        ),
      ],
    );
  }
}

class _LoginDotPainter extends CustomPainter {
  @override
  void paint(Canvas canvas, Size size) {
    final paint = Paint()
      ..color = BemsColors.amber500.withValues(alpha: 0.04)
      ..style = PaintingStyle.fill;
    const double step = 32.0;
    for (double x = 0; x < size.width; x += step) {
      for (double y = 0; y < size.height; y += step) {
        canvas.drawCircle(Offset(x, y), 1.0, paint);
      }
    }
  }

  @override
  bool shouldRepaint(covariant CustomPainter oldDelegate) => false;
}
