import 'package:flutter/material.dart';
import 'package:url_launcher/url_launcher.dart';

import '../../core/theme/bems_theme.dart';
import '../../core/utils/geo_utils.dart';
import '../../models/bems_models.dart';
import '../bank_card.dart';
import '../stat_summary.dart';

class MonitoringTab extends StatefulWidget {
  final List<Device> allDevices;
  final List<Device> filteredDevices;
  final StatusFilter selectedFilter;
  final String searchQuery;
  final ValueChanged<StatusFilter> onSelectFilter;
  final ValueChanged<String> onSearchChanged;
  final VoidCallback onOpenAddBank;
  final ValueChanged<Device> onReset;
  final Future<void> Function(String deviceUid) onSimulateTrigger;
  final ValueChanged<Device> onOpenSop;
  final ValueChanged<Device> onEditBank;
  final ValueChanged<Device>? onDeleteBank;
  final bool canDelete;

  const MonitoringTab({
    super.key,
    required this.allDevices,
    required this.filteredDevices,
    required this.selectedFilter,
    required this.searchQuery,
    required this.onSelectFilter,
    required this.onSearchChanged,
    required this.onOpenAddBank,
    required this.onReset,
    required this.onSimulateTrigger,
    required this.onOpenSop,
    required this.onEditBank,
    this.onDeleteBank,
    required this.canDelete,
  });

  @override
  State<MonitoringTab> createState() => _MonitoringTabState();
}

class _MonitoringTabState extends State<MonitoringTab> {
  late final TextEditingController _searchCtrl;

  @override
  void initState() {
    super.initState();
    _searchCtrl = TextEditingController(text: widget.searchQuery);
  }

  @override
  void didUpdateWidget(covariant MonitoringTab oldWidget) {
    super.didUpdateWidget(oldWidget);
    if (widget.searchQuery != _searchCtrl.text) {
      _searchCtrl.value = TextEditingValue(
        text: widget.searchQuery,
        selection: TextSelection.collapsed(offset: widget.searchQuery.length),
      );
    }
  }

