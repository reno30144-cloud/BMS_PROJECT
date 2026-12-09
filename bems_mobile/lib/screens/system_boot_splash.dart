import 'dart:async';
import 'dart:math' as math;
import 'package:flutter/material.dart';

import '../core/theme/bems_theme.dart';
import '../services/bems_api_service.dart';
import 'dashboard_screen.dart';
import 'login_screen.dart';

class _BootStep {
  final String title;
  final String detail;
  const _BootStep(this.title, this.detail);
}

const List<_BootStep> _bootSteps = [
  _BootStep(
    'Inisialisasi Kernel BEMS v2.4',
    'Memuat modul arsitektur & telemetri command center',
  ),
  _BootStep(
    'Enkripsi & Saluran TLS 256-Bit',
    'Mengamankan komunikasi database & Web Socket',
  ),
  _BootStep(
    'Sinkronisasi Sensor IoT ESP32-C3',
    'Verifikasi status panic button bank mitra aktif',
  ),
  _BootStep(
    'Pusat Komando SPKT Siaga',
    'Sistem siap beroperasi 24/7',
  ),
];

class SystemBootSplashScreen extends StatefulWidget {
  const SystemBootSplashScreen({super.key});

  @override
  State<SystemBootSplashScreen> createState() => _SystemBootSplashScreenState();
}

