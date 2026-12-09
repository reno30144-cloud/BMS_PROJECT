import 'package:flutter/material.dart';

import '../../core/theme/bems_theme.dart';
import '../../models/bems_models.dart';

class HistoryTab extends StatefulWidget {
  final List<EmergencyLog> logs;
  final Future<({bool success, String message})> Function()? onClearLogs;
  final bool canDelete;

  const HistoryTab({
    super.key,
    required this.logs,
    this.onClearLogs,
    this.canDelete = false,
  });

  @override
  State<HistoryTab> createState() => _HistoryTabState();
}

class _HistoryTabState extends State<HistoryTab> {
  String _formatTime(String? iso) {
    if (iso == null || iso.isEmpty) return '-';
    final dt = DateTime.tryParse(iso)?.toLocal();
    if (dt == null) return '-';
    const months = [
      'Jan',
      'Feb',
      'Mar',
      'Apr',
      'Mei',
      'Jun',
      'Jul',
      'Agu',
      'Sep',
      'Okt',
      'Nov',
      'Des'
    ];
    String two(int n) => n.toString().padLeft(2, '0');
    return '${dt.day} ${months[dt.month - 1]} ${dt.year}, ${two(dt.hour)}:${two(dt.minute)}:${two(dt.second)} WIB';
  }

