import 'package:flutter/material.dart';
import 'package:url_launcher/url_launcher.dart';

import '../../core/theme/bems_theme.dart';
import '../../core/utils/geo_utils.dart';
import '../../services/bems_api_service.dart';

class AddBankModal extends StatefulWidget {
  final Future<void> Function() onSuccess;
  final bool initialPolsekMode;

  const AddBankModal({
    super.key,
    required this.onSuccess,
    this.initialPolsekMode = false,
  });

  @override
  State<AddBankModal> createState() => _AddBankModalState();
}

class _AddBankModalState extends State<AddBankModal> {
  late bool _isPolsek;

  // Bank fields
  final _bankNameCtrl = TextEditingController();
  final _bankBranchCtrl = TextEditingController();
  final _bankPhoneCtrl = TextEditingController();
  final _bankAddressCtrl = TextEditingController();
  final _bankLatCtrl = TextEditingController(text: '-5.429000');
  final _bankLngCtrl = TextEditingController(text: '105.261000');
  final _bankUidCtrl = TextEditingController();

  // Polsek fields
  final _polsekNameCtrl = TextEditingController();
  final _polsekAddressCtrl = TextEditingController();
  final _polsekLatCtrl = TextEditingController(text: '-5.401200');
  final _polsekLngCtrl = TextEditingController(text: '105.242500');

  bool _isSubmitting = false;
  String? _errorMsg;
  String? _successMsg;

  @override
  void initState() {
    super.initState();
    _isPolsek = widget.initialPolsekMode;
  }

  @override
  void dispose() {
    _bankNameCtrl.dispose();
    _bankBranchCtrl.dispose();
    _bankPhoneCtrl.dispose();
    _bankAddressCtrl.dispose();
    _bankLatCtrl.dispose();
    _bankLngCtrl.dispose();
    _bankUidCtrl.dispose();
    _polsekNameCtrl.dispose();
    _polsekAddressCtrl.dispose();
    _polsekLatCtrl.dispose();
    _polsekLngCtrl.dispose();
    super.dispose();
  }