class _SystemBootSplashScreenState extends State<SystemBootSplashScreen>
    with TickerProviderStateMixin {
  late final AnimationController _radarCtrl;
  late final AnimationController _scanlineCtrl;
  late final AnimationController _glowCtrl;

  int _progress = 0;
  int _currentStep = 0;
  bool _isExiting = false;
  bool _navigated = false;
  Timer? _progressTimer;

  @override
  void initState() {
    super.initState();
    _radarCtrl = AnimationController(
      vsync: this,
      duration: const Duration(milliseconds: 3500),
    )..repeat();
    _scanlineCtrl = AnimationController(
      vsync: this,
      duration: const Duration(milliseconds: 2200),
    )..repeat();
    _glowCtrl = AnimationController(
      vsync: this,
      duration: const Duration(milliseconds: 4000),
    )..repeat(reverse: true);

    _startBootSequence();
  }

  void _startBootSequence() {
    final startMs = DateTime.now().millisecondsSinceEpoch;
    const int durationMs = 1350;

    _progressTimer = Timer.periodic(const Duration(milliseconds: 25), (timer) {
      if (!mounted) {
        timer.cancel();
        return;
      }
      final elapsed = DateTime.now().millisecondsSinceEpoch - startMs;
      final raw = ((elapsed / durationMs) * 100).round().clamp(0, 100);

      int step = 3;
      if (raw < 30) {
        step = 0;
      } else if (raw < 65) {
        step = 1;
      } else if (raw < 90) {
        step = 2;
      }

      setState(() {
        _progress = raw;
        _currentStep = step;
      });

      if (raw >= 100) {
        timer.cancel();
        Future.delayed(const Duration(milliseconds: 180), () {
          if (mounted) _completeAndNavigate();
        });
      }
    });
  }

  void _finishFast() {
    _progressTimer?.cancel();
    if (!mounted) return;
    setState(() {
      _progress = 100;
      _currentStep = 3;
    });
    _completeAndNavigate();
  }

  Future<void> _completeAndNavigate() async {
    if (_navigated || !mounted) return;
    _navigated = true;
    setState(() => _isExiting = true);

    final hasSession = await BemsApiService.instance.hasActiveSession();
    await Future.delayed(const Duration(milliseconds: 320));
    if (!mounted) return;

    Navigator.of(context).pushReplacement(
      PageRouteBuilder(
        transitionDuration: const Duration(milliseconds: 400),
        pageBuilder: (_, __, ___) =>
            hasSession ? const DashboardScreen() : const LoginScreen(),
        transitionsBuilder: (_, animation, __, child) => FadeTransition(
          opacity: animation,
          child: child,
        ),
      ),
    );
  }

  @override
  void dispose() {
    _progressTimer?.cancel();
    _radarCtrl.dispose();
    _scanlineCtrl.dispose();
    _glowCtrl.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: BemsColors.bootBg,
      body: GestureDetector(
        behavior: HitTestBehavior.opaque,
        onTap: _finishFast,
        child: AnimatedOpacity(
          opacity: _isExiting ? 0.0 : 1.0,
          duration: const Duration(milliseconds: 300),
          child: Stack(
            alignment: Alignment.center,
            children: [
              // Cyber Dot Grid
              Positioned.fill(
                child: CustomPaint(painter: _DotGridPainter()),
              ),

              // Ambient Glow Spheres
              AnimatedBuilder(
                animation: _glowCtrl,
                builder: (_, __) {
                  final scale = 1.0 + 0.08 * _glowCtrl.value;
                  final opacity = 0.25 + 0.25 * _glowCtrl.value;
                  return Stack(
                    children: [
                      Positioned(
                        top: MediaQuery.of(context).size.height * 0.22,
                        left: -60,
                        child: Transform.scale(
                          scale: scale,
                          child: Container(
                            width: 280,
                            height: 280,
                            decoration: BoxDecoration(
                              shape: BoxShape.circle,
                              gradient: RadialGradient(
                                colors: [
                                  BemsColors.amber500
                                      .withValues(alpha: 0.22 * opacity),
                                  Colors.transparent,
                                ],
                              ),
                            ),
                          ),
                        ),
                      ),
                      Positioned(
                        bottom: MediaQuery.of(context).size.height * 0.22,
                        right: -60,
                        child: Transform.scale(
                          scale: scale,
                          child: Container(
                            width: 280,
                            height: 280,
                            decoration: BoxDecoration(
                              shape: BoxShape.circle,
                              gradient: RadialGradient(
                                colors: [
                                  Colors.blue.shade600
                                      .withValues(alpha: 0.22 * opacity),
                                  Colors.transparent,
                                ],
                              ),
                            ),
                          ),
                        ),
                      ),
                    ],
                  );
                },
              ),

              // Concentric Radar Rings & Rotating Sweep
              SizedBox(
                width: 360,
                height: 360,
                child: Stack(
                  alignment: Alignment.center,
                  children: [
                    Container(
                      width: 350,
                      height: 350,
                      decoration: BoxDecoration(
                        shape: BoxShape.circle,
                        border: Border.all(
                            color: Colors.white.withValues(alpha: 0.05)),
                      ),
                    ),
                    Container(
                      width: 260,
                      height: 260,
                      decoration: BoxDecoration(
                        shape: BoxShape.circle,
                        border: Border.all(
                            color: BemsColors.amber400.withValues(alpha: 0.12)),
                      ),
                    ),
                    RotationTransition(
                      turns: _radarCtrl,
                      child: Container(
                        width: 180,
                        height: 180,
                        decoration: BoxDecoration(
                          shape: BoxShape.circle,
                          border: Border.all(
                              color: Colors.blue.shade400
                                  .withValues(alpha: 0.18)),
                          gradient: SweepGradient(
                            colors: [
                              Colors.transparent,
                              BemsColors.amber400.withValues(alpha: 0.16),
                              Colors.transparent,
                            ],
                            stops: const [0.0, 0.25, 0.5],
                          ),
                        ),
                      ),
                    ),
                  ],
                ),
              ),

              // Center Console
              SafeArea(
                child: Padding(
                  padding: const EdgeInsets.symmetric(horizontal: 24),
                  child: ConstrainedBox(
                    constraints: const BoxConstraints(maxWidth: 420),
                    child: Column(
                      mainAxisAlignment: MainAxisAlignment.center,
                      children: [
                        // Holographic Logo Emblem with Scanline
                        SizedBox(
                          width: 144,
                          height: 112,
                          child: Stack(
                            alignment: Alignment.center,
                            children: [
                              Container(
                                width: 110,
                                height: 110,
                                decoration: BoxDecoration(
                                  shape: BoxShape.circle,
                                  boxShadow: [
                                    BoxShadow(
                                      color: BemsColors.amber400
                                          .withValues(alpha: 0.22),
                                      blurRadius: 36,
                                      spreadRadius: 4,
                                    ),
                                  ],
                                ),
                              ),
                              Image.asset(
                                'assets/images/logo.png',
                                width: 132,
                                height: 100,
                                fit: BoxFit.contain,
                              ),
                              AnimatedBuilder(
                                animation: _scanlineCtrl,
                                builder: (_, __) {
                                  final top = _scanlineCtrl.value * 96.0;
                                  final op = math.sin(_scanlineCtrl.value * math.pi);
                                  return Positioned(
                                    top: top,
                                    left: 10,
                                    right: 10,
                                    child: Opacity(
                                      opacity: op.clamp(0.0, 1.0),
                                      child: Container(
                                        height: 2,
                                        decoration: BoxDecoration(
                                          gradient: LinearGradient(
                                            colors: [
                                              Colors.transparent,
                                              BemsColors.amber300,
                                              Colors.transparent,
                                            ],
                                          ),
                                        ),
                                      ),
                                    ),
                                  );
                                },
                              ),
                            ],
                          ),
                        ),
                        const SizedBox(height: 16),

                        // System Title Badge
                        Container(
                          padding: const EdgeInsets.symmetric(
                              horizontal: 12, vertical: 6),
                          decoration: BoxDecoration(
                            color: BemsColors.amber500.withValues(alpha: 0.15),
                            borderRadius: BorderRadius.circular(999),
                            border: Border.all(
                                color:
                                    BemsColors.amber400.withValues(alpha: 0.3)),
                          ),
                          child: const Row(
                            mainAxisSize: MainAxisSize.min,
                            children: [
                              Icon(Icons.podcasts,
                                  size: 14, color: BemsColors.amber400),
                              SizedBox(width: 6),
                              Flexible(
                                child: Text(
                                  'BEMS COMMAND CENTER • POLRESTA BDL',
                                  overflow: TextOverflow.ellipsis,
                                  style: TextStyle(
                                    fontSize: 10,
                                    fontFamily: 'monospace',
                                    fontWeight: FontWeight.w800,
                                    letterSpacing: 1.0,
                                    color: BemsColors.amber300,
                                  ),
                                ),
                              ),
                            ],
                          ),
                        ),
                        const SizedBox(height: 12),

                        const Text(
                          'BANK EMERGENCY MONITORING SYSTEM',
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
                          'Sistem Pengamanan Terpadu & Kendali Cepat SPKT',
                          textAlign: TextAlign.center,
                          style: TextStyle(
                            fontSize: 12,
                            color: Colors.blue.shade100.withValues(alpha: 0.8),
                            fontWeight: FontWeight.w500,
                          ),
                        ),
                        const SizedBox(height: 24),

                        // Progress Card
                        Container(
                          width: double.infinity,
                          padding: const EdgeInsets.all(16),
                          decoration: BoxDecoration(
                            color: BemsColors.police900.withValues(alpha: 0.85),
                            borderRadius: BorderRadius.circular(18),
                            border: Border.all(
                                color: Colors.white.withValues(alpha: 0.12)),
                            boxShadow: [
                              BoxShadow(
                                color: Colors.black.withValues(alpha: 0.4),
                                blurRadius: 20,
                                offset: const Offset(0, 10),
                              ),
                            ],
                          ),
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Row(
                                mainAxisAlignment:
                                    MainAxisAlignment.spaceBetween,
                                children: [
                                  Expanded(
                                    child: Row(
                                      children: [
                                        Icon(
                                          _progress == 100
                                              ? Icons.check_circle_outline
                                              : Icons.memory,
                                          size: 15,
                                          color: _progress == 100
                                              ? BemsColors.emerald400
                                              : BemsColors.amber400,
                                        ),
                                        const SizedBox(width: 6),
                                        Expanded(
                                          child: Text(
                                            _progress == 100
                                                ? 'SISTEM SIAGA PENUH'
                                                : _bootSteps[_currentStep]
                                                    .title,
                                            overflow: TextOverflow.ellipsis,
                                            style: TextStyle(
                                              fontSize: 11,
                                              fontFamily: 'monospace',
                                              fontWeight: FontWeight.w700,
                                              color: _progress == 100
                                                  ? BemsColors.emerald300
                                                  : BemsColors.amber400,
                                            ),
                                          ),
                                        ),
                                      ],
                                    ),
                                  ),
                                  Text(
                                    '$_progress%',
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

                              // Glowing Progress Track
                              Container(
                                height: 10,
                                padding: const EdgeInsets.all(2),
                                decoration: BoxDecoration(
                                  color: BemsColors.slate900,
                                  borderRadius: BorderRadius.circular(999),
                                  border: Border.all(
                                      color:
                                          Colors.white.withValues(alpha: 0.1)),
                                ),
                                child: FractionallySizedBox(
                                  alignment: Alignment.centerLeft,
                                  widthFactor: (_progress / 100).clamp(0.0, 1.0),
                                  child: Container(
                                    decoration: BoxDecoration(
                                      borderRadius: BorderRadius.circular(999),
                                      gradient: const LinearGradient(
                                        colors: [
                                          BemsColors.amber500,
                                          BemsColors.amber400,
                                          BemsColors.emerald400,
                                        ],
                                      ),
                                    ),
                                  ),
                                ),
                              ),
                              const SizedBox(height: 10),
                              Text(
                                '> ${_bootSteps[_currentStep].detail}',
                                maxLines: 1,
                                overflow: TextOverflow.ellipsis,
                                style: const TextStyle(
                                  fontSize: 11,
                                  fontFamily: 'monospace',
                                  color: BemsColors.slate400,
                                ),
                              ),
                            ],
                          ),
                        ),
                        const SizedBox(height: 14),
                        const Text(
                          'Ketuk layar di mana saja untuk langsung masuk',
                          style: TextStyle(
                            fontSize: 10,
                            fontFamily: 'monospace',
                            color: BemsColors.slate500,
                          ),
                        ),
                      ],
                    ),
                  ),
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}

class _DotGridPainter extends CustomPainter {
  @override
  void paint(Canvas canvas, Size size) {
    final paint = Paint()
      ..color = BemsColors.amber500.withValues(alpha: 0.06)
      ..style = PaintingStyle.fill;
    const double step = 28.0;
    for (double x = 0; x < size.width; x += step) {
      for (double y = 0; y < size.height; y += step) {
        canvas.drawCircle(Offset(x, y), 1.2, paint);
      }
    }
  }

  @override
  bool shouldRepaint(covariant CustomPainter oldDelegate) => false;
}
