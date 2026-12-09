import 'package:flutter/material.dart';
import 'package:flutter/services.dart';

import '../../core/config/app_config.dart';
import '../../core/theme/bems_theme.dart';
import '../../models/bems_models.dart';

class IoTSimulatorModal extends StatefulWidget {
  final List<Device> devices;
  final Future<int> Function(String deviceUid) onTrigger;
  final Future<void> Function(String deviceUid) onHeartbeat;

  const IoTSimulatorModal({
    super.key,
    required this.devices,
    required this.onTrigger,
    required this.onHeartbeat,
  });

  @override
  State<IoTSimulatorModal> createState() => _IoTSimulatorModalState();
}

class _IoTSimulatorModalState extends State<IoTSimulatorModal> {
  late String _selectedUid;
  bool _isLoading = false;
  int? _lastLatency;
  String _logMessage = 'Simulator siap dioperasikan.';
  bool _copied = false;

  @override
  void initState() {
    super.initState();
    _selectedUid =
        widget.devices.isNotEmpty ? widget.devices.first.deviceUid : 'ESPC32-B';
  }

  String get _curlExample =>
      'curl -X POST http://localhost:3000/api/v1/emergency/trigger \\\n'
      '  -H "Content-Type: application/json" \\\n'
      '  -H "X-Device-Token: ${AppConfig.deviceAuthSecret}" \\\n'
      '  -d \'{"device_uid": "$_selectedUid"}\'';

  Future<void> _handleTrigger() async {
    setState(() {
      _isLoading = true;
      _logMessage =
          'Mengirim payload darurat HTTP POST untuk $_selectedUid...';
    });
    Navigator.of(context).pop();
    await widget.onTrigger(_selectedUid);
  }

  Future<void> _handleHeartbeat() async {
    setState(() {
      _isLoading = true;
      _logMessage = 'Mengirim heartbeat ping untuk $_selectedUid...';
    });
    try {
      final sw = Stopwatch()..start();
      await widget.onHeartbeat(_selectedUid);
      sw.stop();
      if (mounted) {
        setState(() {
          _lastLatency = sw.elapsedMilliseconds;
          _logMessage =
              'Detak jantung berhasil diterima server untuk $_selectedUid.';
        });
      }
    } catch (e) {
      if (mounted) {
        setState(() => _logMessage = 'Gagal: $e');
      }
    } finally {
      if (mounted) setState(() => _isLoading = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    return Dialog(
      insetPadding: const EdgeInsets.symmetric(horizontal: 14, vertical: 20),
      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(24)),
      clipBehavior: Clip.antiAlias,
      child: ConstrainedBox(
        constraints: BoxConstraints(
          maxWidth: 620,
          maxHeight: MediaQuery.of(context).size.height * 0.9,
        ),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            // Header
            Container(
              color: BemsColors.police900,
              padding: const EdgeInsets.all(18),
              child: Row(
                children: [
                  Container(
                    width: 40,
                    height: 40,
                    decoration: BoxDecoration(
                      color: Colors.white.withValues(alpha: 0.1),
                      borderRadius: BorderRadius.circular(12),
                      border: Border.all(
                          color: BemsColors.amber400.withValues(alpha: 0.4)),
                    ),
                    child: const Icon(Icons.memory,
                        color: BemsColors.amber400, size: 22),
                  ),
                  const SizedBox(width: 12),
                  const Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          'Simulator Modul Perangkat IoT ESP32-C3',
                          style: TextStyle(
                            fontSize: 15,
                            fontWeight: FontWeight.w800,
                            color: Colors.white,
                          ),
                        ),
                        Text(
                          'Uji fungsional transmisi sinyal dan latensi penerimaan',
                          style: TextStyle(
                            fontSize: 11.5,
                            color: Color(0xCCBFDBFE),
                          ),
                        ),
                      ],
                    ),
                  ),
                  IconButton(
                    onPressed: () => Navigator.of(context).pop(),
                    icon: const Icon(Icons.close, color: BemsColors.slate400),
                  ),
                ],
              ),
            ),

