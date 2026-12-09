import 'package:flutter/material.dart';
import 'package:url_launcher/url_launcher.dart';

import '../../core/theme/bems_theme.dart';
import '../../core/utils/geo_utils.dart';
import '../../models/bems_models.dart';
import '../../services/bems_api_service.dart';

class EditBankModal extends StatefulWidget {
  final Device device;
  final Future<void> Function() onSuccess;

  const EditBankModal({
    super.key,
    required this.device,
    required this.onSuccess,
  });

  @override
  State<EditBankModal> createState() => _EditBankModalState();
}

class _EditBankModalState extends State<EditBankModal> {
  late final TextEditingController _nameCtrl;
  late final TextEditingController _branchCtrl;
  late final TextEditingController _uidCtrl;
  late final TextEditingController _phoneCtrl;
  late final TextEditingController _managerCtrl;
  late final TextEditingController _sectorCtrl;
  late final TextEditingController _addressCtrl;
  late final TextEditingController _latCtrl;
  late final TextEditingController _lngCtrl;

  bool _isSubmitting = false;
  String? _errorMsg;
  String? _successMsg;

  @override
  void initState() {
    super.initState();
    final d = widget.device;
    _nameCtrl = TextEditingController(text: d.bank.name);
    _branchCtrl = TextEditingController(text: d.bank.branchName);
    _uidCtrl = TextEditingController(text: d.deviceUid);
    _phoneCtrl = TextEditingController(text: d.bank.emergencyContact);
    _managerCtrl = TextEditingController(text: d.bank.branchManager);
    _sectorCtrl = TextEditingController(text: d.bank.policeSector);
    _addressCtrl = TextEditingController(text: d.bank.address);
    _latCtrl = TextEditingController(
        text: d.bank.latitude != null ? d.bank.latitude.toString() : '');
    _lngCtrl = TextEditingController(
        text: d.bank.longitude != null ? d.bank.longitude.toString() : '');
  }

  @override
  void dispose() {
    _nameCtrl.dispose();
    _branchCtrl.dispose();
    _uidCtrl.dispose();
    _phoneCtrl.dispose();
    _managerCtrl.dispose();
    _sectorCtrl.dispose();
    _addressCtrl.dispose();
    _latCtrl.dispose();
    _lngCtrl.dispose();
    super.dispose();
  }

  void _handleSmartCoord(String value) {
    if (value.contains(',') || value.contains(' ')) {
      final parts = value
          .split(RegExp(r'[,;\s]+'))
          .map((s) => s.trim())
          .where((s) => s.isNotEmpty)
          .toList();
      if (parts.length >= 2) {
        final lat = double.tryParse(parts[0]);
        final lng = double.tryParse(parts[1]);
        if (lat != null && lng != null) {
          _latCtrl.text = parts[0];
          _lngCtrl.text = parts[1];
          setState(() {});
        }
      }
    }
  }

  Future<void> _submit() async {
    setState(() {
      _isSubmitting = true;
      _errorMsg = null;
      _successMsg = null;
    });

    if (_nameCtrl.text.trim().isEmpty ||
        _branchCtrl.text.trim().isEmpty ||
        _addressCtrl.text.trim().isEmpty ||
        _phoneCtrl.text.trim().isEmpty ||
        _uidCtrl.text.trim().isEmpty) {
      setState(() {
        _isSubmitting = false;
        _errorMsg = 'Harap lengkapi semua kolom wajib bertanda bintang (*).';
      });
      return;
    }

    final lat = _latCtrl.text.trim().isNotEmpty
        ? double.tryParse(_latCtrl.text.trim())
        : null;
    final lng = _lngCtrl.text.trim().isNotEmpty
        ? double.tryParse(_lngCtrl.text.trim())
        : null;

    if ((_latCtrl.text.trim().isNotEmpty && lat == null) ||
        (_lngCtrl.text.trim().isNotEmpty && lng == null)) {
      setState(() {
        _isSubmitting = false;
        _errorMsg = 'Koordinat Latitude & Longitude harus angka desimal valid.';
      });
      return;
    }

    final bankId = widget.device.bank.id.isNotEmpty
        ? widget.device.bank.id
        : widget.device.bankId;
    final res = await BemsApiService.instance.updateBank(
      bankId: bankId,
      name: _nameCtrl.text,
      branch: _branchCtrl.text,
      address: _addressCtrl.text,
      phone: _phoneCtrl.text,
      deviceUid: _uidCtrl.text,
      code: widget.device.bank.code,
      branchManager: _managerCtrl.text,
      policeSector: _sectorCtrl.text,
      latitude: lat,
      longitude: lng,
    );

    if (!mounted) return;
    if (!res.success) {
      setState(() {
        _isSubmitting = false;
        _errorMsg = res.message;
      });
      return;
    }

    setState(() {
      _isSubmitting = false;
      _successMsg = res.message;
    });
    await widget.onSuccess();
    Future.delayed(const Duration(milliseconds: 700), () {
      if (mounted) Navigator.of(context).pop();
    });
  }