  Future<void> _showClearConfirmDialog() async {
    if (!widget.canDelete || widget.onClearLogs == null) return;
    bool isClearing = false;

    await showDialog<void>(
      context: context,
      builder: (ctx) {
        return StatefulBuilder(
          builder: (ctx, setDialogState) {
            return AlertDialog(
              shape: RoundedRectangleBorder(
                  borderRadius: BorderRadius.circular(20)),
              contentPadding: const EdgeInsets.all(20),
              content: Column(
                mainAxisSize: MainAxisSize.min,
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Row(
                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                    children: [
                      Container(
                        width: 40,
                        height: 40,
                        decoration: BoxDecoration(
                          color: BemsColors.red100,
                          borderRadius: BorderRadius.circular(12),
                        ),
                        child: const Icon(Icons.warning_amber_rounded,
                            color: BemsColors.red600),
                      ),
                      IconButton(
                        onPressed:
                            isClearing ? null : () => Navigator.of(ctx).pop(),
                        icon: const Icon(Icons.close, color: BemsColors.slate400),
                      ),
                    ],
                  ),
                  const SizedBox(height: 12),
                  const Text(
                    'Bersihkan Seluruh Riwayat Log Insiden?',
                    style: TextStyle(
                      fontSize: 15.5,
                      fontWeight: FontWeight.w800,
                      color: BemsColors.slate900,
                    ),
                  ),
                  const SizedBox(height: 6),
                  Text(
                    'Tindakan ini akan menghapus ${widget.logs.length} catatan log insiden secara permanen dari basis data sistem. Riwayat yang sudah dihapus tidak dapat dipulihkan kembali.',
                    style: const TextStyle(
                      fontSize: 12,
                      color: BemsColors.slate500,
                      height: 1.45,
                    ),
                  ),
                  const SizedBox(height: 18),
                  Row(
                    mainAxisAlignment: MainAxisAlignment.end,
                    children: [
                      OutlinedButton(
                        onPressed:
                            isClearing ? null : () => Navigator.of(ctx).pop(),
                        style: OutlinedButton.styleFrom(
                          foregroundColor: BemsColors.slate600,
                          side: const BorderSide(color: BemsColors.slate200),
                          shape: RoundedRectangleBorder(
                            borderRadius: BorderRadius.circular(12),
                          ),
                        ),
                        child: const Text('Batal',
                            style: TextStyle(fontSize: 12)),
                      ),
                      const SizedBox(width: 8),
                      ElevatedButton.icon(
                        onPressed: isClearing
                            ? null
                            : () async {
                                setDialogState(() => isClearing = true);
                                await widget.onClearLogs!();
                                if (ctx.mounted) Navigator.of(ctx).pop();
                              },
                        style: ElevatedButton.styleFrom(
                          backgroundColor: BemsColors.red600,
                          foregroundColor: Colors.white,
                          shape: RoundedRectangleBorder(
                            borderRadius: BorderRadius.circular(12),
                          ),
                        ),
                        icon: isClearing
                            ? const SizedBox(
                                width: 14,
                                height: 14,
                                child: CircularProgressIndicator(
                                    strokeWidth: 2, color: Colors.white),
                              )
                            : const Icon(Icons.delete_outline, size: 16),
                        label: Text(
                          isClearing ? 'Menghapus...' : 'Ya, Bersihkan Log',
                          style: const TextStyle(
                              fontSize: 12, fontWeight: FontWeight.w700),
                        ),
                      ),
                    ],
                  ),
                ],
              ),
            );
          },
        );
      },
    );
  }

  @override
  Widget build(BuildContext context) {
    return ListView(
      padding: const EdgeInsets.fromLTRB(12, 12, 12, 92),
      children: [
        // Header Jejak Audit
        Container(
          padding: const EdgeInsets.all(16),
          decoration: BoxDecoration(
            color: Colors.white,
            borderRadius: BorderRadius.circular(18),
            border: Border.all(color: BemsColors.slate200),
          ),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              const Text(
                'Jejak Audit & Log Insiden Darurat',
                style: TextStyle(
                  fontSize: 16,
                  fontWeight: FontWeight.w800,
                  color: BemsColors.slate900,
                ),
              ),
              const SizedBox(height: 4),
              const Text(
                'Rekam jejak setiap sinyal panic button yang masuk dan disposisi penanganan oleh petugas SPKT Polresta',
                style: TextStyle(fontSize: 12, color: BemsColors.slate500),
              ),
              const SizedBox(height: 12),
              Wrap(
                spacing: 8,
                runSpacing: 8,
                crossAxisAlignment: WrapCrossAlignment.center,
                children: [
                  Container(
                    padding:
                        const EdgeInsets.symmetric(horizontal: 10, vertical: 6),
                    decoration: BoxDecoration(
                      color: BemsColors.slate100,
                      borderRadius: BorderRadius.circular(10),
                    ),
                    child: Text(
                      '${widget.logs.length} Total Catatan',
                      style: const TextStyle(
                        fontSize: 11.5,
                        fontFamily: 'monospace',
                        fontWeight: FontWeight.w800,
                        color: BemsColors.slate700,
                      ),
                    ),
                  ),
                  if (widget.logs.isNotEmpty &&
                      widget.onClearLogs != null &&
                      widget.canDelete)
                    OutlinedButton.icon(
                      onPressed: _showClearConfirmDialog,
                      style: OutlinedButton.styleFrom(
                        backgroundColor: BemsColors.red50,
                        foregroundColor: BemsColors.red600,
                        side: const BorderSide(color: BemsColors.red400),
                        padding: const EdgeInsets.symmetric(
                            horizontal: 12, vertical: 6),
                        minimumSize: const Size(0, 32),
                        shape: RoundedRectangleBorder(
                          borderRadius: BorderRadius.circular(10),
                        ),
                      ),
                      icon: const Icon(Icons.delete_outline, size: 15),
                      label: const Text(
                        'Bersihkan Log',
                        style: TextStyle(
                            fontSize: 11.5, fontWeight: FontWeight.w700),
                      ),
                    ),
                ],
              ),
            ],
          ),
        ),
        const SizedBox(height: 14),

        if (widget.logs.isEmpty)
          Container(
            padding: const EdgeInsets.all(36),
            decoration: BoxDecoration(
              color: Colors.white,
              borderRadius: BorderRadius.circular(18),
              border: Border.all(color: BemsColors.slate200),
            ),
            child: const Column(
              children: [
                Icon(Icons.history, size: 46, color: BemsColors.slate300),
                SizedBox(height: 10),
                Text(
                  'Belum ada riwayat insiden darurat',
                  style: TextStyle(
                    fontSize: 14,
                    fontWeight: FontWeight.w700,
                    color: BemsColors.slate600,
                  ),
                ),
                SizedBox(height: 4),
                Text(
                  'Catatan log bersih. Setiap kali tombol bahaya ditekan, log insiden akan dicatat secara otomatis di sini.',
                  textAlign: TextAlign.center,
                  style: TextStyle(fontSize: 12, color: BemsColors.slate400),
                ),
              ],
            ),
          )
        else
          ...widget.logs.map((log) {
            final isResolved =
                log.resolvedAt != null && log.resolvedAt!.isNotEmpty;
            return Container(
              margin: const EdgeInsets.only(bottom: 10),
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
                            horizontal: 9, vertical: 4),
                        decoration: BoxDecoration(
                          color: isResolved
                              ? BemsColors.emerald50
                              : BemsColors.red50,
                          borderRadius: BorderRadius.circular(999),
                          border: Border.all(
                            color: isResolved
                                ? BemsColors.emerald300
                                : BemsColors.red400,
                          ),
                        ),
                        child: Row(
                          mainAxisSize: MainAxisSize.min,
                          children: [
                            Icon(
                              isResolved
                                  ? Icons.check_circle_outline
                                  : Icons.security,
                              size: 13,
                              color: isResolved
                                  ? BemsColors.emerald700
                                  : BemsColors.red700,
                            ),
                            const SizedBox(width: 5),
                            Text(
                              isResolved
                                  ? 'SELESAI DITANGANI'
                                  : 'SEDANG BERLANGSUNG',
                              style: TextStyle(
                                fontSize: 10,
                                fontWeight: FontWeight.w800,
                                color: isResolved
                                    ? BemsColors.emerald700
                                    : BemsColors.red700,
                              ),
                            ),
                          ],
                        ),
                      ),
                      Text(
                        log.operatorName ?? 'Petugas SPKT',
                        style: const TextStyle(
                          fontSize: 11.5,
                          fontWeight: FontWeight.w700,
                          color: BemsColors.slate700,
                        ),
                      ),
                    ],
                  ),
                  const SizedBox(height: 10),
                  Text(
                    log.bankName,
                    style: const TextStyle(
                      fontSize: 14.5,
                      fontWeight: FontWeight.w800,
                      color: BemsColors.slate900,
                    ),
                  ),
                  Text(
                    log.branchName,
                    style: const TextStyle(
                      fontSize: 12,
                      fontWeight: FontWeight.w600,
                      color: BemsColors.police700,
                    ),
                  ),
                  const SizedBox(height: 8),
                  Row(
                    children: [
                      const Icon(Icons.access_time,
                          size: 13, color: BemsColors.slate400),
                      const SizedBox(width: 5),
                      Text(
                        'Kejadian: ${_formatTime(log.triggeredAt)}',
                        style: const TextStyle(
                          fontSize: 11,
                          fontFamily: 'monospace',
                          color: BemsColors.slate600,
                        ),
                      ),
                    ],
                  ),
                  const SizedBox(height: 4),
                  if (isResolved) ...[
                    Row(
                      children: [
                        const Icon(Icons.task_alt,
                            size: 13, color: BemsColors.emerald600),
                        const SizedBox(width: 5),
                        Expanded(
                          child: Text(
                            'Selesai: ${_formatTime(log.resolvedAt)}',
                            style: const TextStyle(
                              fontSize: 11,
                              fontFamily: 'monospace',
                              color: BemsColors.slate700,
                            ),
                          ),
                        ),
                      ],
                    ),
                    if (log.resolutionNotes != null &&
                        log.resolutionNotes!.isNotEmpty) ...[
                      const SizedBox(height: 4),
                      Text(
                        '"${log.resolutionNotes}"',
                        style: const TextStyle(
                          fontSize: 11.5,
                          fontStyle: FontStyle.italic,
                          color: BemsColors.slate500,
                        ),
                      ),
                    ],
                  ] else
                    const Text(
                      'Belum direset',
                      style: TextStyle(
                        fontSize: 11,
                        fontStyle: FontStyle.italic,
                        color: BemsColors.slate400,
                      ),
                    ),
                ],
              ),
            );
          }),
      ],
    );
  }
}
