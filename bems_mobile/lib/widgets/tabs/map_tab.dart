import 'dart:convert';
import 'package:flutter/material.dart';
import 'package:flutter/services.dart' show rootBundle;
import 'package:flutter_map/flutter_map.dart';
import 'package:latlong2/latlong.dart';
import 'package:url_launcher/url_launcher.dart';

import '../../core/theme/bems_theme.dart';
import '../../core/utils/geo_utils.dart';
import '../../models/bems_models.dart';

class _GeoPolygonData {
  final String name;
  final List<LatLng> points;
  const _GeoPolygonData({required this.name, required this.points});
}

class MapTab extends StatefulWidget {
  final List<Device> devices;
  final List<PoliceStation> policeStations;
  final StatusFilter selectedFilter;
  final ValueChanged<StatusFilter> onSelectFilter;

  const MapTab({
    super.key,
    required this.devices,
    required this.policeStations,
    required this.selectedFilter,
    required this.onSelectFilter,
  });

  @override
  State<MapTab> createState() => _MapTabState();
}

class _MapTabState extends State<MapTab> {
  final MapController _mapController = MapController();
  List<_GeoPolygonData> _geoPolygons = <_GeoPolygonData>[];
  bool _isLoadingGeo = true;

  MapLayerType _mapType = MapLayerType.standard;
  bool _showTraffic = false;
  bool _showKecamatan = true;
  bool _showPolsek = true;

  Device? _selectedRouteBank;
  String? _lastAutoFocusedUid;

  @override
  void initState() {
    super.initState();
    _loadGeoJson();
  }

  Future<void> _loadGeoJson() async {
    try {
      final raw =
          await rootBundle.loadString('assets/data/bandarlampung.json');
      final decoded = jsonDecode(raw) as Map<String, dynamic>;
      final features = decoded['features'] as List<dynamic>? ?? [];
      final List<_GeoPolygonData> parsed = [];

      for (final f in features) {
        if (f is! Map<String, dynamic>) continue;
        final props = f['properties'] as Map<String, dynamic>? ?? {};
        final name = (props['NAMOBJ'] ?? 'Wilayah').toString();
        final geom = f['geometry'] as Map<String, dynamic>? ?? {};
        final type = geom['type']?.toString();
        final coords = geom['coordinates'];

        if (type == 'Polygon' && coords is List && coords.isNotEmpty) {
          final ring = coords[0] as List<dynamic>;
          final pts = _ringToLatLng(ring);
          if (pts.isNotEmpty) {
            parsed.add(_GeoPolygonData(name: name, points: pts));
          }
        } else if (type == 'MultiPolygon' && coords is List) {
          for (final poly in coords) {
            if (poly is List && poly.isNotEmpty) {
              final ring = poly[0] as List<dynamic>;
              final pts = _ringToLatLng(ring);
              if (pts.isNotEmpty) {
                parsed.add(_GeoPolygonData(name: name, points: pts));
              }
            }
          }
        }
      }

      if (mounted) {
        setState(() {
          _geoPolygons = parsed;
          _isLoadingGeo = false;
        });
      }
    } catch (e) {
      debugPrint('Gagal memuat GeoJSON Bandar Lampung: $e');
      if (mounted) {
        setState(() => _isLoadingGeo = false);
      }
    }
  }

  List<LatLng> _ringToLatLng(List<dynamic> ring) {
    final List<LatLng> pts = [];
    for (final coord in ring) {
      if (coord is List && coord.length >= 2) {
        final lng = double.tryParse(coord[0].toString());
        final lat = double.tryParse(coord[1].toString());
        if (lat != null && lng != null) {
          pts.add(LatLng(lat, lng));
        }
      }
    }
    return pts;
  }

  Device? get _dangerBank {
    for (final d in widget.devices) {
      if (d.status == DeviceStatus.triggered) return d;
    }
    return null;
  }

  Device? get _activeRouteTarget {
    if (_selectedRouteBank != null) {
      for (final d in widget.devices) {
        if (d.id == _selectedRouteBank!.id) return d;
      }
    }
    return _dangerBank;
  }

  @override
  void didUpdateWidget(covariant MapTab oldWidget) {
    super.didUpdateWidget(oldWidget);
    final danger = _dangerBank;
    if (danger != null && _lastAutoFocusedUid != danger.deviceUid) {
      _lastAutoFocusedUid = danger.deviceUid;
      _selectedRouteBank = danger;
      WidgetsBinding.instance.addPostFrameCallback((_) {
        _fitRouteBounds(danger);
      });
    } else if (danger == null) {
      _lastAutoFocusedUid = null;
    }
  }

  void _fitRouteBounds(Device target) {
    final bankPos = LatLng(
      target.bank.latitude ?? -5.429,
      target.bank.longitude ?? 105.261,
    );
    try {
      final bounds = LatLngBounds.fromPoints([
        GeoUtils.polrestaHqPosition,
        bankPos,
      ]);
      _mapController.fitCamera(
        CameraFit.bounds(
          bounds: bounds,
          padding: const EdgeInsets.all(72),
          maxZoom: 15,
        ),
      );
    } catch (_) {}
  }

