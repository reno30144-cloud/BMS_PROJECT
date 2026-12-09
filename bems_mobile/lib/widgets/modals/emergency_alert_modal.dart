import 'dart:async';
import 'package:flutter/material.dart';
import 'package:url_launcher/url_launcher.dart';

import '../../core/theme/bems_theme.dart';
import '../../core/utils/geo_utils.dart';
import '../../models/bems_models.dart';
import '../../services/alarm_audio_service.dart';

class EmergencyAlertModal extends StatefulWidget {
  final Device device;
  final VoidCallback onClose;
  final ValueChanged<Device> onOpenReset;
  final VoidCallback onViewMap;

  const EmergencyAlertModal({
    super.key,
    required this.device,
    required this.onClose,
    required this.onOpenReset,
    required this.onViewMap,
  });

  @override
  State<EmergencyAlertModal> createState() => _EmergencyAlertModalState();
}

class _EmergencyAlertModalState extends State<EmergencyAlertModal> {
  final AlarmAudioService _audio = AlarmAudioService.instance;
  late Timer _timer;
  int _elapsedSec = 0;

  @override
  void initState() {
    super.initState();
    _audio.addListener(_onAudioChange);
    _updateElapsed();
    _timer = Timer.periodic(const Duration(seconds: 1), (_) => _updateElapsed());
  }

  void _onAudioChange() {
    if (mounted) setState(() {});
  }

  void _updateElapsed() {
    final iso = widget.device.lastTriggeredAt;
    if (iso != null) {
      final dt = DateTime.tryParse(iso)?.toLocal();
      if (dt != null && mounted) {
        setState(() {
          _elapsedSec = DateTime.now().difference(dt).inSeconds.clamp(0, 999999);
        });
      }
    }
  }

  String _formatElapsed(int sec) {
    final m = sec ~/ 60;
    final s = sec % 60;
    return '${m > 0 ? '${m}m ' : ''}${s}s yang lalu';
  }

