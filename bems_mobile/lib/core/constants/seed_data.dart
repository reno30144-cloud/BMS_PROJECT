import '../../models/bems_models.dart';

class SeedData {
  SeedData._();

  static const SeedAccount adminAccount = SeedAccount(
    email: 'admin@polresta.id',
    fullName: 'Admin Command Center SPKT',
    name: 'Admin Command Center SPKT',
    role: UserRole.admin,
    password: 'Polresta123!',
  );

  static const List<SeedAccount> polsekAccounts = [
    SeedAccount(
      email: 'polsek.tkb@polresta.id',
      fullName: 'Piket Polsek Tanjung Karang Barat',
      name: 'Piket Polsek Tanjung Karang Barat',
      role: UserRole.polsek,
      polsekId: 'polsek-tkb',
      polsekName: 'Polsek Tanjung Karang Barat',
    ),
    SeedAccount(
      email: 'polsek.tkt@polresta.id',
      fullName: 'Piket Polsek Tanjung Karang Timur',
      name: 'Piket Polsek Tanjung Karang Timur',
      role: UserRole.polsek,
      polsekId: 'polsek-tkt',
      polsekName: 'Polsek Tanjung Karang Timur',
    ),
    SeedAccount(
      email: 'polsek.kedaton@polresta.id',
      fullName: 'Piket Polsek Kedaton',
      name: 'Piket Polsek Kedaton',
      role: UserRole.polsek,
      polsekId: 'polsek-kdt',
      polsekName: 'Polsek Kedaton',
    ),
    SeedAccount(
      email: 'polsek.tbs@polresta.id',
      fullName: 'Piket Polsek Teluk Betung Selatan',
      name: 'Piket Polsek Teluk Betung Selatan',
      role: UserRole.polsek,
      polsekId: 'polsek-tbs',
      polsekName: 'Polsek Teluk Betung Selatan',
    ),
    SeedAccount(
      email: 'polsek.tbu@polresta.id',
      fullName: 'Piket Polsek Teluk Betung Utara',
      name: 'Piket Polsek Teluk Betung Utara',
      role: UserRole.polsek,
      polsekId: 'polsek-tbu',
      polsekName: 'Polsek Teluk Betung Utara',
    ),
    SeedAccount(
      email: 'polsek.sukarame@polresta.id',
      fullName: 'Piket Polsek Sukarame',
      name: 'Piket Polsek Sukarame',
      role: UserRole.polsek,
      polsekId: 'polsek-skr',
      polsekName: 'Polsek Sukarame',
    ),
    SeedAccount(
      email: 'polsek.kemiling@polresta.id',
      fullName: 'Piket Polsek Kemiling',
      name: 'Piket Polsek Kemiling',
      role: UserRole.polsek,
      polsekId: 'polsek-kml',
      polsekName: 'Polsek Kemiling',
    ),
    SeedAccount(
      email: 'polsek.panjang@polresta.id',
      fullName: 'Piket Polsek Panjang',
      name: 'Piket Polsek Panjang',
      role: UserRole.polsek,
      polsekId: 'polsek-panjang',
      polsekName: 'Polsek Panjang',
    ),
  ];

  static const List<SeedAccount> allSeedAccounts = [
    adminAccount,
    ...polsekAccounts,
  ];

