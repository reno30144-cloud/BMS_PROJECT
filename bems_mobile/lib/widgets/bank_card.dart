import 'dart:async';
import 'package:flutter/material.dart';
import 'package:url_launcher/url_launcher.dart';

import '../core/theme/bems_theme.dart';
import '../core/utils/geo_utils.dart';
import '../models/bems_models.dart';

class BankCard extends StatefulWidget {
  final Device device;
  final ValueChanged<Device> onReset;
  final Future<void> Function(String deviceUid) onSimulateTrigger;
  final ValueChanged<Device> onEdit;
  final ValueChanged<Device>? onDelete;
  final bool canDelete;

  const BankCard({
    super.key,
    required this.device,
    required this.onReset,
    required this.onSimulateTrigger,
    required this.onEdit,
    this.onDelete,
    this.canDelete = false,
  });

  @override
  State<BankCard> createState() => _BankCardState();
}

class _BankCardState extends State<BankCard> {
  bool _isTriggering = false;
  late Timer _relTimer;
  String _relativeTime = 'Memeriksa...';

  @override
  void initState() {
    super.initState();
    _updateRelativeTime();
    _relTimer = Timer.periodic(
        const Duration(seconds: 5), (_) => _updateRelativeTime());
  }

  @override
  void didUpdateWidget(covariant BankCard oldWidget) {
    super.didUpdateWidget(oldWidget);
    if (oldWidget.device.lastHeartbeatAt != widget.device.lastHeartbeatAt) {
      _updateRelativeTime();
    }
  }

  void _updateRelativeTime() {
    final parsed = DateTime.tryParse(widget.device.lastHeartbeatAt);
    if (parsed == null) {
      if (mounted) setState(() => _relativeTime = '-');
      return;
    }
    final diffSec =
        DateTime.now().difference(parsed.toLocal()).inSeconds.clamp(0, 999999);
    String str;
    if (diffSec < 60) {
      str = '$diffSec detik lalu';
    } else {
      final mins = diffSec ~/ 60;
      if (mins < 60) {
        str = '$mins menit lalu';
      } else {
        final hrs = mins ~/ 60;
        str = '$hrs jam lalu';
      }
    }
    if (mounted) setState(() => _relativeTime = str);
  }

  String _formatTriggerTime(String? iso) {
    if (iso == null) return '-';
    final dt = DateTime.tryParse(iso)?.toLocal();
    if (dt == null) return '-';
    String two(int n) => n.toString().padLeft(2, '0');
    return '${two(dt.hour)}:${two(dt.minute)}:${two(dt.second)} WIB';
  }

  Future<void> _handleSimulateClick() async {
    if (_isTriggering || widget.device.status == DeviceStatus.triggered) return;
    setState(() => _isTriggering = true);
    try {
      await widget.onSimulateTrigger(widget.device.deviceUid);
    } finally {
      Future.delayed(const Duration(milliseconds: 2500), () {
        if (mounted) setState(() => _isTriggering = false);
      });
    }
  }

  Future<void> _launchPhone(String phoneRaw) async {
    final clean = phoneRaw.split('/').first.trim();
    final uri = Uri.parse('tel:$clean');
    if (await canLaunchUrl(uri)) {
      await launchUrl(uri);
    }
  }

  Future<void> _launchMaps(String url) async {
    final uri = Uri.parse(url);
    await launchUrl(uri, mode: LaunchMode.externalApplication);
  }

