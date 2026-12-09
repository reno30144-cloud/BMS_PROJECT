import 'dart:math' as math;
import 'package:latlong2/latlong.dart';

class GeoUtils {
  GeoUtils._();

  static const double hqLat = -5.422580839765763;
  static const double hqLng = 105.25378881116067;
  static const LatLng polrestaHqPosition = LatLng(hqLat, hqLng);

  /// Menghitung jarak geodesik menggunakan rumus Haversine (km)
  static double calculateDistanceKm(LatLng pos1, LatLng pos2) {
    const double r = 6371.0;
    final double dLat = (pos2.latitude - pos1.latitude) * math.pi / 180.0;
    final double dLon = (pos2.longitude - pos1.longitude) * math.pi / 180.0;
    final double a = math.sin(dLat / 2) * math.sin(dLat / 2) +
        math.cos(pos1.latitude * math.pi / 180.0) *
            math.cos(pos2.latitude * math.pi / 180.0) *
            math.sin(dLon / 2) *
            math.sin(dLon / 2);
    final double c = 2 * math.atan2(math.sqrt(a), math.sqrt(1 - a));
    return r * c;
  }

  static ({double roadDistKm, int etaMinutes, String googleMapsUrl}) computeRouteStats(
    double? lat,
    double? lng,
  ) {
    final targetLat = lat ?? -5.429;
    final targetLng = lng ?? 105.261;
    final straightDist = calculateDistanceKm(polrestaHqPosition, LatLng(targetLat, targetLng));
    final roadDistKm = (straightDist * 1.28 * 10).round() / 10.0;
    final etaMinutes = math.max(2, ((roadDistKm / 48.0) * 60.0).round());
    final googleMapsUrl =
        'https://www.google.com/maps/dir/?api=1&origin=$hqLat,$hqLng&destination=$targetLat,$targetLng&travelmode=driving';
    return (
      roadDistKm: roadDistKm,
      etaMinutes: etaMinutes,
      googleMapsUrl: googleMapsUrl,
    );
  }

  static String googleMapsSearchUrl(String query) {
    return 'https://www.google.com/maps/search/?api=1&query=${Uri.encodeComponent(query)}';
  }
}
