import 'package:flutter/material.dart';

import '../core/theme/bems_theme.dart';
import '../models/bems_models.dart';
import '../services/alarm_audio_service.dart';
import '../services/bems_api_service.dart';
import '../state/bems_controller.dart';
import '../widgets/bems_header.dart';
import '../widgets/bems_sidebar_drawer.dart';
import '../widgets/modals/add_bank_modal.dart';
import '../widgets/modals/delete_confirm_modals.dart';
import '../widgets/modals/edit_bank_modal.dart';
import '../widgets/modals/edit_polsek_modal.dart';
import '../widgets/modals/emergency_alert_modal.dart';
import '../widgets/modals/iot_simulator_modal.dart';
import '../widgets/modals/profile_modal.dart';
import '../widgets/modals/reset_modal.dart';
import '../widgets/tabs/directory_tab.dart';
import '../widgets/tabs/history_tab.dart';
import '../widgets/tabs/map_tab.dart';
import '../widgets/tabs/monitoring_tab.dart';
import '../widgets/tabs/polsek_tab.dart';
import 'login_screen.dart';

class DashboardScreen extends StatefulWidget {
  const DashboardScreen({super.key});

  @override
  State<DashboardScreen> createState() => _DashboardScreenState();
}

class _DashboardScreenState extends State<DashboardScreen>
    with SingleTickerProviderStateMixin {
  final GlobalKey<ScaffoldState> _scaffoldKey = GlobalKey<ScaffoldState>();
  late final BemsController _controller;
  late final AnimationController _strobeCtrl;

  bool _isEmergencyDialogVisible = false;
  BuildContext? _emergencyDialogCtx;
  bool _showLogoutOverlay = false;

  @override
  void initState() {
    super.initState();
    _strobeCtrl = AnimationController(
      vsync: this,
      duration: const Duration(milliseconds: 1200),
    )..repeat(reverse: true);

    _controller = BemsController()
      ..addListener(_onControllerChanged)
      ..initialize();
  }

  void _onControllerChanged() {
    if (!mounted) return;
    setState(() {});

    // Sync EmergencyAlertModal auto-open / auto-close
    if (_controller.isEmergencyAlertOpen &&
        _controller.emergencyAlertTargetDevice != null &&
        !_isEmergencyDialogVisible) {
      _isEmergencyDialogVisible = true;
      WidgetsBinding.instance.addPostFrameCallback((_) {
        if (!mounted) return;
        _showEmergencyAlertDialog(_controller.emergencyAlertTargetDevice!);
      });
    } else if (!_controller.isEmergencyAlertOpen && _isEmergencyDialogVisible) {
      _isEmergencyDialogVisible = false;
      final dlgCtx = _emergencyDialogCtx;
      _emergencyDialogCtx = null;
      if (dlgCtx != null && dlgCtx.mounted) {
        Navigator.of(dlgCtx).pop();
      }
    }
  }

  Future<void> _showEmergencyAlertDialog(Device device) async {
    await showDialog<void>(
      context: context,
      barrierDismissible: true,
      builder: (ctx) {
        _emergencyDialogCtx = ctx;
        return EmergencyAlertModal(
          device: device,
          onClose: () {
            _isEmergencyDialogVisible = false;
            _emergencyDialogCtx = null;
            _controller.closeEmergencyAlertModal();
            Navigator.of(ctx).pop();
          },
          onOpenReset: (d) {
            _isEmergencyDialogVisible = false;
            _emergencyDialogCtx = null;
            _controller.closeEmergencyAlertModal();
            _openResetModal(d);
          },
          onViewMap: () {
            _isEmergencyDialogVisible = false;
            _emergencyDialogCtx = null;
            _controller.closeEmergencyAlertModal();
            _controller.setActiveTab(DashboardTab.map);
          },
        );
      },
    );
    _isEmergencyDialogVisible = false;
    _emergencyDialogCtx = null;
  }

  Future<void> _openResetModal(Device device) async {
    await showDialog<void>(
      context: context,
      builder: (ctx) => ResetModal(
        device: device,
        defaultOperatorName: _controller.operatorUser.name,
        onConfirm: (uid, opName, notes) async {
          await _controller.handleConfirmReset(uid, opName, notes);
        },
      ),
    );
  }

  Future<void> _openSimulatorModal() async {
    await showDialog<void>(
      context: context,
      builder: (ctx) => IoTSimulatorModal(
        devices: _controller.devices,
        onTrigger: _controller.handleTriggerEmergency,
        onHeartbeat: _controller.handleHeartbeat,
      ),
    );
  }

  Future<void> _openAddBankModal({bool polsekMode = false}) async {
    await showDialog<void>(
      context: context,
      builder: (ctx) => AddBankModal(
        initialPolsekMode: polsekMode,
        onSuccess: _controller.fetchStatus,
      ),
    );
  }

  Future<void> _openEditBankModal(Device device) async {
    await showDialog<void>(
      context: context,
      builder: (ctx) => EditBankModal(
        device: device,
        onSuccess: _controller.fetchStatus,
      ),
    );
  }

  Future<void> _openDeleteBankModal(Device device) async {
    if (!_controller.operatorUser.canDelete) return;
    await showDialog<void>(
      context: context,
      builder: (ctx) => DeleteBankConfirmModal(
        device: device,
        userRole: _controller.operatorUser.role,
        onSuccess: _controller.fetchStatus,
      ),
    );
  }

  Future<void> _openEditPolsekModal(PoliceStation polsek) async {
    await showDialog<void>(
      context: context,
      builder: (ctx) => EditPolsekModal(
        polsek: polsek,
        onSuccess: _controller.fetchStatus,
      ),
    );
  }

  Future<void> _openDeletePolsekModal(PoliceStation polsek) async {
    if (!_controller.operatorUser.canDelete) return;
    await showDialog<void>(
      context: context,
      builder: (ctx) => DeletePolsekConfirmModal(
        polsek: polsek,
        userRole: _controller.operatorUser.role,
        onSuccess: _controller.fetchStatus,
      ),
    );
  }

  Future<void> _openProfileModal() async {
    await showDialog<void>(
      context: context,
      builder: (ctx) => ProfileModal(
        operatorUser: _controller.operatorUser,
        onUpdateName: _controller.updateOperatorName,
        onLogout: _handleLogout,
      ),
    );
  }

  Future<void> _handleLogout() async {
    setState(() => _showLogoutOverlay = true);
    await AlarmAudioService.instance.stop();
    await BemsApiService.instance.logout();
    await Future.delayed(const Duration(milliseconds: 600));
    if (!mounted) return;
    Navigator.of(context).pushReplacement(
      PageRouteBuilder(
        transitionDuration: const Duration(milliseconds: 300),
        pageBuilder: (_, __, ___) => const LoginScreen(),
        transitionsBuilder: (_, anim, __, child) =>
            FadeTransition(opacity: anim, child: child),
      ),
    );
  }

  @override
  void dispose() {
    _controller.removeListener(_onControllerChanged);
    _controller.dispose();
    _strobeCtrl.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final activeTab = _controller.activeTab;
    final hasTriggered = _controller.hasTriggered;
    final triggeredCount = _controller.triggeredCount;
    final canDelete = _controller.operatorUser.canDelete;

    return Stack(
      children: [
        Scaffold(
          key: _scaffoldKey,
          backgroundColor: BemsColors.background,
          appBar: BemsHeader(
            onToggleMenu: () => _scaffoldKey.currentState?.openDrawer(),
            onOpenSimulator: _openSimulatorModal,
            hasActiveAlarm: hasTriggered,
          ),
          drawer: BemsSidebarDrawer(
            activeTab: activeTab,
            onSelectTab: _controller.setActiveTab,
            onOpenSimulator: _openSimulatorModal,
            onOpenProfile: _openProfileModal,
            onLogout: _handleLogout,
            triggeredCount: triggeredCount,
            polsekCount: _controller.policeStations.length,
            operatorUser: _controller.operatorUser,
          ),
          body: Stack(
            children: [
              // Active Content Tab
              IndexedStack(
                index: activeTab.index,
                children: [
                  MonitoringTab(
                    allDevices: _controller.devices,
                    filteredDevices: _controller.filteredDevices,
                    selectedFilter: _controller.selectedFilter,
                    searchQuery: _controller.searchQuery,
                    onSelectFilter: _controller.setSelectedFilter,
                    onSearchChanged: _controller.setSearchQuery,
                    onOpenAddBank: () => _openAddBankModal(polsekMode: false),
                    onReset: _openResetModal,
                    onSimulateTrigger: _controller.handleTriggerEmergency,
                    onOpenSop: _showEmergencyAlertDialog,
                    onEditBank: _openEditBankModal,
                    onDeleteBank: canDelete ? _openDeleteBankModal : null,
                    canDelete: canDelete,
                  ),
                  MapTab(
                    devices: _controller.filteredDevices,
                    policeStations: _controller.policeStations,
                    selectedFilter: _controller.selectedFilter,
                    onSelectFilter: _controller.setSelectedFilter,
                  ),
                  DirectoryTab(
                    devices: _controller.devices,
                    onEditBank: _openEditBankModal,
                  ),
                  PolsekTab(
                    policeStations: _controller.policeStations,
                    onOpenAddPolsek: () => _openAddBankModal(polsekMode: true),
                    onEditPolsek: _openEditPolsekModal,
                    onDeletePolsek: _openDeletePolsekModal,
                    canDelete: canDelete,
                  ),
                  HistoryTab(
                    logs: _controller.logs,
                    onClearLogs:
                        canDelete ? _controller.handleClearLogs : null,
                    canDelete: canDelete,
                  ),
                ],
              ),

              // Sticky Mobile Bottom Navigation Bar (Navy & Warm Amber Executive)
              Positioned(
                left: 0,
                right: 0,
                bottom: 0,
                child: Container(
                  padding: EdgeInsets.only(
                    left: 8,
                    right: 8,
                    top: 6,
                    bottom: 6 + MediaQuery.of(context).padding.bottom,
                  ),
                  decoration: BoxDecoration(
                    color: BemsColors.police900.withValues(alpha: 0.96),
                    border: const Border(
                      top: BorderSide(color: BemsColors.sidebarBorder),
                    ),
                    boxShadow: [
                      BoxShadow(
                        color: Colors.black.withValues(alpha: 0.45),
                        blurRadius: 20,
                        offset: const Offset(0, -4),
                      ),
                    ],
                  ),
                  child: Row(
                    mainAxisAlignment: MainAxisAlignment.spaceAround,
                    children: [
                      _BottomNavItem(
                        icon: Icons.podcasts,
                        label: 'Pantau',
                        isActive: activeTab == DashboardTab.monitoring,
                        showRedDot: triggeredCount > 0,
                        onTap: () =>
                            _controller.setActiveTab(DashboardTab.monitoring),
                      ),
                      _BottomNavItem(
                        icon: Icons.map_outlined,
                        label: 'Peta',
                        isActive: activeTab == DashboardTab.map,
                        onTap: () => _controller.setActiveTab(DashboardTab.map),
                      ),
                      _BottomNavItem(
                        icon: Icons.account_balance_outlined,
                        label: 'Bank',
                        isActive: activeTab == DashboardTab.banks,
                        onTap: () =>
                            _controller.setActiveTab(DashboardTab.banks),
                      ),
                      _BottomNavItem(
                        icon: Icons.verified_user_outlined,
                        label: 'Polsek',
                        isActive: activeTab == DashboardTab.polsek,
                        onTap: () =>
                            _controller.setActiveTab(DashboardTab.polsek),
                      ),
                      _BottomNavItem(
                        icon: Icons.history,
                        label: 'Riwayat',
                        isActive: activeTab == DashboardTab.history,
                        onTap: () =>
                            _controller.setActiveTab(DashboardTab.history),
                      ),
                    ],
                  ),
                ),
              ),
            ],
          ),
        ),

        // Fullscreen Red Strobe Flashing Perimeter Border
        if (hasTriggered)
          Positioned.fill(
            child: IgnorePointer(
              child: AnimatedBuilder(
                animation: _strobeCtrl,
                builder: (_, __) {
                  final t = _strobeCtrl.value;
                  return Container(
                    decoration: BoxDecoration(
                      border: Border.all(
                        color: BemsColors.red600
                            .withValues(alpha: 0.35 + 0.6 * t),
                        width: 8,
                      ),
                      boxShadow: [
                        BoxShadow(
                          color: BemsColors.red600
                              .withValues(alpha: 0.12 + 0.25 * t),
                          blurRadius: 28,
                          spreadRadius: -10,
                        ),
                      ],
                    ),
                  );
                },
              ),
            ),
          ),

        // Modern Logout Exit Overlay
        if (_showLogoutOverlay)
          Positioned.fill(
            child: Material(
              color: BemsColors.bootBg.withValues(alpha: 0.96),
              child: Center(
                child: Padding(
                  padding: const EdgeInsets.all(24),
                  child: Column(
                    mainAxisSize: MainAxisSize.min,
                    children: [
                      Container(
                        width: 68,
                        height: 68,
                        decoration: BoxDecoration(
                          color: BemsColors.amber500.withValues(alpha: 0.12),
                          borderRadius: BorderRadius.circular(18),
                          border: Border.all(
                              color: BemsColors.amber400
                                  .withValues(alpha: 0.45)),
                        ),
                        child: const Icon(Icons.lock_outline,
                            size: 32, color: BemsColors.amber400),
                      ),
                      const SizedBox(height: 16),
                      Container(
                        padding: const EdgeInsets.symmetric(
                            horizontal: 12, vertical: 4),
                        decoration: BoxDecoration(
                          color: Colors.white.withValues(alpha: 0.1),
                          borderRadius: BorderRadius.circular(999),
                        ),
                        child: const Text(
                          'MENGAKHIRI SESI KOMANDO',
                          style: TextStyle(
                            fontSize: 10.5,
                            fontFamily: 'monospace',
                            fontWeight: FontWeight.w800,
                            color: BemsColors.amber300,
                          ),
                        ),
                      ),
                      const SizedBox(height: 10),
                      const Text(
                        'Mengunci Akses BEMS Polresta',
                        style: TextStyle(
                          fontSize: 18,
                          fontWeight: FontWeight.w800,
                          color: Colors.white,
                        ),
                      ),
                      const SizedBox(height: 8),
                      Row(
                        mainAxisSize: MainAxisSize.min,
                        children: [
                          const SizedBox(
                            width: 14,
                            height: 14,
                            child: CircularProgressIndicator(
                                strokeWidth: 2, color: BemsColors.amber400),
                          ),
                          const SizedBox(width: 8),
                          Text(
                            'Menghapus sesi & mengalihkan ke login...',
                            style: TextStyle(
                              fontSize: 11.5,
                              fontFamily: 'monospace',
                              color: Colors.blue.shade200
                                  .withValues(alpha: 0.75),
                            ),
                          ),
                        ],
                      ),
                    ],
                  ),
                ),
              ),
            ),
          ),
      ],
    );
  }
}