            // Body
            Flexible(
              child: SingleChildScrollView(
                padding: const EdgeInsets.all(18),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.stretch,
                  children: [
                    const Text(
                      'PILIH UNIT PERANGKAT / BANK TARGET:',
                      style: TextStyle(
                        fontSize: 11,
                        fontWeight: FontWeight.w800,
                        color: BemsColors.slate700,
                      ),
                    ),
                    const SizedBox(height: 6),
                    DropdownButtonFormField<String>(
                      initialValue: widget.devices.any((d) => d.deviceUid == _selectedUid)
                          ? _selectedUid
                          : (widget.devices.isNotEmpty
                              ? widget.devices.first.deviceUid
                              : null),
                      isExpanded: true,
                      decoration: InputDecoration(
                        filled: true,
                        fillColor: BemsColors.slate50,
                        contentPadding: const EdgeInsets.symmetric(
                            horizontal: 12, vertical: 10),
                        border: OutlineInputBorder(
                          borderRadius: BorderRadius.circular(12),
                          borderSide:
                              const BorderSide(color: BemsColors.slate300),
                        ),
                      ),
                      items: widget.devices.map((d) {
                        return DropdownMenuItem(
                          value: d.deviceUid,
                          child: Text(
                            '${d.deviceUid} — ${d.bank.name} (${d.bank.branchName}) [${d.status.toApiString()}]',
                            overflow: TextOverflow.ellipsis,
                            style: const TextStyle(
                              fontSize: 12.5,
                              fontWeight: FontWeight.w600,
                            ),
                          ),
                        );
                      }).toList(),
                      onChanged: (v) {
                        if (v != null) setState(() => _selectedUid = v);
                      },
                    ),
                    const SizedBox(height: 14),

                    // Hardware Connection Info
                    Container(
                      padding: const EdgeInsets.all(14),
                      decoration: BoxDecoration(
                        color: BemsColors.slate50,
                        borderRadius: BorderRadius.circular(14),
                        border: Border.all(color: BemsColors.police100),
                      ),
                      child: const Row(
                        children: [
                          Icon(Icons.podcasts,
                              size: 24, color: BemsColors.emerald600),
                          SizedBox(width: 12),
                          Expanded(
                            child: Column(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                Text(
                                  'Mode Transmisi Nirkabel Cloud & Realtime',
                                  style: TextStyle(
                                    fontSize: 12.5,
                                    fontWeight: FontWeight.w800,
                                    color: BemsColors.slate900,
                                  ),
                                ),
                                SizedBox(height: 2),
                                Text(
                                  'Perangkat fisik ESP32-C3 mengirim sinyal via Wi-Fi HTTPS/Supabase langsung ke smartphone operator dengan latensi < 2 detik.',
                                  style: TextStyle(
                                    fontSize: 11,
                                    color: BemsColors.slate500,
                                  ),
                                ),
                              ],
                            ),
                          ),
                        ],
                      ),
                    ),
                    const SizedBox(height: 14),

                    // Action Buttons
                    Row(
                      children: [
                        Expanded(
                          child: ElevatedButton(
                            onPressed: _isLoading ? null : _handleTrigger,
                            style: ElevatedButton.styleFrom(
                              backgroundColor: BemsColors.red600,
                              foregroundColor: Colors.white,
                              padding: const EdgeInsets.symmetric(
                                  vertical: 14, horizontal: 10),
                              shape: RoundedRectangleBorder(
                                borderRadius: BorderRadius.circular(14),
                              ),
                            ),
                            child: const Column(
                              children: [
                                Row(
                                  mainAxisAlignment: MainAxisAlignment.center,
                                  children: [
                                    Icon(Icons.warning_amber_rounded, size: 18),
                                    SizedBox(width: 6),
                                    Flexible(
                                      child: Text(
                                        'Tekan Darurat',
                                        overflow: TextOverflow.ellipsis,
                                        style: TextStyle(
                                          fontSize: 13,
                                          fontWeight: FontWeight.w800,
                                        ),
                                      ),
                                    ),
                                  ],
                                ),
                                SizedBox(height: 3),
                                Text(
                                  'Kirim Panic Trigger',
                                  style: TextStyle(
                                      fontSize: 10.5, color: BemsColors.red100),
                                ),
                              ],
                            ),
                          ),
                        ),
                        const SizedBox(width: 10),
                        Expanded(
                          child: ElevatedButton(
                            onPressed: _isLoading ? null : _handleHeartbeat,
                            style: ElevatedButton.styleFrom(
                              backgroundColor: BemsColors.police900,
                              foregroundColor: Colors.white,
                              padding: const EdgeInsets.symmetric(
                                  vertical: 14, horizontal: 10),
                              shape: RoundedRectangleBorder(
                                borderRadius: BorderRadius.circular(14),
                                side: BorderSide(
                                    color: BemsColors.amber400
                                        .withValues(alpha: 0.35)),
                              ),
                            ),
                            child: const Column(
                              children: [
                                Row(
                                  mainAxisAlignment: MainAxisAlignment.center,
                                  children: [
                                    Icon(Icons.podcasts,
                                        size: 18, color: BemsColors.amber400),
                                    SizedBox(width: 6),
                                    Flexible(
                                      child: Text(
                                        'Kirim Ping',
                                        overflow: TextOverflow.ellipsis,
                                        style: TextStyle(
                                          fontSize: 13,
                                          fontWeight: FontWeight.w800,
                                        ),
                                      ),
                                    ),
                                  ],
                                ),
                                SizedBox(height: 3),
                                Text(
                                  'Heartbeat 5 Menit',
                                  style: TextStyle(
                                      fontSize: 10.5,
                                      color: Color(0xFFBFDBFE)),
                                ),
                              ],
                            ),
                          ),
                        ),
                      ],
                    ),
                    const SizedBox(height: 14),

                    // Telemetry Console
                    Container(
                      padding: const EdgeInsets.all(14),
                      decoration: BoxDecoration(
                        color: BemsColors.slate900,
                        borderRadius: BorderRadius.circular(14),
                        border: Border.all(color: BemsColors.slate800),
                      ),
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Container(
                            padding: const EdgeInsets.only(bottom: 8),
                            margin: const EdgeInsets.only(bottom: 8),
                            decoration: const BoxDecoration(
                              border: Border(
                                  bottom:
                                      BorderSide(color: BemsColors.slate800)),
                            ),
                            child: Row(
                              mainAxisAlignment: MainAxisAlignment.spaceBetween,
                              children: [
                                const Row(
                                  children: [
                                    Icon(Icons.terminal,
                                        size: 15, color: BemsColors.emerald500),
                                    SizedBox(width: 6),
                                    Text(
                                      'Telemetry Console',
                                      style: TextStyle(
                                        fontSize: 11.5,
                                        fontFamily: 'monospace',
                                        color: BemsColors.slate400,
                                      ),
                                    ),
                                  ],
                                ),
                                if (_lastLatency != null)
                                  Container(
                                    padding: const EdgeInsets.symmetric(
                                        horizontal: 7, vertical: 2),
                                    decoration: BoxDecoration(
                                      color: BemsColors.emerald950,
                                      borderRadius: BorderRadius.circular(5),
                                      border: Border.all(
                                          color: BemsColors.emerald500
                                              .withValues(alpha: 0.35)),
                                    ),
                                    child: Text(
                                      'Latensi: $_lastLatency ms',
                                      style: const TextStyle(
                                        fontSize: 10.5,
                                        fontFamily: 'monospace',
                                        color: BemsColors.emerald300,
                                      ),
                                    ),
                                  ),
                              ],
                            ),
                          ),
                          Text(
                            '> $_logMessage',
                            style: const TextStyle(
                              fontSize: 11.5,
                              fontFamily: 'monospace',
                              color: BemsColors.slate200,
                            ),
                          ),
                        ],
                      ),
                    ),
                    const SizedBox(height: 14),

