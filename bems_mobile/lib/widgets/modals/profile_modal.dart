import 'package:flutter/material.dart';

import '../../core/theme/bems_theme.dart';
import '../../models/bems_models.dart';
import '../../services/bems_api_service.dart';

class ProfileModal extends StatefulWidget {
  final UserProfile operatorUser;
  final ValueChanged<String> onUpdateName;
  final VoidCallback onLogout;

  const ProfileModal({
    super.key,
    required this.operatorUser,
    required this.onUpdateName,
    required this.onLogout,
  });

  @override
  State<ProfileModal> createState() => _ProfileModalState();
}

class _ProfileModalState extends State<ProfileModal> {
  int _activeTab = 0; // 0 = Profil Operator, 1 = Tentang Saya & Sistem
  bool _isEditingName = false;
  late final TextEditingController _nameCtrl;
  late final TextEditingController _apiUrlCtrl;

  @override
  void initState() {
    super.initState();
    _nameCtrl = TextEditingController(text: widget.operatorUser.name);
    _apiUrlCtrl =
        TextEditingController(text: BemsApiService.instance.apiBaseUrl);
  }

  @override
  void dispose() {
    _nameCtrl.dispose();
    _apiUrlCtrl.dispose();
    super.dispose();
  }

  String get _initials {
    final words = widget.operatorUser.name
        .split(' ')
        .where((w) => w.trim().isNotEmpty)
        .take(2)
        .toList();
    if (words.isEmpty) return 'OP';
    return words.map((w) => w[0].toUpperCase()).join();
  }

  String get _sessionTime {
    final now = DateTime.now();
    String two(int n) => n.toString().padLeft(2, '0');
    return '${now.day}/${now.month}/${now.year} • ${two(now.hour)}:${two(now.minute)} WIB';
  }

