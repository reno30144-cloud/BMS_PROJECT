import 'dart:async';
import 'package:flutter/material.dart';

import '../core/theme/bems_theme.dart';
import '../services/alarm_audio_service.dart';

class BemsHeader extends StatefulWidget implements PreferredSizeWidget {
  final VoidCallback onToggleMenu;
  final VoidCallback onOpenSimulator;
  final bool hasActiveAlarm;

  const BemsHeader({
    super.key,
    required this.onToggleMenu,
    required this.onOpenSimulator,
    required this.hasActiveAlarm,
  });

  @override
  Size get preferredSize => const Size.fromHeight(64);

  @override
  State<BemsHeader> createState() => _BemsHeaderState();
}

class _BemsHeaderState extends State<BemsHeader> {
  final AlarmAudioService _audio = AlarmAudioService.instance;
  late Timer _clockTimer;
  String _timeStr = '--:--:-- WIB';
  String _dateStr = '';

  @override
  void initState() {
    super.initState();
    _audio.addListener(_onAudioChanged);
    _updateClock();
    _clockTimer = Timer.periodic(const Duration(seconds: 1), (_) => _updateClock());
  }

  void _onAudioChanged() {
    if (mounted) setState(() {});
  }

  void _updateClock() {
    final now = DateTime.now();
    String two(int n) => n.toString().padLeft(2, '0');
    const weekdays = [
      'Senin',
      'Selasa',
      'Rabu',
      'Kamis',
      'Jumat',
      'Sabtu',
      'Minggu'
    ];
    const months = [
      'Januari',
      'Februari',
      'Maret',
      'April',
      'Mei',
      'Juni',
      'Juli',
      'Agustus',
      'September',
      'Oktober',
      'November',
      'Desember'
    ];
    if (mounted) {
      setState(() {
        _timeStr = '${two(now.hour)}:${two(now.minute)}:${two(now.second)} WIB';
        _dateStr =
            '${weekdays[now.weekday - 1]}, ${now.day} ${months[now.month - 1]} ${now.year}';
      });
    }
  }