  @override
  void dispose() {
    _relTimer.cancel();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final device = widget.device;
    final bank = device.bank;
    final isTriggered = device.status == DeviceStatus.triggered;
    final isOffline = device.status == DeviceStatus.offline;
    final isStandby = device.status == DeviceStatus.standby;

    final route = GeoUtils.computeRouteStats(bank.latitude, bank.longitude);
    final triggerTimeStr = _formatTriggerTime(device.lastTriggeredAt);

    return Container(
      decoration: BoxDecoration(
        color: isTriggered
            ? Colors.white
            : isOffline
                ? BemsColors.slate50
                : Colors.white,
        borderRadius: BorderRadius.circular(18),
        border: Border.all(
          color: isTriggered ? BemsColors.red500 : BemsColors.slate200,
          width: isTriggered ? 2 : 1,
        ),
        boxShadow: [
          BoxShadow(
            color: isTriggered
                ? BemsColors.red500.withValues(alpha: 0.18)
                : Colors.black.withValues(alpha: 0.04),
            blurRadius: isTriggered ? 18 : 6,
            offset: const Offset(0, 4),
          ),
        ],
      ),
      clipBehavior: Clip.antiAlias,
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          // Top Red Ribbon when TRIGGERED
          if (isTriggered)
            Container(
              color: BemsColors.red600,
              padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 8),
              child: Row(
                mainAxisAlignment: MainAxisAlignment.spaceBetween,
                children: [
                  const Row(
                    children: [
                      Icon(Icons.circle, size: 9, color: Colors.white),
                      SizedBox(width: 7),
                      Text(
                        'PERINGATAN BAHAYA TELLER AKTIF',
                        style: TextStyle(
                          fontSize: 10.5,
                          fontWeight: FontWeight.w900,
                          letterSpacing: 0.7,
                          color: Colors.white,
                        ),
                      ),
                    ],
                  ),
                  Text(
                    triggerTimeStr,
                    style: const TextStyle(
                      fontSize: 10.5,
                      fontFamily: 'monospace',
                      fontWeight: FontWeight.w700,
                      color: BemsColors.red100,
                    ),
                  ),
                ],
              ),
            ),

          // Main Body
          Padding(
            padding: const EdgeInsets.all(16),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                // Meta Row: UID, Code, Status Pill, Edit/Delete
                Container(
                  padding: const EdgeInsets.only(bottom: 10),
                  decoration: const BoxDecoration(
                    border: Border(bottom: BorderSide(color: BemsColors.slate100)),
                  ),
                  child: Row(
                    children: [
                      Container(
                        padding: const EdgeInsets.symmetric(
                            horizontal: 7, vertical: 3),
                        decoration: BoxDecoration(
                          color: BemsColors.slate100,
                          borderRadius: BorderRadius.circular(6),
                          border: Border.all(color: BemsColors.slate200),
                        ),
                        child: Text(
                          device.deviceUid,
                          style: const TextStyle(
                            fontSize: 10.5,
                            fontFamily: 'monospace',
                            fontWeight: FontWeight.w800,
                            color: BemsColors.police900,
                          ),
                        ),
                      ),
                      const SizedBox(width: 6),
                      Expanded(
                        child: Text(
                          '• ${bank.code}',
                          maxLines: 1,
                          overflow: TextOverflow.ellipsis,
                          style: const TextStyle(
                            fontSize: 11,
                            fontWeight: FontWeight.w600,
                            color: BemsColors.slate400,
                          ),
                        ),
                      ),
                      if (isStandby)
                        _StatusPill(
                          label: 'STANDBY',
                          bg: BemsColors.emerald50,
                          border: BemsColors.emerald300,
                          fg: BemsColors.emerald700,
                          dotColor: BemsColors.emerald500,
                        )
                      else if (isTriggered)
                        _StatusPill(
                          label: 'BAHAYA',
                          bg: BemsColors.red600,
                          border: BemsColors.red600,
                          fg: Colors.white,
                          icon: Icons.dangerous_outlined,
                        )
                      else
                        _StatusPill(
                          label: 'OFFLINE',
                          bg: BemsColors.slate100,
                          border: BemsColors.slate200,
                          fg: BemsColors.slate600,
                          icon: Icons.wifi_off,
                        ),

                      // Edit & Delete Buttons
                      Container(
                        margin: const EdgeInsets.only(left: 6),
                        padding: const EdgeInsets.only(left: 4),
                        decoration: const BoxDecoration(
                          border: Border(
                              left: BorderSide(color: BemsColors.slate200)),
                        ),
                        child: Row(
                          mainAxisSize: MainAxisSize.min,
                          children: [
                            InkWell(
                              onTap: () => widget.onEdit(device),
                              borderRadius: BorderRadius.circular(8),
                              child: const Padding(
                                padding: EdgeInsets.all(5),
                                child: Icon(Icons.edit_outlined,
                                    size: 16, color: BemsColors.slate400),
                              ),
                            ),
                            if (widget.canDelete && widget.onDelete != null)
                              InkWell(
                                onTap: () => widget.onDelete!(device),
                                borderRadius: BorderRadius.circular(8),
                                child: const Padding(
                                  padding: EdgeInsets.all(5),
                                  child: Icon(Icons.delete_outline,
                                      size: 16, color: BemsColors.slate400),
                                ),
                              ),
                          ],
                        ),
                      ),
                    ],
                  ),
                ),
                const SizedBox(height: 12),

                // Bank Identity Row
                Row(
                  children: [
                    Container(
                      width: 44,
                      height: 44,
                      padding: const EdgeInsets.all(4),
                      decoration: BoxDecoration(
                        color: isTriggered
                            ? BemsColors.red50
                            : BemsColors.slate50,
                        borderRadius: BorderRadius.circular(12),
                        border: Border.all(
                          color: isTriggered
                              ? BemsColors.red400
                              : BemsColors.slate100,
                        ),
                      ),
                      child: Image.asset(
                        'assets/images/bank-marker.png',
                        fit: BoxFit.contain,
                        color: isTriggered ? BemsColors.red600 : null,
                        colorBlendMode:
                            isTriggered ? BlendMode.srcATop : null,
                      ),
                    ),
                    const SizedBox(width: 12),
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(
                            bank.name,
                            maxLines: 1,
                            overflow: TextOverflow.ellipsis,
                            style: const TextStyle(
                              fontSize: 15,
                              fontWeight: FontWeight.w800,
                              color: BemsColors.slate900,
                            ),
                          ),
                          const SizedBox(height: 2),
                          Text(
                            bank.branchName,
                            maxLines: 1,
                            overflow: TextOverflow.ellipsis,
                            style: const TextStyle(
                              fontSize: 12.5,
                              fontWeight: FontWeight.w600,
                              color: BemsColors.police700,
                            ),
                          ),
                        ],
                      ),
                    ),
                  ],
                ),
                const SizedBox(height: 12),

                // Triggered Detail Banner
                if (isTriggered) ...[
                  Container(
                    padding: const EdgeInsets.all(12),
                    margin: const EdgeInsets.only(bottom: 12),
                    decoration: BoxDecoration(
                      color: BemsColors.red50,
                      borderRadius: BorderRadius.circular(12),
                      border: Border.all(
                          color: BemsColors.red400.withValues(alpha: 0.45)),
                    ),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Row(
                          mainAxisAlignment: MainAxisAlignment.spaceBetween,
                          children: [
                            Row(
                              children: [
                                const Icon(Icons.access_time,
                                    size: 14, color: BemsColors.red600),
                                const SizedBox(width: 5),
                                Text(
                                  'TERJADI: $triggerTimeStr',
                                  style: const TextStyle(
                                    fontSize: 11,
                                    fontWeight: FontWeight.w800,
                                    color: BemsColors.red800,
                                  ),
                                ),
                              ],
                            ),
                            Row(
                              children: [
                                const Icon(Icons.directions_car,
                                    size: 14, color: BemsColors.red600),
                                const SizedBox(width: 4),
                                Text(
                                  '${route.roadDistKm} km (~${route.etaMinutes} min)',
                                  style: const TextStyle(
                                    fontSize: 10.5,
                                    fontFamily: 'monospace',
                                    fontWeight: FontWeight.w800,
                                    color: BemsColors.red800,
                                  ),
                                ),
                              ],
                            ),
                          ],
                        ),
                        const SizedBox(height: 6),
                        const Text(
                          'Sinyal tombol darurat aktif di counter teller. Segera konfirmasi telepon cabang dan arahkan regu patroli.',
                          style: TextStyle(
                            fontSize: 11.5,
                            fontWeight: FontWeight.w500,
                            color: BemsColors.red800,
                          ),
                        ),
                      ],
                    ),
                  ),
                ],

                // Address & Contact
                Row(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    const Icon(Icons.location_on_outlined,
                        size: 15, color: BemsColors.slate400),
                    const SizedBox(width: 8),
                    Expanded(
                      child: Text(
                        bank.address,
                        maxLines: 2,
                        overflow: TextOverflow.ellipsis,
                        style: const TextStyle(
                          fontSize: 12,
                          color: BemsColors.slate600,
                          height: 1.4,
                        ),
                      ),
                    ),
                  ],
                ),
                const SizedBox(height: 8),
                InkWell(
                  onTap: () => _launchPhone(bank.emergencyContact),
                  child: Row(
                    mainAxisSize: MainAxisSize.min,
                    children: [
                      const Icon(Icons.phone_outlined,
                          size: 15, color: BemsColors.emerald600),
                      const SizedBox(width: 8),
                      Text(
                        bank.emergencyContact,
                        style: const TextStyle(
                          fontSize: 12,
                          fontFamily: 'monospace',
                          fontWeight: FontWeight.w800,
                          color: BemsColors.emerald700,
                        ),
                      ),
                    ],
                  ),
                ),
                const SizedBox(height: 10),

                // Branch Manager & Police Sector
                Container(
                  padding: const EdgeInsets.only(top: 8),
                  decoration: const BoxDecoration(
                    border: Border(top: BorderSide(color: BemsColors.slate100)),
                  ),
                  child: Row(
                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                    children: [
                      Expanded(
                        child: Row(
                          children: [
                            const Icon(Icons.person_outline,
                                size: 14, color: BemsColors.slate400),
                            const SizedBox(width: 4),
                            Flexible(
                              child: Text(
                                'Pimpinan: ${bank.branchManager}',
                                maxLines: 1,
                                overflow: TextOverflow.ellipsis,
                                style: const TextStyle(
                                  fontSize: 11,
                                  color: BemsColors.slate600,
                                ),
                              ),
                            ),
                          ],
                        ),
                      ),
                      const SizedBox(width: 8),
                      Text(
                        bank.policeSector,
                        style: const TextStyle(
                          fontSize: 11,
                          fontWeight: FontWeight.w700,
                          color: BemsColors.police900,
                        ),
                      ),
                    ],
                  ),
                ),
                const SizedBox(height: 10),

                // Telemetry / Ping Bar
                Container(
                  padding: const EdgeInsets.only(top: 10),
                  decoration: const BoxDecoration(
                    border: Border(top: BorderSide(color: BemsColors.slate100)),
                  ),
                  child: Row(
                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                    children: [
                      Row(
                        children: [
                          const Icon(Icons.access_time,
                              size: 13, color: BemsColors.slate400),
                          const SizedBox(width: 4),
                          const Text(
                            'Ping: ',
                            style: TextStyle(
                                fontSize: 11, color: BemsColors.slate500),
                          ),
                          Text(
                            _relativeTime,
                            style: TextStyle(
                              fontSize: 11,
                              fontWeight: FontWeight.w700,
                              color: isOffline
                                  ? BemsColors.red500
                                  : BemsColors.slate700,
                            ),
                          ),
                        ],
                      ),
                      Row(
                        children: [
                          if (device.rssi != null) ...[
                            const Icon(Icons.wifi,
                                size: 13, color: BemsColors.slate400),
                            const SizedBox(width: 3),
                            Text(
                              '${device.rssi} dBm',
                              style: const TextStyle(
                                fontSize: 11,
                                fontFamily: 'monospace',
                                color: BemsColors.slate600,
                              ),
                            ),
                            const SizedBox(width: 10),
                          ],
                          if (device.batteryLevel != null) ...[
                            const Icon(Icons.battery_charging_full,
                                size: 14, color: BemsColors.emerald600),
                            const SizedBox(width: 2),
                            Text(
                              '${device.batteryLevel}%',
                              style: const TextStyle(
                                fontSize: 11,
                                fontFamily: 'monospace',
                                color: BemsColors.slate600,
                              ),
                            ),
                          ],
                        ],
                      ),
                    ],
                  ),
                ),
              ],
            ),
          ),

          // Action Footer
          Container(
            padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 11),
            decoration: BoxDecoration(
              color: isTriggered
                  ? BemsColors.red100.withValues(alpha: 0.7)
                  : BemsColors.slate50,
              border: Border(
                top: BorderSide(
                  color: isTriggered ? BemsColors.red400 : BemsColors.slate100,
                ),
              ),
            ),
            child: isTriggered
                ? Row(
                    children: [
                      Expanded(
                        child: ElevatedButton.icon(
                          onPressed: () => widget.onReset(device),
                          style: ElevatedButton.styleFrom(
                            backgroundColor: BemsColors.red600,
                            foregroundColor: Colors.white,
                            minimumSize: const Size.fromHeight(42),
                            shape: RoundedRectangleBorder(
                              borderRadius: BorderRadius.circular(12),
                            ),
                            elevation: 3,
                          ),
                          icon: const Icon(Icons.refresh, size: 17),
                          label: const Text(
                            'Tangani & Reset',
                            style: TextStyle(
                              fontSize: 12.5,
                              fontWeight: FontWeight.w800,
                            ),
                          ),
                        ),
                      ),
                      const SizedBox(width: 8),
                      ElevatedButton.icon(
                        onPressed: () => _launchMaps(route.googleMapsUrl),
                        style: ElevatedButton.styleFrom(
                          backgroundColor: BemsColors.slate900,
                          foregroundColor: Colors.white,
                          minimumSize: const Size(0, 42),
                          padding: const EdgeInsets.symmetric(horizontal: 12),
                          shape: RoundedRectangleBorder(
                            borderRadius: BorderRadius.circular(12),
                            side: const BorderSide(color: BemsColors.slate700),
                          ),
                        ),
                        icon: const Icon(Icons.navigation_outlined,
                            size: 16, color: BemsColors.emerald400),
                        label: const Text(
                          'GPS',
                          style: TextStyle(
                              fontSize: 12, fontWeight: FontWeight.w800),
                        ),
                      ),
                    ],
                  )
                : Row(
                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                    children: [
                      OutlinedButton(
                        onPressed: (_isTriggering || isTriggered)
                            ? null
                            : _handleSimulateClick,
                        style: OutlinedButton.styleFrom(
                          backgroundColor: Colors.white,
                          foregroundColor: BemsColors.police900,
                          side: const BorderSide(color: BemsColors.slate300),
                          minimumSize: const Size(0, 38),
                          padding: const EdgeInsets.symmetric(horizontal: 14),
                          shape: RoundedRectangleBorder(
                            borderRadius: BorderRadius.circular(12),
                          ),
                        ),
                        child: Text(
                          _isTriggering ? 'Memproses...' : 'Tes Tombol',
                          style: const TextStyle(
                            fontSize: 12,
                            fontWeight: FontWeight.w800,
                          ),
                        ),
                      ),
                      const SizedBox(width: 8),
                      Flexible(
                        child: Text(
                          isStandby
                              ? '✓ Monitoring Aktif'
                              : '⚠️ Perlu Pengecekan',
                          maxLines: 1,
                          overflow: TextOverflow.ellipsis,
                          style: const TextStyle(
                            fontSize: 11.5,
                            fontWeight: FontWeight.w600,
                            color: BemsColors.slate500,
                          ),
                        ),
                      ),
                    ],
                  ),
          ),
        ],
      ),
    );
  }
}

class _StatusPill extends StatelessWidget {
  final String label;
  final Color bg;
  final Color border;
  final Color fg;
  final Color? dotColor;
  final IconData? icon;

  const _StatusPill({
    required this.label,
    required this.bg,
    required this.border,
    required this.fg,
    this.dotColor,
    this.icon,
  });

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
      decoration: BoxDecoration(
        color: bg,
        borderRadius: BorderRadius.circular(999),
        border: Border.all(color: border),
      ),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          if (dotColor != null) ...[
            Container(
              width: 6,
              height: 6,
              decoration: BoxDecoration(color: dotColor, shape: BoxShape.circle),
            ),
            const SizedBox(width: 4),
          ],
          if (icon != null) ...[
            Icon(icon, size: 12, color: fg),
            const SizedBox(width: 4),
          ],
          Text(
            label,
            style: TextStyle(
              fontSize: 10,
              fontWeight: FontWeight.w800,
              color: fg,
            ),
          ),
        ],
      ),
    );
  }
}
