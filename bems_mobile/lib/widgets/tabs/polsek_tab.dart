import 'package:flutter/material.dart';
import 'package:url_launcher/url_launcher.dart';

import '../../core/theme/bems_theme.dart';
import '../../core/utils/geo_utils.dart';
import '../../models/bems_models.dart';

class PolsekTab extends StatefulWidget {
  final List<PoliceStation> policeStations;
  final VoidCallback onOpenAddPolsek;
  final ValueChanged<PoliceStation> onEditPolsek;
  final ValueChanged<PoliceStation> onDeletePolsek;
  final bool canDelete;

  const PolsekTab({
    super.key,
    required this.policeStations,
    required this.onOpenAddPolsek,
    required this.onEditPolsek,
    required this.onDeletePolsek,
    required this.canDelete,
  });

  @override
  State<PolsekTab> createState() => _PolsekTabState();
}

class _PolsekTabState extends State<PolsekTab> {
  String _search = '';

  @override
  Widget build(BuildContext context) {
    final q = _search.trim().toLowerCase();
    final filtered = widget.policeStations.where((p) {
      if (q.isEmpty) return true;
      return p.name.toLowerCase().contains(q) ||
          p.address.toLowerCase().contains(q) ||
          (p.code?.toLowerCase().contains(q) ?? false);
    }).toList();

    return ListView(
      padding: const EdgeInsets.fromLTRB(12, 12, 12, 92),
      children: [
        // Top Banner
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
              Row(
                children: [
                  Container(
                    width: 34,
                    height: 34,
                    decoration: BoxDecoration(
                      color: BemsColors.police900,
                      borderRadius: BorderRadius.circular(10),
                      border: Border.all(
                          color: BemsColors.amber400.withValues(alpha: 0.3)),
                    ),
                    child: const Icon(Icons.verified_user_outlined,
                        size: 18, color: BemsColors.amber400),
                  ),
                  const SizedBox(width: 10),
                  const Expanded(
                    child: Text(
                      'Server Polsek Wilayah Hukum Polresta',
                      style: TextStyle(
                        fontSize: 15.5,
                        fontWeight: FontWeight.w800,
                        color: BemsColors.slate900,
                      ),
                    ),
                  ),
                  Container(
                    padding:
                        const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
                    decoration: BoxDecoration(
                      color: BemsColors.amber500.withValues(alpha: 0.15),
                      borderRadius: BorderRadius.circular(999),
                      border: Border.all(color: BemsColors.amber300),
                    ),
                    child: Text(
                      '${widget.policeStations.length} NODE',
                      style: const TextStyle(
                        fontSize: 10,
                        fontFamily: 'monospace',
                        fontWeight: FontWeight.w800,
                        color: BemsColors.amber800,
                      ),
                    ),
                  ),
                ],
              ),
              const SizedBox(height: 6),
              const Text(
                'Daftar simpul server kendali kepolisian sektor penanggung jawab pengawasan perbankan di Kota Bandar Lampung',
                style: TextStyle(fontSize: 12, color: BemsColors.slate500),
              ),
              const SizedBox(height: 12),
              Row(
                children: [
                  Expanded(
                    child: TextField(
                      onChanged: (v) => setState(() => _search = v),
                      style: const TextStyle(
                          fontSize: 12.5, color: BemsColors.slate800),
                      decoration: InputDecoration(
                        hintText: 'Cari nama polsek, alamat...',
                        hintStyle: const TextStyle(
                            fontSize: 12, color: BemsColors.slate400),
                        prefixIcon: const Icon(Icons.search,
                            size: 18, color: BemsColors.slate400),
                        filled: true,
                        fillColor: BemsColors.slate50,
                        isDense: true,
                        contentPadding: const EdgeInsets.symmetric(
                            horizontal: 12, vertical: 11),
                        enabledBorder: OutlineInputBorder(
                          borderRadius: BorderRadius.circular(12),
                          borderSide:
                              const BorderSide(color: BemsColors.slate200),
                        ),
                        focusedBorder: OutlineInputBorder(
                          borderRadius: BorderRadius.circular(12),
                          borderSide: const BorderSide(
                              color: BemsColors.police700, width: 1.5),
                        ),
                      ),
                    ),
                  ),
                  const SizedBox(width: 8),
                  ElevatedButton.icon(
                    onPressed: widget.onOpenAddPolsek,
                    style: ElevatedButton.styleFrom(
                      backgroundColor: BemsColors.police900,
                      foregroundColor: Colors.white,
                      padding: const EdgeInsets.symmetric(
                          horizontal: 12, vertical: 11),
                      shape: RoundedRectangleBorder(
                        borderRadius: BorderRadius.circular(12),
                        side: BorderSide(
                            color: BemsColors.amber400.withValues(alpha: 0.35)),
                      ),
                    ),
                    icon: const Icon(Icons.add_circle_outline,
                        size: 16, color: BemsColors.amber400),
                    label: const Text(
                      'Tambah Polsek',
                      style:
                          TextStyle(fontSize: 12, fontWeight: FontWeight.w700),
                    ),
                  ),
                ],
              ),
            ],
          ),
        ),
        const SizedBox(height: 14),