class _BottomNavItem extends StatelessWidget {
  final IconData icon;
  final String label;
  final bool isActive;
  final bool showRedDot;
  final VoidCallback onTap;

  const _BottomNavItem({
    required this.icon,
    required this.label,
    required this.isActive,
    this.showRedDot = false,
    required this.onTap,
  });

  @override
  Widget build(BuildContext context) {
    return Expanded(
      child: InkWell(
        onTap: onTap,
        borderRadius: BorderRadius.circular(12),
        child: Container(
          padding: const EdgeInsets.symmetric(vertical: 7, horizontal: 4),
          decoration: BoxDecoration(
            color: isActive
                ? Colors.white.withValues(alpha: 0.15)
                : Colors.transparent,
            borderRadius: BorderRadius.circular(12),
            border: isActive
                ? Border.all(color: Colors.white.withValues(alpha: 0.25))
                : null,
          ),
          child: Stack(
            alignment: Alignment.center,
            children: [
              Column(
                mainAxisSize: MainAxisSize.min,
                children: [
                  Icon(
                    icon,
                    size: 20,
                    color: isActive
                        ? BemsColors.amber400
                        : Colors.blue.shade100.withValues(alpha: 0.7),
                  ),
                  const SizedBox(height: 2),
                  Text(
                    label,
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                    style: TextStyle(
                      fontSize: 10.5,
                      fontWeight: isActive ? FontWeight.w800 : FontWeight.w500,
                      color: isActive
                          ? Colors.white
                          : Colors.blue.shade100.withValues(alpha: 0.7),
                    ),
                  ),
                ],
              ),
              if (showRedDot)
                Positioned(
                  top: 0,
                  right: 12,
                  child: Container(
                    width: 9,
                    height: 9,
                    decoration: BoxDecoration(
                      color: BemsColors.red600,
                      shape: BoxShape.circle,
                      border:
                          Border.all(color: BemsColors.police900, width: 1.5),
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
