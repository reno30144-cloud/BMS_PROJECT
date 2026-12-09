import 'package:flutter/material.dart';

import '../../core/theme/bems_theme.dart';
import '../../models/bems_models.dart';
import '../../services/bems_api_service.dart';

class DeleteBankConfirmModal extends StatefulWidget {
  final Device device;
  final UserRole userRole;
  final Future<void> Function() onSuccess;

  const DeleteBankConfirmModal({
    super.key,
    required this.device,
    required this.userRole,
    required this.onSuccess,
  });

  @override
  State<DeleteBankConfirmModal> createState() => _DeleteBankConfirmModalState();
}

class _DeleteBankConfirmModalState extends State<DeleteBankConfirmModal> {
  bool _isDeleting = false;
  String? _errorMsg;
  String? _successMsg;

  Future<void> _handleDelete() async {
    setState(() {
      _isDeleting = true;
      _errorMsg = null;
      _successMsg = null;
    });

    final bankId = widget.device.bank.id.isNotEmpty
        ? widget.device.bank.id
        : widget.device.bankId;
    final res = await BemsApiService.instance.deleteBank(
      bankId: bankId,
      userRole: widget.userRole,
    );

    if (!mounted) return;
    if (!res.success) {
      setState(() {
        _isDeleting = false;
        _errorMsg = res.message;
      });
      return;
    }

    await widget.onSuccess();
    if (!mounted) return;
    setState(() {
      _isDeleting = false;
      _successMsg =
          'Data ${widget.device.bank.name} (${widget.device.bank.branchName}) berhasil dihapus.';
    });

    Future.delayed(const Duration(milliseconds: 450), () {
      if (mounted) Navigator.of(context).pop();
    });
  }