  @override
  Widget build(BuildContext context) {
    final isAdmin = widget.operatorUser.role == UserRole.admin;
    final roleLabel = isAdmin
        ? 'Piket SPKT • ${widget.operatorUser.email}'
        : 'Piket Wilayah • ${widget.operatorUser.polsekName ?? widget.operatorUser.email}';

    return Dialog(
      backgroundColor: BemsColors.police950,
      insetPadding: const EdgeInsets.symmetric(horizontal: 14, vertical: 20),
      shape: RoundedRectangleBorder(
        borderRadius: BorderRadius.circular(22),
        side: BorderSide(color: Colors.white.withValues(alpha: 0.12)),
      ),
      clipBehavior: Clip.antiAlias,
      child: ConstrainedBox(
        constraints: BoxConstraints(
          maxWidth: 560,
          maxHeight: MediaQuery.of(context).size.height * 0.9,
        ),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            // Header
            Container(
              color: BemsColors.police900,
              padding: const EdgeInsets.fromLTRB(18, 18, 18, 14),
              child: Column(
                children: [
                  Row(
                    children: [
                      Container(
                        width: 40,
                        height: 40,
                        decoration: BoxDecoration(
                          color: Colors.white.withValues(alpha: 0.1),
                          borderRadius: BorderRadius.circular(12),
                          border: Border.all(
                              color:
                                  BemsColors.amber400.withValues(alpha: 0.4)),
                        ),
                        child: const Icon(Icons.shield_outlined,
                            color: BemsColors.amber400, size: 20),
                      ),
                      const SizedBox(width: 12),
                      Expanded(
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Wrap(
                              spacing: 6,
                              crossAxisAlignment: WrapCrossAlignment.center,
                              children: [
                                const Text(
                                  'Profil & Tentang Sistem',
                                  style: TextStyle(
                                    fontSize: 16,
                                    fontWeight: FontWeight.w800,
                                    color: Colors.white,
                                  ),
                                ),
                                Container(
                                  padding: const EdgeInsets.symmetric(
                                      horizontal: 7, vertical: 2),
                                  decoration: BoxDecoration(
                                    color: isAdmin
                                        ? BemsColors.amber500
                                            .withValues(alpha: 0.2)
                                        : Colors.lightBlue
                                            .withValues(alpha: 0.2),
                                    borderRadius: BorderRadius.circular(999),
                                    border: Border.all(
                                      color: isAdmin
                                          ? BemsColors.amber400
                                              .withValues(alpha: 0.35)
                                          : BemsColors.sky400
                                              .withValues(alpha: 0.35),
                                    ),
                                  ),
                                  child: Text(
                                    isAdmin ? 'SPKT POLRESTA' : 'NODE POLSEK',
                                    style: TextStyle(
                                      fontSize: 9.5,
                                      fontFamily: 'monospace',
                                      fontWeight: FontWeight.w800,
                                      color: isAdmin
                                          ? BemsColors.amber300
                                          : BemsColors.sky300,
                                    ),
                                  ),
                                ),
                              ],
                            ),
                            Text(
                              'Bank Emergency Monitoring System • Polresta Bandar Lampung',
                              style: TextStyle(
                                fontSize: 11,
                                color: Colors.blue.shade200
                                    .withValues(alpha: 0.8),
                              ),
                            ),
                          ],
                        ),
                      ),
                      IconButton(
                        onPressed: () => Navigator.of(context).pop(),
                        icon:
                            const Icon(Icons.close, color: BemsColors.slate300),
                      ),
                    ],
                  ),
                  const SizedBox(height: 14),
                  Row(
                    children: [
                      _TabBtn(
                        icon: Icons.person_outline,
                        label: 'Profil Operator',
                        isSelected: _activeTab == 0,
                        onTap: () => setState(() => _activeTab = 0),
                      ),
                      const SizedBox(width: 8),
                      _TabBtn(
                        icon: Icons.info_outline,
                        label: 'Tentang Saya & Sistem',
                        isSelected: _activeTab == 1,
                        onTap: () => setState(() => _activeTab = 1),
                      ),
                    ],
                  ),
                ],
              ),
            ),

            // Body
            Flexible(
              child: SingleChildScrollView(
                padding: const EdgeInsets.all(18),
                child: _activeTab == 0
                    ? _buildProfileTab(isAdmin, roleLabel)
                    : _buildAboutTab(),
              ),
            ),

            // Footer
            Container(
              padding: const EdgeInsets.symmetric(horizontal: 18, vertical: 12),
              decoration: BoxDecoration(
                color: BemsColors.police950,
                border: Border(
                  top: BorderSide(color: Colors.white.withValues(alpha: 0.1)),
                ),
              ),
              child: Row(
                mainAxisAlignment: MainAxisAlignment.spaceBetween,
                children: [
                  OutlinedButton.icon(
                    onPressed: () {
                      Navigator.of(context).pop();
                      widget.onLogout();
                    },
                    style: OutlinedButton.styleFrom(
                      backgroundColor: const Color(0xFFFFF1F2),
                      foregroundColor: const Color(0xFFE11D48),
                      side: const BorderSide(color: Color(0xFFFECDD3)),
                      shape: RoundedRectangleBorder(
                        borderRadius: BorderRadius.circular(10),
                      ),
                    ),
                    icon: const Icon(Icons.logout, size: 15),
                    label: const Text('Logout',
                        style: TextStyle(
                            fontSize: 12, fontWeight: FontWeight.w700)),
                  ),
                  ElevatedButton(
                    onPressed: () => Navigator.of(context).pop(),
                    style: ElevatedButton.styleFrom(
                      backgroundColor: BemsColors.police800,
                      foregroundColor: Colors.white,
                      shape: RoundedRectangleBorder(
                        borderRadius: BorderRadius.circular(10),
                        side: const BorderSide(color: BemsColors.police700),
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

  Widget _buildProfileTab(bool isAdmin, String roleLabel) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        // Identity Card
        Container(
          padding: const EdgeInsets.all(14),
          decoration: BoxDecoration(
            color: BemsColors.police900.withValues(alpha: 0.9),
            borderRadius: BorderRadius.circular(14),
            border: Border.all(color: Colors.white.withValues(alpha: 0.1)),
          ),
          child: Row(
            children: [
              Container(
                width: 64,
                height: 64,
                decoration: BoxDecoration(
                  color: Colors.white,
                  borderRadius: BorderRadius.circular(16),
                  border: Border.all(color: BemsColors.amber400, width: 2),
                ),
                alignment: Alignment.center,
                child: Text(
                  _initials,
                  style: const TextStyle(
                    fontSize: 22,
                    fontWeight: FontWeight.w900,
                    color: BemsColors.police900,
                  ),
                ),
              ),
              const SizedBox(width: 14),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    if (_isEditingName)
                      Row(
                        children: [
                          Expanded(
                            child: TextField(
                              controller: _nameCtrl,
                              style: const TextStyle(
                                  fontSize: 13.5, color: Colors.white),
                              decoration: InputDecoration(
                                isDense: true,
                                contentPadding: const EdgeInsets.symmetric(
                                    horizontal: 10, vertical: 7),
                                filled: true,
                                fillColor: BemsColors.police950,
                                border: OutlineInputBorder(
                                  borderRadius: BorderRadius.circular(8),
                                  borderSide: const BorderSide(
                                      color: BemsColors.amber400),
                                ),
                              ),
                            ),
                          ),
                          const SizedBox(width: 6),
                          InkWell(
                            onTap: () {
                              final trimmed = _nameCtrl.text.trim();
                              if (trimmed.isNotEmpty) {
                                widget.onUpdateName(trimmed);
                                setState(() => _isEditingName = false);
                              }
                            },
                            child: Container(
                              padding: const EdgeInsets.all(6),
                              decoration: BoxDecoration(
                                color: BemsColors.amber500,
                                borderRadius: BorderRadius.circular(8),
                              ),
                              child: const Icon(Icons.check,
                                  size: 16, color: Colors.white),
                            ),
                          ),
                        ],
                      )
                    else
                      Row(
                        children: [
                          Expanded(
                            child: Text(
                              widget.operatorUser.name,
                              style: const TextStyle(
                                fontSize: 16,
                                fontWeight: FontWeight.w800,
                                color: Colors.white,
                              ),
                            ),
                          ),
                          InkWell(
                            onTap: () => setState(() => _isEditingName = true),
                            child: const Icon(Icons.edit_outlined,
                                size: 16, color: BemsColors.amber400),
                          ),
                        ],
                      ),
                    const SizedBox(height: 4),
                    Text(
                      widget.operatorUser.email,
                      style: const TextStyle(
                        fontSize: 11.5,
                        fontFamily: 'monospace',
                        color: BemsColors.amber300,
                      ),
                    ),
                    const SizedBox(height: 3),
                    Text(
                      roleLabel,
                      style: TextStyle(
                        fontSize: 11,
                        color: Colors.blue.shade100,
                      ),
                    ),
                  ],
                ),
              ),
            ],
          ),
        ),
        const SizedBox(height: 12),

        // Privilege Grid
        _InfoBox(
          title: 'SATUAN INDUK',
          icon: Icons.apartment,
          value: 'Polresta Bandar Lampung',
          sub: 'Polda Lampung',
        ),
        const SizedBox(height: 8),
        _InfoBox(
          title: 'PENEMPATAN TUGAS',
          icon: Icons.podcasts,
          value: isAdmin ? 'Command Center SPKT' : 'Kantor Polsek Sektor',
          sub: isAdmin
              ? 'Piket Ruang Pantau Utama 24/7'
              : 'Posko Monitoring Wilayah',
        ),
        const SizedBox(height: 8),
        _InfoBox(
          title: 'HAK AKSES SISTEM (RBAC)',
          icon: Icons.workspace_premium,
          value: isAdmin ? 'Level Super Admin SPKT' : 'Level Operator Polsek',
          sub: isAdmin
              ? 'Akses Penuh: Tambah, Edit & Hapus'
              : 'Akses Pantau: Tidak Bisa Hapus Apapun',
        ),
        const SizedBox(height: 8),
        _InfoBox(
          title: 'OTORITAS HAPUS DATA',
          icon: Icons.verified_user_outlined,
          value: isAdmin ? '✓ DIIZINKAN (ADMIN)' : '✕ DITOLAK (POLSEK)',
          sub: isAdmin
              ? 'Dapat mengelola dan menghapus entitas'
              : 'Khusus polsek: proteksi tanpa tombol hapus',
        ),
        const SizedBox(height: 12),

        // Optional Next.js API Server URL Override
        Container(
          padding: const EdgeInsets.all(12),
          decoration: BoxDecoration(
            color: Colors.white.withValues(alpha: 0.05),
            borderRadius: BorderRadius.circular(12),
            border: Border.all(color: Colors.white.withValues(alpha: 0.1)),
          ),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              const Text(
                'SERVER BACKEND API (OPSIONAL)',
                style: TextStyle(
                  fontSize: 10,
                  fontWeight: FontWeight.w800,
                  color: BemsColors.amber300,
                ),
              ),
              const SizedBox(height: 4),
              Text(
                'Kosongkan untuk koneksi langsung Supabase Realtime, atau isi URL server Next.js (mis. http://10.0.2.2:3000).',
                style: TextStyle(
                    fontSize: 10.5,
                    color: Colors.blue.shade100.withValues(alpha: 0.8)),
              ),
              const SizedBox(height: 8),
              Row(
                children: [
                  Expanded(
                    child: TextField(
                      controller: _apiUrlCtrl,
                      style: const TextStyle(
                          fontSize: 11.5,
                          fontFamily: 'monospace',
                          color: Colors.white),
                      decoration: InputDecoration(
                        hintText: 'Direct Supabase Realtime (Default)',
                        hintStyle: const TextStyle(
                            fontSize: 11, color: BemsColors.slate500),
                        isDense: true,
                        filled: true,
                        fillColor: BemsColors.police950,
                        border: OutlineInputBorder(
                            borderRadius: BorderRadius.circular(8)),
                      ),
                    ),
                  ),
                  const SizedBox(width: 8),
                  ElevatedButton(
                    onPressed: () async {
                      await BemsApiService.instance
                          .setApiBaseUrl(_apiUrlCtrl.text);
                      if (mounted) {
                        ScaffoldMessenger.of(context).showSnackBar(
                          const SnackBar(
                            content:
                                Text('Pengaturan server backend disimpan.'),
                          ),
                        );
                      }
                    },
                    style: ElevatedButton.styleFrom(
                      backgroundColor: BemsColors.amber500,
                      foregroundColor: BemsColors.slate950,
                      padding: const EdgeInsets.symmetric(
                          horizontal: 12, vertical: 10),
                      shape: RoundedRectangleBorder(
                        borderRadius: BorderRadius.circular(8),
                      ),
                    ),
                    child: const Text('Simpan',
                        style: TextStyle(
                            fontSize: 11, fontWeight: FontWeight.w800)),
                  ),
                ],
              ),
            ],
          ),
        ),
        const SizedBox(height: 10),

        // Session Bar
        Container(
          padding: const EdgeInsets.all(12),
          decoration: BoxDecoration(
            color: Colors.white.withValues(alpha: 0.05),
            borderRadius: BorderRadius.circular(12),
            border: Border.all(color: Colors.white.withValues(alpha: 0.1)),
          ),
          child: Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              Text(
                'Sesi: $_sessionTime',
                style: TextStyle(fontSize: 11, color: Colors.blue.shade100),
              ),
              Container(
                padding: const EdgeInsets.symmetric(horizontal: 7, vertical: 2),
                decoration: BoxDecoration(
                  color: BemsColors.amber500.withValues(alpha: 0.2),
                  borderRadius: BorderRadius.circular(6),
                  border: Border.all(
                      color: BemsColors.amber400.withValues(alpha: 0.4)),
                ),
                child: const Text(
                  'ONLINE',
                  style: TextStyle(
                    fontSize: 10,
                    fontFamily: 'monospace',
                    fontWeight: FontWeight.w800,
                    color: BemsColors.amber300,
                  ),
                ),
              ),
            ],
          ),
        ),
      ],
    );
  }

  Widget _buildAboutTab() {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        Container(
          padding: const EdgeInsets.all(16),
          decoration: BoxDecoration(
            gradient: const LinearGradient(
              begin: Alignment.topCenter,
              end: Alignment.bottomCenter,
              colors: [BemsColors.police900, BemsColors.police950],
            ),
            borderRadius: BorderRadius.circular(16),
            border: Border.all(color: Colors.white.withValues(alpha: 0.1)),
          ),
          child: Column(
            children: [
              Image.asset('assets/images/logo.png', height: 74),
              const SizedBox(height: 10),
              const Text(
                'BANK EMERGENCY MONITORING SYSTEM (BEMS)',
                textAlign: TextAlign.center,
                style: TextStyle(
                  fontSize: 15,
                  fontWeight: FontWeight.w900,
                  color: Colors.white,
                ),
              ),
              const SizedBox(height: 4),
              const Text(
                'Sistem Pemantauan Tombol Panik Bank & Pusat Komando Cepat Tanggap',
                textAlign: TextAlign.center,
                style: TextStyle(
                  fontSize: 11.5,
                  fontWeight: FontWeight.w600,
                  color: BemsColors.amber400,
                ),
              ),
              const SizedBox(height: 10),
              Row(
                mainAxisAlignment: MainAxisAlignment.center,
                children: [
                  Container(
                    padding:
                        const EdgeInsets.symmetric(horizontal: 9, vertical: 3),
                    decoration: BoxDecoration(
                      color: BemsColors.amber500.withValues(alpha: 0.25),
                      borderRadius: BorderRadius.circular(999),
                      border: Border.all(
                          color: BemsColors.amber400.withValues(alpha: 0.4)),
                    ),
                    child: const Text(
                      'Versi 1.0-MVP Mobile',
                      style: TextStyle(
                        fontSize: 10,
                        fontFamily: 'monospace',
                        fontWeight: FontWeight.w800,
                        color: BemsColors.amber300,
                      ),
                    ),
                  ),
                  const SizedBox(width: 8),
                  Container(
                    padding:
                        const EdgeInsets.symmetric(horizontal: 9, vertical: 3),
                    decoration: BoxDecoration(
                      color: Colors.white.withValues(alpha: 0.1),
                      borderRadius: BorderRadius.circular(999),
                    ),
                    child: Text(
                      'Tahun 2026',
                      style: TextStyle(
                        fontSize: 10,
                        fontFamily: 'monospace',
                        color: Colors.blue.shade200,
                      ),
                    ),
                  ),
                ],
              ),
            ],
          ),
        ),
        const SizedBox(height: 12),
        Container(
          padding: const EdgeInsets.all(14),
          decoration: BoxDecoration(
            color: Colors.white.withValues(alpha: 0.05),
            borderRadius: BorderRadius.circular(14),
            border: Border.all(color: Colors.white.withValues(alpha: 0.1)),
          ),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              const Row(
                children: [
                  Icon(Icons.auto_awesome,
                      size: 16, color: BemsColors.amber400),
                  SizedBox(width: 6),
                  Text(
                    'Tentang Program Magang & Inovasi BEMS',
                    style: TextStyle(
                      fontSize: 13,
                      fontWeight: FontWeight.w800,
                      color: Colors.white,
                    ),
                  ),
                ],
              ),
              const SizedBox(height: 8),
              Text(
                'Aplikasi ini dikembangkan sebagai bagian dari proyek pengabdian dan magang integrasi teknologi kepolisian di Polresta Bandar Lampung.\n\n'
                'Sistem ini menghubungkan mikrokontroler tombol darurat fisik ESP32-C3 SuperMini di berbagai kantor cabang bank mitra langsung ke perangkat operator SPKT secara instan via Real-time Cloud WebSocket.',
                style: TextStyle(
                  fontSize: 11.5,
                  color: Colors.blue.shade100,
                  height: 1.45,
                ),
              ),
            ],
          ),
        ),
        const SizedBox(height: 12),
        const Text(
          '© 2026 Kepolisian Resor Kota Bandar Lampung • Polda Lampung',
          textAlign: TextAlign.center,
          style: TextStyle(fontSize: 11, color: BemsColors.slate400),
        ),
      ],
    );
  }
}

