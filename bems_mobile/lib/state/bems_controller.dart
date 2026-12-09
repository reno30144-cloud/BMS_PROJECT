import 'dart:async';
import 'package:flutter/foundation.dart';
import 'package:supabase_flutter/supabase_flutter.dart';

import '../core/constants/seed_data.dart';
import '../models/bems_models.dart';
import '../services/alarm_audio_service.dart';
import '../services/bems_api_service.dart';

class BemsController extends ChangeNotifier {
  BemsController() {
    _devices = SeedData.buildInitialDevices();
  }

  final BemsApiService _api = BemsApiService.instance;
  final AlarmAudioService _audio = AlarmAudioService.instance;

  DashboardTab _activeTab = DashboardTab.monitoring;
  List<Device> _devices = <Device>[];
  List<EmergencyLog> _logs = <EmergencyLog>[];
  List<PoliceStation> _policeStations = <PoliceStation>[];
  StatusFilter _selectedFilter = StatusFilter.all;
  String _searchQuery = '';

  UserProfile _operatorUser = const UserProfile(
    email: 'admin@polresta.id',
    name: 'Admin Command Center SPKT',
    role: UserRole.admin,
  );

  // Emergency & Modal State
  List<String> _activeEmergencyUids = <String>[];
  final Map<String, int> _recentlyResetUids = <String, int>{};
  final Set<String> _resolvedTriggerTimes = <String>{};
  final Map<String, int> _lastTriggeredTimestamps = <String, int>{};
  String? _lastAlertedTriggerTime;
  String? _dismissedIncidentTime;

  Device? _emergencyAlertTargetDevice;
  bool _isEmergencyAlertOpen = false;
  Device? _resetTargetDevice;

  Timer? _pollTimer;
  Timer? _watchdogTimer;
  RealtimeChannel? _realtimeChannel;
  bool _isDisposed = false;

  DashboardTab get activeTab => _activeTab;
  List<Device> get devices => _devices;
  List<EmergencyLog> get logs => _logs;
  List<PoliceStation> get policeStations => _policeStations;
  StatusFilter get selectedFilter => _selectedFilter;
  String get searchQuery => _searchQuery;
  UserProfile get operatorUser => _operatorUser;
  List<String> get activeEmergencyUids => _activeEmergencyUids;
  Device? get emergencyAlertTargetDevice => _emergencyAlertTargetDevice;
  bool get isEmergencyAlertOpen => _isEmergencyAlertOpen;
  Device? get resetTargetDevice => _resetTargetDevice;

  bool get hasTriggered =>
      _activeEmergencyUids.isNotEmpty ||
      _devices.any((d) => d.status == DeviceStatus.triggered);

  int get triggeredCount =>
      _devices.where((d) => d.status == DeviceStatus.triggered).length;

  List<Device> get filteredDevices {
    final q = _searchQuery.trim().toLowerCase();
    final result = _devices.where((d) {
      if (_selectedFilter != StatusFilter.all) {
        if (_selectedFilter == StatusFilter.standby &&
            d.status != DeviceStatus.standby) {
          return false;
        }
        if (_selectedFilter == StatusFilter.triggered &&
            d.status != DeviceStatus.triggered) {
          return false;
        }
        if (_selectedFilter == StatusFilter.offline &&
            d.status != DeviceStatus.offline) {
          return false;
        }
      }
      if (q.isNotEmpty) {
        return d.bank.name.toLowerCase().contains(q) ||
            d.bank.branchName.toLowerCase().contains(q) ||
            d.bank.address.toLowerCase().contains(q) ||
            d.deviceUid.toLowerCase().contains(q);
      }
      return true;
    }).toList();

    result.sort((a, b) {
      if (a.status == DeviceStatus.triggered &&
          b.status != DeviceStatus.triggered) {
        return -1;
      }
      if (b.status == DeviceStatus.triggered &&
          a.status != DeviceStatus.triggered) {
        return 1;
      }
      if (a.status == DeviceStatus.offline &&
          b.status != DeviceStatus.offline) {
        return -1;
      }
      if (b.status == DeviceStatus.offline &&
          a.status != DeviceStatus.offline) {
        return 1;
      }
      return a.bank.name.compareTo(b.bank.name);
    });

    return result;
  }