  static List<Device> buildInitialDevices() {
    final now = DateTime.now().toUtc();
    String minsAgo(int mins) =>
        now.subtract(Duration(minutes: mins)).toIso8601String();

    return [
      Device(
        id: '88ca26f7-0a4c-4a82-b47c-a00d12bbc450',
        bankId: '5f239045-4a4a-41df-aa44-0de85f0b95db',
        deviceUid: 'ESPC32-B',
        status: DeviceStatus.standby,
        lastHeartbeatAt: minsAgo(1),
        rssi: -55,
        batteryLevel: 98,
        bank: const Bank(
          id: '5f239045-4a4a-41df-aa44-0de85f0b95db',
          code: 'MANDIRI TKK',
          name: 'BANK MANDIRI',
          branchName: 'KCP Tanjungkarang Kartini',
          address:
              'Jl. Kartini No.79, Tj. Karang, Kec. Tj. Karang Pusat, Kota Bandar Lampung, Lampung 35111',
          emergencyContact: '085783440436',
          branchManager: 'Pimpinan Cabang',
          policeSector: 'Polsek Tanjung Karang Barat',
          latitude: -5.413951,
          longitude: 105.25511,
        ),
      ),
      Device(
        id: '8ce6030f-e4da-42ca-9736-ed0df617f1c3',
        bankId: '7932ffdd-444c-407e-adb0-83565df34f32',
        deviceUid: 'ESP32C3-TK1',
        status: DeviceStatus.standby,
        lastHeartbeatAt: minsAgo(2),
        rssi: -60,
        batteryLevel: 95,
        bank: const Bank(
          id: '7932ffdd-444c-407e-adb0-83565df34f32',
          code: 'BCAKCP-1818',
          name: 'Bank BCA',
          branchName: 'KC Tanjung Karang',
          address:
              'Jl. Raden Intan No.38, Tj. Karang, Engal, Kota Bandar Lampung, Lampung 35111',
          emergencyContact: '0721-255555',
          branchManager: 'Pimpinan Cabang',
          policeSector: 'Polsek Tanjung Karang Timur',
          latitude: -5.413027,
          longitude: 105.258165,
        ),
      ),
      Device(
        id: '2d5ece63-19ff-4185-91d0-f3bf66090393',
        bankId: '77a6e6c9-5df9-4d6c-b0b1-d4c45f38b65b',
        deviceUid: 'ESP32C3-TK2',
        status: DeviceStatus.standby,
        lastHeartbeatAt: minsAgo(3),
        rssi: -62,
        batteryLevel: 92,
        bank: const Bank(
          id: '77a6e6c9-5df9-4d6c-b0b1-d4c45f38b65b',
          code: 'BANKEK-4357',
          name: 'Bank Eka',
          branchName: 'Bandar Lampung',
          address:
              'Jl. Jenderal Ahmad Yani No.20, Gotong Royong, Kec. Tj. Karang Pusat, Kota Bandar Lampung, Lampung 35213',
          emergencyContact: '0721-262626',
          branchManager: 'Pimpinan Cabang',
          policeSector: 'Polsek Tanjung Karang Barat',
          latitude: -5.42169,
          longitude: 105.253298,
        ),
      ),
    ];
  }

  static UserProfile resolveUserProfile({
    String? userId,
    String? email,
    Map<String, dynamic>? userMetadata,
    Map<String, dynamic>? profileRecord,
  }) {
    final resolvedEmail =
        (email ?? profileRecord?['email']?.toString() ?? 'admin@polresta.id')
            .toLowerCase();

    if (profileRecord != null) {
      final role = UserRole.fromString(profileRecord['role']?.toString());
      return UserProfile(
        id: (profileRecord['id'] ?? userId)?.toString(),
        email: (profileRecord['email'] ?? resolvedEmail).toString(),
        name: (profileRecord['full_name'] ?? 'Petugas SPKT').toString(),
        role: role,
        polsekId: profileRecord['polsek_id']?.toString(),
        polsekName: profileRecord['polsek_name']?.toString(),
      );
    }

    final meta = userMetadata ?? const {};
    if (meta['role'] == 'polsek' || meta['role'] == 'admin') {
      final role = UserRole.fromString(meta['role']?.toString());
      return UserProfile(
        id: userId,
        email: resolvedEmail,
        name: (meta['full_name'] ??
                meta['name'] ??
                (role == UserRole.admin
                    ? 'Admin Command Center SPKT'
                    : 'Operator Polsek'))
            .toString(),
        role: role,
        polsekId: meta['polsek_id']?.toString(),
        polsekName: meta['polsek_name']?.toString(),
      );
    }

    if (resolvedEmail.startsWith('polsek.')) {
      final slug = resolvedEmail.split('@').first.replaceFirst('polsek.', '');
      SeedAccount? matched;
      for (final p in polsekAccounts) {
        if ((p.polsekId?.toLowerCase().contains(slug) ?? false) ||
            p.email.toLowerCase().contains(slug) ||
            (p.polsekName?.toLowerCase().contains(slug) ?? false)) {
          matched = p;
          break;
        }
      }
      return UserProfile(
        id: userId,
        email: resolvedEmail,
        name: matched?.fullName ?? 'Operator Polsek (${slug.toUpperCase()})',
        role: UserRole.polsek,
        polsekId: matched?.polsekId,
        polsekName: matched?.polsekName,
      );
    }

    return UserProfile(
      id: userId,
      email: resolvedEmail,
      name: (meta['full_name'] ??
              meta['name'] ??
              'Admin Command Center SPKT')
          .toString(),
      role: UserRole.admin,
    );
  }
}