  void _showBankPopup(Device device) {
    setState(() => _selectedRouteBank = device);
    final isDanger = device.status == DeviceStatus.triggered;
    final route = GeoUtils.computeRouteStats(
      device.bank.latitude,
      device.bank.longitude,
    );

    showModalBottomSheet<void>(
      context: context,
      backgroundColor: Colors.white,
      shape: const RoundedRectangleBorder(
        borderRadius: BorderRadius.vertical(top: Radius.circular(22)),
      ),
      builder: (ctx) {
        return Padding(
          padding: const EdgeInsets.fromLTRB(18, 14, 18, 22),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              Center(
                child: Container(
                  width: 40,
                  height: 4,
                  margin: const EdgeInsets.only(bottom: 12),
                  decoration: BoxDecoration(
                    color: BemsColors.slate300,
                    borderRadius: BorderRadius.circular(999),
                  ),
                ),
              ),
              Container(
                padding:
                    const EdgeInsets.symmetric(horizontal: 10, vertical: 7),
                decoration: BoxDecoration(
                  color: isDanger ? BemsColors.red100 : BemsColors.emerald50,
                  borderRadius: BorderRadius.circular(10),
                  border: Border.all(
                    color:
                        isDanger ? BemsColors.red400 : BemsColors.emerald300,
                  ),
                ),
                child: Row(
                  children: [
                    Icon(
                      isDanger
                          ? Icons.warning_amber_rounded
                          : Icons.verified_user_outlined,
                      size: 16,
                      color:
                          isDanger ? BemsColors.red600 : BemsColors.emerald600,
                    ),
                    const SizedBox(width: 6),
                    Text(
                      isDanger
                          ? 'DARURAT / TRIGGERED'
                          : 'STATUS AMAN / STANDBY',
                      style: TextStyle(
                        fontSize: 11.5,
                        fontWeight: FontWeight.w800,
                        color: isDanger
                            ? BemsColors.red700
                            : BemsColors.emerald800,
                      ),
                    ),
                  ],
                ),
              ),
              const SizedBox(height: 12),
              Row(
                children: [
                  Image.asset('assets/images/bank-marker.png',
                      width: 38, height: 38),
                  const SizedBox(width: 10),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          device.bank.code,
                          style: const TextStyle(
                            fontSize: 10.5,
                            fontFamily: 'monospace',
                            color: BemsColors.slate500,
                          ),
                        ),
                        Text(
                          device.bank.name,
                          style: const TextStyle(
                            fontSize: 15,
                            fontWeight: FontWeight.w800,
                            color: BemsColors.slate900,
                          ),
                        ),
                        Text(
                          device.bank.branchName,
                          style: const TextStyle(
                            fontSize: 12,
                            fontWeight: FontWeight.w600,
                            color: BemsColors.slate600,
                          ),
                        ),
                      ],
                    ),
                  ),
                ],
              ),
              const SizedBox(height: 10),
              Row(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  const Icon(Icons.location_on_outlined,
                      size: 15, color: BemsColors.slate400),
                  const SizedBox(width: 6),
                  Expanded(
                    child: Text(
                      device.bank.address,
                      style: const TextStyle(
                          fontSize: 12, color: BemsColors.slate600),
                    ),
                  ),
                ],
              ),
              const SizedBox(height: 6),
              InkWell(
                onTap: () {
                  final clean =
                      device.bank.emergencyContact.split('/').first.trim();
                  launchUrl(Uri.parse('tel:$clean'));
                },
                child: Row(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    const Icon(Icons.phone_outlined,
                        size: 15, color: BemsColors.slate400),
                    const SizedBox(width: 6),
                    Text(
                      device.bank.emergencyContact,
                      style: const TextStyle(
                        fontSize: 12,
                        fontFamily: 'monospace',
                        fontWeight: FontWeight.w700,
                        color: BemsColors.police700,
                      ),
                    ),
                  ],
                ),
              ),
              const SizedBox(height: 14),
              Row(
                children: [
                  Expanded(
                    child: OutlinedButton.icon(
                      onPressed: () {
                        Navigator.of(ctx).pop();
                        _fitRouteBounds(device);
                      },
                      style: OutlinedButton.styleFrom(
                        foregroundColor: BemsColors.slate800,
                        side: const BorderSide(color: BemsColors.slate300),
                        padding: const EdgeInsets.symmetric(vertical: 11),
                        shape: RoundedRectangleBorder(
                          borderRadius: BorderRadius.circular(12),
                        ),
                      ),
                      icon: const Icon(Icons.my_location, size: 16),
                      label: const Text(
                        'Tampilkan Rute',
                        style: TextStyle(
                            fontSize: 12, fontWeight: FontWeight.w700),
                      ),
                    ),
                  ),
                  const SizedBox(width: 8),
                  Expanded(
                    child: ElevatedButton.icon(
                      onPressed: () => launchUrl(
                        Uri.parse(route.googleMapsUrl),
                        mode: LaunchMode.externalApplication,
                      ),
                      style: ElevatedButton.styleFrom(
                        backgroundColor: BemsColors.red600,
                        foregroundColor: Colors.white,
                        padding: const EdgeInsets.symmetric(vertical: 11),
                        shape: RoundedRectangleBorder(
                          borderRadius: BorderRadius.circular(12),
                        ),
                      ),
                      icon: const Icon(Icons.navigation_outlined, size: 16),
                      label: const Text(
                        'Google Maps GPS',
                        style: TextStyle(
                            fontSize: 12, fontWeight: FontWeight.w800),
                      ),
                    ),
                  ),
                ],
              ),
              const SizedBox(height: 10),
              Row(
                mainAxisAlignment: MainAxisAlignment.spaceBetween,
                children: [
                  Container(
                    padding:
                        const EdgeInsets.symmetric(horizontal: 6, vertical: 3),
                    decoration: BoxDecoration(
                      color: BemsColors.slate100,
                      borderRadius: BorderRadius.circular(6),
                    ),
                    child: Text(
                      device.deviceUid,
                      style: const TextStyle(
                        fontSize: 10.5,
                        fontFamily: 'monospace',
                        color: BemsColors.slate600,
                      ),
                    ),
                  ),
                  Text(
                    device.bank.policeSector,
                    style: const TextStyle(
                        fontSize: 11, color: BemsColors.slate500),
                  ),
                ],
              ),
            ],
          ),
        );
      },
    );
  }

  void _showPolsekPopup(PoliceStation polsek) {
    showModalBottomSheet<void>(
      context: context,
      backgroundColor: Colors.white,
      shape: const RoundedRectangleBorder(
        borderRadius: BorderRadius.vertical(top: Radius.circular(22)),
      ),
      builder: (ctx) {
        return Padding(
          padding: const EdgeInsets.fromLTRB(18, 14, 18, 22),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              Center(
                child: Container(
                  width: 40,
                  height: 4,
                  margin: const EdgeInsets.only(bottom: 12),
                  decoration: BoxDecoration(
                    color: BemsColors.slate300,
                    borderRadius: BorderRadius.circular(999),
                  ),
                ),
              ),
              Container(
                padding:
                    const EdgeInsets.symmetric(horizontal: 10, vertical: 7),
                decoration: BoxDecoration(
                  color: BemsColors.police900,
                  borderRadius: BorderRadius.circular(10),
                  border: Border.all(
                      color: BemsColors.emerald500.withValues(alpha: 0.3)),
                ),
                child: Row(
                  mainAxisAlignment: MainAxisAlignment.spaceBetween,
                  children: [
                    const Row(
                      children: [
                        Icon(Icons.verified_user_outlined,
                            size: 16, color: BemsColors.emerald400),
                        SizedBox(width: 6),
                        Text(
                          'SIMPUL SERVER POLSEK',
                          style: TextStyle(
                            fontSize: 11,
                            fontWeight: FontWeight.w800,
                            color: BemsColors.emerald400,
                          ),
                        ),
                      ],
                    ),
                    Container(
                      padding: const EdgeInsets.symmetric(
                          horizontal: 6, vertical: 2),
                      decoration: BoxDecoration(
                        color: BemsColors.emerald500.withValues(alpha: 0.2),
                        borderRadius: BorderRadius.circular(5),
                      ),
                      child: const Text(
                        'SERVER',
                        style: TextStyle(
                          fontSize: 9,
                          fontFamily: 'monospace',
                          fontWeight: FontWeight.w800,
                          color: BemsColors.emerald300,
                        ),
                      ),
                    ),
                  ],
                ),
              ),
              const SizedBox(height: 10),
              Text(
                polsek.name,
                style: const TextStyle(
                  fontSize: 15.5,
                  fontWeight: FontWeight.w800,
                  color: BemsColors.slate900,
                ),
              ),
              const SizedBox(height: 4),
              Text(
                polsek.address,
                style:
                    const TextStyle(fontSize: 12, color: BemsColors.slate600),
              ),
              const SizedBox(height: 10),
              Row(
                mainAxisAlignment: MainAxisAlignment.spaceBetween,
                children: [
                  Text(
                    '${polsek.latitude.toStringAsFixed(4)}, ${polsek.longitude.toStringAsFixed(4)}',
                    style: const TextStyle(
                      fontSize: 11,
                      fontFamily: 'monospace',
                      color: BemsColors.slate400,
                    ),
                  ),
                  Container(
                    padding:
                        const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
                    decoration: BoxDecoration(
                      color: BemsColors.emerald50,
                      borderRadius: BorderRadius.circular(999),
                      border: Border.all(color: BemsColors.emerald300),
                    ),
                    child: const Text(
                      'SERVER AKTIF',
                      style: TextStyle(
                        fontSize: 10,
                        fontWeight: FontWeight.w800,
                        color: BemsColors.emerald700,
                      ),
                    ),
                  ),
                ],
              ),
              const SizedBox(height: 12),
              ElevatedButton.icon(
                onPressed: () {
                  final url = GeoUtils.googleMapsSearchUrl(
                      '${polsek.name} ${polsek.address}');
                  launchUrl(Uri.parse(url),
                      mode: LaunchMode.externalApplication);
                },
                style: ElevatedButton.styleFrom(
                  backgroundColor: BemsColors.sky50,
                  foregroundColor: BemsColors.sky800,
                  side: BorderSide(color: Colors.lightBlue.shade200),
                  elevation: 0,
                  shape: RoundedRectangleBorder(
                    borderRadius: BorderRadius.circular(12),
                  ),
                ),
                icon: const Icon(Icons.open_in_new, size: 15),
                label: const Text(
                  'Buka di Google Maps',
                  style: TextStyle(fontSize: 12, fontWeight: FontWeight.w700),
                ),
              ),
            ],
          ),
        );
      },
    );
  }

  void _showHqPopup() {
    showModalBottomSheet<void>(
      context: context,
      backgroundColor: Colors.white,
      shape: const RoundedRectangleBorder(
        borderRadius: BorderRadius.vertical(top: Radius.circular(22)),
      ),
      builder: (ctx) {
        return Padding(
          padding: const EdgeInsets.fromLTRB(18, 14, 18, 22),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              Center(
                child: Container(
                  width: 40,
                  height: 4,
                  margin: const EdgeInsets.only(bottom: 12),
                  decoration: BoxDecoration(
                    color: BemsColors.slate300,
                    borderRadius: BorderRadius.circular(999),
                  ),
                ),
              ),
              Container(
                padding:
                    const EdgeInsets.symmetric(horizontal: 10, vertical: 7),
                decoration: BoxDecoration(
                  color: BemsColors.emerald950,
                  borderRadius: BorderRadius.circular(10),
                ),
                child: const Row(
                  children: [
                    Icon(Icons.verified_user_outlined,
                        size: 16, color: BemsColors.emerald400),
                    SizedBox(width: 6),
                    Text(
                      'PUSAT KOMANDO POLRESTA',
                      style: TextStyle(
                        fontSize: 11.5,
                        fontWeight: FontWeight.w800,
                        color: BemsColors.emerald400,
                      ),
                    ),
                  ],
                ),
              ),
              const SizedBox(height: 10),
              const Text(
                'Mako Polresta Bandar Lampung',
                style: TextStyle(
                  fontSize: 15.5,
                  fontWeight: FontWeight.w800,
                  color: BemsColors.slate900,
                ),
              ),
              const SizedBox(height: 4),
              const Text(
                'Jl. MT Haryono No.15, Gotong Royong, Bandar Lampung',
                style: TextStyle(fontSize: 12, color: BemsColors.slate600),
              ),
              const SizedBox(height: 6),
              const Text(
                'Pusat Komando & Penyiagaan Regu Samapta 24 Jam',
                style: TextStyle(
                  fontSize: 11,
                  fontFamily: 'monospace',
                  color: BemsColors.slate500,
                ),
              ),
            ],
          ),
        );
      },
    );
  }

  @override
  Widget build(BuildContext context) {
    final activeTarget = _activeRouteTarget;
    final routeStats = activeTarget != null
        ? GeoUtils.computeRouteStats(
            activeTarget.bank.latitude, activeTarget.bank.longitude)
        : null;

    final safeCount = widget.devices
        .where((d) => d.status != DeviceStatus.triggered)
        .length;
    final dangerCount = widget.devices
        .where((d) => d.status == DeviceStatus.triggered)
        .length;

    return Padding(
      padding: const EdgeInsets.fromLTRB(12, 12, 12, 78),
      child: Column(
        children: [
          // Header & Filter Peta
          Container(
            padding: const EdgeInsets.all(14),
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
                      width: 36,
                      height: 36,
                      decoration: BoxDecoration(
                        color: BemsColors.police900,
                        borderRadius: BorderRadius.circular(10),
                        border: Border.all(
                            color: BemsColors.amber400.withValues(alpha: 0.3)),
                      ),
                      child: const Icon(Icons.map_outlined,
                          size: 19, color: BemsColors.amber400),
                    ),
                    const SizedBox(width: 10),
                    const Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(
                            'Peta GIS Radar & Sebaran Bank Mitra',
                            style: TextStyle(
                              fontSize: 14.5,
                              fontWeight: FontWeight.w800,
                              color: BemsColors.slate900,
                            ),
                          ),
                          Text(
                            'Monitoring geospasial & rute respon cepat Polresta Bandar Lampung',
                            maxLines: 1,
                            overflow: TextOverflow.ellipsis,
                            style: TextStyle(
                              fontSize: 11,
                              color: BemsColors.slate500,
                            ),
                          ),
                        ],
                      ),
                    ),
                  ],
                ),
                const SizedBox(height: 10),
                SingleChildScrollView(
                  scrollDirection: Axis.horizontal,
                  child: Container(
                    padding: const EdgeInsets.all(4),
                    decoration: BoxDecoration(
                      color: BemsColors.slate100,
                      borderRadius: BorderRadius.circular(12),
                      border: Border.all(color: BemsColors.slate200),
                    ),
                    child: Row(
                      children: StatusFilter.values.map((f) {
                        final selected = widget.selectedFilter == f;
                        final label = switch (f) {
                          StatusFilter.all => 'Semua',
                          StatusFilter.standby => 'Standby',
                          StatusFilter.triggered => '🚨 Bahaya',
                          StatusFilter.offline => 'Offline',
                        };
                        return InkWell(
                          onTap: () => widget.onSelectFilter(f),
                          borderRadius: BorderRadius.circular(8),
                          child: Container(
                            padding: const EdgeInsets.symmetric(
                                horizontal: 11, vertical: 6),
                            decoration: BoxDecoration(
                              color:
                                  selected ? Colors.white : Colors.transparent,
                              borderRadius: BorderRadius.circular(8),
                              boxShadow: selected
                                  ? [
                                      BoxShadow(
                                        color: Colors.black
                                            .withValues(alpha: 0.06),
                                        blurRadius: 3,
                                      ),
                                    ]
                                  : null,
                            ),
                            child: Text(
                              label,
                              style: TextStyle(
                                fontSize: 11.5,
                                fontWeight: selected
                                    ? FontWeight.w800
                                    : FontWeight.w600,
                                color: selected
                                    ? BemsColors.slate950
                                    : BemsColors.slate600,
                              ),
                            ),
                          ),
                        );
                      }).toList(),
                    ),
                  ),
                ),
              ],
            ),
          ),
          const SizedBox(height: 10),

          // Map Container
          Expanded(
            child: Container(
              decoration: BoxDecoration(
                color: BemsColors.slate950,
                borderRadius: BorderRadius.circular(20),
                border: Border.all(color: BemsColors.slate800),
                boxShadow: [
                  BoxShadow(
                    color: Colors.black.withValues(alpha: 0.16),
                    blurRadius: 16,
                    offset: const Offset(0, 6),
                  ),
                ],
              ),
              clipBehavior: Clip.antiAlias,
              child: Stack(
                children: [
                  FlutterMap(
                    mapController: _mapController,
                    options: const MapOptions(
                      initialCenter: GeoUtils.polrestaHqPosition,
                      initialZoom: 13.0,
                      maxZoom: 20.0,
                    ),
                    children: [
                      // Base Tile Layer
                      if (_mapType == MapLayerType.standard)
                        TileLayer(
                          urlTemplate:
                              'https://mt{s}.google.com/vt/lyrs=m&x={x}&y={y}&z={z}',
                          subdomains: const ['0', '1', '2', '3'],
                          maxZoom: 20,
                          userAgentPackageName: 'id.polresta.bems_mobile',
                        ),
                      if (_mapType == MapLayerType.satellite)
                        TileLayer(
                          urlTemplate:
                              'https://mt{s}.google.com/vt/lyrs=y&x={x}&y={y}&z={z}',
                          subdomains: const ['0', '1', '2', '3'],
                          maxZoom: 20,
                          userAgentPackageName: 'id.polresta.bems_mobile',
                        ),
                      if (_mapType == MapLayerType.terrain)
                        TileLayer(
                          urlTemplate:
                              'https://mt{s}.google.com/vt/lyrs=p&x={x}&y={y}&z={z}',
                          subdomains: const ['0', '1', '2', '3'],
                          maxZoom: 20,
                          userAgentPackageName: 'id.polresta.bems_mobile',
                        ),
                      if (_mapType == MapLayerType.dark) ...[
                        TileLayer(
                          urlTemplate:
                              'https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Base/MapServer/tile/{z}/{y}/{x}',
                          maxZoom: 16,
                          userAgentPackageName: 'id.polresta.bems_mobile',
                        ),
                        TileLayer(
                          urlTemplate:
                              'https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Reference/MapServer/tile/{z}/{y}/{x}',
                          maxZoom: 16,
                          userAgentPackageName: 'id.polresta.bems_mobile',
                        ),
                      ],

                      // Real-Time Traffic Overlay
                      if (_showTraffic)
                        TileLayer(
                          urlTemplate:
                              'https://mt{s}.google.com/vt/lyrs=m,traffic&x={x}&y={y}&z={z}',
                          subdomains: const ['0', '1', '2', '3'],
                          maxZoom: 20,
                          userAgentPackageName: 'id.polresta.bems_mobile',
                        ),

                      // GeoJSON Kecamatan Layer
                      if (_showKecamatan && _geoPolygons.isNotEmpty)
                        PolygonLayer(
                          polygons: _geoPolygons.map((poly) {
                            return Polygon(
                              points: poly.points,
                              color: _mapType == MapLayerType.satellite
                                  ? BemsColors.emerald500
                                      .withValues(alpha: 0.08)
                                  : BemsColors.emerald500
                                      .withValues(alpha: 0.16),
                              borderColor: _mapType == MapLayerType.satellite
                                  ? BemsColors.emerald400
                                  : BemsColors.emerald600,
                              borderStrokeWidth: 1.2,
                            );
                          }).toList(),
                        ),

                      // Route Polyline (HQ -> Active Target Bank)
                      if (activeTarget != null)
                        PolylineLayer(
                          polylines: [
                            Polyline(
                              points: [
                                GeoUtils.polrestaHqPosition,
                                LatLng(
                                  activeTarget.bank.latitude ?? -5.429,
                                  activeTarget.bank.longitude ?? 105.261,
                                ),
                              ],
                              strokeWidth: 8,
                              color: (activeTarget.status ==
                                          DeviceStatus.triggered
                                      ? BemsColors.red700
                                      : BemsColors.emerald600)
                                  .withValues(alpha: 0.45),
                            ),
                            Polyline(
                              points: [
                                GeoUtils.polrestaHqPosition,
                                LatLng(
                                  activeTarget.bank.latitude ?? -5.429,
                                  activeTarget.bank.longitude ?? 105.261,
                                ),
                              ],
                              strokeWidth: 4,
                              color: activeTarget.status ==
                                      DeviceStatus.triggered
                                  ? BemsColors.red500
                                  : BemsColors.emerald500,
                              pattern: StrokePattern.dashed(segments: [8, 8]),
                            ),
                          ],
                        ),

                      // Markers Layer
                      MarkerLayer(
                        markers: [
                          // Mako Polresta HQ
                          Marker(
                            point: GeoUtils.polrestaHqPosition,
                            width: 50,
                            height: 50,
                            child: GestureDetector(
                              onTap: _showHqPopup,
                              child: Stack(
                                alignment: Alignment.center,
                                children: [
                                  Container(
                                    width: 48,
                                    height: 48,
                                    decoration: BoxDecoration(
                                      shape: BoxShape.circle,
                                      color: BemsColors.emerald500
                                          .withValues(alpha: 0.25),
                                    ),
                                  ),
                                  Image.asset(
                                    'assets/images/logo.png',
                                    width: 42,
                                    height: 42,
                                    fit: BoxFit.contain,
                                  ),
                                ],
                              ),
                            ),
                          ),

                          // Polsek Server Nodes
                          if (_showPolsek)
                            ...widget.policeStations.map((polsek) {
                              return Marker(
                                point:
                                    LatLng(polsek.latitude, polsek.longitude),
                                width: 48,
                                height: 50,
                                child: GestureDetector(
                                  onTap: () => _showPolsekPopup(polsek),
                                  child: Column(
                                    mainAxisSize: MainAxisSize.min,
                                    children: [
                                      Container(
                                        width: 34,
                                        height: 34,
                                        decoration: BoxDecoration(
                                          borderRadius:
                                              BorderRadius.circular(10),
                                          gradient: const LinearGradient(
                                            colors: [
                                              BemsColors.slate900,
                                              Color(0xFF1E3A8A),
                                            ],
                                          ),
                                          border: Border.all(
                                              color: BemsColors.sky400,
                                              width: 2),
                                        ),
                                        child: const Icon(
                                          Icons.verified_user_outlined,
                                          size: 17,
                                          color: Color(0xFFBAE6FD),
                                        ),
                                      ),
                                      Container(
                                        padding: const EdgeInsets.symmetric(
                                            horizontal: 4, vertical: 1),
                                        decoration: BoxDecoration(
                                          color: const Color(0xFF0369A1),
                                          borderRadius:
                                              BorderRadius.circular(4),
                                          border: Border.all(
                                              color: BemsColors.sky400,
                                              width: 0.8),
                                        ),
                                        child: const Text(
                                          'POLSEK',
                                          style: TextStyle(
                                            fontSize: 7.5,
                                            fontFamily: 'monospace',
                                            fontWeight: FontWeight.w900,
                                            color: Colors.white,
                                          ),
                                        ),
                                      ),
                                    ],
                                  ),
                                ),
                              );
                            }),

                          // Bank Markers
                          ...widget.devices.map((d) {
                            final isDanger =
                                d.status == DeviceStatus.triggered;
                            return Marker(
                              point: LatLng(
                                d.bank.latitude ?? -5.429,
                                d.bank.longitude ?? 105.261,
                              ),
                              width: 56,
                              height: 54,
                              child: GestureDetector(
                                onTap: () => _showBankPopup(d),
                                child: Stack(
                                  alignment: Alignment.bottomCenter,
                                  children: [
                                    if (isDanger)
                                      Container(
                                        width: 44,
                                        height: 44,
                                        decoration: BoxDecoration(
                                          shape: BoxShape.circle,
                                          color: BemsColors.red500
                                              .withValues(alpha: 0.45),
                                        ),
                                      ),
                                    Image.asset(
                                      'assets/images/bank-marker.png',
                                      width: 42,
                                      height: 42,
                                      fit: BoxFit.contain,
                                      color: isDanger
                                          ? BemsColors.red600
                                          : null,
                                      colorBlendMode: isDanger
                                          ? BlendMode.srcATop
                                          : null,
                                    ),
                                    if (isDanger)
                                      Positioned(
                                        top: 0,
                                        right: 0,
                                        child: Container(
                                          padding: const EdgeInsets.symmetric(
                                              horizontal: 5, vertical: 1),
                                          decoration: BoxDecoration(
                                            color: BemsColors.red600,
                                            borderRadius:
                                                BorderRadius.circular(999),
                                            border: Border.all(
                                                color: Colors.white, width: 1.2),
                                          ),
                                          child: const Text(
                                            'BAHAYA',
                                            style: TextStyle(
                                              fontSize: 7.5,
                                              fontWeight: FontWeight.w900,
                                              color: Colors.white,
                                            ),
                                          ),
                                        ),
                                      ),
                                  ],
                                ),
                              ),
                            );
                          }),
                        ],
                      ),
                    ],
                  ),

                  // Top-Left Overlay Status Command Center
                  Positioned(
                    top: 10,
                    left: 10,
                    child: Container(
                      padding: const EdgeInsets.all(10),
                      decoration: BoxDecoration(
                        color: BemsColors.slate900.withValues(alpha: 0.9),
                        borderRadius: BorderRadius.circular(14),
                        border: Border.all(color: BemsColors.slate700),
                      ),
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Row(
                            mainAxisSize: MainAxisSize.min,
                            children: [
                              const Icon(Icons.podcasts,
                                  size: 14, color: BemsColors.emerald400),
                              const SizedBox(width: 5),
                              const Text(
                                'BEMS GIS RADAR',
                                style: TextStyle(
                                  fontSize: 10.5,
                                  fontWeight: FontWeight.w800,
                                  color: BemsColors.slate100,
                                ),
                              ),
                              const SizedBox(width: 8),
                              Container(
                                padding: const EdgeInsets.symmetric(
                                    horizontal: 5, vertical: 1),
                                decoration: BoxDecoration(
                                  color: BemsColors.emerald950,
                                  borderRadius: BorderRadius.circular(4),
                                  border: Border.all(
                                      color: BemsColors.emerald700
                                          .withValues(alpha: 0.5)),
                                ),
                                child: const Text(
                                  'LIVE',
                                  style: TextStyle(
                                    fontSize: 9,
                                    fontFamily: 'monospace',
                                    color: BemsColors.emerald400,
                                  ),
                                ),
                              ),
                            ],
                          ),
                          const SizedBox(height: 6),
                          Row(
                            mainAxisSize: MainAxisSize.min,
                            children: [
                              Image.asset('assets/images/bank-marker.png',
                                  width: 13, height: 13),
                              const SizedBox(width: 4),
                              Text(
                                'Aman: $safeCount',
                                style: const TextStyle(
                                    fontSize: 11, color: BemsColors.slate200),
                              ),
                              const SizedBox(width: 10),
                              Container(
                                width: 8,
                                height: 8,
                                decoration: const BoxDecoration(
                                  color: BemsColors.red500,
                                  shape: BoxShape.circle,
                                ),
                              ),
                              const SizedBox(width: 4),
                              Text(
                                'Bahaya: $dangerCount',
                                style: const TextStyle(
                                  fontSize: 11,
                                  fontWeight: FontWeight.w700,
                                  color: BemsColors.red400,
                                ),
                              ),
                            ],
                          ),
                        ],
                      ),
                    ),
                  ),

                  // Top-Right GeoJSON Loading Indicator
                  if (_isLoadingGeo)
                    Positioned(
                      top: 10,
                      right: 10,
                      child: Container(
                        padding: const EdgeInsets.symmetric(
                            horizontal: 10, vertical: 6),
                        decoration: BoxDecoration(
                          color: BemsColors.slate900.withValues(alpha: 0.85),
                          borderRadius: BorderRadius.circular(10),
                          border: Border.all(color: BemsColors.slate800),
                        ),
                        child: const Row(
                          mainAxisSize: MainAxisSize.min,
                          children: [
                            SizedBox(
                              width: 12,
                              height: 12,
                              child: CircularProgressIndicator(
                                strokeWidth: 2,
                                color: BemsColors.emerald500,
                              ),
                            ),
                            SizedBox(width: 6),
                            Text(
                              'Memuat Batas Kecamatan...',
                              style: TextStyle(
                                  fontSize: 10.5, color: BemsColors.slate400),
                            ),
                          ],
                        ),
                      ),
                    ),

                  // Floating Action Panel: Rute Respon Cepat Polisi OR Layer Switcher
                  Positioned(
                    bottom: 10,
                    left: 10,
                    right: 10,
                    child: Column(
                      mainAxisSize: MainAxisSize.min,
                      crossAxisAlignment: CrossAxisAlignment.stretch,
                      children: [
                        if (activeTarget != null && routeStats != null) ...[
                          Container(
                            padding: const EdgeInsets.all(12),
                            margin: const EdgeInsets.only(bottom: 8),
                            decoration: BoxDecoration(
                              color: BemsColors.slate900.withValues(alpha: 0.95),
                              borderRadius: BorderRadius.circular(16),
                              border: Border.all(
                                  color: BemsColors.red500.withValues(alpha: 0.85),
                                  width: 1.5),
                            ),
                            child: Column(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                Row(
                                  children: [
                                    Container(
                                      width: 9,
                                      height: 9,
                                      decoration: const BoxDecoration(
                                        color: BemsColors.red500,
                                        shape: BoxShape.circle,
                                      ),
                                    ),
                                    const SizedBox(width: 8),
                                    Expanded(
                                      child: Column(
                                        crossAxisAlignment:
                                            CrossAxisAlignment.start,
                                        children: [
                                          Text(
                                            activeTarget.status ==
                                                    DeviceStatus.triggered
                                                ? '🚨 RUTE DARURAT: TITIK BAHAYA AKTIF'
                                                : 'NAVIGASI RUTE OPERASIONAL',
                                            style: const TextStyle(
                                              fontSize: 9.5,
                                              fontWeight: FontWeight.w900,
                                              color: BemsColors.red400,
                                              letterSpacing: 0.6,
                                            ),
                                          ),
                                          Text(
                                            '${activeTarget.bank.name} (${activeTarget.bank.branchName})',
                                            maxLines: 1,
                                            overflow: TextOverflow.ellipsis,
                                            style: const TextStyle(
                                              fontSize: 13,
                                              fontWeight: FontWeight.w800,
                                              color: Colors.white,
                                            ),
                                          ),
                                        ],
                                      ),
                                    ),
                                    InkWell(
                                      onTap: () => setState(
                                          () => _selectedRouteBank = null),
                                      child: const Padding(
                                        padding: EdgeInsets.all(4),
                                        child: Icon(Icons.close,
                                            size: 16,
                                            color: BemsColors.slate400),
                                      ),
                                    ),
                                  ],
                                ),
                                const SizedBox(height: 8),
                                Row(
                                  children: [
                                    Expanded(
                                      child: Container(
                                        padding: const EdgeInsets.all(8),
                                        decoration: BoxDecoration(
                                          color: BemsColors.slate800,
                                          borderRadius:
                                              BorderRadius.circular(10),
                                        ),
                                        child: Row(
                                          children: [
                                            const Icon(Icons.directions_car,
                                                size: 16,
                                                color: BemsColors.red400),
                                            const SizedBox(width: 6),
                                            Column(
                                              crossAxisAlignment:
                                                  CrossAxisAlignment.start,
                                              children: [
                                                const Text('JARAK TEMPUH',
                                                    style: TextStyle(
                                                        fontSize: 8.5,
                                                        color: BemsColors
                                                            .slate400)),
                                                Text(
                                                  '${routeStats.roadDistKm} km',
                                                  style: const TextStyle(
                                                    fontSize: 12,
                                                    fontFamily: 'monospace',
                                                    fontWeight: FontWeight.w800,
                                                    color: Colors.white,
                                                  ),
                                                ),
                                              ],
                                            ),
                                          ],
                                        ),
                                      ),
                                    ),
                                    const SizedBox(width: 8),
                                    Expanded(
                                      child: Container(
                                        padding: const EdgeInsets.all(8),
                                        decoration: BoxDecoration(
                                          color: BemsColors.slate800,
                                          borderRadius:
                                              BorderRadius.circular(10),
                                        ),
                                        child: Row(
                                          children: [
                                            const Icon(
                                                Icons.navigation_outlined,
                                                size: 16,
                                                color: BemsColors.emerald400),
                                            const SizedBox(width: 6),
                                            Column(
                                              crossAxisAlignment:
                                                  CrossAxisAlignment.start,
                                              children: [
                                                const Text('ESTIMASI TIBA',
                                                    style: TextStyle(
                                                        fontSize: 8.5,
                                                        color: BemsColors
                                                            .slate400)),
                                                Text(
                                                  '~${routeStats.etaMinutes} menit',
                                                  style: const TextStyle(
                                                    fontSize: 12,
                                                    fontFamily: 'monospace',
                                                    fontWeight: FontWeight.w800,
                                                    color:
                                                        BemsColors.emerald400,
                                                  ),
                                                ),
                                              ],
                                            ),
                                          ],
                                        ),
                                      ),
                                    ),
                                  ],
                                ),
                                const SizedBox(height: 8),
                                Row(
                                  children: [
                                    Expanded(
                                      child: ElevatedButton.icon(
                                        onPressed: () => launchUrl(
                                          Uri.parse(routeStats.googleMapsUrl),
                                          mode: LaunchMode.externalApplication,
                                        ),
                                        style: ElevatedButton.styleFrom(
                                          backgroundColor: BemsColors.red600,
                                          foregroundColor: Colors.white,
                                          padding: const EdgeInsets.symmetric(
                                              vertical: 9),
                                          shape: RoundedRectangleBorder(
                                            borderRadius:
                                                BorderRadius.circular(10),
                                          ),
                                        ),
                                        icon: const Icon(
                                            Icons.navigation_outlined,
                                            size: 15),
                                        label: const Text(
                                          'Google Maps GPS',
                                          style: TextStyle(
                                              fontSize: 11.5,
                                              fontWeight: FontWeight.w800),
                                        ),
                                      ),
                                    ),
                                    const SizedBox(width: 8),
                                    ElevatedButton.icon(
                                      onPressed: () {
                                        ScaffoldMessenger.of(context)
                                            .showSnackBar(
                                          SnackBar(
                                            backgroundColor:
                                                BemsColors.police900,
                                            content: Text(
                                              '🚨 INSTRUKSI SAMAPTA: Regu Patroli meluncur ke ${activeTarget.bank.name} (${activeTarget.bank.branchName}) • ETA ${routeStats.etaMinutes} menit.',
                                            ),
                                          ),
                                        );
                                      },
                                      style: ElevatedButton.styleFrom(
                                        backgroundColor: BemsColors.slate800,
                                        foregroundColor: BemsColors.slate200,
                                        padding: const EdgeInsets.symmetric(
                                            horizontal: 10, vertical: 9),
                                        shape: RoundedRectangleBorder(
                                          borderRadius:
                                              BorderRadius.circular(10),
                                          side: const BorderSide(
                                              color: BemsColors.slate700),
                                        ),
                                      ),
                                      icon: const Icon(Icons.security,
                                          size: 15,
                                          color: BemsColors.emerald400),
                                      label: const Text(
                                        'Samapta',
                                        style: TextStyle(
                                            fontSize: 11.5,
                                            fontWeight: FontWeight.w700),
                                      ),
                                    ),
                                  ],
                                ),
                              ],
                            ),
                          ),
                        ],

                        // Google Maps Style Layer Switcher Bar
                        SingleChildScrollView(
                          scrollDirection: Axis.horizontal,
                          child: Container(
                            padding: const EdgeInsets.all(6),
                            decoration: BoxDecoration(
                              color: Colors.white.withValues(alpha: 0.95),
                              borderRadius: BorderRadius.circular(16),
                              border: Border.all(color: BemsColors.slate200),
                              boxShadow: [
                                BoxShadow(
                                  color: Colors.black.withValues(alpha: 0.2),
                                  blurRadius: 12,
                                ),
                              ],
                            ),
                            child: Row(
                              mainAxisSize: MainAxisSize.min,
                              children: [
                                _LayerOptionBtn(
                                  label: 'Satelit',
                                  icon: Icons.satellite_alt,
                                  isSelected:
                                      _mapType == MapLayerType.satellite,
                                  activeColor: BemsColors.emerald600,
                                  onTap: () => setState(() {
                                    _mapType =
                                        _mapType == MapLayerType.satellite
                                            ? MapLayerType.standard
                                            : MapLayerType.satellite;
                                  }),
                                ),
                                _LayerOptionBtn(
                                  label: 'Standar',
                                  icon: Icons.map_outlined,
                                  isSelected:
                                      _mapType == MapLayerType.standard,
                                  activeColor: Colors.blue.shade700,
                                  onTap: () => setState(
                                      () => _mapType = MapLayerType.standard),
                                ),
                                _LayerOptionBtn(
                                  label: 'Medan',
                                  icon: Icons.terrain,
                                  isSelected: _mapType == MapLayerType.terrain,
                                  activeColor: BemsColors.emerald700,
                                  onTap: () => setState(() {
                                    _mapType =
                                        _mapType == MapLayerType.terrain
                                            ? MapLayerType.standard
                                            : MapLayerType.terrain;
                                  }),
                                ),
                                _LayerOptionBtn(
                                  label: _showTraffic ? 'Lalin (ON)' : 'Lalin',
                                  icon: Icons.traffic,
                                  isSelected: _showTraffic,
                                  activeColor: BemsColors.emerald700,
                                  onTap: () => setState(
                                      () => _showTraffic = !_showTraffic),
                                ),
                                _LayerOptionBtn(
                                  label: _showKecamatan
                                      ? 'Batas (ON)'
                                      : 'Batas Wil.',
                                  icon: Icons.layers_outlined,
                                  isSelected: _showKecamatan,
                                  activeColor: BemsColors.emerald700,
                                  onTap: () => setState(
                                      () => _showKecamatan = !_showKecamatan),
                                ),
                                _LayerOptionBtn(
                                  label:
                                      _showPolsek ? 'Polsek (ON)' : 'Polsek',
                                  icon: Icons.verified_user_outlined,
                                  isSelected: _showPolsek,
                                  activeColor: BemsColors.sky800,
                                  onTap: () => setState(
                                      () => _showPolsek = !_showPolsek),
                                ),
                              ],
                            ),
                          ),
                        ),
                      ],
                    ),
                  ),
                ],
              ),
            ),
          ),
        ],
      ),
    );
  }
}

