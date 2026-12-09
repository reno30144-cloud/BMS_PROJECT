import 'package:flutter/material.dart';

import '../core/theme/bems_theme.dart';
import '../models/bems_models.dart';

class BemsSidebarDrawer extends StatelessWidget {
  final DashboardTab activeTab;
  final ValueChanged<DashboardTab> onSelectTab;
  final VoidCallback onOpenSimulator;
  final VoidCallback onOpenProfile;
  final VoidCallback onLogout;
  final int triggeredCount;
  final int polsekCount;
  final UserProfile operatorUser;

  const BemsSidebarDrawer({
    super.key,
    required this.activeTab,
    required this.onSelectTab,
    required this.onOpenSimulator,
    required this.onOpenProfile,
    required this.onLogout,
    required this.triggeredCount,
    required this.polsekCount,
    required this.operatorUser,
  });

  String get _initials {
    final words = operatorUser.name
        .split(' ')
        .where((w) => w.trim().isNotEmpty)
        .take(2)
        .toList();
    if (words.isEmpty) return 'OP';
    return words.map((w) => w[0].toUpperCase()).join();
  }

  @override
  Widget build(BuildContext context) {
    final isAdmin = operatorUser.role == UserRole.admin;
    final roleSubtitle = isAdmin
        ? operatorUser.email
        : (operatorUser.polsekName ?? operatorUser.email);

    return Drawer(
      width: 304,
      backgroundColor: BemsColors.police900,
      child: SafeArea(
        child: Column(
          children: [
            // Header Brand
            Container(
              padding: const EdgeInsets.all(18),
              decoration: BoxDecoration(
                color: BemsColors.police900,
                border: Border(
                  bottom:
                      BorderSide(color: Colors.white.withValues(alpha: 0.1)),
                ),
              ),
              child: Column(
                children: [
                  Row(
                    children: [
                      Image.asset(
                        'assets/images/logo.png',
                        height: 52,
                        width: 56,
                        fit: BoxFit.contain,
                      ),
                      const SizedBox(width: 12),
                      Expanded(
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Container(
                              padding: const EdgeInsets.symmetric(
                                  horizontal: 8, vertical: 2),
                              decoration: BoxDecoration(
                                color: BemsColors.amber500,
                                borderRadius: BorderRadius.circular(6),
                              ),
                              child: const Text(
                                'BEMS',
                                style: TextStyle(
                                  fontSize: 10,
                                  fontFamily: 'monospace',
                                  fontWeight: FontWeight.w900,
                                  color: Colors.white,
                                  letterSpacing: 1.2,
                                ),
                              ),
                            ),
                            const SizedBox(height: 4),
                            const Text(
                              'POLRESTA',
                              style: TextStyle(
                                fontSize: 18,
                                fontWeight: FontWeight.w900,
                                color: Colors.white,
                                letterSpacing: 1.0,
                                height: 1.0,
                              ),
                            ),
                            const SizedBox(height: 3),
                            const Text(
                              'Bandar Lampung',
                              style: TextStyle(
                                fontSize: 12,
                                fontWeight: FontWeight.w600,
                                color: BemsColors.amber300,
                              ),
                            ),
                          ],
                        ),
                      ),
                      IconButton(
                        onPressed: () => Navigator.of(context).pop(),
                        icon: const Icon(Icons.close, color: BemsColors.slate300),
                      ),
                    ],
                  ),
                  const SizedBox(height: 14),
                  Container(
                    padding: const EdgeInsets.only(top: 12),
                    decoration: BoxDecoration(
                      border: Border(
                        top: BorderSide(
                            color: Colors.white.withValues(alpha: 0.1)),
                      ),
                    ),
                    child: Row(
                      mainAxisAlignment: MainAxisAlignment.spaceBetween,
                      children: [
                        Row(
                          children: [
                            Container(
                              width: 8,
                              height: 8,
                              decoration: const BoxDecoration(
                                color: BemsColors.emerald400,
                                shape: BoxShape.circle,
                              ),
                            ),
                            const SizedBox(width: 8),
                            Text(
                              isAdmin
                                  ? 'Command Center SPKT'
                                  : 'Node Polsek Wilayah',
                              style: TextStyle(
                                fontSize: 11,
                                fontWeight: FontWeight.w600,
                                color: Colors.blue.shade100
                                    .withValues(alpha: 0.9),
                              ),
                            ),
                          ],
                        ),
                        Container(
                          padding: const EdgeInsets.symmetric(
                              horizontal: 8, vertical: 3),
                          decoration: BoxDecoration(
                            color: BemsColors.amber500.withValues(alpha: 0.15),
                            borderRadius: BorderRadius.circular(999),
                            border: Border.all(
                                color:
                                    BemsColors.amber400.withValues(alpha: 0.3)),
                          ),
                          child: const Text(
                            '24/7 SIAGA',
                            style: TextStyle(
                              fontSize: 9,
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
              ),
            ),

            // Navigation Items
            Expanded(
              child: ListView(
                padding: const EdgeInsets.all(14),
                children: [
                  _NavTile(
                    icon: Icons.podcasts,
                    label: 'Ruang Pantau',
                    isActive: activeTab == DashboardTab.monitoring,
                    badgeText:
                        triggeredCount > 0 ? '$triggeredCount BAHAYA' : null,
                    isEmergency: triggeredCount > 0,
                    onTap: () {
                      Navigator.of(context).pop();
                      onSelectTab(DashboardTab.monitoring);
                    },
                  ),
                  const SizedBox(height: 6),
                  _NavTile(
                    icon: Icons.map_outlined,
                    label: 'Peta GIS Radar',
                    isActive: activeTab == DashboardTab.map,
                    onTap: () {
                      Navigator.of(context).pop();
                      onSelectTab(DashboardTab.map);
                    },
                  ),
                  const SizedBox(height: 6),
                  _NavTile(
                    icon: Icons.account_balance_outlined,
                    label: 'Direktori Bank Mitra',
                    isActive: activeTab == DashboardTab.banks,
                    onTap: () {
                      Navigator.of(context).pop();
                      onSelectTab(DashboardTab.banks);
                    },
                  ),
                  const SizedBox(height: 6),
                  _NavTile(
                    icon: Icons.verified_user_outlined,
                    label: 'Server Polsek',
                    isActive: activeTab == DashboardTab.polsek,
                    badgeText: polsekCount > 0 ? '$polsekCount NODE' : null,
                    onTap: () {
                      Navigator.of(context).pop();
                      onSelectTab(DashboardTab.polsek);
                    },
                  ),
                  const SizedBox(height: 6),
                  _NavTile(
                    icon: Icons.history,
                    label: 'Log Insiden & Audit',
                    isActive: activeTab == DashboardTab.history,
                    onTap: () {
                      Navigator.of(context).pop();
                      onSelectTab(DashboardTab.history);
                    },
                  ),
                  const SizedBox(height: 6),
                  _NavTile(
                    icon: Icons.memory,
                    label: 'Simulasi IoT (ESP32)',
                    isActive: false,
                    badgeText: 'TEST',
                    onTap: () {
                      Navigator.of(context).pop();
                      onOpenSimulator();
                    },
                  ),
                ],
              ),
            ),

            // Bottom Profile + Logout + Telemetry
            Container(
              padding: const EdgeInsets.all(14),
              decoration: BoxDecoration(
                color: BemsColors.police900,
                border: Border(
                  top: BorderSide(color: Colors.white.withValues(alpha: 0.1)),
                ),
              ),
              child: Column(
                children: [
                  // Profile Card Button
                  InkWell(
                    onTap: () {
                      Navigator.of(context).pop();
                      onOpenProfile();
                    },
                    borderRadius: BorderRadius.circular(14),
                    child: Container(
                      padding: const EdgeInsets.all(11),
                      decoration: BoxDecoration(
                        color: Colors.white.withValues(alpha: 0.06),
                        borderRadius: BorderRadius.circular(14),
                        border: Border.all(
                            color: Colors.white.withValues(alpha: 0.1)),
                      ),
                      child: Row(
                        children: [
                          Container(
                            width: 40,
                            height: 40,
                            decoration: BoxDecoration(
                              color: Colors.white,
                              shape: BoxShape.circle,
                              border: Border.all(
                                  color: BemsColors.amber400, width: 2),
                            ),
                            alignment: Alignment.center,
                            child: Text(
                              _initials,
                              style: const TextStyle(
                                fontSize: 12,
                                fontWeight: FontWeight.w900,
                                color: BemsColors.police900,
                              ),
                            ),
                          ),
                          const SizedBox(width: 10),
                          Expanded(
                            child: Column(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                Text(
                                  operatorUser.name,
                                  maxLines: 1,
                                  overflow: TextOverflow.ellipsis,
                                  style: const TextStyle(
                                    fontSize: 12,
                                    fontWeight: FontWeight.w700,
                                    color: Colors.white,
                                  ),
                                ),
                                const SizedBox(height: 3),
                                Row(
                                  children: [
                                    Container(
                                      padding: const EdgeInsets.symmetric(
                                          horizontal: 5, vertical: 2),
                                      decoration: BoxDecoration(
                                        color: isAdmin
                                            ? BemsColors.amber500
                                                .withValues(alpha: 0.2)
                                            : Colors.lightBlue
                                                .withValues(alpha: 0.2),
                                        borderRadius: BorderRadius.circular(5),
                                        border: Border.all(
                                          color: isAdmin
                                              ? BemsColors.amber400
                                                  .withValues(alpha: 0.35)
                                              : BemsColors.sky400
                                                  .withValues(alpha: 0.35),
                                        ),
                                      ),
                                      child: Text(
                                        isAdmin ? 'SUPER ADMIN' : 'POLSEK',
                                        style: TextStyle(
                                          fontSize: 8.5,
                                          fontWeight: FontWeight.w800,
                                          color: isAdmin
                                              ? BemsColors.amber300
                                              : BemsColors.sky300,
                                        ),
                                      ),
                                    ),
                                    const SizedBox(width: 5),
                                    Expanded(
                                      child: Text(
                                        roleSubtitle,
                                        maxLines: 1,
                                        overflow: TextOverflow.ellipsis,
                                        style: TextStyle(
                                          fontSize: 10,
                                          color: Colors.blue.shade200
                                              .withValues(alpha: 0.8),
                                        ),
                                      ),
                                    ),
                                  ],
                                ),
                              ],
                            ),
                          ),
                          Icon(
                            Icons.chevron_right,
                            size: 18,
                            color: Colors.blue.shade300,
                          ),
                        ],
                      ),
                    ),
                  ),
                  const SizedBox(height: 10),

                  // Logout Button
                  SizedBox(
                    width: double.infinity,
                    child: OutlinedButton.icon(
                      onPressed: () {
                        Navigator.of(context).pop();
                        onLogout();
                      },
                      style: OutlinedButton.styleFrom(
                        backgroundColor:
                            const Color(0xFF4C0519).withValues(alpha: 0.4),
                        foregroundColor: const Color(0xFFFDA4AF),
                        side: BorderSide(
                            color: const Color(0xFF9F1239)
                                .withValues(alpha: 0.5)),
                        padding: const EdgeInsets.symmetric(vertical: 11),
                        shape: RoundedRectangleBorder(
                          borderRadius: BorderRadius.circular(12),
                        ),
                      ),
                      icon: const Icon(Icons.logout, size: 16),
                      label: const Text(
                        'Keluar (Logout)',
                        style: TextStyle(
                            fontSize: 12, fontWeight: FontWeight.w600),
                      ),
                    ),
                  ),
                  const SizedBox(height: 10),

                  // Telemetry Status Bar
                  Row(
                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                    children: [
                      Row(
                        children: [
                          const Icon(Icons.verified_user_outlined,
                              size: 14, color: BemsColors.amber400),
                          const SizedBox(width: 6),
                          Text(
                            'Server Realtime',
                            style: TextStyle(
                              fontSize: 11,
                              fontWeight: FontWeight.w500,
                              color: Colors.blue.shade200.withValues(alpha: 0.9),
                            ),
                          ),
                        ],
                      ),
                      Container(
                        padding: const EdgeInsets.symmetric(
                            horizontal: 8, vertical: 3),
                        decoration: BoxDecoration(
                          color: BemsColors.amber500.withValues(alpha: 0.15),
                          borderRadius: BorderRadius.circular(6),
                          border: Border.all(
                              color:
                                  BemsColors.amber400.withValues(alpha: 0.3)),
                        ),
                        child: const Row(
                          mainAxisSize: MainAxisSize.min,
                          children: [
                            Icon(Icons.circle,
                                size: 7, color: BemsColors.amber400),
                            SizedBox(width: 5),
                            Text(
                              'TERKONEKSI',
                              style: TextStyle(
                                fontSize: 9.5,
                                fontFamily: 'monospace',
                                fontWeight: FontWeight.w800,
                                color: BemsColors.amber300,
                              ),
                            ),
                          ],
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

class _NavTile extends StatelessWidget {
  final IconData icon;
  final String label;
  final bool isActive;
  final String? badgeText;
  final bool isEmergency;
  final VoidCallback onTap;

  const _NavTile({
    required this.icon,
    required this.label,
    required this.isActive,
    this.badgeText,
    this.isEmergency = false,
    required this.onTap,
  });

  @override
  Widget build(BuildContext context) {
    return Material(
      color: isActive
          ? Colors.white.withValues(alpha: 0.15)
          : Colors.transparent,
      borderRadius: BorderRadius.circular(12),
      child: InkWell(
        onTap: onTap,
        borderRadius: BorderRadius.circular(12),
        child: Container(
          padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 12),
          decoration: BoxDecoration(
            borderRadius: BorderRadius.circular(12),
            border: isActive
                ? Border.all(color: Colors.white.withValues(alpha: 0.25))
                : null,
          ),
          child: Row(
            children: [
              Icon(
                icon,
                size: 20,
                color: isActive
                    ? BemsColors.amber400
                    : Colors.blue.shade200.withValues(alpha: 0.8),
              ),
              const SizedBox(width: 12),
              Expanded(
                child: Text(
                  label,
                  overflow: TextOverflow.ellipsis,
                  style: TextStyle(
                    fontSize: 13.5,
                    fontWeight: isActive ? FontWeight.w700 : FontWeight.w500,
                    color: isActive
                        ? Colors.white
                        : Colors.blue.shade100.withValues(alpha: 0.75),
                  ),
                ),
              ),
              if (badgeText != null && isEmergency)
                Container(
                  padding:
                      const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
                  decoration: BoxDecoration(
                    color: BemsColors.red600,
                    borderRadius: BorderRadius.circular(999),
                    border: Border.all(color: BemsColors.red400),
                  ),
                  child: Text(
                    badgeText!,
                    style: const TextStyle(
                      fontSize: 9.5,
                      fontWeight: FontWeight.w900,
                      color: Colors.white,
                    ),
                  ),
                )
              else if (badgeText != null)
                Container(
                  padding:
                      const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
                  decoration: BoxDecoration(
                    color: isActive
                        ? BemsColors.amber500.withValues(alpha: 0.25)
                        : Colors.white.withValues(alpha: 0.1),
                    borderRadius: BorderRadius.circular(999),
                    border: Border.all(
                      color: isActive
                          ? BemsColors.amber400.withValues(alpha: 0.4)
                          : Colors.white.withValues(alpha: 0.1),
                    ),
                  ),
                  child: Text(
                    badgeText!,
                    style: TextStyle(
                      fontSize: 9,
                      fontFamily: 'monospace',
                      fontWeight: FontWeight.w700,
                      color: isActive
                          ? BemsColors.amber300
                          : Colors.blue.shade200,
                    ),
                  ),
                )
              else if (isActive)
                const Icon(Icons.chevron_right,
                    size: 16, color: BemsColors.amber400),
            ],
          ),
        ),
      ),
    );
  }
}