  @override
  void dispose() {
    _audio.removeListener(_onAudioChange);
    _timer.cancel();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final device = widget.device;
    final route = GeoUtils.computeRouteStats(
      device.bank.latitude,
      device.bank.longitude,
    );
    final sirenMode = _audio.mode;
    final isMuted = _audio.isMuted;

    return Dialog(
      insetPadding: const EdgeInsets.symmetric(horizontal: 12, vertical: 20),
      shape: RoundedRectangleBorder(
        borderRadius: BorderRadius.circular(24),
        side: const BorderSide(color: BemsColors.red500, width: 2),
      ),
      clipBehavior: Clip.antiAlias,
      child: ConstrainedBox(
        constraints: BoxConstraints(
          maxWidth: 640,
          maxHeight: MediaQuery.of(context).size.height * 0.9,
        ),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            // Top Solid Red Alert Header
            Container(
              color: BemsColors.red600,
              padding: const EdgeInsets.all(16),
              child: Column(
                children: [
                  Row(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Container(
                        width: 44,
                        height: 44,
                        decoration: BoxDecoration(
                          color: Colors.white,
                          borderRadius: BorderRadius.circular(14),
                        ),
                        child: const Icon(
                          Icons.warning_amber_rounded,
                          color: BemsColors.red600,
                          size: 26,
                        ),
                      ),
                      const SizedBox(width: 12),
                      Expanded(
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Wrap(
                              spacing: 6,
                              runSpacing: 4,
                              children: [
                                Container(
                                  padding: const EdgeInsets.symmetric(
                                      horizontal: 8, vertical: 3),
                                  decoration: BoxDecoration(
                                    color: BemsColors.red800,
                                    borderRadius: BorderRadius.circular(999),
                                  ),
                                  child: const Text(
                                    'PERINGATAN DARURAT',
                                    style: TextStyle(
                                      fontSize: 9.5,
                                      fontWeight: FontWeight.w900,
                                      color: Colors.white,
                                    ),
                                  ),
                                ),
                                Container(
                                  padding: const EdgeInsets.symmetric(
                                      horizontal: 7, vertical: 2),
                                  decoration: BoxDecoration(
                                    color: BemsColors.red700,
                                    borderRadius: BorderRadius.circular(6),
                                    border:
                                        Border.all(color: BemsColors.red500),
                                  ),
                                  child: Text(
                                    'UID: ${device.deviceUid}',
                                    style: const TextStyle(
                                      fontSize: 10,
                                      fontFamily: 'monospace',
                                      fontWeight: FontWeight.w800,
                                      color: BemsColors.red100,
                                    ),
                                  ),
                                ),
                              ],
                            ),
                            const SizedBox(height: 5),
                            const Text(
                              'SINYAL PANIC BUTTON TERVERIFIKASI',
                              style: TextStyle(
                                fontSize: 14.5,
                                fontWeight: FontWeight.w900,
                                color: Colors.white,
                              ),
                            ),
                            const Text(
                              'Pusat Komando SPKT • Polresta Bandar Lampung',
                              style: TextStyle(
                                fontSize: 11,
                                color: BemsColors.red100,
                              ),
                            ),
                          ],
                        ),
                      ),
                      InkWell(
                        onTap: widget.onClose,
                        borderRadius: BorderRadius.circular(10),
                        child: Container(
                          width: 34,
                          height: 34,
                          decoration: BoxDecoration(
                            color: Colors.white.withValues(alpha: 0.14),
                            borderRadius: BorderRadius.circular(10),
                            border: Border.all(
                                color: Colors.white.withValues(alpha: 0.2)),
                          ),
                          child: const Icon(Icons.close,
                              size: 18, color: Colors.white),
                        ),
                      ),
                    ],
                  ),
                  const SizedBox(height: 12),

                  // Siren Mode Controls
                  Container(
                    padding: const EdgeInsets.only(top: 10),
                    decoration: BoxDecoration(
                      border: Border(
                        top: BorderSide(
                            color: BemsColors.red500.withValues(alpha: 0.6)),
                      ),
                    ),
                    child: Wrap(
                      alignment: WrapAlignment.spaceBetween,
                      crossAxisAlignment: WrapCrossAlignment.center,
                      spacing: 8,
                      runSpacing: 8,
                      children: [
                        Row(
                          mainAxisSize: MainAxisSize.min,
                          children: [
                            const Icon(Icons.volume_up,
                                size: 15, color: Colors.white),
                            const SizedBox(width: 6),
                            Text(
                              'Sirene: ${sirenMode == SirenMode.wail ? 'WAIL (PANJANG)' : 'YELP (CEPAT)'}',
                              style: const TextStyle(
                                fontSize: 11,
                                fontFamily: 'monospace',
                                fontWeight: FontWeight.w800,
                                color: Colors.white,
                              ),
                            ),
                          ],
                        ),
                        Container(
                          padding: const EdgeInsets.all(3),
                          decoration: BoxDecoration(
                            color: BemsColors.red700,
                            borderRadius: BorderRadius.circular(10),
                            border: Border.all(color: BemsColors.red500),
                          ),
                          child: Row(
                            mainAxisSize: MainAxisSize.min,
                            children: [
                              _SirenModeBtn(
                                label: '🚓 Wail',
                                isSelected: sirenMode == SirenMode.wail,
                                onTap: () => _audio.setMode(SirenMode.wail),
                              ),
                              const SizedBox(width: 4),
                              _SirenModeBtn(
                                label: '🚨 Yelp',
                                isSelected: sirenMode == SirenMode.yelp,
                                onTap: () => _audio.setMode(SirenMode.yelp),
                              ),
                              const SizedBox(width: 4),
                              InkWell(
                                onTap: () => _audio.setMuted(!isMuted),
                                borderRadius: BorderRadius.circular(7),
                                child: Container(
                                  padding: const EdgeInsets.all(5),
                                  decoration: BoxDecoration(
                                    color: isMuted
                                        ? BemsColors.amber400
                                        : Colors.transparent,
                                    borderRadius: BorderRadius.circular(7),
                                  ),
                                  child: Icon(
                                    isMuted
                                        ? Icons.volume_off
                                        : Icons.volume_up,
                                    size: 15,
                                    color: isMuted
                                        ? BemsColors.slate900
                                        : Colors.white,
                                  ),
                                ),
                              ),
                            ],
                          ),
                        ),
                      ],
                    ),
                  ),
                ],
              ),
            ),