class _LayerOptionBtn extends StatelessWidget {
  final String label;
  final IconData icon;
  final bool isSelected;
  final Color activeColor;
  final VoidCallback onTap;

  const _LayerOptionBtn({
    required this.label,
    required this.icon,
    required this.isSelected,
    required this.activeColor,
    required this.onTap,
  });

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.symmetric(horizontal: 3),
      child: InkWell(
        onTap: onTap,
        borderRadius: BorderRadius.circular(10),
        child: Container(
          padding: const EdgeInsets.symmetric(horizontal: 9, vertical: 6),
          decoration: BoxDecoration(
            color: isSelected
                ? activeColor.withValues(alpha: 0.12)
                : BemsColors.slate50,
            borderRadius: BorderRadius.circular(10),
            border: Border.all(
              color: isSelected ? activeColor : BemsColors.slate200,
              width: isSelected ? 1.5 : 1,
            ),
          ),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              Icon(
                icon,
                size: 16,
                color: isSelected ? activeColor : BemsColors.slate600,
              ),
              const SizedBox(height: 2),
              Text(
                label,
                style: TextStyle(
                  fontSize: 9.5,
                  fontWeight: isSelected ? FontWeight.w800 : FontWeight.w600,
                  color: isSelected ? activeColor : BemsColors.slate700,
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}
