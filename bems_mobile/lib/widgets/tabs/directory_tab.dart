import 'package:flutter/material.dart';
import 'package:url_launcher/url_launcher.dart';

import '../../core/theme/bems_theme.dart';
import '../../models/bems_models.dart';

class DirectoryTab extends StatefulWidget {
  final List<Device> devices;
  final ValueChanged<Device> onEditBank;

  const DirectoryTab({
    super.key,
    required this.devices,
    required this.onEditBank,
  });

  @override
  State<DirectoryTab> createState() => _DirectoryTabState();
}

class _DirectoryTabState extends State<DirectoryTab> {
  String _search = '';

  @override
  Widget build(BuildContext context) {
    final q = _search.trim().toLowerCase();
    final filtered = widget.devices.where((d) {
      if (q.isEmpty) return true;
      return d.bank.name.toLowerCase().contains(q) ||
          d.bank.branchName.toLowerCase().contains(q) ||
          d.bank.address.toLowerCase().contains(q) ||
          d.deviceUid.toLowerCase().contains(q);
    }).toList();

    return ListView(
      padding: const EdgeInsets.fromLTRB(12, 12, 12, 92),
      children: [
        // Top Banner & Search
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
                    child: const Icon(Icons.account_balance_outlined,
                        size: 18, color: BemsColors.amber400),
                  ),
                  const SizedBox(width: 10),
                  const Expanded(
                    child: Text(
                      'Direktori Bank Mitra Polresta',
                      style: TextStyle(
                        fontSize: 16,
                        fontWeight: FontWeight.w800,
                        color: BemsColors.slate900,
                      ),
                    ),
                  ),
                  Container(
                    padding:
                        const EdgeInsets.symmetric(horizontal: 9, vertical: 3),
                    decoration: BoxDecoration(
                      color: BemsColors.amber500.withValues(alpha: 0.15),
                      borderRadius: BorderRadius.circular(999),
                      border: Border.all(color: BemsColors.amber300),
                    ),
                    child: Text(
                      '${widget.devices.length} BANK MITRA',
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
                'Daftar kantor cabang perbankan mitra yang telah terpasang tombol darurat BEMS terintegrasi SPKT Polresta Bandar Lampung',
                style: TextStyle(fontSize: 12, color: BemsColors.slate500),
              ),
              const SizedBox(height: 12),
              TextField(
                onChanged: (v) => setState(() => _search = v),
                style:
                    const TextStyle(fontSize: 12.5, color: BemsColors.slate800),
                decoration: InputDecoration(
                  hintText: 'Cari bank, cabang, alamat, UID...',
                  hintStyle:
                      const TextStyle(fontSize: 12, color: BemsColors.slate400),
                  prefixIcon: const Icon(Icons.search,
                      size: 18, color: BemsColors.slate400),
                  filled: true,
                  fillColor: BemsColors.slate50,
                  isDense: true,
                  contentPadding:
                      const EdgeInsets.symmetric(horizontal: 12, vertical: 11),
                  enabledBorder: OutlineInputBorder(
                    borderRadius: BorderRadius.circular(12),
                    borderSide: const BorderSide(color: BemsColors.slate200),
                  ),
                  focusedBorder: OutlineInputBorder(
                    borderRadius: BorderRadius.circular(12),
                    borderSide:
                        const BorderSide(color: BemsColors.police700, width: 1.5),
                  ),
                ),
              ),
            ],
          ),
        ),
        const SizedBox(height: 14),

