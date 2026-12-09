import 'package:flutter/material.dart';

import '../../core/theme/bems_theme.dart';
import '../../models/bems_models.dart';

class ResetModal extends StatefulWidget {
  final Device device;
  final String defaultOperatorName;
  final Future<void> Function(
      String deviceUid, String operatorName, String notes) onConfirm;

  const ResetModal({
    super.key,
    required this.device,
    required this.defaultOperatorName,
    required this.onConfirm,
  });

  @override
  State<ResetModal> createState() => _ResetModalState();
}

class _ResetModalState extends State<ResetModal> {
  late final TextEditingController _operatorCtrl;
  final TextEditingController _notesCtrl = TextEditingController(
    text:
        'Unit Patroli Samapta tiba di lokasi, situasi telah dipastikan aman terkendali.',
  );
  bool _isSubmitting = false;

  static const List<String> _quickTemplates = [
    'Unit Patroli Samapta tiba di lokasi, situasi telah dipastikan aman terkendali.',
    'Konfirmasi via telepon darurat: Tombol tersenggol tidak sengaja oleh teller.',
    'Uji coba simulasi kesiapsiagaan internal bank dan Polresta.',
  ];

  @override
  void initState() {
    super.initState();
    _operatorCtrl = TextEditingController(text: widget.defaultOperatorName);
  }

  @override
  void dispose() {
    _operatorCtrl.dispose();
    _notesCtrl.dispose();
    super.dispose();
  }