  @override
  void dispose() {
    _audio.removeListener(_onAudioChanged);
    _clockTimer.cancel();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final width = MediaQuery.of(context).size.width;
    final isWide = width >= 680;
    final isMuted = _audio.isMuted;

    return Container(
      height: 64 + MediaQuery.of(context).padding.top,
      padding: EdgeInsets.only(
        top: MediaQuery.of(context).padding.top,
        left: 10,
        right: 12,
      ),
      decoration: const BoxDecoration(
        color: Colors.white,
        border: Border(
          bottom: BorderSide(color: BemsColors.slate200),
        ),
        boxShadow: [
          BoxShadow(
            color: Color(0x0A000000),
            blurRadius: 4,
            offset: Offset(0, 1),
          ),
        ],
      ),
      child: Row(
        children: [
          // Hamburger Drawer Button
          InkWell(
            onTap: widget.onToggleMenu,
            borderRadius: BorderRadius.circular(12),
            child: Container(
              width: 38,
              height: 38,
              decoration: BoxDecoration(
                borderRadius: BorderRadius.circular(12),
                border: Border.all(color: BemsColors.slate200),
              ),
              child: const Icon(
                Icons.menu,
                size: 20,
                color: BemsColors.police950,
              ),
            ),
          ),
          const SizedBox(width: 8),

          // Logo
          Image.asset(
            'assets/images/logo.png',
            height: 34,
            width: 38,
            fit: BoxFit.contain,
          ),
          const SizedBox(width: 8),

          // Title & Subtitle
          Expanded(
            child: Column(
              mainAxisAlignment: MainAxisAlignment.center,
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Row(
                  children: [
                    const Flexible(
                      child: Text(
                        'BEMS Polresta',
                        overflow: TextOverflow.ellipsis,
                        style: TextStyle(
                          fontSize: 15,
                          fontWeight: FontWeight.w800,
                          color: BemsColors.slate900,
                          letterSpacing: -0.3,
                        ),
                      ),
                    ),
                    if (width >= 380) ...[
                      const SizedBox(width: 6),
                      Container(
                        padding: const EdgeInsets.symmetric(
                            horizontal: 7, vertical: 2),
                        decoration: BoxDecoration(
                          color: BemsColors.amber50,
                          borderRadius: BorderRadius.circular(999),
                          border: Border.all(
                              color: BemsColors.amber300, width: 0.8),
                        ),
                        child: const Text(
                          'Live Feed',
                          style: TextStyle(
                            fontSize: 9,
                            fontWeight: FontWeight.w800,
                            color: BemsColors.amber800,
                          ),
                        ),
                      ),
                    ],
                  ],
                ),
                const Text(
                  'Bank Emergency Monitoring • SPKT',
                  overflow: TextOverflow.ellipsis,
                  style: TextStyle(
                    fontSize: 10,
                    fontWeight: FontWeight.w600,
                    color: BemsColors.police900,
                  ),
                ),
              ],
            ),
          ),

          // Active Emergency Banner
          if (widget.hasActiveAlarm) ...[
            Container(
              padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 5),
              decoration: BoxDecoration(
                gradient: const LinearGradient(
                  colors: [BemsColors.red600, BemsColors.red700],
                ),
                borderRadius: BorderRadius.circular(10),
                border: Border.all(
                    color: BemsColors.red400.withValues(alpha: 0.6)),
                boxShadow: [
                  BoxShadow(
                    color: BemsColors.red600.withValues(alpha: 0.35),
                    blurRadius: 8,
                    offset: const Offset(0, 2),
                  ),
                ],
              ),
              child: Row(
                mainAxisSize: MainAxisSize.min,
                children: [
                  Container(
                    width: 7,
                    height: 7,
                    decoration: const BoxDecoration(
                      color: Colors.white,
                      shape: BoxShape.circle,
                    ),
                  ),
                  const SizedBox(width: 5),
                  Text(
                    isWide ? 'ALARM DARURAT' : 'BAHAYA',
                    style: const TextStyle(
                      fontSize: 10,
                      fontWeight: FontWeight.w900,
                      color: Colors.white,
                      letterSpacing: 0.4,
                    ),
                  ),
                ],
              ),
            ),
            const SizedBox(width: 6),
          ],

          // Real-time WIB Clock (Tablet/Wide)
          if (isWide) ...[
            Container(
              padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 5),
              decoration: BoxDecoration(
                color: BemsColors.slate50,
                borderRadius: BorderRadius.circular(12),
                border: Border.all(color: BemsColors.slate200),
              ),
              child: Row(
                children: [
                  const Icon(Icons.access_time,
                      size: 15, color: BemsColors.police900),
                  const SizedBox(width: 6),
                  Column(
                    mainAxisAlignment: MainAxisAlignment.center,
                    crossAxisAlignment: CrossAxisAlignment.end,
                    children: [
                      Text(
                        _timeStr,
                        style: const TextStyle(
                          fontSize: 11,
                          fontFamily: 'monospace',
                          fontWeight: FontWeight.w800,
                          color: BemsColors.slate800,
                        ),
                      ),
                      Text(
                        _dateStr,
                        style: const TextStyle(
                          fontSize: 9,
                          color: BemsColors.slate400,
                        ),
                      ),
                    ],
                  ),
                ],
              ),
            ),
            const SizedBox(width: 6),
          ],

          // Audio Mute Toggle
          InkWell(
            onTap: () => _audio.setMuted(!isMuted),
            borderRadius: BorderRadius.circular(12),
            child: Container(
              width: 38,
              height: 38,
              decoration: BoxDecoration(
                color: isMuted
                    ? BemsColors.amber50
                    : widget.hasActiveAlarm
                        ? BemsColors.red50
                        : Colors.white,
                borderRadius: BorderRadius.circular(12),
                border: Border.all(
                  color: isMuted
                      ? BemsColors.amber300
                      : widget.hasActiveAlarm
                          ? BemsColors.red400
                          : BemsColors.slate200,
                ),
              ),
              child: Icon(
                isMuted ? Icons.volume_off : Icons.volume_up,
                size: 19,
                color: isMuted
                    ? BemsColors.amber600
                    : widget.hasActiveAlarm
                        ? BemsColors.red600
                        : BemsColors.emerald600,
              ),
            ),
          ),
          const SizedBox(width: 6),

          // Simulator IoT Quick Button
          InkWell(
            onTap: widget.onOpenSimulator,
            borderRadius: BorderRadius.circular(12),
            child: Container(
              height: 38,
              padding: const EdgeInsets.symmetric(horizontal: 9),
              decoration: BoxDecoration(
                color: Colors.white,
                borderRadius: BorderRadius.circular(12),
                border: Border.all(color: BemsColors.slate300),
              ),
              child: const Row(
                mainAxisSize: MainAxisSize.min,
                children: [
                  Icon(Icons.memory, size: 16, color: BemsColors.police900),
                  SizedBox(width: 4),
                  Text(
                    'IoT',
                    style: TextStyle(
                      fontSize: 11,
                      fontWeight: FontWeight.w700,
                      color: BemsColors.slate700,
                    ),
                  ),
                ],
              ),
            ),
          ),
        ],
      ),
    );
  }
}
