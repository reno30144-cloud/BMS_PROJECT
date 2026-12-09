enum DeviceStatus {
  standby,
  triggered,
  offline;

  static DeviceStatus fromString(String? value) {
    switch ((value ?? '').toUpperCase()) {
      case 'TRIGGERED':
        return DeviceStatus.triggered;
      case 'STANDBY':
        return DeviceStatus.standby;
      default:
        return DeviceStatus.offline;
    }
  }

  String toApiString() {
    switch (this) {
      case DeviceStatus.standby:
        return 'STANDBY';
      case DeviceStatus.triggered:
        return 'TRIGGERED';
      case DeviceStatus.offline:
        return 'OFFLINE';
    }
  }
}

enum UserRole {
  admin,
  polsek;

  static UserRole fromString(String? value) {
    return value == 'polsek' ? UserRole.polsek : UserRole.admin;
  }

  String toApiString() => this == UserRole.polsek ? 'polsek' : 'admin';
}

enum DashboardTab {
  monitoring,
  map,
  banks,
  polsek,
  history,
}

enum StatusFilter {
  all,
  standby,
  triggered,
  offline,
}

enum MapLayerType {
  standard,
  satellite,
  terrain,
  dark,
}

class Bank {
  final String id;
  final String code;
  final String name;
  final String branchName;
  final String address;
  final String emergencyContact;
  final String branchManager;
  final String policeSector;
  final double? latitude;
  final double? longitude;

  const Bank({
    required this.id,
    required this.code,
    required this.name,
    required this.branchName,
    required this.address,
    required this.emergencyContact,
    required this.branchManager,
    required this.policeSector,
    this.latitude,
    this.longitude,
  });

  Bank copyWith({
    String? id,
    String? code,
    String? name,
    String? branchName,
    String? address,
    String? emergencyContact,
    String? branchManager,
    String? policeSector,
    double? latitude,
    double? longitude,
  }) {
    return Bank(
      id: id ?? this.id,
      code: code ?? this.code,
      name: name ?? this.name,
      branchName: branchName ?? this.branchName,
      address: address ?? this.address,
      emergencyContact: emergencyContact ?? this.emergencyContact,
      branchManager: branchManager ?? this.branchManager,
      policeSector: policeSector ?? this.policeSector,
      latitude: latitude ?? this.latitude,
      longitude: longitude ?? this.longitude,
    );
  }

  factory Bank.fromJson(Map<String, dynamic> json) {
    return Bank(
      id: (json['id'] ?? '').toString(),
      code: (json['code'] ?? 'BANK').toString(),
      name: (json['name'] ?? 'Bank Mitra').toString(),
      branchName: (json['branchName'] ?? json['branch_name'] ?? 'Kantor Cabang').toString(),
      address: (json['address'] ?? 'Bandar Lampung').toString(),
      emergencyContact: (json['emergencyContact'] ?? json['emergency_contact'] ?? '0721-110').toString(),
      branchManager: (json['branchManager'] ?? 'Pimpinan Cabang').toString(),
      policeSector: (json['policeSector'] ?? 'Polsek Wilayah').toString(),
      latitude: json['latitude'] != null ? double.tryParse(json['latitude'].toString()) : null,
      longitude: json['longitude'] != null ? double.tryParse(json['longitude'].toString()) : null,
    );
  }

  Map<String, dynamic> toJson() {
    return {
      'id': id,
      'code': code,
      'name': name,
      'branchName': branchName,
      'address': address,
      'emergencyContact': emergencyContact,
      'branchManager': branchManager,
      'policeSector': policeSector,
      'latitude': latitude,
      'longitude': longitude,
    };
  }
}

class Device {
  final String id;
  final String bankId;
  final String deviceUid;
  final DeviceStatus status;
  final String lastHeartbeatAt;
  final String? lastTriggeredAt;
  final int? rssi;
  final int? batteryLevel;
  final Bank bank;

  const Device({
    required this.id,
    required this.bankId,
    required this.deviceUid,
    required this.status,
    required this.lastHeartbeatAt,
    this.lastTriggeredAt,
    this.rssi,
    this.batteryLevel,
    required this.bank,
  });

  Device copyWith({
    String? id,
    String? bankId,
    String? deviceUid,
    DeviceStatus? status,
    String? lastHeartbeatAt,
    String? lastTriggeredAt,
    bool clearTriggeredAt = false,
    int? rssi,
    int? batteryLevel,
    Bank? bank,
  }) {
    return Device(
      id: id ?? this.id,
      bankId: bankId ?? this.bankId,
      deviceUid: deviceUid ?? this.deviceUid,
      status: status ?? this.status,
      lastHeartbeatAt: lastHeartbeatAt ?? this.lastHeartbeatAt,
      lastTriggeredAt: clearTriggeredAt ? null : (lastTriggeredAt ?? this.lastTriggeredAt),
      rssi: rssi ?? this.rssi,
      batteryLevel: batteryLevel ?? this.batteryLevel,
      bank: bank ?? this.bank,
    );
  }

  factory Device.fromJson(Map<String, dynamic> json) {
    final bankJson = (json['bank'] ?? json['banks']) as Map<String, dynamic>? ?? <String, dynamic>{};
    return Device(
      id: (json['id'] ?? '').toString(),
      bankId: (json['bankId'] ?? json['bank_id'] ?? '').toString(),
      deviceUid: (json['deviceUid'] ?? json['device_uid'] ?? '').toString(),
      status: DeviceStatus.fromString(json['status']?.toString()),
      lastHeartbeatAt: (json['lastHeartbeatAt'] ??
              json['last_heartbeat_at'] ??
              DateTime.now().toUtc().toIso8601String())
          .toString(),
      lastTriggeredAt: (json['lastTriggeredAt'] ?? json['last_triggered_at'])?.toString(),
      rssi: json['rssi'] != null ? int.tryParse(json['rssi'].toString()) : -60,
      batteryLevel: (json['batteryLevel'] ?? json['battery_level']) != null
          ? int.tryParse((json['batteryLevel'] ?? json['battery_level']).toString())
          : 95,
      bank: Bank.fromJson(bankJson),
    );
  }

