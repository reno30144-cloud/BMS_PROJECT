import 'package:flutter/material.dart';

import '../core/theme/bems_theme.dart';
import '../models/bems_models.dart';

class StatSummary extends StatelessWidget {
  final List<Device> devices;
  final StatusFilter selectedFilter;
  final ValueChanged<StatusFilter> onSelectFilter;

  const StatSummary({
    super.key,
    required this.devices,
    required this.selectedFilter,
    required this.onSelectFilter,
  });

  @override
  Widget build(BuildContext context) {
    final total = devices.length;
    final standbyCount =
        devices.where((d) => d.status == DeviceStatus.standby).length;
    final triggeredCount =
        devices.where((d) => d.status == DeviceStatus.triggered).length;
    final offlineCount =
        devices.where((d) => d.status == DeviceStatus.offline).length;

    final isWide = MediaQuery.of(context).size.width >= 900;

    return GridView.count(
      crossAxisCount: isWide ? 4 : 2,
      shrinkWrap: true,
      physics: const NeverScrollableScrollPhysics(),
      crossAxisSpacing: 10,
      mainAxisSpacing: 10,
      childAspectRatio: isWide ? 1.9 : 1.72,
      children: [
        _StatCard(
          label: 'TOTAL BANK',
          value: '$total',
          subtitle: 'Titik Pasang',
          icon: Icons.account_balance_outlined,
          iconBg: BemsColors.slate100,
          iconColor: BemsColors.police900,
          labelColor: BemsColors.slate500,
          valueColor: BemsColors.police900,
          subtitleColor: BemsColors.slate400,
          isSelected: selectedFilter == StatusFilter.all,
          selectedColor: BemsColors.police900,
          onTap: () => onSelectFilter(StatusFilter.all),
        ),
        _StatCard(
          label: 'STANDBY (AMAN)',
          value: '$standbyCount',
          subtitle: 'Alat Siaga',
          icon: Icons.verified_user_outlined,
          iconBg: BemsColors.emerald50,
          iconColor: BemsColors.emerald600,
          labelColor: BemsColors.emerald700,
          valueColor: BemsColors.emerald600,
          subtitleColor: BemsColors.emerald600.withValues(alpha: 0.8),
          isSelected: selectedFilter == StatusFilter.standby,
          selectedColor: BemsColors.emerald500,
          onTap: () => onSelectFilter(StatusFilter.standby),
        ),
        _StatCard(
          label: 'BAHAYA',
          value: '$triggeredCount',
          subtitle: triggeredCount > 0 ? 'DARURAT!' : 'Nihil',
          icon: Icons.warning_amber_rounded,
          iconBg: triggeredCount > 0 ? BemsColors.red600 : BemsColors.red50,
          iconColor: triggeredCount > 0 ? Colors.white : BemsColors.red600,
          cardBg: triggeredCount > 0 ? BemsColors.red50 : Colors.white,
          labelColor:
              triggeredCount > 0 ? BemsColors.red700 : BemsColors.slate500,
          valueColor:
              triggeredCount > 0 ? BemsColors.red700 : BemsColors.slate900,
          subtitleColor:
              triggeredCount > 0 ? BemsColors.red700 : BemsColors.slate400,
          isSelected:
              triggeredCount > 0 || selectedFilter == StatusFilter.triggered,
          selectedColor: BemsColors.red500,
          onTap: () => onSelectFilter(StatusFilter.triggered),
        ),
        _StatCard(
          label: 'OFFLINE',
          value: '$offlineCount',
          subtitle: '> 15s Ping',
          icon: Icons.wifi_off,
          iconBg: BemsColors.slate100,
          iconColor: BemsColors.slate500,
          labelColor: BemsColors.slate500,
          valueColor: BemsColors.slate700,
          subtitleColor: BemsColors.slate400,
          isSelected: selectedFilter == StatusFilter.offline,
          selectedColor: BemsColors.slate400,
          onTap: () => onSelectFilter(StatusFilter.offline),
        ),
      ],
    );
  }
}

class _StatCard extends StatelessWidget {
  final String label;
  final String value;
  final String subtitle;
  final IconData icon;
  final Color iconBg;
  final Color iconColor;
  final Color cardBg;
  final Color labelColor;
  final Color valueColor;
  final Color subtitleColor;
  final bool isSelected;
  final Color selectedColor;
  final VoidCallback onTap;

  const _StatCard({
    required this.label,
    required this.value,
    required this.subtitle,
    required this.icon,
    required this.iconBg,
    required this.iconColor,
    this.cardBg = Colors.white,
    required this.labelColor,
    required this.valueColor,
    required this.subtitleColor,
    required this.isSelected,
    required this.selectedColor,
    required this.onTap,
  });

  @override
  Widget build(BuildContext context) {
    return InkWell(
      onTap: onTap,
      borderRadius: BorderRadius.circular(16),
      child: Container(
        padding: const EdgeInsets.all(13),
        decoration: BoxDecoration(
          color: cardBg,
          borderRadius: BorderRadius.circular(16),
          border: Border.all(
            color: isSelected ? selectedColor : BemsColors.slate200,
            width: isSelected ? 2 : 1,
          ),
          boxShadow: [
            BoxShadow(
              color: Colors.black.withValues(alpha: 0.04),
              blurRadius: 6,
              offset: const Offset(0, 2),
            ),
          ],
        ),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          mainAxisAlignment: MainAxisAlignment.spaceBetween,
          children: [
            Row(
              mainAxisAlignment: MainAxisAlignment.spaceBetween,
              children: [
                Expanded(
                  child: Text(
                    label,
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                    style: TextStyle(
                      fontSize: 10,
                      fontWeight: FontWeight.w800,
                      letterSpacing: 0.5,
                      color: labelColor,
                    ),
                  ),
                ),
                Container(
                  width: 30,
                  height: 30,
                  decoration: BoxDecoration(
                    color: iconBg,
                    borderRadius: BorderRadius.circular(9),
                  ),
                  child: Icon(icon, size: 16, color: iconColor),
                ),
              ],
            ),
            Row(
              crossAxisAlignment: CrossAxisAlignment.baseline,
              textBaseline: TextBaseline.alphabetic,
              children: [
                Text(
                  value,
                  style: TextStyle(
                    fontSize: 24,
                    fontFamily: 'monospace',
                    fontWeight: FontWeight.w900,
                    color: valueColor,
                    height: 1.0,
                  ),
                ),
                const SizedBox(width: 6),
                Expanded(
                  child: Text(
                    subtitle,
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                    style: TextStyle(
                      fontSize: 10.5,
                      fontWeight: FontWeight.w600,
                      color: subtitleColor,
                    ),
                  ),
                ),
              ],
            ),
          ],
        ),
      ),
    );
  }
}