  @override
  Widget build(BuildContext context) {
    return Dialog(
      insetPadding: const EdgeInsets.symmetric(horizontal: 12, vertical: 18),
      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(24)),
      clipBehavior: Clip.antiAlias,
      child: ConstrainedBox(
        constraints: BoxConstraints(
          maxWidth: 580,
          maxHeight: MediaQuery.of(context).size.height * 0.92,
        ),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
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
                    child: const Icon(Icons.edit_outlined,
                        color: BemsColors.amber400, size: 20),
                  ),
                  const SizedBox(width: 12),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Row(
                          children: [
                            const Text(
                              'Edit Data Bank Mitra',
                              style: TextStyle(
                                fontSize: 15,
                                fontWeight: FontWeight.w800,
                                color: Colors.white,
                              ),
                            ),
                            const SizedBox(width: 8),
                            Container(
                              padding: const EdgeInsets.symmetric(
                                  horizontal: 7, vertical: 2),
                              decoration: BoxDecoration(
                                color:
                                    BemsColors.amber500.withValues(alpha: 0.2),
                                borderRadius: BorderRadius.circular(999),
                                border: Border.all(
                                    color: BemsColors.amber400
                                        .withValues(alpha: 0.3)),
                              ),
                              child: Text(
                                widget.device.deviceUid,
                                style: const TextStyle(
                                  fontSize: 9.5,
                                  fontFamily: 'monospace',
                                  fontWeight: FontWeight.w800,
                                  color: BemsColors.amber300,
                                ),
                              ),
                            ),
                          ],
                        ),
                        const Text(
                          'Ubah informasi bank, kontak darurat, alamat & GPS',
                          style: TextStyle(
                            fontSize: 11,
                            color: Color(0xCCBFDBFE),
                          ),
                        ),
                      ],
                    ),
                  ),
                  IconButton(
                    onPressed: _isSubmitting
                        ? null
                        : () => Navigator.of(context).pop(),
                    icon: const Icon(Icons.close, color: BemsColors.slate400),
                  ),
                ],
              ),
            ),
            Flexible(
              child: SingleChildScrollView(
                padding: const EdgeInsets.all(16),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.stretch,
                  children: [
                    if (_errorMsg != null)
                      Container(
                        padding: const EdgeInsets.all(11),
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
                        padding: const EdgeInsets.all(11),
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
                    _EditField(label: 'Nama Bank *', ctrl: _nameCtrl),
                    const SizedBox(height: 10),
                    _EditField(label: 'Nama Kantor Cabang *', ctrl: _branchCtrl),
                    const SizedBox(height: 10),
                    _EditField(
                      label: 'UID Hardware Panic Button *',
                      ctrl: _uidCtrl,
                      isMono: true,
                    ),
                    const SizedBox(height: 10),
                    _EditField(
                      label: 'Nomor Telepon Darurat *',
                      ctrl: _phoneCtrl,
                      isMono: true,
                    ),
                    const SizedBox(height: 10),
                    Row(
                      children: [
                        Expanded(
                          child: _EditField(
                              label: 'Pimpinan Cabang', ctrl: _managerCtrl),
                        ),
                        const SizedBox(width: 10),
                        Expanded(
                          child: _EditField(
                              label: 'Wilayah Polsek', ctrl: _sectorCtrl),
                        ),
                      ],
                    ),
                    const SizedBox(height: 10),
                    _EditField(
                      label: 'Alamat Lengkap Kantor Bank *',
                      ctrl: _addressCtrl,
                      maxLines: 2,
                    ),
                    const SizedBox(height: 14),
                    Container(
                      padding: const EdgeInsets.all(12),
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
                              const Text(
                                'Titik Koordinat GPS',
                                style: TextStyle(
                                  fontSize: 12,
                                  fontWeight: FontWeight.w800,
                                  color: BemsColors.slate800,
                                ),
                              ),
                              InkWell(
                                onTap: () => launchUrl(
                                  Uri.parse(GeoUtils.googleMapsSearchUrl(
                                      '${_nameCtrl.text} ${_branchCtrl.text}')),
                                  mode: LaunchMode.externalApplication,
                                ),
                                child: const Text(
                                  'Buka Maps ↗',
                                  style: TextStyle(
                                    fontSize: 10.5,
                                    fontWeight: FontWeight.w800,
                                    color: BemsColors.police700,
                                  ),
                                ),
                              ),
                            ],
                          ),
                          const SizedBox(height: 8),
                          Row(
                            children: [
                              Expanded(
                                child: _EditField(
                                  label: 'Latitude',
                                  ctrl: _latCtrl,
                                  isMono: true,
                                  onChanged: _handleSmartCoord,
                                ),
                              ),
                              const SizedBox(width: 10),
                              Expanded(
                                child: _EditField(
                                  label: 'Longitude',
                                  ctrl: _lngCtrl,
                                  isMono: true,
                                  onChanged: _handleSmartCoord,
                                ),
                              ),
                            ],
                          ),
                          const SizedBox(height: 8),
                          Wrap(
                            spacing: 6,
                            runSpacing: 6,
                            children: [
                              _SmallPreset(
                                label: 'Tj. Karang Kartini',
                                onTap: () => setState(() {
                                  _latCtrl.text = '-5.414800';
                                  _lngCtrl.text = '105.254800';
                                }),
                              ),
                              _SmallPreset(
                                label: 'Raden Intan',
                                onTap: () => setState(() {
                                  _latCtrl.text = '-5.419800';
                                  _lngCtrl.text = '105.258500';
                                }),
                              ),
                              _SmallPreset(
                                label: 'Teluk Betung',
                                onTap: () => setState(() {
                                  _latCtrl.text = '-5.448500';
                                  _lngCtrl.text = '105.266200';
                                }),
                              ),
                              _SmallPreset(
                                label: 'Kedaton',
                                onTap: () => setState(() {
                                  _latCtrl.text = '-5.385200';
                                  _lngCtrl.text = '105.260500';
                                }),
                              ),
                            ],
                          ),
                        ],
                      ),
                    ),
                    const SizedBox(height: 16),
                    Row(
                      mainAxisAlignment: MainAxisAlignment.end,
                      children: [
                        OutlinedButton(
                          onPressed: _isSubmitting
                              ? null
                              : () => Navigator.of(context).pop(),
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
                                : 'Simpan Perubahan',
                            style: const TextStyle(
                                fontSize: 12, fontWeight: FontWeight.w700),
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

class _EditField extends StatelessWidget {
  final String label;
  final TextEditingController ctrl;
  final int maxLines;
  final bool isMono;
  final ValueChanged<String>? onChanged;

  const _EditField({
    required this.label,
    required this.ctrl,
    this.maxLines = 1,
    this.isMono = false,
    this.onChanged,
  });

  @override
  Widget build(BuildContext context) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text(
          label,
          style: const TextStyle(
            fontSize: 11,
            fontWeight: FontWeight.w700,
            color: BemsColors.slate700,
          ),
        ),
        const SizedBox(height: 4),
        TextField(
          controller: ctrl,
          maxLines: maxLines,
          onChanged: onChanged,
          style: TextStyle(
            fontSize: 12.5,
            fontFamily: isMono ? 'monospace' : null,
            color: BemsColors.slate800,
          ),
          decoration: InputDecoration(
            filled: true,
            fillColor: Colors.white,
            isDense: true,
            contentPadding:
                const EdgeInsets.symmetric(horizontal: 11, vertical: 10),
            enabledBorder: OutlineInputBorder(
              borderRadius: BorderRadius.circular(10),
              borderSide: const BorderSide(color: BemsColors.slate200),
            ),
            focusedBorder: OutlineInputBorder(
              borderRadius: BorderRadius.circular(10),
              borderSide:
                  const BorderSide(color: BemsColors.police700, width: 1.5),
            ),
          ),
        ),
      ],
    );
  }
}

class _SmallPreset extends StatelessWidget {
  final String label;
  final VoidCallback onTap;
  const _SmallPreset({required this.label, required this.onTap});

  @override
  Widget build(BuildContext context) {
    return InkWell(
      onTap: onTap,
      borderRadius: BorderRadius.circular(6),
      child: Container(
        padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
        decoration: BoxDecoration(
          color: Colors.white,
          borderRadius: BorderRadius.circular(6),
          border: Border.all(color: BemsColors.slate200),
        ),
        child: Text(label,
            style: const TextStyle(fontSize: 10, color: BemsColors.slate700)),
      ),
    );
  }
}