        if (filtered.isEmpty)
          Container(
            padding: const EdgeInsets.all(36),
            decoration: BoxDecoration(
              color: Colors.white,
              borderRadius: BorderRadius.circular(18),
              border: Border.all(color: BemsColors.slate200),
            ),
            child: const Column(
              children: [
                Icon(Icons.account_balance_outlined,
                    size: 40, color: BemsColors.slate300),
                SizedBox(height: 8),
                Text(
                  'Tidak ada bank mitra yang cocok',
                  style: TextStyle(
                    fontSize: 14,
                    fontWeight: FontWeight.w700,
                    color: BemsColors.slate700,
                  ),
                ),
                SizedBox(height: 4),
                Text(
                  'Coba gunakan kata kunci pencarian yang lain.',
                  style: TextStyle(fontSize: 12, color: BemsColors.slate400),
                ),
              ],
            ),
          )
        else
          ...filtered.map((d) {
            final isStandby = d.status == DeviceStatus.standby;
            final isTriggered = d.status == DeviceStatus.triggered;
            return Container(
              margin: const EdgeInsets.only(bottom: 12),
              padding: const EdgeInsets.all(16),
              decoration: BoxDecoration(
                color: Colors.white,
                borderRadius: BorderRadius.circular(18),
                border: Border.all(color: BemsColors.slate200),
                boxShadow: [
                  BoxShadow(
                    color: Colors.black.withValues(alpha: 0.03),
                    blurRadius: 6,
                    offset: const Offset(0, 2),
                  ),
                ],
              ),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Row(
                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                    children: [
                      Container(
                        padding: const EdgeInsets.symmetric(
                            horizontal: 8, vertical: 4),
                        decoration: BoxDecoration(
                          color: BemsColors.police50,
                          borderRadius: BorderRadius.circular(6),
                          border: Border.all(color: BemsColors.police100),
                        ),
                        child: Text(
                          d.deviceUid,
                          style: const TextStyle(
                            fontSize: 11,
                            fontFamily: 'monospace',
                            fontWeight: FontWeight.w800,
                            color: BemsColors.police700,
                          ),
                        ),
                      ),
                      Container(
                        padding: const EdgeInsets.symmetric(
                            horizontal: 9, vertical: 3),
                        decoration: BoxDecoration(
                          color: isStandby
                              ? BemsColors.emerald50
                              : isTriggered
                                  ? BemsColors.red50
                                  : BemsColors.slate100,
                          borderRadius: BorderRadius.circular(999),
                          border: Border.all(
                            color: isStandby
                                ? BemsColors.emerald300
                                : isTriggered
                                    ? BemsColors.red400
                                    : BemsColors.slate200,
                          ),
                        ),
                        child: Text(
                          isStandby
                              ? 'AMAN (STANDBY)'
                              : isTriggered
                                  ? '🚨 BAHAYA'
                                  : 'OFFLINE',
                          style: TextStyle(
                            fontSize: 10.5,
                            fontWeight: FontWeight.w800,
                            color: isStandby
                                ? BemsColors.emerald700
                                : isTriggered
                                    ? BemsColors.red700
                                    : BemsColors.slate600,
                          ),
                        ),
                      ),
                    ],
                  ),
                  const SizedBox(height: 10),
                  Text(
                    d.bank.name,
                    style: const TextStyle(
                      fontSize: 15.5,
                      fontWeight: FontWeight.w800,
                      color: BemsColors.slate900,
                    ),
                  ),
                  Text(
                    d.bank.branchName,
                    style: const TextStyle(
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
                          d.bank.address,
                          style: const TextStyle(
                              fontSize: 12,
                              color: BemsColors.slate600,
                              height: 1.4),
                        ),
                      ),
                    ],
                  ),
                  const SizedBox(height: 6),
                  InkWell(
                    onTap: () {
                      final clean =
                          d.bank.emergencyContact.split('/').first.trim();
                      launchUrl(Uri.parse('tel:$clean'));
                    },
                    child: Row(
                      mainAxisSize: MainAxisSize.min,
                      children: [
                        const Icon(Icons.phone_outlined,
                            size: 15, color: BemsColors.slate400),
                        const SizedBox(width: 7),
                        Text(
                          d.bank.emergencyContact,
                          style: const TextStyle(
                            fontSize: 12,
                            fontFamily: 'monospace',
                            color: BemsColors.slate700,
                            fontWeight: FontWeight.w600,
                          ),
                        ),
                      ],
                    ),
                  ),
                  const SizedBox(height: 6),
                  Row(
                    children: [
                      const Icon(Icons.person_outline,
                          size: 15, color: BemsColors.slate400),
                      const SizedBox(width: 7),
                      Text(
                        'Pimpinan: ${d.bank.branchManager}',
                        style: const TextStyle(
                            fontSize: 12, color: BemsColors.slate600),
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
                        Expanded(
                          child: Row(
                            children: [
                              const Icon(Icons.shield_outlined,
                                  size: 14, color: BemsColors.amber500),
                              const SizedBox(width: 6),
                              Flexible(
                                child: Text(
                                  d.bank.policeSector,
                                  overflow: TextOverflow.ellipsis,
                                  style: const TextStyle(
                                    fontSize: 11.5,
                                    fontWeight: FontWeight.w600,
                                    color: BemsColors.police700,
                                  ),
                                ),
                              ),
                            ],
                          ),
                        ),
                        OutlinedButton.icon(
                          onPressed: () => widget.onEditBank(d),
                          style: OutlinedButton.styleFrom(
                            foregroundColor: Colors.blue.shade700,
                            side: BorderSide(color: Colors.blue.shade200),
                            padding: const EdgeInsets.symmetric(
                                horizontal: 12, vertical: 6),
                            minimumSize: const Size(0, 32),
                            shape: RoundedRectangleBorder(
                              borderRadius: BorderRadius.circular(10),
                            ),
                          ),
                          icon: Icon(Icons.edit_outlined,
                              size: 14, color: Colors.blue.shade600),
                          label: const Text(
                            'Edit',
                            style: TextStyle(
                                fontSize: 11.5, fontWeight: FontWeight.w700),
                          ),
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
