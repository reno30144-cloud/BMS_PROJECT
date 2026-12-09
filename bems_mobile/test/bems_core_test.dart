import 'package:flutter_test/flutter_test.dart';
import 'package:latlong2/latlong.dart';

import 'package:bems_mobile/core/constants/seed_data.dart';
import 'package:bems_mobile/core/utils/geo_utils.dart';
import 'package:bems_mobile/models/bems_models.dart';

void main() {
  group('GeoUtils', () {
    test('calculates distance and route stats from Mako Polresta', () {
      const bankPos = LatLng(-5.413951, 105.25511);
      final straight = GeoUtils.calculateDistanceKm(
        GeoUtils.polrestaHqPosition,
        bankPos,
      );
      expect(straight, greaterThan(0.5));
      expect(straight, lessThan(2.5));

      final stats = GeoUtils.computeRouteStats(
        bankPos.latitude,
        bankPos.longitude,
      );
      expect(stats.roadDistKm, greaterThan(0));
      expect(stats.etaMinutes, greaterThanOrEqualTo(2));
      expect(stats.googleMapsUrl, contains('https://www.google.com/maps/dir/'));
    });
  });

  group('RBAC & SeedData', () {
    test('resolves admin and polsek roles accurately', () {
      final admin = SeedData.resolveUserProfile(
        email: 'admin@polresta.id',
      );
      expect(admin.role, UserRole.admin);
      expect(admin.canDelete, isTrue);

      final polsek = SeedData.resolveUserProfile(
        email: 'polsek.tkb@polresta.id',
      );
      expect(polsek.role, UserRole.polsek);
      expect(polsek.canDelete, isFalse);
      expect(polsek.polsekName, 'Polsek Tanjung Karang Barat');
    });

    test('parses Device from Supabase JSON format', () {
      final dev = Device.fromJson({
        'id': 'dev-1',
        'bank_id': 'bank-1',
        'device_uid': 'ESPC32-B',
        'status': 'TRIGGERED',
        'last_heartbeat_at': '2026-12-07T00:00:00Z',
        'rssi': -55,
        'battery_level': 98,
        'banks': {
          'id': 'bank-1',
          'code': 'MANDIRI TKK',
          'name': 'BANK MANDIRI',
          'branch_name': 'KCP Tanjungkarang Kartini',
          'address': 'Jl. Kartini No.79',
          'emergency_contact': '085783440436',
          'latitude': -5.413951,
          'longitude': 105.25511,
        },
      });
      expect(dev.status, DeviceStatus.triggered);
      expect(dev.bank.name, 'BANK MANDIRI');
      expect(dev.bank.latitude, closeTo(-5.413951, 0.0001));
    });
  });
}