  Map<String, dynamic> toJson() {
    return {
      'id': id,
      'bankId': bankId,
      'deviceUid': deviceUid,
      'status': status.toApiString(),
      'lastHeartbeatAt': lastHeartbeatAt,
      'lastTriggeredAt': lastTriggeredAt,
      'rssi': rssi,
      'batteryLevel': batteryLevel,
      'bank': bank.toJson(),
    };
  }
}

class EmergencyLog {
  final String id;
  final String deviceId;
  final String bankName;
  final String branchName;
  final String triggeredAt;
  final String? resolvedAt;
  final String? operatorName;
  final String? resolutionNotes;

  const EmergencyLog({
    required this.id,
    required this.deviceId,
    required this.bankName,
    required this.branchName,
    required this.triggeredAt,
    this.resolvedAt,
    this.operatorName,
    this.resolutionNotes,
  });

  EmergencyLog copyWith({
    String? id,
    String? deviceId,
    String? bankName,
    String? branchName,
    String? triggeredAt,
    String? resolvedAt,
    String? operatorName,
    String? resolutionNotes,
  }) {
    return EmergencyLog(
      id: id ?? this.id,
      deviceId: deviceId ?? this.deviceId,
      bankName: bankName ?? this.bankName,
      branchName: branchName ?? this.branchName,
      triggeredAt: triggeredAt ?? this.triggeredAt,
      resolvedAt: resolvedAt ?? this.resolvedAt,
      operatorName: operatorName ?? this.operatorName,
      resolutionNotes: resolutionNotes ?? this.resolutionNotes,
    );
  }

  factory EmergencyLog.fromJson(Map<String, dynamic> json) {
    final dev = json['devices'] as Map<String, dynamic>?;
    final bank = dev?['banks'] as Map<String, dynamic>?;
    return EmergencyLog(
      id: (json['id'] ?? '').toString(),
      deviceId: (json['deviceId'] ?? json['device_id'] ?? '').toString(),
      bankName: (json['bankName'] ?? bank?['name'] ?? 'Bank Mitra').toString(),
      branchName: (json['branchName'] ?? bank?['branch_name'] ?? 'Cabang').toString(),
      triggeredAt: (json['triggeredAt'] ?? json['triggered_at'] ?? DateTime.now().toIso8601String()).toString(),
      resolvedAt: (json['resolvedAt'] ?? json['resolved_at'])?.toString(),
      operatorName: (json['operatorName'] ?? json['operator_name'])?.toString(),
      resolutionNotes: (json['resolutionNotes'] ?? json['resolution_notes'])?.toString(),
    );
  }
}

class PoliceStation {
  final String id;
  final String name;
  final String address;
  final double latitude;
  final double longitude;
  final String? code;
  final bool isServerNode;
  final String? createdAt;

  const PoliceStation({
    required this.id,
    required this.name,
    required this.address,
    required this.latitude,
    required this.longitude,
    this.code,
    this.isServerNode = true,
    this.createdAt,
  });

  PoliceStation copyWith({
    String? id,
    String? name,
    String? address,
    double? latitude,
    double? longitude,
    String? code,
    bool? isServerNode,
    String? createdAt,
  }) {
    return PoliceStation(
      id: id ?? this.id,
      name: name ?? this.name,
      address: address ?? this.address,
      latitude: latitude ?? this.latitude,
      longitude: longitude ?? this.longitude,
      code: code ?? this.code,
      isServerNode: isServerNode ?? this.isServerNode,
      createdAt: createdAt ?? this.createdAt,
    );
  }

  factory PoliceStation.fromJson(Map<String, dynamic> json) {
    return PoliceStation(
      id: (json['id'] ?? '').toString(),
      name: (json['name'] ?? '').toString(),
      address: (json['address'] ?? '').toString(),
      latitude: double.tryParse((json['latitude'] ?? -5.4012).toString()) ?? -5.4012,
      longitude: double.tryParse((json['longitude'] ?? 105.2425).toString()) ?? 105.2425,
      code: json['code']?.toString(),
      isServerNode: json['isServerNode'] ?? true,
      createdAt: (json['createdAt'] ?? json['created_at'])?.toString(),
    );
  }
}

class UserProfile {
  final String? id;
  final String email;
  final String name;
  final UserRole role;
  final String? polsekId;
  final String? polsekName;

  const UserProfile({
    this.id,
    required this.email,
    required this.name,
    required this.role,
    this.polsekId,
    this.polsekName,
  });

  bool get canDelete => role == UserRole.admin;

  UserProfile copyWith({
    String? id,
    String? email,
    String? name,
    UserRole? role,
    String? polsekId,
    String? polsekName,
  }) {
    return UserProfile(
      id: id ?? this.id,
      email: email ?? this.email,
      name: name ?? this.name,
      role: role ?? this.role,
      polsekId: polsekId ?? this.polsekId,
      polsekName: polsekName ?? this.polsekName,
    );
  }
}

class SeedAccount {
  final String email;
  final String fullName;
  final String name;
  final UserRole role;
  final String password;
  final String? polsekId;
  final String? polsekName;

  const SeedAccount({
    required this.email,
    required this.fullName,
    required this.name,
    required this.role,
    this.password = 'Polresta123!',
    this.polsekId,
    this.polsekName,
  });
}