class _TabBtn extends StatelessWidget {
  final IconData icon;
  final String label;
  final bool isSelected;
  final VoidCallback onTap;

  const _TabBtn({
    required this.icon,
    required this.label,
    required this.isSelected,
    required this.onTap,
  });

  @override
  Widget build(BuildContext context) {
    return Expanded(
      child: InkWell(
        onTap: onTap,
        borderRadius: BorderRadius.circular(10),
        child: Container(
          padding: const EdgeInsets.symmetric(vertical: 8, horizontal: 8),
          decoration: BoxDecoration(
            color: isSelected
                ? BemsColors.amber500
                : Colors.white.withValues(alpha: 0.1),
            borderRadius: BorderRadius.circular(10),
            border: isSelected
                ? null
                : Border.all(color: Colors.white.withValues(alpha: 0.1)),
          ),
          child: Row(
            mainAxisAlignment: MainAxisAlignment.center,
            children: [
              Icon(
                icon,
                size: 14,
                color: isSelected ? Colors.white : Colors.blue.shade200,
              ),
              const SizedBox(width: 5),
              Flexible(
                child: Text(
                  label,
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                  style: TextStyle(
                    fontSize: 11,
                    fontWeight: isSelected ? FontWeight.w800 : FontWeight.w600,
                    color: isSelected ? Colors.white : Colors.blue.shade200,
                  ),
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}

class _InfoBox extends StatelessWidget {
  final String title;
  final IconData icon;
  final String value;
  final String sub;

  const _InfoBox({
    required this.title,
    required this.icon,
    required this.value,
    required this.sub,
  });

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.all(12),
      decoration: BoxDecoration(
        color: Colors.white.withValues(alpha: 0.05),
        borderRadius: BorderRadius.circular(12),
        border: Border.all(color: Colors.white.withValues(alpha: 0.1)),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(
            title,
            style: TextStyle(
              fontSize: 9.5,
              fontWeight: FontWeight.w800,
              color: Colors.blue.shade200.withValues(alpha: 0.8),
              letterSpacing: 0.6,
            ),
          ),
          const SizedBox(height: 4),
          Row(
            children: [
              Icon(icon, size: 16, color: BemsColors.amber400),
              const SizedBox(width: 8),
              Expanded(
                child: Text(
                  value,
                  style: const TextStyle(
                    fontSize: 12.5,
                    fontWeight: FontWeight.w700,
                    color: Colors.white,
                  ),
                ),
              ),
            ],
          ),
          Padding(
            padding: const EdgeInsets.only(left: 24, top: 2),
            child: Text(
              sub,
              style: TextStyle(
                fontSize: 10.5,
                color: Colors.blue.shade200.withValues(alpha: 0.7),
              ),
            ),
          ),
        ],
      ),
    );
  }
}
