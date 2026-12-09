import 'package:flutter/material.dart';
import 'package:url_launcher/url_launcher.dart';

import '../../core/theme/bems_theme.dart';
import '../../core/utils/geo_utils.dart';
import '../../models/bems_models.dart';
import '../../services/bems_api_service.dart';

class EditPolsekModal extends StatefulWidget {
  final PoliceStation polsek;
  final Future<void> Function() onSuccess;

  const EditPolsekModal({
    super.key,
    required this.polsek,
    required this.onSuccess,
  });

  @override
  State<EditPolsekModal> createState() => _EditPolsekModalState();
}

class _EditPolsekModalState extends State<EditPolsekModal> {
  late final TextEditingController _nameCtrl;
  late final TextEditingController _addressCtrl;
  late final TextEditingController _latCtrl;
  late final TextEditingController _lngCtrl;

  bool _isSubmitting = false;
  String? _errorMsg;
  String? _successMsg;

  @override
  void initState() {
    super.initState();
    _nameCtrl = TextEditingController(text: widget.polsek.name);
    _addressCtrl = TextEditingController(text: widget.polsek.address);
    _latCtrl = TextEditingController(text: widget.polsek.latitude.toString());
    _lngCtrl = TextEditingController(text: widget.polsek.longitude.toString());
  }