  Future<void> _submit() async {
    if (_operatorCtrl.text.trim().isEmpty || _notesCtrl.text.trim().isEmpty) {
      return;
    }
    setState(() => _isSubmitting = true);
    try {
      await widget.onConfirm(
        widget.device.deviceUid,
        _operatorCtrl.text.trim(),
        _notesCtrl.text.trim(),
      );
      if (mounted) Navigator.of(context).pop();
    } finally {
      if (mounted) setState(() => _isSubmitting = false);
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
          maxWidth: 500,
          maxHeight: MediaQuery.of(context).size.height * 0.9,
        ),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            // Header
            Container(
              color: BemsColors.police950,
              padding: const EdgeInsets.all(18),
              child: Row(
                children: [
                  Container(
                    width: 40,
                    height: 40,
                    decoration: BoxDecoration(
                      color: BemsColors.red600,
                      borderRadius: BorderRadius.circular(12),
                    ),
                    child: const Icon(Icons.security,
                        color: Colors.white, size: 22),
                  ),
                  const SizedBox(width: 12),
                  const Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          'Form Tindak Lanjut Insiden',
                          style: TextStyle(
                            fontSize: 15.5,
                            fontWeight: FontWeight.w800,
                            color: Colors.white,
                          ),
                        ),
                        Text(
                          'Konfirmasi penyelesaian darurat perbankan',
                          style: TextStyle(
                            fontSize: 11.5,
                            color: BemsColors.slate300,
                          ),
                        ),
                      ],
                    ),
                  ),
                  IconButton(
                    onPressed:
                        _isSubmitting ? null : () => Navigator.of(context).pop(),
                    icon: const Icon(Icons.close, color: BemsColors.slate400),
                  ),
                ],
              ),
            ),

            // Form Body
            Flexible(
              child: SingleChildScrollView(
                padding: const EdgeInsets.all(18),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.stretch,
                  children: [
                    // Target Bank Info
                    Container(
                      padding: const EdgeInsets.all(14),
                      decoration: BoxDecoration(
                        color: BemsColors.slate50,
                        borderRadius: BorderRadius.circular(14),
                        border: Border.all(color: BemsColors.slate200),
                      ),
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Row(
                            mainAxisAlignment: MainAxisAlignment.spaceBetween,
                            children: [
                              const Text('Lokasi Bank:',
                                  style: TextStyle(
                                      fontSize: 11.5,
                                      color: BemsColors.slate500)),
                              Text(
                                widget.device.deviceUid,
                                style: const TextStyle(
                                  fontSize: 11.5,
                                  fontFamily: 'monospace',
                                  fontWeight: FontWeight.w800,
                                  color: BemsColors.police700,
                                ),
                              ),
                            ],
                          ),
                          const SizedBox(height: 4),
                          Text(
                            widget.device.bank.name,
                            style: const TextStyle(
                              fontSize: 14,
                              fontWeight: FontWeight.w800,
                              color: BemsColors.slate900,
                            ),
                          ),
                          Text(
                            widget.device.bank.branchName,
                            style: const TextStyle(
                                fontSize: 12, color: BemsColors.slate600),
                          ),
                          const SizedBox(height: 4),
                          Text(
                            widget.device.bank.address,
                            style: const TextStyle(
                                fontSize: 11, color: BemsColors.slate500),
                          ),
                        ],
                      ),
                    ),
                    const SizedBox(height: 14),

                    const Text(
                      'NAMA OPERATOR PENANGGUNG JAWAB',
                      style: TextStyle(
                        fontSize: 11,
                        fontWeight: FontWeight.w800,
                        color: BemsColors.slate700,
                      ),
                    ),
                    const SizedBox(height: 6),
                    TextField(
                      controller: _operatorCtrl,
                      style: const TextStyle(
                          fontSize: 13.5, color: BemsColors.slate800),
                      decoration: InputDecoration(
                        hintText: 'Contoh: Admin SPKT',
                        contentPadding: const EdgeInsets.symmetric(
                            horizontal: 14, vertical: 12),
                        border: OutlineInputBorder(
                          borderRadius: BorderRadius.circular(12),
                          borderSide:
                              const BorderSide(color: BemsColors.slate300),
                        ),
                      ),
                    ),
                    const SizedBox(height: 14),

                    const Text(
                      'CATATAN DISPOSISI & PENANGANAN LAPANGAN',
                      style: TextStyle(
                        fontSize: 11,
                        fontWeight: FontWeight.w800,
                        color: BemsColors.slate700,
                      ),
                    ),
                    const SizedBox(height: 6),
                    TextField(
                      controller: _notesCtrl,
                      maxLines: 3,
                      style: const TextStyle(
                          fontSize: 13.5, color: BemsColors.slate800),
                      decoration: InputDecoration(
                        hintText:
                            'Jelaskan tindakan yang telah diambil petugas...',
                        contentPadding: const EdgeInsets.all(12),
                        border: OutlineInputBorder(
                          borderRadius: BorderRadius.circular(12),
                          borderSide:
                              const BorderSide(color: BemsColors.slate300),
                        ),
                      ),
                    ),
                    const SizedBox(height: 12),

                    const Text(
                      'Pilihan Cepat Catatan:',
                      style: TextStyle(
                        fontSize: 11,
                        fontWeight: FontWeight.w700,
                        color: BemsColors.slate500,
                      ),
                    ),
                    const SizedBox(height: 6),
                    ..._quickTemplates.map((tpl) {
                      return Padding(
                        padding: const EdgeInsets.only(bottom: 5),
                        child: InkWell(
                          onTap: () => setState(() => _notesCtrl.text = tpl),
                          borderRadius: BorderRadius.circular(8),
                          child: Container(
                            padding: const EdgeInsets.symmetric(
                                horizontal: 10, vertical: 8),
                            decoration: BoxDecoration(
                              color: BemsColors.slate50,
                              borderRadius: BorderRadius.circular(8),
                              border: Border.all(color: BemsColors.slate200),
                            ),
                            child: Text(
                              '• $tpl',
                              maxLines: 1,
                              overflow: TextOverflow.ellipsis,
                              style: const TextStyle(
                                fontSize: 11,
                                color: BemsColors.slate700,
                              ),
                            ),
                          ),
                        ),
                      );
                    }),
                    const SizedBox(height: 12),

                    Row(
                      mainAxisAlignment: MainAxisAlignment.end,
                      children: [
                        OutlinedButton(
                          onPressed: _isSubmitting
                              ? null
                              : () => Navigator.of(context).pop(),
                          style: OutlinedButton.styleFrom(
                            foregroundColor: BemsColors.slate700,
                            side: const BorderSide(color: BemsColors.slate300),
                            padding: const EdgeInsets.symmetric(
                                horizontal: 16, vertical: 12),
                            shape: RoundedRectangleBorder(
                              borderRadius: BorderRadius.circular(12),
                            ),
                          ),
                          child: const Text('Batal',
                              style: TextStyle(fontSize: 12)),
                        ),
                        const SizedBox(width: 8),
                        ElevatedButton.icon(
                          onPressed: _isSubmitting ? null : _submit,
                          style: ElevatedButton.styleFrom(
                            backgroundColor: BemsColors.police900,
                            foregroundColor: Colors.white,
                            padding: const EdgeInsets.symmetric(
                                horizontal: 16, vertical: 12),
                            shape: RoundedRectangleBorder(
                              borderRadius: BorderRadius.circular(12),
                              side: BorderSide(
                                  color: BemsColors.amber400
                                      .withValues(alpha: 0.35)),
                            ),
                          ),
                          icon: _isSubmitting
                              ? const SizedBox(
                                  width: 14,
                                  height: 14,
                                  child: CircularProgressIndicator(
                                      strokeWidth: 2,
                                      color: BemsColors.amber400),
                                )
                              : const Icon(Icons.check_circle_outline,
                                  size: 16, color: BemsColors.amber400),
                          label: Text(
                            _isSubmitting
                                ? 'Menyimpan...'
                                : 'Selesaikan & Reset ke Standby',
                            style: const TextStyle(
                                fontSize: 12, fontWeight: FontWeight.w800),
                          ),
                        ),
                      ],
                    ),
                  ],
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }
}