                    // cURL Preview
                    Row(
                      mainAxisAlignment: MainAxisAlignment.spaceBetween,
                      children: [
                        const Text(
                          'PERINTAH UJI VIA TERMINAL (CURL):',
                          style: TextStyle(
                            fontSize: 10.5,
                            fontWeight: FontWeight.w800,
                            color: BemsColors.slate600,
                          ),
                        ),
                        InkWell(
                          onTap: () {
                            Clipboard.setData(ClipboardData(text: _curlExample));
                            setState(() => _copied = true);
                            Future.delayed(const Duration(seconds: 2), () {
                              if (mounted) setState(() => _copied = false);
                            });
                          },
                          child: Row(
                            children: [
                              Icon(
                                _copied ? Icons.check : Icons.copy,
                                size: 13,
                                color: _copied
                                    ? BemsColors.emerald600
                                    : BemsColors.police700,
                              ),
                              const SizedBox(width: 4),
                              Text(
                                _copied ? 'Tersalin' : 'Salin Perintah',
                                style: const TextStyle(
                                  fontSize: 11,
                                  fontWeight: FontWeight.w700,
                                  color: BemsColors.police700,
                                ),
                              ),
                            ],
                          ),
                        ),
                      ],
                    ),
                    const SizedBox(height: 6),
                    Container(
                      padding: const EdgeInsets.all(10),
                      decoration: BoxDecoration(
                        color: BemsColors.slate100,
                        borderRadius: BorderRadius.circular(10),
                        border: Border.all(color: BemsColors.slate200),
                      ),
                      child: SingleChildScrollView(
                        scrollDirection: Axis.horizontal,
                        child: Text(
                          _curlExample,
                          style: const TextStyle(
                            fontSize: 10.5,
                            fontFamily: 'monospace',
                            color: BemsColors.slate800,
                          ),
                        ),
                      ),
                    ),
                  ],
                ),
              ),
            ),

            Container(
              padding: const EdgeInsets.symmetric(horizontal: 18, vertical: 12),
              decoration: const BoxDecoration(
                color: BemsColors.slate50,
                border: Border(top: BorderSide(color: BemsColors.slate200)),
              ),
              child: Row(
                mainAxisAlignment: MainAxisAlignment.end,
                children: [
                  ElevatedButton(
                    onPressed: () => Navigator.of(context).pop(),
                    style: ElevatedButton.styleFrom(
                      backgroundColor: BemsColors.slate200,
                      foregroundColor: BemsColors.slate700,
                      elevation: 0,
                      shape: RoundedRectangleBorder(
                        borderRadius: BorderRadius.circular(10),
                      ),
                    ),
                    child: const Text('Tutup',
                        style: TextStyle(
                            fontSize: 12, fontWeight: FontWeight.w700)),
                  ),
                ],
              ),
            ),
          ],
        ),
      ),
    );
  }
}