  void _handleSmartCoordinatePaste(
    String value,
    TextEditingController latCtrl,
    TextEditingController lngCtrl,
  ) {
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
          latCtrl.text = parts[0];
          lngCtrl.text = parts[1];
          setState(() {});
        }
      }
    }
  }

  Future<void> _submitBank() async {
    setState(() {
      _isSubmitting = true;
      _errorMsg = null;
      _successMsg = null;
    });

    if (_bankNameCtrl.text.trim().isEmpty ||
        _bankBranchCtrl.text.trim().isEmpty ||
        _bankAddressCtrl.text.trim().isEmpty ||
        _bankPhoneCtrl.text.trim().isEmpty ||
        _bankUidCtrl.text.trim().isEmpty) {
      setState(() {
        _isSubmitting = false;
        _errorMsg = 'Harap lengkapi semua kolom wajib bertanda bintang (*).';
      });
      return;
    }

    final lat = double.tryParse(_bankLatCtrl.text.trim());
    final lng = double.tryParse(_bankLngCtrl.text.trim());
    if (lat == null || lng == null) {
      setState(() {
        _isSubmitting = false;
        _errorMsg =
            'Koordinat Latitude dan Longitude harus berupa angka yang valid.';
      });
      return;
    }

    final res = await BemsApiService.instance.addBank(
      name: _bankNameCtrl.text,
      branch: _bankBranchCtrl.text,
      address: _bankAddressCtrl.text,
      phone: _bankPhoneCtrl.text,
      latitude: lat,
      longitude: lng,
      deviceUid: _bankUidCtrl.text,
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
    Future.delayed(const Duration(milliseconds: 900), () {
      if (mounted) Navigator.of(context).pop();
    });
  }

  Future<void> _submitPolsek() async {
    setState(() {
      _isSubmitting = true;
      _errorMsg = null;
      _successMsg = null;
    });

    if (_polsekNameCtrl.text.trim().isEmpty) {
      setState(() {
        _isSubmitting = false;
        _errorMsg = 'Harap masukkan nama kantor polsek.';
      });
      return;
    }
    if (_polsekAddressCtrl.text.trim().isEmpty) {
      setState(() {
        _isSubmitting = false;
        _errorMsg = 'Harap masukkan alamat lengkap kantor polsek.';
      });
      return;
    }

    final lat = double.tryParse(_polsekLatCtrl.text.trim());
    final lng = double.tryParse(_polsekLngCtrl.text.trim());
    if (lat == null || lng == null) {
      setState(() {
        _isSubmitting = false;
        _errorMsg =
            'Koordinat Latitude dan Longitude harus berupa angka yang valid.';
      });
      return;
    }

    final res = await BemsApiService.instance.addPolsek(
      name: _polsekNameCtrl.text,
      address: _polsekAddressCtrl.text,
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
    Future.delayed(const Duration(milliseconds: 900), () {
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
            // Header
            Container(
              color: BemsColors.police900,
              padding: const EdgeInsets.all(18),
              child: Row(
                children: [
                  Container(
                    width: 44,
                    height: 44,
                    decoration: BoxDecoration(
                      color: Colors.white.withValues(alpha: 0.1),
                      borderRadius: BorderRadius.circular(14),
                      border: Border.all(
                          color: BemsColors.amber400.withValues(alpha: 0.4)),
                    ),
                    child: Icon(
                      _isPolsek
                          ? Icons.verified_user_outlined
                          : Icons.account_balance_outlined,
                      color: BemsColors.amber400,
                      size: 24,
                    ),
                  ),
                  const SizedBox(width: 12),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          _isPolsek
                              ? 'REGISTRASI SIMPUL SERVER'
                              : 'REGISTRASI OBJEK VITAL',
                          style: const TextStyle(
                            fontSize: 10,
                            fontWeight: FontWeight.w800,
                            letterSpacing: 1.0,
                            color: BemsColors.amber400,
                          ),
                        ),
                        Text(
                          _isPolsek
                              ? 'Tambah Kantor Polsek (Server Wilayah)'
                              : 'Tambah Bank Mitra & Perangkat IoT',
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

            // Category Switcher
            Container(
              color: BemsColors.slate50,
              padding: const EdgeInsets.fromLTRB(16, 12, 16, 12),
              child: Container(
                padding: const EdgeInsets.all(4),
                decoration: BoxDecoration(
                  color: BemsColors.slate200,
                  borderRadius: BorderRadius.circular(14),
                ),
                child: Row(
                  children: [
                    Expanded(
                      child: InkWell(
                        onTap: () => setState(() {
                          _isPolsek = false;
                          _errorMsg = null;
                          _successMsg = null;
                        }),
                        borderRadius: BorderRadius.circular(10),
                        child: Container(
                          padding: const EdgeInsets.symmetric(vertical: 9),
                          decoration: BoxDecoration(
                            color: !_isPolsek
                                ? BemsColors.police900
                                : Colors.transparent,
                            borderRadius: BorderRadius.circular(10),
                          ),
                          child: Row(
                            mainAxisAlignment: MainAxisAlignment.center,
                            children: [
                              Icon(
                                Icons.account_balance_outlined,
                                size: 15,
                                color: !_isPolsek
                                    ? BemsColors.amber400
                                    : BemsColors.slate500,
                              ),
                              const SizedBox(width: 6),
                              Text(
                                '1. Bank Mitra & IoT',
                                style: TextStyle(
                                  fontSize: 11.5,
                                  fontWeight: FontWeight.w800,
                                  color: !_isPolsek
                                      ? Colors.white
                                      : BemsColors.slate600,
                                ),
                              ),
                            ],
                          ),
                        ),
                      ),
                    ),
                    Expanded(
                      child: InkWell(
                        onTap: () => setState(() {
                          _isPolsek = true;
                          _errorMsg = null;
                          _successMsg = null;
                        }),
                        borderRadius: BorderRadius.circular(10),
                        child: Container(
                          padding: const EdgeInsets.symmetric(vertical: 9),
                          decoration: BoxDecoration(
                            color: _isPolsek
                                ? BemsColors.police900
                                : Colors.transparent,
                            borderRadius: BorderRadius.circular(10),
                          ),
                          child: Row(
                            mainAxisAlignment: MainAxisAlignment.center,
                            children: [
                              Icon(
                                Icons.verified_user_outlined,
                                size: 15,
                                color: _isPolsek
                                    ? BemsColors.amber400
                                    : BemsColors.slate500,
                              ),
                              const SizedBox(width: 6),
                              Text(
                                '2. Kantor Polsek',
                                style: TextStyle(
                                  fontSize: 11.5,
                                  fontWeight: FontWeight.w800,
                                  color: _isPolsek
                                      ? Colors.white
                                      : BemsColors.slate600,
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

            // Form Body
            Flexible(
              child: SingleChildScrollView(
                padding: const EdgeInsets.all(16),
                child: Column(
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

                    if (!_isPolsek) ...[
                      _ModalSectionTitle(
                          icon: Icons.account_balance_outlined,
                          title: '1. DATA PROFIL BANK MITRA'),
                      const SizedBox(height: 10),
                      _FormInput(
                        label: 'Nama Bank *',
                        controller: _bankNameCtrl,
                        hint: 'Contoh: Bank Mandiri / BRI / BCA',
                      ),
                      const SizedBox(height: 10),
                      _FormInput(
                        label: 'Kantor Cabang / Unit *',
                        controller: _bankBranchCtrl,
                        hint: 'Contoh: KC Kedaton / KCP Antasari',
                      ),
                      const SizedBox(height: 10),
                      _FormInput(
                        label: 'Kontak Darurat Cabang *',
                        controller: _bankPhoneCtrl,
                        hint: 'Contoh: 0721-701234 / 0812-7890-1234',
                        isMono: true,
                      ),
                      const SizedBox(height: 10),
                      _FormInput(
                        label: 'Alamat Lengkap Kantor *',
                        controller: _bankAddressCtrl,
                        hint:
                            'Contoh: Jl. Teuku Umar No. 88, Kedaton, Bandar Lampung',
                        maxLines: 2,
                      ),
                      const SizedBox(height: 16),
                      _ModalSectionTitle(
                          icon: Icons.explore_outlined,
                          title: '2. KOORDINAT GEOGRAFIS (PETA GIS RADAR)'),
                      const SizedBox(height: 10),
                      Row(
                        children: [
                          Expanded(
                            child: _FormInput(
                              label: 'Latitude *',
                              controller: _bankLatCtrl,
                              hint: '-5.421690',
                              isMono: true,
                              onChanged: (v) => _handleSmartCoordinatePaste(
                                  v, _bankLatCtrl, _bankLngCtrl),
                            ),
                          ),
                          const SizedBox(width: 10),
                          Expanded(
                            child: _FormInput(
                              label: 'Longitude *',
                              controller: _bankLngCtrl,
                              hint: '105.253298',
                              isMono: true,
                              onChanged: (v) => _handleSmartCoordinatePaste(
                                  v, _bankLatCtrl, _bankLngCtrl),
                            ),
                          ),
                        ],
                      ),
                      const SizedBox(height: 8),
                      _MapsGuideBox(
                        searchQuery: _bankNameCtrl.text.isNotEmpty
                            ? '${_bankNameCtrl.text} ${_bankBranchCtrl.text}'
                            : 'Bandar Lampung',
                      ),
                      const SizedBox(height: 8),
                      Wrap(
                        spacing: 6,
                        runSpacing: 6,
                        children: [
                          _PresetChip(
                            label: 'Pusat BDL',
                            onTap: () => setState(() {
                              _bankLatCtrl.text = '-5.429000';
                              _bankLngCtrl.text = '105.261000';
                            }),
                          ),
                          _PresetChip(
                            label: 'Tj. Karang',
                            onTap: () => setState(() {
                              _bankLatCtrl.text = '-5.419800';
                              _bankLngCtrl.text = '105.258500';
                            }),
                          ),
                          _PresetChip(
                            label: 'Teluk Betung',
                            onTap: () => setState(() {
                              _bankLatCtrl.text = '-5.448500';
                              _bankLngCtrl.text = '105.266200';
                            }),
                          ),
                        ],
                      ),
                      const SizedBox(height: 16),
                      _ModalSectionTitle(
                          icon: Icons.memory,
                          title: '3. INTEGRASI PERANGKAT IOT PANIC BUTTON'),
                      const SizedBox(height: 10),
                      _FormInput(
                        label: 'Device UID (ID Alat / MAC) *',
                        controller: _bankUidCtrl,
                        hint: 'Contoh: ESP32C3-BDL-007',
                        isMono: true,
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
                            onPressed: _isSubmitting ? null : _submitBank,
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
                                  : 'Daftarkan Bank & IoT',
                              style: const TextStyle(
                                  fontSize: 12, fontWeight: FontWeight.w700),
                            ),
                          ),
                        ],
                      ),
                    ] else ...[
                      Container(
                        padding: const EdgeInsets.all(12),
                        margin: const EdgeInsets.only(bottom: 14),
                        decoration: BoxDecoration(
                          color: BemsColors.amber50,
                          borderRadius: BorderRadius.circular(14),
                          border: Border.all(color: BemsColors.amber300),
                        ),
                        child: const Text(
                          'Kantor Polsek bertindak sebagai simpul server wilayah untuk menerima sinyal BEMS dari perbankan mitra di wilayah hukumnya.',
                          style: TextStyle(
                            fontSize: 11.5,
                            color: BemsColors.slate700,
                            height: 1.4,
                          ),
                        ),
                      ),
                      _ModalSectionTitle(
                          icon: Icons.verified_user_outlined,
                          title: '1. DATA PROFIL KANTOR POLSEK'),
                      const SizedBox(height: 10),
                      _FormInput(
                        label: 'Nama Polsek *',
                        controller: _polsekNameCtrl,
                        hint: 'Contoh: Polsek Tanjung Karang Barat',
                      ),
                      const SizedBox(height: 10),
                      _FormInput(
                        label: 'Alamat Lengkap Kantor Polsek *',
                        controller: _polsekAddressCtrl,
                        hint:
                            'Contoh: Jl. Imam Bonjol No. 12, Tanjung Karang Barat',
                        maxLines: 2,
                      ),
                      const SizedBox(height: 16),
                      _ModalSectionTitle(
                          icon: Icons.explore_outlined,
                          title: '2. KOORDINAT GEOGRAFIS (PETA GIS RADAR)'),
                      const SizedBox(height: 10),
                      Row(
                        children: [
                          Expanded(
                            child: _FormInput(
                              label: 'Latitude *',
                              controller: _polsekLatCtrl,
                              hint: '-5.401200',
                              isMono: true,
                              onChanged: (v) => _handleSmartCoordinatePaste(
                                  v, _polsekLatCtrl, _polsekLngCtrl),
                            ),
                          ),
                          const SizedBox(width: 10),
                          Expanded(
                            child: _FormInput(
                              label: 'Longitude *',
                              controller: _polsekLngCtrl,
                              hint: '105.242500',
                              isMono: true,
                              onChanged: (v) => _handleSmartCoordinatePaste(
                                  v, _polsekLatCtrl, _polsekLngCtrl),
                            ),
                          ),
                        ],
                      ),
                      const SizedBox(height: 8),
                      _MapsGuideBox(
                        searchQuery: _polsekNameCtrl.text.isNotEmpty
                            ? _polsekNameCtrl.text
                            : 'Polsek Kota Bandar Lampung',
                      ),
                      const SizedBox(height: 8),
                      Wrap(
                        spacing: 6,
                        runSpacing: 6,
                        children: [
                          _PresetChip(
                            label: 'Tj. Karang Barat',
                            onTap: () => setState(() {
                              _polsekNameCtrl.text =
                                  'Polsek Tanjung Karang Barat';
                              _polsekLatCtrl.text = '-5.401200';
                              _polsekLngCtrl.text = '105.242500';
                              _polsekAddressCtrl.text =
                                  'Jl. Imam Bonjol No. 12, Kel. Gedong Air, Kec. Tanjung Karang Barat, Kota Bandar Lampung';
                            }),
                          ),
                          _PresetChip(
                            label: 'Kedaton',
                            onTap: () => setState(() {
                              _polsekNameCtrl.text = 'Polsek Kedaton';
                              _polsekLatCtrl.text = '-5.378900';
                              _polsekLngCtrl.text = '105.263500';
                              _polsekAddressCtrl.text =
                                  'Jl. Teuku Umar No. 1, Kedaton, Kec. Kedaton, Kota Bandar Lampung';
                            }),
                          ),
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
                            onPressed: _isSubmitting ? null : _submitPolsek,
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
                                  : 'Daftarkan Polsek',
                              style: const TextStyle(
                                  fontSize: 12, fontWeight: FontWeight.w700),
                            ),
                          ),
                        ],
                      ),
                    ],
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

class _ModalSectionTitle extends StatelessWidget {
  final IconData icon;
  final String title;

  const _ModalSectionTitle({required this.icon, required this.title});

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.only(bottom: 6),
      decoration: const BoxDecoration(
        border: Border(bottom: BorderSide(color: BemsColors.slate100)),
      ),
      child: Row(
        children: [
          Icon(icon, size: 15, color: BemsColors.amber600),
          const SizedBox(width: 6),
          Expanded(
            child: Text(
              title,
              style: const TextStyle(
                fontSize: 11,
                fontWeight: FontWeight.w800,
                letterSpacing: 0.6,
                color: BemsColors.slate700,
              ),
            ),
          ),
        ],
      ),
    );
  }
}

class _FormInput extends StatelessWidget {
  final String label;
  final TextEditingController controller;
  final String hint;
  final int maxLines;
  final bool isMono;
  final ValueChanged<String>? onChanged;

  const _FormInput({
    required this.label,
    required this.controller,
    required this.hint,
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
            fontSize: 11.5,
            fontWeight: FontWeight.w700,
            color: BemsColors.slate700,
          ),
        ),
        const SizedBox(height: 5),
        TextField(
          controller: controller,
          maxLines: maxLines,
          onChanged: onChanged,
          style: TextStyle(
            fontSize: 12.5,
            fontFamily: isMono ? 'monospace' : null,
            color: BemsColors.slate800,
          ),
          decoration: InputDecoration(
            hintText: hint,
            hintStyle:
                const TextStyle(fontSize: 11.5, color: BemsColors.slate400),
            filled: true,
            fillColor: BemsColors.slate50,
            isDense: true,
            contentPadding:
                const EdgeInsets.symmetric(horizontal: 12, vertical: 10),
            enabledBorder: OutlineInputBorder(
              borderRadius: BorderRadius.circular(11),
              borderSide: const BorderSide(color: BemsColors.slate200),
            ),
            focusedBorder: OutlineInputBorder(
              borderRadius: BorderRadius.circular(11),
              borderSide:
                  const BorderSide(color: BemsColors.police700, width: 1.5),
            ),
          ),
        ),
      ],
    );
  }
}

class _MapsGuideBox extends StatelessWidget {
  final String searchQuery;
  const _MapsGuideBox({required this.searchQuery});

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.all(10),
      decoration: BoxDecoration(
        color: BemsColors.sky50,
        borderRadius: BorderRadius.circular(12),
        border: Border.all(color: Colors.lightBlue.shade200),
      ),
      child: Row(
        mainAxisAlignment: MainAxisAlignment.spaceBetween,
        children: [
          const Expanded(
            child: Text(
              '🎯 Paste koordinat "lat, lng" dari Google Maps ke kolom Latitude.',
              style: TextStyle(fontSize: 10.5, color: BemsColors.slate700),
            ),
          ),
          const SizedBox(width: 8),
          InkWell(
            onTap: () => launchUrl(
              Uri.parse(GeoUtils.googleMapsSearchUrl(searchQuery)),
              mode: LaunchMode.externalApplication,
            ),
            child: Container(
              padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 5),
              decoration: BoxDecoration(
                color: Colors.white,
                borderRadius: BorderRadius.circular(8),
                border: Border.all(color: Colors.lightBlue.shade200),
              ),
              child: const Text(
                'Buka Maps',
                style: TextStyle(
                  fontSize: 10,
                  fontWeight: FontWeight.w800,
                  color: BemsColors.police700,
                ),
              ),
            ),
          ),
        ],
      ),
    );
  }
}

class _PresetChip extends StatelessWidget {
  final String label;
  final VoidCallback onTap;
  const _PresetChip({required this.label, required this.onTap});

  @override
  Widget build(BuildContext context) {
    return InkWell(
      onTap: onTap,
      borderRadius: BorderRadius.circular(8),
      child: Container(
        padding: const EdgeInsets.symmetric(horizontal: 9, vertical: 5),
        decoration: BoxDecoration(
          color: BemsColors.slate100,
          borderRadius: BorderRadius.circular(8),
          border: Border.all(color: BemsColors.slate200),
        ),
        child: Text(
          label,
          style: const TextStyle(
            fontSize: 10.5,
            fontWeight: FontWeight.w600,
            color: BemsColors.slate700,
          ),
        ),
      ),
    );
  }
}