            // Modal Body
            Flexible(
              child: Container(
                color: BemsColors.slate50,
                child: SingleChildScrollView(
                  padding: const EdgeInsets.all(16),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.stretch,
                    children: [
                      // Bank Details Card
                      Container(
                        padding: const EdgeInsets.all(14),
                        decoration: BoxDecoration(
                          color: Colors.white,
                          borderRadius: BorderRadius.circular(16),
                          border: Border.all(color: BemsColors.slate200),
                        ),
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Row(
                              mainAxisAlignment: MainAxisAlignment.spaceBetween,
                              children: [
                                Container(
                                  padding: const EdgeInsets.symmetric(
                                      horizontal: 7, vertical: 3),
                                  decoration: BoxDecoration(
                                    color: BemsColors.slate100,
                                    borderRadius: BorderRadius.circular(6),
                                    border:
                                        Border.all(color: BemsColors.slate200),
                                  ),
                                  child: Text(
                                    device.bank.code,
                                    style: const TextStyle(
                                      fontSize: 10.5,
                                      fontFamily: 'monospace',
                                      fontWeight: FontWeight.w800,
                                      color: BemsColors.slate600,
                                    ),
                                  ),
                                ),
                                Text(
                                  'Terpicu: ${_formatElapsed(_elapsedSec)}',
                                  style: const TextStyle(
                                    fontSize: 11,
                                    fontFamily: 'monospace',
                                    fontWeight: FontWeight.w800,
                                    color: BemsColors.red600,
                                  ),
                                ),
                              ],
                            ),
                            const SizedBox(height: 8),
                            Row(
                              children: [
                                const Icon(Icons.account_balance,
                                    size: 20, color: BemsColors.red600),
                                const SizedBox(width: 8),
                                Expanded(
                                  child: Text(
                                    device.bank.name,
                                    style: const TextStyle(
                                      fontSize: 17,
                                      fontWeight: FontWeight.w900,
                                      color: BemsColors.slate900,
                                    ),
                                  ),
                                ),
                              ],
                            ),
                            Text(
                              device.bank.branchName,
                              style: const TextStyle(
                                fontSize: 13,
                                fontWeight: FontWeight.w700,
                                color: BemsColors.police700,
                              ),
                            ),
                            const SizedBox(height: 10),

                            // Route Quick Badge
                            Container(
                              padding: const EdgeInsets.all(10),
                              decoration: BoxDecoration(
                                color: BemsColors.red50,
                                borderRadius: BorderRadius.circular(12),
                                border: Border.all(
                                    color: BemsColors.red400
                                        .withValues(alpha: 0.45)),
                              ),
                              child: Row(
                                mainAxisAlignment:
                                    MainAxisAlignment.spaceBetween,
                                children: [
                                  Row(
                                    children: [
                                      const Icon(Icons.directions_car,
                                          size: 16, color: BemsColors.red600),
                                      const SizedBox(width: 6),
                                      Text(
                                        '${route.roadDistKm} KM dari Mako',
                                        style: const TextStyle(
                                          fontSize: 12,
                                          fontFamily: 'monospace',
                                          fontWeight: FontWeight.w800,
                                          color: BemsColors.red700,
                                        ),
                                      ),
                                    ],
                                  ),
                                  Text(
                                    'ETA: ~${route.etaMinutes} Menit',
                                    style: const TextStyle(
                                      fontSize: 12,
                                      fontWeight: FontWeight.w800,
                                      color: BemsColors.slate900,
                                    ),
                                  ),
                                ],
                              ),
                            ),
                            const SizedBox(height: 12),

                            const Text(
                              'LOKASI ALAMAT CABANG:',
                              style: TextStyle(
                                fontSize: 10,
                                fontWeight: FontWeight.w800,
                                color: BemsColors.slate400,
                              ),
                            ),
                            const SizedBox(height: 4),
                            Row(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                const Icon(Icons.location_on_outlined,
                                    size: 15, color: BemsColors.red500),
                                const SizedBox(width: 6),
                                Expanded(
                                  child: Text(
                                    device.bank.address,
                                    style: const TextStyle(
                                      fontSize: 12,
                                      color: BemsColors.slate700,
                                      height: 1.4,
                                    ),
                                  ),
                                ),
                              ],
                            ),
                            const SizedBox(height: 10),

                            const Text(
                              'HOTLINE DARURAT TELLER / CABANG:',
                              style: TextStyle(
                                fontSize: 10,
                                fontWeight: FontWeight.w800,
                                color: BemsColors.slate400,
                              ),
                            ),
                            const SizedBox(height: 4),
                            InkWell(
                              onTap: () {
                                final clean = device.bank.emergencyContact
                                    .split('/')
                                    .first
                                    .trim();
                                launchUrl(Uri.parse('tel:$clean'));
                              },
                              child: Container(
                                padding: const EdgeInsets.symmetric(
                                    horizontal: 12, vertical: 8),
                                decoration: BoxDecoration(
                                  color: BemsColors.emerald50,
                                  borderRadius: BorderRadius.circular(10),
                                  border:
                                      Border.all(color: BemsColors.emerald300),
                                ),
                                child: Row(
                                  mainAxisSize: MainAxisSize.min,
                                  children: [
                                    const Icon(Icons.phone_in_talk,
                                        size: 16, color: BemsColors.emerald600),
                                    const SizedBox(width: 8),
                                    Text(
                                      device.bank.emergencyContact,
                                      style: const TextStyle(
                                        fontSize: 13.5,
                                        fontFamily: 'monospace',
                                        fontWeight: FontWeight.w800,
                                        color: BemsColors.emerald800,
                                      ),
                                    ),
                                  ],
                                ),
                              ),
                            ),
                            const SizedBox(height: 12),

                            Container(
                              padding: const EdgeInsets.only(top: 10),
                              decoration: const BoxDecoration(
                                border: Border(
                                    top: BorderSide(color: BemsColors.slate100)),
                              ),
                              child: Row(
                                mainAxisAlignment:
                                    MainAxisAlignment.spaceBetween,
                                children: [
                                  Expanded(
                                    child: Text(
                                      'Sektor: ${device.bank.policeSector}',
                                      overflow: TextOverflow.ellipsis,
                                      style: const TextStyle(
                                        fontSize: 11.5,
                                        fontWeight: FontWeight.w700,
                                        color: BemsColors.slate800,
                                      ),
                                    ),
                                  ),
                                  Container(
                                    padding: const EdgeInsets.symmetric(
                                        horizontal: 8, vertical: 3),
                                    decoration: BoxDecoration(
                                      color: BemsColors.emerald50,
                                      borderRadius: BorderRadius.circular(999),
                                      border: Border.all(
                                          color: BemsColors.emerald300),
                                    ),
                                    child: const Text(
                                      'SIAGA PENUH',
                                      style: TextStyle(
                                        fontSize: 10,
                                        fontFamily: 'monospace',
                                        fontWeight: FontWeight.w800,
                                        color: BemsColors.emerald700,
                                      ),
                                    ),
                                  ),
                                ],
                              ),
                            ),
                          ],
                        ),
                      ),
                      const SizedBox(height: 12),

                      // SOP Box
                      Container(
                        padding: const EdgeInsets.all(14),
                        decoration: BoxDecoration(
                          color: BemsColors.amber50,
                          borderRadius: BorderRadius.circular(16),
                          border: Border.all(color: BemsColors.amber300),
                        ),
                        child: const Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Row(
                              children: [
                                Icon(Icons.warning_amber_rounded,
                                    size: 16, color: BemsColors.amber600),
                                SizedBox(width: 6),
                                Expanded(
                                  child: Text(
                                    'Standar Operasional Prosedur (SOP) Operator SPKT:',
                                    style: TextStyle(
                                      fontSize: 12,
                                      fontWeight: FontWeight.w800,
                                      color: BemsColors.amber800,
                                    ),
                                  ),
                                ),
                              ],
                            ),
                            SizedBox(height: 6),
                            Text(
                              '1. Lakukan verifikasi instan dengan menekan tombol hotline darurat di atas.\n'
                              '2. Kerahkan Unit Patroli Samapta / Sat Reskrim Polresta terdekat menuju titik koordinat.\n'
                              '3. Buka rute GPS navigasi untuk memandu personel lapangan di jalan raya.\n'
                              '4. Setelah situasi dipastikan aman terkendali, klik "Tangani & Reset Status" untuk menonaktifkan sirine.',
                              style: TextStyle(
                                fontSize: 11,
                                color: BemsColors.amber800,
                                height: 1.5,
                              ),
                            ),
                          ],
                        ),
                      ),
                      const SizedBox(height: 14),

                      // Action Buttons
                      ElevatedButton.icon(
                        onPressed: () {
                          widget.onClose();
                          widget.onOpenReset(device);
                        },
                        style: ElevatedButton.styleFrom(
                          backgroundColor: BemsColors.red600,
                          foregroundColor: Colors.white,
                          minimumSize: const Size.fromHeight(46),
                          shape: RoundedRectangleBorder(
                            borderRadius: BorderRadius.circular(12),
                          ),
                        ),
                        icon: const Icon(Icons.verified_user, size: 18),
                        label: const Text(
                          'Tangani & Reset Status Insiden',
                          style: TextStyle(
                              fontSize: 13, fontWeight: FontWeight.w800),
                        ),
                      ),
                      const SizedBox(height: 8),
                      Row(
                        children: [
                          Expanded(
                            child: ElevatedButton.icon(
                              onPressed: () => launchUrl(
                                Uri.parse(route.googleMapsUrl),
                                mode: LaunchMode.externalApplication,
                              ),
                              style: ElevatedButton.styleFrom(
                                backgroundColor: BemsColors.slate900,
                                foregroundColor: Colors.white,
                                minimumSize: const Size.fromHeight(44),
                                shape: RoundedRectangleBorder(
                                  borderRadius: BorderRadius.circular(12),
                                ),
                              ),
                              icon: const Icon(Icons.navigation_outlined,
                                  size: 16, color: BemsColors.emerald400),
                              label: Text(
                                'Navigasi GPS (${route.roadDistKm} km)',
                                style: const TextStyle(
                                    fontSize: 12, fontWeight: FontWeight.w700),
                              ),
                            ),
                          ),
                          const SizedBox(width: 8),
                          OutlinedButton.icon(
                            onPressed: () {
                              widget.onClose();
                              widget.onViewMap();
                            },
                            style: OutlinedButton.styleFrom(
                              backgroundColor: Colors.white,
                              foregroundColor: BemsColors.slate800,
                              side:
                                  const BorderSide(color: BemsColors.slate300),
                              minimumSize: const Size(0, 44),
                              padding:
                                  const EdgeInsets.symmetric(horizontal: 12),
                              shape: RoundedRectangleBorder(
                                borderRadius: BorderRadius.circular(12),
                              ),
                            ),
                            icon: const Icon(Icons.explore_outlined,
                                size: 16, color: BemsColors.police700),
                            label: const Text('Peta',
                                style: TextStyle(
                                    fontSize: 12, fontWeight: FontWeight.w700)),
                          ),
                        ],
                      ),
                    ],
                  ),
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }
}

class _SirenModeBtn extends StatelessWidget {
  final String label;
  final bool isSelected;
  final VoidCallback onTap;

  const _SirenModeBtn({
    required this.label,
    required this.isSelected,
    required this.onTap,
  });

  @override
  Widget build(BuildContext context) {
    return InkWell(
      onTap: onTap,
      borderRadius: BorderRadius.circular(7),
      child: Container(
        padding: const EdgeInsets.symmetric(horizontal: 9, vertical: 5),
        decoration: BoxDecoration(
          color: isSelected ? Colors.white : Colors.transparent,
          borderRadius: BorderRadius.circular(7),
        ),
        child: Text(
          label,
          style: TextStyle(
            fontSize: 10.5,
            fontWeight: FontWeight.w800,
            color: isSelected ? BemsColors.red700 : BemsColors.red100,
          ),
        ),
      ),
    );
  }
}