  @override
  void dispose() {
    _searchCtrl.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final triggeredDevices = widget.allDevices
        .where((d) => d.status == DeviceStatus.triggered)
        .toList();
    final triggeredCount = triggeredDevices.length;
    final primaryTriggered =
        triggeredDevices.isNotEmpty ? triggeredDevices.first : null;
    final screenWidth = MediaQuery.of(context).size.width;

    return ListView(
      padding: const EdgeInsets.fromLTRB(12, 12, 12, 92),
      children: [
        // Active Emergency Tactical Callout HUD
        if (triggeredCount > 0 && primaryTriggered != null) ...[
          _EmergencyHudBanner(
            triggeredCount: triggeredCount,
            primaryTriggered: primaryTriggered,
            onReset: () => widget.onReset(primaryTriggered),
            onOpenSop: () => widget.onOpenSop(primaryTriggered),
          ),
          const SizedBox(height: 14),
        ],

        // Stat Metric Cards
        StatSummary(
          devices: widget.allDevices,
          selectedFilter: widget.selectedFilter,
          onSelectFilter: widget.onSelectFilter,
        ),
        const SizedBox(height: 14),

        // Search & Add Bank Row
        Row(
          children: [
            Expanded(
              child: TextField(
                controller: _searchCtrl,
                onChanged: widget.onSearchChanged,
                style:
                    const TextStyle(fontSize: 12.5, color: BemsColors.slate800),
                decoration: InputDecoration(
                  hintText: 'Cari bank, cabang, alamat...',
                  hintStyle:
                      const TextStyle(fontSize: 12, color: BemsColors.slate400),
                  prefixIcon: const Icon(Icons.search,
                      size: 18, color: BemsColors.slate400),
                  filled: true,
                  fillColor: Colors.white,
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
            ),
            const SizedBox(width: 8),
            ElevatedButton.icon(
              onPressed: widget.onOpenAddBank,
              style: ElevatedButton.styleFrom(
                backgroundColor: BemsColors.police900,
                foregroundColor: Colors.white,
                padding:
                    const EdgeInsets.symmetric(horizontal: 12, vertical: 11),
                shape: RoundedRectangleBorder(
                  borderRadius: BorderRadius.circular(12),
                  side: BorderSide(
                      color: BemsColors.emerald500.withValues(alpha: 0.35)),
                ),
                elevation: 1,
              ),
              icon: const Icon(Icons.add_circle_outline,
                  size: 16, color: BemsColors.emerald400),
              label: Text(
                screenWidth >= 380 ? 'Tambah Bank' : '+ Bank',
                style:
                    const TextStyle(fontSize: 12, fontWeight: FontWeight.w700),
              ),
            ),
          ],
        ),
        const SizedBox(height: 10),

        // Filter Chips Horizontal Scrollable
        SingleChildScrollView(
          scrollDirection: Axis.horizontal,
          child: Row(
            children: [
              const Icon(Icons.filter_alt_outlined,
                  size: 14, color: BemsColors.slate400),
              const SizedBox(width: 4),
              const Text(
                'FILTER:',
                style: TextStyle(
                  fontSize: 10,
                  fontWeight: FontWeight.w800,
                  color: BemsColors.slate400,
                  letterSpacing: 0.6,
                ),
              ),
              const SizedBox(width: 8),
              ...StatusFilter.values.map((filterKey) {
                final selected = widget.selectedFilter == filterKey;
                final label = switch (filterKey) {
                  StatusFilter.all => 'Semua Status',
                  StatusFilter.standby => 'Aman (Standby)',
                  StatusFilter.triggered => '🚨 Bahaya',
                  StatusFilter.offline => 'Terputus (Offline)',
                };
                return Padding(
                  padding: const EdgeInsets.only(right: 6),
                  child: InkWell(
                    onTap: () => widget.onSelectFilter(filterKey),
                    borderRadius: BorderRadius.circular(12),
                    child: Container(
                      padding: const EdgeInsets.symmetric(
                          horizontal: 11, vertical: 6),
                      decoration: BoxDecoration(
                        color: selected ? BemsColors.police900 : Colors.white,
                        borderRadius: BorderRadius.circular(12),
                        border: Border.all(
                          color: selected
                              ? BemsColors.police900
                              : BemsColors.slate200,
                        ),
                      ),
                      child: Text(
                        label,
                        style: TextStyle(
                          fontSize: 11.5,
                          fontWeight: FontWeight.w600,
                          color: selected ? Colors.white : BemsColors.slate600,
                        ),
                      ),
                    ),
                  ),
                );
              }),
            ],
          ),
        ),
        const SizedBox(height: 14),

        // Grid / List Kartu Bank
        if (widget.filteredDevices.isEmpty)
          Container(
            padding: const EdgeInsets.symmetric(vertical: 40, horizontal: 20),
            decoration: BoxDecoration(
              color: Colors.white,
              borderRadius: BorderRadius.circular(18),
              border: Border.all(color: BemsColors.slate200),
            ),
            child: const Column(
              children: [
                Text(
                  'Tidak ada data bank yang cocok',
                  style: TextStyle(
                    fontSize: 14,
                    fontWeight: FontWeight.w700,
                    color: BemsColors.slate600,
                  ),
                ),
                SizedBox(height: 4),
                Text(
                  'Coba ubah filter status atau kata kunci pencarian Anda.',
                  textAlign: TextAlign.center,
                  style: TextStyle(fontSize: 12, color: BemsColors.slate400),
                ),
              ],
            ),
          )
        else if (screenWidth >= 720)
          Wrap(
            spacing: 14,
            runSpacing: 14,
            children: widget.filteredDevices.map((d) {
              final cols = screenWidth >= 1080 ? 3 : 2;
              final itemWidth = (screenWidth - 24 - (cols - 1) * 14) / cols;
              return SizedBox(
                width: itemWidth,
                child: BankCard(
                  device: d,
                  onReset: widget.onReset,
                  onSimulateTrigger: widget.onSimulateTrigger,
                  onEdit: widget.onEditBank,
                  onDelete: widget.onDeleteBank,
                  canDelete: widget.canDelete,
                ),
              );
            }).toList(),
          )
        else
          ...widget.filteredDevices.map(
            (d) => Padding(
              padding: const EdgeInsets.only(bottom: 12),
              child: BankCard(
                device: d,
                onReset: widget.onReset,
                onSimulateTrigger: widget.onSimulateTrigger,
                onEdit: widget.onEditBank,
                onDelete: widget.onDeleteBank,
                canDelete: widget.canDelete,
              ),
            ),
          ),
      ],
    );
  }
}

class _EmergencyHudBanner extends StatelessWidget {
  final int triggeredCount;
  final Device primaryTriggered;
  final VoidCallback onReset;
  final VoidCallback onOpenSop;

  const _EmergencyHudBanner({
    required this.triggeredCount,
    required this.primaryTriggered,
    required this.onReset,
    required this.onOpenSop,
  });

  @override
  Widget build(BuildContext context) {
    final route = GeoUtils.computeRouteStats(
      primaryTriggered.bank.latitude,
      primaryTriggered.bank.longitude,
    );

    return Container(
      padding: const EdgeInsets.all(14),
      decoration: BoxDecoration(
        color: BemsColors.red600,
        borderRadius: BorderRadius.circular(18),
        border: Border.all(color: BemsColors.red500, width: 2),
        boxShadow: [
          BoxShadow(
            color: BemsColors.red600.withValues(alpha: 0.3),
            blurRadius: 18,
            offset: const Offset(0, 6),
          ),
        ],
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Container(
                width: 42,
                height: 42,
                decoration: BoxDecoration(
                  color: Colors.white,
                  borderRadius: BorderRadius.circular(12),
                ),
                child: const Icon(
                  Icons.warning_amber_rounded,
                  color: BemsColors.red600,
                  size: 24,
                ),
              ),
              const SizedBox(width: 12),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Wrap(
                      spacing: 6,
                      runSpacing: 4,
                      children: [
                        Container(
                          padding: const EdgeInsets.symmetric(
                              horizontal: 8, vertical: 3),
                          decoration: BoxDecoration(
                            color: BemsColors.red800,
                            borderRadius: BorderRadius.circular(999),
                          ),
                          child: Text(
                            'PERINGATAN DARURAT: $triggeredCount BANK BAHAYA',
                            style: const TextStyle(
                              fontSize: 9.5,
                              fontWeight: FontWeight.w900,
                              letterSpacing: 0.5,
                              color: Colors.white,
                            ),
                          ),
                        ),
                        Container(
                          padding: const EdgeInsets.symmetric(
                              horizontal: 7, vertical: 2),
                          decoration: BoxDecoration(
                            color: BemsColors.red700,
                            borderRadius: BorderRadius.circular(6),
                            border: Border.all(color: BemsColors.red500),
                          ),
                          child: Text(
                            'UID: ${primaryTriggered.deviceUid}',
                            style: const TextStyle(
                              fontSize: 10,
                              fontFamily: 'monospace',
                              fontWeight: FontWeight.w800,
                              color: BemsColors.red100,
                            ),
                          ),
                        ),
                      ],
                    ),
                    const SizedBox(height: 6),
                    Text(
                      '${primaryTriggered.bank.name} • ${primaryTriggered.bank.branchName}',
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                      style: const TextStyle(
                        fontSize: 14.5,
                        fontWeight: FontWeight.w900,
                        color: Colors.white,
                      ),
                    ),
                    Text(
                      primaryTriggered.bank.address,
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                      style: const TextStyle(
                        fontSize: 11.5,
                        color: BemsColors.red100,
                      ),
                    ),
                    const SizedBox(height: 6),
                    Wrap(
                      spacing: 10,
                      runSpacing: 4,
                      crossAxisAlignment: WrapCrossAlignment.center,
                      children: [
                        InkWell(
                          onTap: () {
                            final clean = primaryTriggered.bank.emergencyContact
                                .split('/')
                                .first
                                .trim();
                            launchUrl(Uri.parse('tel:$clean'));
                          },
                          child: Container(
                            padding: const EdgeInsets.symmetric(
                                horizontal: 9, vertical: 4),
                            decoration: BoxDecoration(
                              color: Colors.white,
                              borderRadius: BorderRadius.circular(8),
                            ),
                            child: Row(
                              mainAxisSize: MainAxisSize.min,
                              children: [
                                const Icon(Icons.phone_in_talk,
                                    size: 13, color: BemsColors.emerald600),
                                const SizedBox(width: 5),
                                Text(
                                  primaryTriggered.bank.emergencyContact,
                                  style: const TextStyle(
                                    fontSize: 11,
                                    fontFamily: 'monospace',
                                    fontWeight: FontWeight.w800,
                                    color: BemsColors.emerald800,
                                  ),
                                ),
                              ],
                            ),
                          ),
                        ),
                        Row(
                          mainAxisSize: MainAxisSize.min,
                          children: [
                            const Icon(Icons.directions_car,
                                size: 13, color: Colors.white),
                            const SizedBox(width: 4),
                            Text(
                              '${route.roadDistKm} km (~${route.etaMinutes} min)',
                              style: const TextStyle(
                                fontSize: 11,
                                fontFamily: 'monospace',
                                fontWeight: FontWeight.w700,
                                color: BemsColors.red100,
                              ),
                            ),
                          ],
                        ),
                      ],
                    ),
                  ],
                ),
              ),
            ],
          ),
          const SizedBox(height: 12),
          Container(
            padding: const EdgeInsets.only(top: 10),
            decoration: BoxDecoration(
              border: Border(
                top: BorderSide(color: BemsColors.red500.withValues(alpha: 0.7)),
              ),
            ),
            child: Row(
              children: [
                Expanded(
                  child: ElevatedButton.icon(
                    onPressed: onReset,
                    style: ElevatedButton.styleFrom(
                      backgroundColor: BemsColors.amber400,
                      foregroundColor: BemsColors.slate900,
                      minimumSize: const Size.fromHeight(40),
                      shape: RoundedRectangleBorder(
                        borderRadius: BorderRadius.circular(11),
                      ),
                    ),
                    icon: const Icon(Icons.verified_user, size: 16),
                    label: const Text(
                      'Tangani & Reset',
                      style:
                          TextStyle(fontSize: 12, fontWeight: FontWeight.w900),
                    ),
                  ),
                ),
                const SizedBox(width: 8),
                ElevatedButton.icon(
                  onPressed: () => launchUrl(
                    Uri.parse(route.googleMapsUrl),
                    mode: LaunchMode.externalApplication,
                  ),
                  style: ElevatedButton.styleFrom(
                    backgroundColor: BemsColors.slate900,
                    foregroundColor: Colors.white,
                    minimumSize: const Size(0, 40),
                    padding: const EdgeInsets.symmetric(horizontal: 12),
                    shape: RoundedRectangleBorder(
                      borderRadius: BorderRadius.circular(11),
                      side: const BorderSide(color: BemsColors.slate700),
                    ),
                  ),
                  icon: const Icon(Icons.open_in_new,
                      size: 14, color: BemsColors.emerald400),
                  label: const Text(
                    'GPS',
                    style: TextStyle(fontSize: 12, fontWeight: FontWeight.w800),
                  ),
                ),
                const SizedBox(width: 8),
                ElevatedButton(
                  onPressed: onOpenSop,
                  style: ElevatedButton.styleFrom(
                    backgroundColor: Colors.white,
                    foregroundColor: BemsColors.red700,
                    minimumSize: const Size(0, 40),
                    padding: const EdgeInsets.symmetric(horizontal: 12),
                    shape: RoundedRectangleBorder(
                      borderRadius: BorderRadius.circular(11),
                    ),
                  ),
                  child: const Text(
                    'SOP',
                    style: TextStyle(fontSize: 12, fontWeight: FontWeight.w900),
                  ),
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }
}