        if (widget.policeStations.isEmpty)
          Container(
            padding: const EdgeInsets.all(28),
            decoration: BoxDecoration(
              color: Colors.white,
              borderRadius: BorderRadius.circular(18),
              border: Border.all(color: BemsColors.slate200),
            ),
            child: Column(
              children: [
                Container(
                  width: 54,
                  height: 54,
                  decoration: BoxDecoration(
                    color: BemsColors.police900,
                    borderRadius: BorderRadius.circular(16),
                    border: Border.all(
                        color: BemsColors.amber400.withValues(alpha: 0.35)),
                  ),
                  child: const Icon(Icons.verified_user_outlined,
                      size: 28, color: BemsColors.amber400),
                ),
                const SizedBox(height: 12),
                const Text(
                  'Belum Ada Server Polsek Terdaftar',
                  style: TextStyle(
                    fontSize: 15,
                    fontWeight: FontWeight.w800,
                    color: BemsColors.slate900,
                  ),
                ),
                const SizedBox(height: 6),
                const Text(
                  'Data server Polsek saat ini kosong. Silakan tambahkan kantor polsek baru secara manual untuk memetakan simpul server wilayah hukum Polresta Bandar Lampung.',
                  textAlign: TextAlign.center,
                  style: TextStyle(
                      fontSize: 12, color: BemsColors.slate500, height: 1.4),
                ),
                const SizedBox(height: 16),
                ElevatedButton.icon(
                  onPressed: widget.onOpenAddPolsek,
                  style: ElevatedButton.styleFrom(
                    backgroundColor: BemsColors.police900,
                    foregroundColor: Colors.white,
                    padding: const EdgeInsets.symmetric(
                        horizontal: 18, vertical: 12),
                    shape: RoundedRectangleBorder(
                      borderRadius: BorderRadius.circular(12),
                      side: BorderSide(
                          color: BemsColors.amber400.withValues(alpha: 0.35)),
                    ),
                  ),
                  icon: const Icon(Icons.add_circle_outline,
                      size: 17, color: BemsColors.amber400),
                  label: const Text(
                    'Tambah Server Polsek Sekarang',
                    style: TextStyle(fontSize: 12, fontWeight: FontWeight.w700),
                  ),
                ),
              ],
            ),
          )
        else if (filtered.isEmpty)
          Container(
            padding: const EdgeInsets.all(36),
            decoration: BoxDecoration(
              color: Colors.white,
              borderRadius: BorderRadius.circular(18),
              border: Border.all(color: BemsColors.slate200),
            ),
            child: const Column(
              children: [
                Icon(Icons.verified_user_outlined,
                    size: 40, color: BemsColors.slate300),
                SizedBox(height: 8),
                Text(
                  'Tidak ada kantor polsek yang cocok',
                  style: TextStyle(
                    fontSize: 14,
                    fontWeight: FontWeight.w700,
                    color: BemsColors.slate700,
                  ),
                ),
              ],
            ),
          )
        else
          ...filtered.map((polsek) {
            return Container(
              margin: const EdgeInsets.only(bottom: 12),
              padding: const EdgeInsets.all(16),
              decoration: BoxDecoration(
                color: Colors.white,
                borderRadius: BorderRadius.circular(18),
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
                            horizontal: 9, vertical: 3),
                        decoration: BoxDecoration(
                          color: BemsColors.amber50,
                          borderRadius: BorderRadius.circular(999),
                          border: Border.all(color: BemsColors.amber300),
                        ),
                        child: const Row(
                          mainAxisSize: MainAxisSize.min,
                          children: [
                            Icon(Icons.dns_outlined,
                                size: 12, color: BemsColors.amber600),
                            SizedBox(width: 5),
                            Text(
                              'SIMPUL SERVER',
                              style: TextStyle(
                                fontSize: 10,
                                fontWeight: FontWeight.w800,
                                color: BemsColors.amber800,
                              ),
                            ),
                          ],
                        ),
                      ),
                      Row(
                        children: [
                          Container(
                            padding: const EdgeInsets.symmetric(
                                horizontal: 7, vertical: 3),
                            decoration: BoxDecoration(
                              color: BemsColors.emerald50,
                              borderRadius: BorderRadius.circular(6),
                              border: Border.all(color: BemsColors.emerald300),
                            ),
                            child: const Row(
                              mainAxisSize: MainAxisSize.min,
                              children: [
                                Icon(Icons.circle,
                                    size: 6, color: BemsColors.emerald500),
                                SizedBox(width: 4),
                                Text(
                                  'ONLINE',
                                  style: TextStyle(
                                    fontSize: 9.5,
                                    fontWeight: FontWeight.w800,
                                    color: BemsColors.emerald700,
                                  ),
                                ),
                              ],
                            ),
                          ),
                          const SizedBox(width: 6),
                          Container(
                            padding: const EdgeInsets.symmetric(
                                horizontal: 6, vertical: 3),
                            decoration: BoxDecoration(
                              color: BemsColors.slate100,
                              borderRadius: BorderRadius.circular(6),
                            ),
                            child: Text(
                              polsek.code ?? 'NODE',
                              style: const TextStyle(
                                fontSize: 9.5,
                                fontFamily: 'monospace',
                                color: BemsColors.slate500,
                              ),
                            ),
                          ),
                        ],
                      ),
                    ],
                  ),
                  const SizedBox(height: 10),
                  Text(
                    polsek.name,
                    style: const TextStyle(
                      fontSize: 15.5,
                      fontWeight: FontWeight.w800,
                      color: BemsColors.slate900,
                    ),
                  ),
                  const Text(
                    'Kepolisian Sektor Wilayah Bandar Lampung',
                    style: TextStyle(
                      fontSize: 12,
                      fontWeight: FontWeight.w600,
                      color: BemsColors.police700,
                    ),
                  ),
                  const SizedBox(height: 10),
                  Row(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      const Icon(Icons.location_on_outlined,
                          size: 15, color: BemsColors.slate400),
                      const SizedBox(width: 7),
                      Expanded(
                        child: Text(
                          polsek.address,
                          style: const TextStyle(
                              fontSize: 12,
                              color: BemsColors.slate600,
                              height: 1.4),
                        ),
                      ),
                    ],
                  ),
                  const SizedBox(height: 6),
                  Row(
                    children: [
                      const Icon(Icons.explore_outlined,
                          size: 14, color: BemsColors.slate400),
                      const SizedBox(width: 7),
                      Text(
                        '${polsek.latitude.toStringAsFixed(6)}, ${polsek.longitude.toStringAsFixed(6)}',
                        style: const TextStyle(
                          fontSize: 11,
                          fontFamily: 'monospace',
                          color: BemsColors.slate500,
                        ),
                      ),
                    ],
                  ),
                  const SizedBox(height: 12),
                  Container(
                    padding: const EdgeInsets.only(top: 10),
                    decoration: const BoxDecoration(
                      border:
                          Border(top: BorderSide(color: BemsColors.slate100)),
                    ),
                    child: Row(
                      mainAxisAlignment: MainAxisAlignment.spaceBetween,
                      children: [
                        OutlinedButton.icon(
                          onPressed: () {
                            final url = GeoUtils.googleMapsSearchUrl(
                                '${polsek.name} ${polsek.address}');
                            launchUrl(Uri.parse(url),
                                mode: LaunchMode.externalApplication);
                          },
                          style: OutlinedButton.styleFrom(
                            foregroundColor: BemsColors.slate600,
                            side: const BorderSide(color: BemsColors.slate200),
                            padding: const EdgeInsets.symmetric(
                                horizontal: 10, vertical: 6),
                            minimumSize: const Size(0, 32),
                            shape: RoundedRectangleBorder(
                              borderRadius: BorderRadius.circular(10),
                            ),
                          ),
                          icon: const Icon(Icons.open_in_new, size: 13),
                          label: const Text('Maps',
                              style: TextStyle(
                                  fontSize: 11.5, fontWeight: FontWeight.w600)),
                        ),
                        Row(
                          children: [
                            OutlinedButton.icon(
                              onPressed: () => widget.onEditPolsek(polsek),
                              style: OutlinedButton.styleFrom(
                                foregroundColor: Colors.blue.shade700,
                                side: BorderSide(color: Colors.blue.shade200),
                                padding: const EdgeInsets.symmetric(
                                    horizontal: 10, vertical: 6),
                                minimumSize: const Size(0, 32),
                                shape: RoundedRectangleBorder(
                                  borderRadius: BorderRadius.circular(10),
                                ),
                              ),
                              icon: Icon(Icons.edit_outlined,
                                  size: 13, color: Colors.blue.shade600),
                              label: const Text('Edit',
                                  style: TextStyle(
                                      fontSize: 11.5,
                                      fontWeight: FontWeight.w600)),
                            ),
                            if (widget.canDelete) ...[
                              const SizedBox(width: 6),
                              OutlinedButton.icon(
                                onPressed: () => widget.onDeletePolsek(polsek),
                                style: OutlinedButton.styleFrom(
                                  foregroundColor: BemsColors.red600,
                                  side: const BorderSide(
                                      color: BemsColors.red400),
                                  padding: const EdgeInsets.symmetric(
                                      horizontal: 10, vertical: 6),
                                  minimumSize: const Size(0, 32),
                                  shape: RoundedRectangleBorder(
                                    borderRadius: BorderRadius.circular(10),
                                  ),
                                ),
                                icon: const Icon(Icons.delete_outline,
                                    size: 13, color: BemsColors.red600),
                                label: const Text('Hapus',
                                    style: TextStyle(
                                        fontSize: 11.5,
                                        fontWeight: FontWeight.w600)),
                              ),
                            ],
                          ],
                        ),
                      ],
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