  Future<void> initialize() async {
    _operatorUser = await _api.loadOperatorProfile();
    final cached = await _api.loadCachedDevices();
    if (cached.isNotEmpty) {
      _devices = cached;
    }
    notifyListeners();

    await fetchStatus();

    _realtimeChannel = _api.subscribeRealtime(() {
      fetchStatus();
    });

    _pollTimer = Timer.periodic(const Duration(milliseconds: 1500), (_) {
      fetchStatus();
    });

    _watchdogTimer = Timer.periodic(const Duration(seconds: 1), (_) {
      if (hasTriggered && !_audio.isPlaying && !_audio.isMuted) {
        _audio.start();
      } else if (!hasTriggered && _audio.isPlaying) {
        _audio.stop();
      }
    });
  }

  void setActiveTab(DashboardTab tab) {
    _activeTab = tab;
    notifyListeners();
  }

  void setSelectedFilter(StatusFilter filter) {
    _selectedFilter = filter;
    notifyListeners();
  }

  void setSearchQuery(String query) {
    _searchQuery = query;
    notifyListeners();
  }

  void updateOperatorName(String newName) {
    _operatorUser = _operatorUser.copyWith(name: newName.trim());
    _api.saveOperatorName(newName.trim());
    notifyListeners();
  }

  void openEmergencyAlertModal(Device device) {
    _emergencyAlertTargetDevice = device;
    _isEmergencyAlertOpen = true;
    notifyListeners();
  }

  void closeEmergencyAlertModal() {
    _isEmergencyAlertOpen = false;
    final target = _emergencyAlertTargetDevice;
    if (target != null) {
      _dismissedIncidentTime =
          target.lastTriggeredAt ?? '${target.deviceUid}-active';
    }
    notifyListeners();
  }

  void setResetTargetDevice(Device? device) {
    _resetTargetDevice = device;
    notifyListeners();
  }

  Future<void> fetchStatus() async {
    if (_isDisposed) return;
    try {
      final res = await _api.fetchDevicesAndLogs();
      final nowMs = DateTime.now().millisecondsSinceEpoch;

      final incomingDevices = res.devices.map((d) {
        final until = _recentlyResetUids[d.deviceUid.toLowerCase()] ?? 0;
        if (until > nowMs && d.status == DeviceStatus.triggered) {
          return d.copyWith(status: DeviceStatus.standby);
        }
        return d;
      }).toList();

      final serverTriggered = incomingDevices
          .where((d) => d.status == DeviceStatus.triggered)
          .map((d) => d.deviceUid)
          .toList();

      _activeEmergencyUids = serverTriggered;
      _devices = incomingDevices;
      _logs = res.logs;

      if (serverTriggered.isEmpty) {
        await _audio.stop();
        _isEmergencyAlertOpen = false;
        _emergencyAlertTargetDevice = null;
        _resetTargetDevice = null;
      } else {
        await _audio.start();
        _evaluateAutoOpenEmergencyPopup();
      }

      final polseks = await _api.fetchPoliceStations();
      _policeStations = polseks;

      if (!_isDisposed) {
        notifyListeners();
      }
    } catch (_) {}
  }

  void _evaluateAutoOpenEmergencyPopup() {
    final nowMs = DateTime.now().millisecondsSinceEpoch;
    Device? triggeredDev;
    for (final d in _devices) {
      final until = _recentlyResetUids[d.deviceUid.toLowerCase()] ?? 0;
      if (d.status == DeviceStatus.triggered && until <= nowMs) {
        triggeredDev = d;
        break;
      }
    }

    if (triggeredDev != null) {
      final triggerTime =
          triggeredDev.lastTriggeredAt ?? '${triggeredDev.deviceUid}-active';
      final isResolved = _resolvedTriggerTimes.contains(triggerTime);
      if (!isResolved &&
          triggerTime != _lastAlertedTriggerTime &&
          triggerTime != _dismissedIncidentTime) {
        _emergencyAlertTargetDevice = triggeredDev;
        _isEmergencyAlertOpen = true;
        _lastAlertedTriggerTime = triggerTime;
      }
    }
  }