  @override
  void dispose() {
    _nameCtrl.dispose();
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

    if (_nameCtrl.text.trim().isEmpty || _addressCtrl.text.trim().isEmpty) {
      setState(() {
        _isSubmitting = false;
        _errorMsg = 'Nama dan Alamat Polsek tidak boleh kosong.';
      });
      return;
    }

    final lat = double.tryParse(_latCtrl.text.trim());
    final lng = double.tryParse(_lngCtrl.text.trim());
    if (lat == null || lng == null) {
      setState(() {
        _isSubmitting = false;
        _errorMsg = 'Koordinat Latitude & Longitude harus angka desimal valid.';
      });
      return;
    }

    final res = await BemsApiService.instance.updatePolsek(
      id: widget.polsek.id,
      name: _nameCtrl.text,
      address: _addressCtrl.text,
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
      insetPadding: const EdgeInsets.symmetric(horizontal: 14, vertical: 20),
      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(24)),
      clipBehavior: Clip.antiAlias,
      child: ConstrainedBox(
        constraints: BoxConstraints(
          maxWidth: 540,
          maxHeight: MediaQuery.of(context).size.height * 0.9,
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
                    width: 42,
                    height: 42,
                    decoration: BoxDecoration(
                      color: Colors.white.withValues(alpha: 0.1),
                      borderRadius: BorderRadius.circular(14),
                      border: Border.all(
                          color: BemsColors.amber400.withValues(alpha: 0.4)),
                    ),
                    child: const Icon(Icons.edit_outlined,
                        color: BemsColors.amber400, size: 22),
                  ),
                  const SizedBox(width: 12),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        const Text(
                          'EDIT SIMPUL SERVER',
                          style: TextStyle(
                            fontSize: 10,
                            fontWeight: FontWeight.w800,
                            letterSpacing: 1.0,
                            color: BemsColors.amber400,
                          ),
                        ),
                        Text(
                          'Edit Data ${widget.polsek.name}',
                          maxLines: 1,
                          overflow: TextOverflow.ellipsis,
                          style: const TextStyle(
                            fontSize: 15,
                            fontWeight: FontWeight.w800,
                            color: Colors.white,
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
                padding: const EdgeInsets.all(18),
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
                    const Text('Nama Polsek *',
                        style: TextStyle(
                            fontSize: 11.5,
                            fontWeight: FontWeight.w700,
                            color: BemsColors.slate700)),
                    const SizedBox(height: 5),
                    TextField(
                      controller: _nameCtrl,
                      style: const TextStyle(
                          fontSize: 12.5, color: BemsColors.slate800),
                      decoration: InputDecoration(
                        filled: true,
                        fillColor: BemsColors.slate50,
                        isDense: true,
                        border: OutlineInputBorder(
                            borderRadius: BorderRadius.circular(11)),
                      ),
                    ),
                    const SizedBox(height: 12),
                    const Text('Alamat Lengkap Kantor Polsek *',
                        style: TextStyle(
                            fontSize: 11.5,
                            fontWeight: FontWeight.w700,
                            color: BemsColors.slate700)),
                    const SizedBox(height: 5),
                    TextField(
                      controller: _addressCtrl,
                      maxLines: 2,
                      style: const TextStyle(
                          fontSize: 12.5, color: BemsColors.slate800),
                      decoration: InputDecoration(
                        filled: true,
                        fillColor: BemsColors.slate50,
                        isDense: true,
                        border: OutlineInputBorder(
                            borderRadius: BorderRadius.circular(11)),
                      ),
                    ),
                    const SizedBox(height: 12),
                    Row(
                      mainAxisAlignment: MainAxisAlignment.spaceBetween,
                      children: [
                        const Text('Koordinat Geografis (GIS)',
                            style: TextStyle(
                                fontSize: 11.5,
                                fontWeight: FontWeight.w800,
                                color: BemsColors.slate700)),
                        InkWell(
                          onTap: () => launchUrl(
                            Uri.parse(
                                GeoUtils.googleMapsSearchUrl(_nameCtrl.text)),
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
                    const SizedBox(height: 6),
                    Row(
                      children: [
                        Expanded(
                          child: TextField(
                            controller: _latCtrl,
                            onChanged: _handleSmartCoord,
                            style: const TextStyle(
                                fontSize: 12, fontFamily: 'monospace'),
                            decoration: InputDecoration(
                              labelText: 'Latitude',
                              isDense: true,
                              border: OutlineInputBorder(
                                  borderRadius: BorderRadius.circular(10)),
                            ),
                          ),
                        ),
                        const SizedBox(width: 10),
                        Expanded(
                          child: TextField(
                            controller: _lngCtrl,
                            onChanged: _handleSmartCoord,
                            style: const TextStyle(
                                fontSize: 12, fontFamily: 'monospace'),
                            decoration: InputDecoration(
                              labelText: 'Longitude',
                              isDense: true,
                              border: OutlineInputBorder(
                                  borderRadius: BorderRadius.circular(10)),
                            ),
                          ),
                        ),
                      ],
                    ),
                    const SizedBox(height: 8),
                    Wrap(
                      spacing: 6,
                      runSpacing: 6,
                      children: [
                        _PresetBtn('Tj. Karang Barat', () {
                          setState(() {
                            _latCtrl.text = '-5.401200';
                            _lngCtrl.text = '105.242500';
                          });
                        }),
                        _PresetBtn('Kedaton', () {
                          setState(() {
                            _latCtrl.text = '-5.378900';
                            _lngCtrl.text = '105.263500';
                          });
                        }),
                        _PresetBtn('Teluk Betung', () {
                          setState(() {
                            _latCtrl.text = '-5.448000';
                            _lngCtrl.text = '105.268000';
                          });
                        }),
                        _PresetBtn('Sukarame', () {
                          setState(() {
                            _latCtrl.text = '-5.385000';
                            _lngCtrl.text = '105.302000';
                          });
                        }),
                      ],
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
                                : 'Simpan Perubahan Polsek',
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

class _PresetBtn extends StatelessWidget {
  final String label;
  final VoidCallback onTap;
  const _PresetBtn(this.label, this.onTap);

  @override
  Widget build(BuildContext context) {
    return InkWell(
      onTap: onTap,
      borderRadius: BorderRadius.circular(8),
      child: Container(
        padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 5),
        decoration: BoxDecoration(
          color: BemsColors.slate100,
          borderRadius: BorderRadius.circular(8),
          border: Border.all(color: BemsColors.slate200),
        ),
        child: Text(label,
            style: const TextStyle(fontSize: 10.5, color: BemsColors.slate700)),
      ),
    );
  }
}