  @override
  Widget build(BuildContext context) {
    final bankName = widget.device.bank.name;
    final branchName = widget.device.bank.branchName;

    return Dialog(
      insetPadding: const EdgeInsets.symmetric(horizontal: 16, vertical: 20),
      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(24)),
      clipBehavior: Clip.antiAlias,
      child: ConstrainedBox(
        constraints: const BoxConstraints(maxWidth: 440),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            Container(
              padding: const EdgeInsets.all(16),
              decoration: const BoxDecoration(
                gradient: LinearGradient(
                  colors: [BemsColors.red600, BemsColors.red700],
                ),
              ),
              child: Row(
                children: [
                  Container(
                    width: 40,
                    height: 40,
                    decoration: BoxDecoration(
                      color: Colors.white.withValues(alpha: 0.2),
                      borderRadius: BorderRadius.circular(12),
                      border: Border.all(
                          color: Colors.white.withValues(alpha: 0.3)),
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
                          'TINDAKAN BERISIKO TINGGI',
                          style: TextStyle(
                            fontSize: 9.5,
                            fontWeight: FontWeight.w800,
                            letterSpacing: 0.8,
                            color: BemsColors.red100,
                          ),
                        ),
                        Text(
                          'Hapus Bank Mitra & Perangkat',
                          style: TextStyle(
                            fontSize: 15,
                            fontWeight: FontWeight.w800,
                            color: Colors.white,
                          ),
                        ),
                      ],
                    ),
                  ),
                  IconButton(
                    onPressed:
                        _isDeleting ? null : () => Navigator.of(context).pop(),
                    icon: const Icon(Icons.close, color: BemsColors.red100),
                  ),
                ],
              ),
            ),
            Padding(
              padding: const EdgeInsets.all(18),
              child: Column(
                mainAxisSize: MainAxisSize.min,
                children: [
                  if (_errorMsg != null)
                    Container(
                      padding: const EdgeInsets.all(12),
                      margin: const EdgeInsets.only(bottom: 12),
                      decoration: BoxDecoration(
                        color: BemsColors.red50,
                        borderRadius: BorderRadius.circular(12),
                        border: Border.all(color: BemsColors.red400),
                      ),
                      child: Row(
                        children: [
                          const Icon(Icons.warning_amber_rounded,
                              size: 16, color: BemsColors.red600),
                          const SizedBox(width: 8),
                          Expanded(
                            child: Text(_errorMsg!,
                                style: const TextStyle(
                                    fontSize: 11.5, color: BemsColors.red700)),
                          ),
                        ],
                      ),
                    ),
                  if (_successMsg != null)
                    Container(
                      padding: const EdgeInsets.all(12),
                      margin: const EdgeInsets.only(bottom: 12),
                      decoration: BoxDecoration(
                        color: BemsColors.emerald50,
                        borderRadius: BorderRadius.circular(12),
                        border: Border.all(color: BemsColors.emerald300),
                      ),
                      child: Row(
                        children: [
                          const Icon(Icons.check_circle_outline,
                              size: 16, color: BemsColors.emerald600),
                          const SizedBox(width: 8),
                          Expanded(
                            child: Text(_successMsg!,
                                style: const TextStyle(
                                    fontSize: 11.5,
                                    color: BemsColors.emerald800)),
                          ),
                        ],
                      ),
                    ),
                  Container(
                    width: 54,
                    height: 54,
                    decoration: const BoxDecoration(
                      color: BemsColors.red100,
                      shape: BoxShape.circle,
                    ),
                    child: const Icon(Icons.delete_outline,
                        color: BemsColors.red600, size: 28),
                  ),
                  const SizedBox(height: 12),
                  Text(
                    'Apakah Anda yakin ingin menghapus data $bankName cabang $branchName?',
                    textAlign: TextAlign.center,
                    style: const TextStyle(
                      fontSize: 13.5,
                      fontWeight: FontWeight.w700,
                      color: BemsColors.slate800,
                    ),
                  ),
                  const SizedBox(height: 6),
                  const Text(
                    'Tindakan ini juga akan menghapus koneksi perangkat IoT secara permanen dari sistem BEMS Polresta Bandar Lampung.',
                    textAlign: TextAlign.center,
                    style: TextStyle(fontSize: 11.5, color: BemsColors.slate500),
                  ),
                  const SizedBox(height: 14),
                  Container(
                    padding: const EdgeInsets.all(12),
                    decoration: BoxDecoration(
                      color: BemsColors.slate50,
                      borderRadius: BorderRadius.circular(12),
                      border: Border.all(color: BemsColors.slate200),
                    ),
                    child: Column(
                      children: [
                        Row(
                          mainAxisAlignment: MainAxisAlignment.spaceBetween,
                          children: [
                            const Text('Kantor Cabang:',
                                style: TextStyle(
                                    fontSize: 11.5,
                                    color: BemsColors.slate500)),
                            Text(branchName,
                                style: const TextStyle(
                                    fontSize: 11.5,
                                    fontWeight: FontWeight.w700,
                                    color: BemsColors.slate800)),
                          ],
                        ),
                        const Divider(height: 14, color: BemsColors.slate200),
                        Row(
                          mainAxisAlignment: MainAxisAlignment.spaceBetween,
                          children: [
                            const Text('Device UID IoT:',
                                style: TextStyle(
                                    fontSize: 11.5,
                                    color: BemsColors.slate500)),
                            Text(widget.device.deviceUid,
                                style: const TextStyle(
                                    fontSize: 11.5,
                                    fontFamily: 'monospace',
                                    fontWeight: FontWeight.w800,
                                    color: BemsColors.slate800)),
                          ],
                        ),
                      ],
                    ),
                  ),
                  const SizedBox(height: 16),
                  Row(
                    children: [
                      Expanded(
                        child: OutlinedButton(
                          onPressed: _isDeleting
                              ? null
                              : () => Navigator.of(context).pop(),
                          style: OutlinedButton.styleFrom(
                            foregroundColor: BemsColors.slate600,
                            side: const BorderSide(color: BemsColors.slate200),
                            padding: const EdgeInsets.symmetric(vertical: 12),
                            shape: RoundedRectangleBorder(
                              borderRadius: BorderRadius.circular(12),
                            ),
                          ),
                          child: const Text('Batal',
                              style: TextStyle(
                                  fontSize: 12, fontWeight: FontWeight.w700)),
                        ),
                      ),
                      const SizedBox(width: 10),
                      Expanded(
                        child: ElevatedButton.icon(
                          onPressed: _isDeleting ? null : _handleDelete,
                          style: ElevatedButton.styleFrom(
                            backgroundColor: BemsColors.red600,
                            foregroundColor: Colors.white,
                            padding: const EdgeInsets.symmetric(vertical: 12),
                            shape: RoundedRectangleBorder(
                              borderRadius: BorderRadius.circular(12),
                            ),
                          ),
                          icon: _isDeleting
                              ? const SizedBox(
                                  width: 14,
                                  height: 14,
                                  child: CircularProgressIndicator(
                                      strokeWidth: 2, color: Colors.white),
                                )
                              : const Icon(Icons.delete_outline, size: 16),
                          label: Text(
                            _isDeleting ? 'Menghapus...' : 'Hapus Permanen',
                            style: const TextStyle(
                                fontSize: 12, fontWeight: FontWeight.w700),
                          ),
                        ),
                      ),
                    ],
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

class DeletePolsekConfirmModal extends StatefulWidget {
  final PoliceStation polsek;
  final UserRole userRole;
  final Future<void> Function() onSuccess;

  const DeletePolsekConfirmModal({
    super.key,
    required this.polsek,
    required this.userRole,
    required this.onSuccess,
  });

  @override
  State<DeletePolsekConfirmModal> createState() =>
      _DeletePolsekConfirmModalState();
}

class _DeletePolsekConfirmModalState extends State<DeletePolsekConfirmModal> {
  bool _isDeleting = false;
  String? _errorMsg;
  String? _successMsg;

  Future<void> _handleDelete() async {
    setState(() {
      _isDeleting = true;
      _errorMsg = null;
      _successMsg = null;
    });

    final res = await BemsApiService.instance.deletePolsek(
      id: widget.polsek.id,
      userRole: widget.userRole,
    );

    if (!mounted) return;
    if (!res.success) {
      setState(() {
        _isDeleting = false;
        _errorMsg = res.message;
      });
      return;
    }

    await widget.onSuccess();
    if (!mounted) return;
    setState(() {
      _isDeleting = false;
      _successMsg =
          'Kantor ${widget.polsek.name} berhasil dihapus dari sistem.';
    });

    Future.delayed(const Duration(milliseconds: 600), () {
      if (mounted) Navigator.of(context).pop();
    });
  }

  @override
  Widget build(BuildContext context) {
    return Dialog(
      insetPadding: const EdgeInsets.symmetric(horizontal: 16, vertical: 20),
      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(24)),
      clipBehavior: Clip.antiAlias,
      child: ConstrainedBox(
        constraints: const BoxConstraints(maxWidth: 440),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            Container(
              color: BemsColors.police900,
              padding: const EdgeInsets.all(18),
              child: Row(
                children: [
                  Container(
                    width: 42,
                    height: 42,
                    decoration: BoxDecoration(
                      color: BemsColors.red500.withValues(alpha: 0.18),
                      borderRadius: BorderRadius.circular(14),
                      border: Border.all(
                          color: BemsColors.red500.withValues(alpha: 0.35)),
                    ),
                    child: const Icon(Icons.security,
                        color: BemsColors.red400, size: 22),
                  ),
                  const SizedBox(width: 12),
                  const Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          'KONFIRMASI PENGHAPUSAN',
                          style: TextStyle(
                            fontSize: 10,
                            fontWeight: FontWeight.w800,
                            letterSpacing: 0.8,
                            color: BemsColors.red400,
                          ),
                        ),
                        Text(
                          'Hapus Simpul Server Polsek',
                          style: TextStyle(
                            fontSize: 15,
                            fontWeight: FontWeight.w800,
                            color: Colors.white,
                          ),
                        ),
                      ],
                    ),
                  ),
                  IconButton(
                    onPressed:
                        _isDeleting ? null : () => Navigator.of(context).pop(),
                    icon: const Icon(Icons.close, color: BemsColors.slate400),
                  ),
                ],
              ),
            ),
            Padding(
              padding: const EdgeInsets.all(18),
              child: Column(
                mainAxisSize: MainAxisSize.min,
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  if (_errorMsg != null)
                    Container(
                      padding: const EdgeInsets.all(12),
                      margin: const EdgeInsets.only(bottom: 12),
                      decoration: BoxDecoration(
                        color: BemsColors.red50,
                        borderRadius: BorderRadius.circular(12),
                        border: Border.all(color: BemsColors.red400),
                      ),
                      child: Text(_errorMsg!,
                          style: const TextStyle(
                              fontSize: 11.5, color: BemsColors.red700)),
                    ),
                  if (_successMsg != null)
                    Container(
                      padding: const EdgeInsets.all(12),
                      margin: const EdgeInsets.only(bottom: 12),
                      decoration: BoxDecoration(
                        color: BemsColors.emerald50,
                        borderRadius: BorderRadius.circular(12),
                        border: Border.all(color: BemsColors.emerald300),
                      ),
                      child: Text(_successMsg!,
                          style: const TextStyle(
                              fontSize: 11.5, color: BemsColors.emerald800)),
                    ),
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
                            Container(
                              padding: const EdgeInsets.symmetric(
                                  horizontal: 6, vertical: 2),
                              decoration: BoxDecoration(
                                color: BemsColors.slate200,
                                borderRadius: BorderRadius.circular(5),
                              ),
                              child: Text(
                                widget.polsek.code ?? 'POLSEK-NODE',
                                style: const TextStyle(
                                  fontSize: 10,
                                  fontFamily: 'monospace',
                                  fontWeight: FontWeight.w800,
                                  color: BemsColors.slate600,
                                ),
                              ),
                            ),
                            Container(
                              padding: const EdgeInsets.symmetric(
                                  horizontal: 6, vertical: 2),
                              decoration: BoxDecoration(
                                color: BemsColors.amber50,
                                borderRadius: BorderRadius.circular(5),
                                border: Border.all(color: BemsColors.amber300),
                              ),
                              child: const Text(
                                'SIMPUL SERVER',
                                style: TextStyle(
                                  fontSize: 9.5,
                                  fontWeight: FontWeight.w800,
                                  color: BemsColors.amber800,
                                ),
                              ),
                            ),
                          ],
                        ),
                        const SizedBox(height: 8),
                        Text(
                          widget.polsek.name,
                          style: const TextStyle(
                            fontSize: 15,
                            fontWeight: FontWeight.w800,
                            color: BemsColors.slate900,
                          ),
                        ),
                        const SizedBox(height: 4),
                        Text(
                          widget.polsek.address,
                          style: const TextStyle(
                              fontSize: 11.5, color: BemsColors.slate600),
                        ),
                      ],
                    ),
                  ),
                  const SizedBox(height: 12),
                  Container(
                    padding: const EdgeInsets.all(12),
                    decoration: BoxDecoration(
                      color: BemsColors.red50,
                      borderRadius: BorderRadius.circular(12),
                      border: Border.all(
                          color: BemsColors.red400.withValues(alpha: 0.4)),
                    ),
                    child: const Text(
                      'Tindakan ini akan menghapus simpul server dari sistem BEMS dan menghilangkan penanda radar lokasi Polsek pada peta GIS Polresta.',
                      style: TextStyle(
                        fontSize: 11.5,
                        color: BemsColors.red800,
                        height: 1.4,
                      ),
                    ),
                  ),
                  const SizedBox(height: 16),
                  Row(
                    mainAxisAlignment: MainAxisAlignment.end,
                    children: [
                      OutlinedButton(
                        onPressed: _isDeleting
                            ? null
                            : () => Navigator.of(context).pop(),
                        style: OutlinedButton.styleFrom(
                          foregroundColor: BemsColors.slate600,
                          side: const BorderSide(color: BemsColors.slate200),
                          shape: RoundedRectangleBorder(
                            borderRadius: BorderRadius.circular(12),
                          ),
                        ),
                        child: const Text('Batal',
                            style: TextStyle(
                                fontSize: 12, fontWeight: FontWeight.w700)),
                      ),
                      const SizedBox(width: 8),
                      ElevatedButton.icon(
                        onPressed: _isDeleting ? null : _handleDelete,
                        style: ElevatedButton.styleFrom(
                          backgroundColor: BemsColors.red600,
                          foregroundColor: Colors.white,
                          shape: RoundedRectangleBorder(
                            borderRadius: BorderRadius.circular(12),
                          ),
                        ),
                        icon: _isDeleting
                            ? const SizedBox(
                                width: 14,
                                height: 14,
                                child: CircularProgressIndicator(
                                    strokeWidth: 2, color: Colors.white),
                              )
                            : const Icon(Icons.delete_outline, size: 16),
                        label: Text(
                          _isDeleting ? 'Menghapus...' : 'Ya, Hapus Server',
                          style: const TextStyle(
                              fontSize: 12, fontWeight: FontWeight.w700),
                        ),
                      ),
                    ],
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