  Future<int> handleTriggerEmergency(String deviceUid) async {
    final stopwatch = Stopwatch()..start();
    final cleanUid = deviceUid.trim().toLowerCase();

    _recentlyResetUids.remove(cleanUid);

    final nowMs = DateTime.now().millisecondsSinceEpoch;
    final lastTime = _lastTriggeredTimestamps[cleanUid] ?? 0;
    if (nowMs - lastTime < 2500) {
      return 0;
    }
    _lastTriggeredTimestamps[cleanUid] = nowMs;

    final fallbackList = SeedData.buildInitialDevices();
    Device target = _devices.firstWhere(
      (d) => d.deviceUid.toLowerCase() == cleanUid,
      orElse: () => fallbackList.firstWhere(
        (d) => d.deviceUid.toLowerCase() == cleanUid,
        orElse: () => _devices.isNotEmpty ? _devices.first : fallbackList.first,
      ),
    );

    if (!_activeEmergencyUids
        .any((u) => u.toLowerCase() == target.deviceUid.toLowerCase())) {
      _activeEmergencyUids = [..._activeEmergencyUids, target.deviceUid];
    }

    await _audio.start();

    final triggerIso = DateTime.now().toUtc().toIso8601String();
    _devices = _devices
        .map((d) => d.deviceUid.toLowerCase() == target.deviceUid.toLowerCase()
            ? d.copyWith(
                status: DeviceStatus.triggered,
                lastTriggeredAt: triggerIso,
              )
            : d)
        .toList();

    target = target.copyWith(
      status: DeviceStatus.triggered,
      lastTriggeredAt: triggerIso,
    );
    _emergencyAlertTargetDevice = target;
    _isEmergencyAlertOpen = true;
    notifyListeners();

    await _api.triggerEmergency(target.deviceUid);
    stopwatch.stop();
    await fetchStatus();
    return stopwatch.elapsedMilliseconds;
  }

  Future<void> handleHeartbeat(String deviceUid) async {
    await _api.recordHeartbeat(deviceUid);
    await fetchStatus();
  }

  Future<void> handleConfirmReset(
    String deviceUid,
    String operatorName,
    String notes,
  ) async {
    final cleanUid = deviceUid.trim().toLowerCase();
    final nowMs = DateTime.now().millisecondsSinceEpoch;

    // 5-second optimistic reset lock
    _recentlyResetUids[cleanUid] = nowMs + 5000;

    Device? currentDev;
    for (final d in _devices) {
      if (d.deviceUid.toLowerCase() == cleanUid) {
        currentDev = d;
        break;
      }
    }
    final currentTriggerTime =
        currentDev?.lastTriggeredAt ?? '$cleanUid-active';
    _resolvedTriggerTimes.add(currentTriggerTime);
    _dismissedIncidentTime = currentTriggerTime;
    _lastAlertedTriggerTime = currentTriggerTime;

    _activeEmergencyUids = _activeEmergencyUids
        .where((u) => u.toLowerCase() != cleanUid)
        .toList();

    final remainingInDevices = _devices.any((d) =>
        d.status == DeviceStatus.triggered &&
        d.deviceUid.toLowerCase() != cleanUid);

    if (_activeEmergencyUids.isEmpty && !remainingInDevices) {
      await _audio.stop();
      _isEmergencyAlertOpen = false;
      _emergencyAlertTargetDevice = null;
    }
    _resetTargetDevice = null;

    _devices = _devices
        .map((d) => d.deviceUid.toLowerCase() == cleanUid
            ? d.copyWith(status: DeviceStatus.standby)
            : d)
        .toList();
    notifyListeners();

    await _api.resetEmergency(deviceUid, operatorName, notes);
    await fetchStatus();
  }

  Future<({bool success, String message})> handleClearLogs() async {
    final result = await _api.clearLogs(_operatorUser.role);
    if (result.success) {
      _logs = <EmergencyLog>[];
      notifyListeners();
    }
    return result;
  }

  @override
  void dispose() {
    _isDisposed = true;
    _pollTimer?.cancel();
    _watchdogTimer?.cancel();
    _api.unsubscribeRealtime(_realtimeChannel);
    super.dispose();
  }
}
