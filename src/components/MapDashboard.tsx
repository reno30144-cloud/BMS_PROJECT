'use client';

import React, { useEffect, useState, useMemo } from 'react';
import { MapContainer, TileLayer, GeoJSON, Marker, Popup, Polyline, ZoomControl, useMap } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import {
  ShieldCheck,
  AlertTriangle,
  Phone,
  MapPin,
  Radio,
  Building2,
  Navigation,
  ExternalLink,
  ShieldAlert,
  Car,
  Crosshair,
} from 'lucide-react';

// ============================================================================
// Perbaikan Default Icon Leaflet di Next.js (SSR / Webpack Asset Resolver)
// ============================================================================
delete (L.Icon.Default.prototype as unknown as { _getIconUrl?: unknown })._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
  iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
});

import { POLRESTA_HQ_POSITION, calculateDistanceKm } from '@/lib/geo-utils';
import { PoliceStation } from '@/types/bems';
import { INITIAL_POLSEKS } from '@/lib/polsek-store';
export { POLRESTA_HQ_POSITION, calculateDistanceKm };

// ============================================================================
// Tipe Data & Dummy Bank
// ============================================================================
export type BankStatus = 'Aman' | 'Bahaya';
export type MapType = 'standard' | 'satellite' | 'terrain' | 'dark';

export interface BankMarkerData {
  id: string;
  name: string;
  code: string;
  branch: string;
  address: string;
  phone: string;
  status: BankStatus;
  position: [number, number]; // [Latitude, Longitude]
  deviceUid: string;
  policeSector: string;
  lastUpdate: string;
}

// Data awal bank resmi mitra Polresta Bandar Lampung
export const DUMMY_BANKS: BankMarkerData[] = [
  {
    id: 'bank-mandiri-tkk',
    name: 'BANK MANDIRI',
    branch: 'KCP Tanjungkarang Kartini',
    code: 'MANDIRI TKK',
    address: 'Jl. Kartini No.79, Tj. Karang, Kec. Tj. Karang Pusat, Kota Bandar Lampung',
    phone: '085783440436',
    status: 'Aman',
    position: [-5.413951, 105.25511],
    deviceUid: 'ESPC32-B',
    policeSector: 'Polsek Tanjung Karang Barat',
    lastUpdate: 'Baru saja',
  },
  {
    id: 'bank-bca-tk',
    name: 'Bank BCA',
    branch: 'KC Tanjung Karang',
    code: 'BCAKCP-1818',
    address: 'Jl. Raden Intan No.38, Tj. Karang, Engal, Kota Bandar Lampung',
    phone: '0721-255555',
    status: 'Aman',
    position: [-5.413027, 105.258165],
    deviceUid: 'ESP32C3-TK1',
    policeSector: 'Polsek Tanjung Karang Timur',
    lastUpdate: 'Baru saja',
  },
  {
    id: 'bank-eka-bdl',
    name: 'Bank Eka',
    branch: 'Bandar Lampung',
    code: 'BANKEK-4357',
    address: 'Jl. Jenderal Ahmad Yani No.20, Gotong Royong, Kec. Tj. Karang Pusat, Kota Bandar Lampung',
    phone: '0721-262626',
    status: 'Aman',
    position: [-5.42169, 105.253298],
    deviceUid: 'ESP32C3-TK2',
    policeSector: 'Polsek Tanjung Karang Barat',
    lastUpdate: 'Baru saja',
  },
];

// ============================================================================
// Generator Custom Icon (Aman = Pin 3D Bank Biru, Bahaya = Merah Berdenyut / Pulsing)
// ============================================================================
let cachedSafeBankIcon: L.DivIcon | null = null;
let cachedDangerBankIcon: L.DivIcon | null = null;
let cachedPoliceHqIcon: L.DivIcon | null = null;
let cachedPolsekIcon: L.DivIcon | null = null;

const createBankIcon = (status: BankStatus) => {
  const isDanger = status === 'Bahaya';
  if (isDanger && cachedDangerBankIcon) return cachedDangerBankIcon;
  if (!isDanger && cachedSafeBankIcon) return cachedSafeBankIcon;

  const icon = L.divIcon({
    className: 'custom-bank-marker',
    html: `
      <div style="position: relative; display: flex; align-items: flex-end; justify-content: center; width: 44px; height: 48px;">
        ${
          isDanger
            ? `
            <div style="position: absolute; bottom: 0px; width: 44px; height: 44px; border-radius: 9999px; background-color: #ef4444; opacity: 0.85; animation: ping 0.8s cubic-bezier(0, 0, 0.2, 1) infinite;"></div>
            <div style="position: absolute; top: -6px; right: -4px; z-index: 20; background: linear-gradient(135deg, #ef4444, #b91c1c); color: white; font-size: 10px; font-weight: 800; padding: 2px 6px; border-radius: 9999px; border: 1.5px solid white; box-shadow: 0 2px 8px rgba(0,0,0,0.5); animation: bounce 1s infinite;">BAHAYA</div>
            `
            : ''
        }
        <img
          src="/bank-marker.png"
          alt="Pin Lokasi Bank"
          style="
            width: 44px;
            height: 44px;
            object-fit: contain;
            filter: ${
              isDanger
                ? 'hue-rotate(145deg) saturate(2.2) drop-shadow(0 0 14px rgba(239,68,68,0.95)) drop-shadow(0 4px 8px rgba(0,0,0,0.5))'
                : 'drop-shadow(0 4px 10px rgba(0,0,0,0.35))'
            };
            transition: transform 0.2s ease;
          "
        />
      </div>
    `,
    iconSize: [44, 48],
    iconAnchor: [22, 48],
    popupAnchor: [0, -48],
  });

  if (isDanger) {
    cachedDangerBankIcon = icon;
  } else {
    cachedSafeBankIcon = icon;
  }
  return icon;
};

// Marker Khusus: Markas Komando Polresta Bandar Lampung (Bebas kotak hitam / frameless)
const createPoliceHqIcon = () => {
  if (cachedPoliceHqIcon) return cachedPoliceHqIcon;
  cachedPoliceHqIcon = L.divIcon({
    className: 'custom-bank-marker',
    html: `
      <div style="position: relative; display: flex; align-items: center; justify-content: center; width: 52px; height: 52px;">
        <div style="position: absolute; width: 52px; height: 52px; border-radius: 9999px; background-color: #10b981; opacity: 0.35; animation: ping 2.5s cubic-bezier(0, 0, 0.2, 1) infinite;"></div>
        <img
          src="/polri-logo.png"
          alt="Mako Polresta Bandar Lampung"
          style="width: 48px; height: 48px; object-fit: contain; filter: drop-shadow(0 4px 10px rgba(0,0,0,0.55)) drop-shadow(0 0 10px rgba(251,191,36,0.65));"
        />
      </div>
    `,
    iconSize: [52, 52],
    iconAnchor: [26, 48],
    popupAnchor: [0, -48],
  });
};

// Marker Khusus: Kantor Polsek (Simpul Server Wilayah)
const createPolsekIcon = () => {
  if (cachedPolsekIcon) return cachedPolsekIcon;
  cachedPolsekIcon = L.divIcon({
    className: 'custom-bank-marker',
    html: `
      <div style="position: relative; display: flex; align-items: center; justify-content: center; width: 44px; height: 44px;">
        <div style="position: absolute; width: 46px; height: 46px; border-radius: 9999px; background-color: #0284c7; opacity: 0.25; animation: ping 3s cubic-bezier(0, 0, 0.2, 1) infinite;"></div>
        <div style="
          width: 38px;
          height: 38px;
          border-radius: 12px;
          background: linear-gradient(135deg, #0f172a 0%, #1e3a8a 100%);
          border: 2px solid #38bdf8;
          box-shadow: 0 4px 10px rgba(0,0,0,0.5), 0 0 10px rgba(56, 189, 248, 0.4);
          display: flex;
          align-items: center;
          justify-content: center;
        ">
          <img
            src="/polri-logo.png"
            alt="Polsek"
            style="width: 24px; height: 24px; object-fit: contain;"
          />
        </div>
        <span style="
          position: absolute;
          bottom: -7px;
          background: #0369a1;
          color: white;
          font-size: 8px;
          font-weight: 800;
          font-family: monospace;
          padding: 1px 4px;
          border-radius: 4px;
          border: 1px solid #38bdf8;
          white-space: nowrap;
          box-shadow: 0 2px 4px rgba(0,0,0,0.4);
        ">POLSEK</span>
      </div>
    `,
    iconSize: [44, 44],
    iconAnchor: [22, 40],
    popupAnchor: [0, -40],
  });
};

// ============================================================================
// Map Controller: Otomatis Menyesuaikan Rute & Kamera ke Titik Bahaya
// ============================================================================
const AutoRouteController: React.FC<{
  targetBank: BankMarkerData | null;
  hqPosition: [number, number];
  focusSeq: number;
}> = ({ targetBank, hqPosition, focusSeq }) => {
  const map = useMap();
  const lastFocusedKeyRef = React.useRef<string | null>(null);

  useEffect(() => {
    const container = map.getContainer();
    const refreshSize = () => {
      try {
        map.invalidateSize({ animate: false });
      } catch {}
    };

    const timer = setTimeout(refreshSize, 120);
    let observer: ResizeObserver | null = null;
    if (typeof ResizeObserver !== 'undefined' && container) {
      observer = new ResizeObserver(refreshSize);
      observer.observe(container);
    }

    return () => {
      clearTimeout(timer);
      if (observer) observer.disconnect();
    };
  }, [map]);

  const targetUid = targetBank?.deviceUid || targetBank?.id || '';
  const targetStatus = targetBank?.status || '';
  const targetLat = targetBank?.position?.[0];
  const targetLng = targetBank?.position?.[1];

  useEffect(() => {
    if (!targetUid || targetLat === undefined || targetLng === undefined) {
      lastFocusedKeyRef.current = null;
      return;
    }

    const focusKey = `${targetUid}:${targetStatus}:${focusSeq}`;
    if (lastFocusedKeyRef.current === focusKey) {
      return;
    }
    lastFocusedKeyRef.current = focusKey;

    const targetPos: [number, number] = [targetLat, targetLng];

    const focusMap = () => {
      try {
        map.invalidateSize({ animate: false });
        if (targetStatus === 'Bahaya') {
          // Zoom langsung ke titik lokasi bahaya agar terlihat jelas
          map.flyTo(targetPos, 17, {
            animate: true,
            duration: 0.9,
          });
        } else {
          // Fokuskan kamera agar Mako Polresta & Bank sasaran tampak sekaligus
          const bounds = L.latLngBounds([hqPosition, targetPos]);
          map.fitBounds(bounds, {
            padding: [80, 80],
            maxZoom: 15,
            animate: true,
            duration: 0.9,
          });
        }
      } catch {}
    };

    const focusTimer = setTimeout(focusMap, 120);
    return () => clearTimeout(focusTimer);
  }, [map, targetUid, targetStatus, targetLat, targetLng, hqPosition, focusSeq]);

  return null;
};

interface MapDashboardProps {
  banks?: BankMarkerData[];
  policeStations?: PoliceStation[];
  height?: string;
  className?: string;
}

interface KecamatanFeatureProperties {
  NAMOBJ?: string;
}

type KecamatanFeature = GeoJSON.Feature<GeoJSON.Geometry, KecamatanFeatureProperties>;
type KecamatanCollection = GeoJSON.FeatureCollection<GeoJSON.Geometry, KecamatanFeatureProperties>;

type BemsWindowCache = Window & {
  __bemsBandarLampungGeoJson?: KecamatanCollection;
};

type InteractiveGeoLayer = L.Path & {
  feature?: KecamatanFeature;
  _path?: HTMLElement;
};

export const MapDashboard: React.FC<MapDashboardProps> = ({
  banks = DUMMY_BANKS,
  policeStations = INITIAL_POLSEKS,
  height = 'clamp(640px, 78vh, 940px)',
  className = '',
}) => {
  const mapCenter = POLRESTA_HQ_POSITION;
  const zoomLevel = 12;

  // State untuk data batas GeoJSON & interaksi poligon kecamatan
  const [geoData, setGeoData] = useState<KecamatanCollection | null>(() =>
    typeof window !== 'undefined' ? (window as BemsWindowCache).__bemsBandarLampungGeoJson ?? null : null
  );
  const [isLoadingGeo, setIsLoadingGeo] = useState<boolean>(() =>
    typeof window !== 'undefined' ? !(window as BemsWindowCache).__bemsBandarLampungGeoJson : true
  );
  const [selectedKecamatan, setSelectedKecamatan] = useState<string | null>(null);
  const selectedKecamatanRef = React.useRef<string | null>(null);
  const geoJsonLayerRef = React.useRef<L.GeoJSON | null>(null);

  // State Kontrol Layer Peta Interaktif (Google Maps Style)
  const [mapType, setMapType] = useState<MapType>('standard');
  const [showTraffic, setShowTraffic] = useState<boolean>(false);
  const [showKecamatan, setShowKecamatan] = useState<boolean>(true);
  const [showPolsek, setShowPolsek] = useState<boolean>(true);

  // Bank yang menjadi fokus rute navigasi (Otomatis prioritaskan yang berstatus 'Bahaya')
  const [routeSelection, setRouteSelection] = useState<{
    uid: string;
    wasDanger: boolean;
    focusSeq: number;
  } | null>(null);
  const [dismissedDangerUid, setDismissedDangerUid] = useState<string | null>(null);

  // Sanitasi koordinat agar nilai non-angka/NaN tidak memicu crash Leaflet
  const safeBanks = useMemo(
    () =>
      banks.map((b) => {
        const lat = Number(b.position?.[0]);
        const lng = Number(b.position?.[1]);
        return {
          ...b,
          position: [
            Number.isFinite(lat) ? lat : POLRESTA_HQ_POSITION[0],
            Number.isFinite(lng) ? lng : POLRESTA_HQ_POSITION[1],
          ] as [number, number],
        };
      }),
    [banks]
  );

  const safePoliceStations = useMemo(
    () =>
      policeStations.filter(
        (p) => Number.isFinite(Number(p.latitude)) && Number.isFinite(Number(p.longitude))
      ),
    [policeStations]
  );

  // Otomatis deteksi bank dalam kondisi 'Bahaya'
  const dangerBank = useMemo(() => {
    return safeBanks.find((b) => b.status === 'Bahaya') || null;
  }, [safeBanks]);

  // Bank aktif untuk rute (prioritaskan kondisi Bahaya yang belum ditutup, atau pilihan manual operator)
  const activeRouteTarget = useMemo(() => {
    if (routeSelection) {
      const matched = safeBanks.find(
        (b) => b.deviceUid === routeSelection.uid || b.id === routeSelection.uid
      );
      if (matched && !(routeSelection.wasDanger && matched.status !== 'Bahaya')) {
        return matched;
      }
    }
    if (dangerBank && dismissedDangerUid !== dangerBank.deviceUid) {
      return dangerBank;
    }
    return null;
  }, [safeBanks, dangerBank, routeSelection, dismissedDangerUid]);

  // Hitung jarak dan estimasi waktu tanggap darurat
  const routeStats = useMemo(() => {
    if (!activeRouteTarget) return null;
    const straightDist = calculateDistanceKm(POLRESTA_HQ_POSITION, activeRouteTarget.position);
    // Faktor jalan perkotaan Bandar Lampung (≈ 1.28x jarak lurus)
    const roadDistKm = Math.round(straightDist * 1.28 * 10) / 10;
    // Asumsi kecepatan unit patroli darurat Samapta ber-sirine ≈ 48 km/jam
    const etaMinutes = Math.max(2, Math.round((roadDistKm / 48) * 60));

    const googleMapsUrl = `https://www.google.com/maps/dir/?api=1&origin=${POLRESTA_HQ_POSITION[0]},${POLRESTA_HQ_POSITION[1]}&destination=${activeRouteTarget.position[0]},${activeRouteTarget.position[1]}&travelmode=driving`;

    return {
      roadDistKm,
      etaMinutes,
      googleMapsUrl,
    };
  }, [activeRouteTarget]);

  // Ambil data batas wilayah dari /bandarlampung.json (dengan cache memori agar instan saat pindah tab)
  useEffect(() => {
    if (geoData) return;

    let isMounted = true;

    fetch('/bandarlampung.json')
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP error! status: ${res.status}`);
        return res.json() as Promise<KecamatanCollection>;
      })
      .then((data) => {
        if (typeof window !== 'undefined') {
          (window as BemsWindowCache).__bemsBandarLampungGeoJson = data;
        }
        if (isMounted) {
          setGeoData(data);
          setIsLoadingGeo(false);
        }
      })
      .catch((err) => {
        console.error('Error saat memuat GeoJSON Bandar Lampung:', err);
        if (isMounted) setIsLoadingGeo(false);
      });

    return () => {
      isMounted = false;
    };
  }, [geoData]);

  // Warna panel & tulisan otomatis menyesuaikan latar peta (terang pada Standar/Medan, gelap pada Satelit/Dark)
  const isLightMap = mapType === 'standard' || mapType === 'terrain';

  // Gaya (style) default poligon kecamatan: adaptif sesuai tipe peta
  const geoJsonStyle = useMemo(() => {
    if (mapType === 'satellite') {
      return {
        fillColor: '#10B981',
        weight: 1.5,
        color: '#34d399',
        fillOpacity: 0.08,
        opacity: 0.8,
        dashArray: '4, 4',
      };
    }
    if (mapType === 'dark') {
      return {
        fillColor: '#059669',
        weight: 1.5,
        color: '#10B981',
        fillOpacity: 0.14,
        opacity: 0.75,
        dashArray: '',
      };
    }
    return {
      fillColor: '#10B981',
      weight: 1.5,
      color: '#059669',
      fillOpacity: 0.16,
      opacity: 0.75,
      dashArray: '',
    };
  }, [mapType]);

  // Gaya highlight saat kursor diarahkan (hover) mengikuti garis batas wilayah
  const hoverPolygonStyle = useMemo<L.PathOptions>(
    () =>
      isLightMap
        ? {
            fillColor: '#0ea5e9',
            color: '#0284c7',
            weight: 3,
            opacity: 1,
            fillOpacity: 0.34,
            dashArray: '',
          }
        : {
            fillColor: '#06b6d4',
            color: '#22d3ee',
            weight: 3,
            opacity: 1,
            fillOpacity: 0.28,
            dashArray: '',
          },
    [isLightMap]
  );

  // Gaya aktif saat poligon wilayah diklik mengikuti garis batas kecamatan
  const activePolygonStyle = useMemo<L.PathOptions>(
    () =>
      isLightMap
        ? {
            fillColor: '#06b6d4',
            color: '#0369a1',
            weight: 3.5,
            opacity: 1,
            fillOpacity: 0.42,
            dashArray: '',
          }
        : {
            fillColor: '#0ea5e9',
            color: '#38bdf8',
            weight: 3.5,
            opacity: 1,
            fillOpacity: 0.38,
            dashArray: '',
          },
    [isLightMap]
  );

  // Fungsi penentu gaya per feature agar status klik tetap terjaga saat tipe peta berganti
  const getKecamatanStyle = React.useCallback(
    (feature?: KecamatanFeature): L.PathOptions => {
      const name = feature?.properties?.NAMOBJ || '';
      if (name && selectedKecamatanRef.current === name) {
        return activePolygonStyle;
      }
      return geoJsonStyle;
    },
    [activePolygonStyle, geoJsonStyle]
  );

  // Tooltip + Interaksi Hover & Klik yang mengikuti garis batas wilayah (tanpa kotak hitam fokus)
  const onEachKecamatan = React.useCallback(
    (feature: KecamatanFeature, layer: L.Layer) => {
      const name = feature?.properties?.NAMOBJ || 'Wilayah';
      const pathLayer = layer as InteractiveGeoLayer;

      if (feature?.properties?.NAMOBJ) {
        pathLayer.bindTooltip(
          `<div style="font-family: inherit; font-size: 11px; font-weight: 700; color: ${
            isLightMap ? '#0369a1' : '#22d3ee'
          };">
             KECAMATAN ${name}
           </div>`,
          {
            sticky: true,
            direction: 'top',
            className: isLightMap
              ? 'bg-white/95 border border-cyan-300 text-slate-900 px-2.5 py-1 rounded-lg shadow-md'
              : 'bg-[#061527]/95 border border-cyan-400/50 text-white px-2.5 py-1 rounded-lg shadow-lg',
          }
        );
      }

      pathLayer.on({
        mouseover: (e: L.LeafletMouseEvent) => {
          const targetLayer = e.target as InteractiveGeoLayer;
          if (selectedKecamatanRef.current !== name) {
            targetLayer.setStyle(hoverPolygonStyle);
          }
          if (!L.Browser.ie && !L.Browser.opera && !L.Browser.edge) {
            targetLayer.bringToFront();
          }
        },
        mouseout: (e: L.LeafletMouseEvent) => {
          const targetLayer = e.target as InteractiveGeoLayer;
          if (selectedKecamatanRef.current === name) {
            targetLayer.setStyle(activePolygonStyle);
          } else {
            targetLayer.setStyle(geoJsonStyle);
          }
        },
        click: (e: L.LeafletMouseEvent) => {
          const targetLayer = e.target as InteractiveGeoLayer;
          // Hilangkan fokus SVG browser agar tidak pernah memunculkan kotak hitam
          if (targetLayer?._path && typeof targetLayer._path.blur === 'function') {
            targetLayer._path.blur();
          }

          const nextSelected = selectedKecamatanRef.current === name ? null : name;
          selectedKecamatanRef.current = nextSelected;
          setSelectedKecamatan(nextSelected);

          // Reset seluruh poligon terlebih dahulu lalu sorot poligon aktif sesuai garis batasnya
          if (geoJsonLayerRef.current) {
            geoJsonLayerRef.current.eachLayer((l) => {
              const childLayer = l as InteractiveGeoLayer;
              const lName = childLayer?.feature?.properties?.NAMOBJ;
              if (nextSelected && lName === nextSelected) {
                childLayer.setStyle(activePolygonStyle);
                if (!L.Browser.ie && !L.Browser.opera && !L.Browser.edge) {
                  childLayer.bringToFront();
                }
              } else {
                childLayer.setStyle(geoJsonStyle);
              }
            });
          } else {
            targetLayer.setStyle(nextSelected ? activePolygonStyle : geoJsonStyle);
          }
        },
      });
    },
    [activePolygonStyle, geoJsonStyle, hoverPolygonStyle, isLightMap]
  );

  return (
    <div
      className={`relative z-0 isolate w-full rounded-2xl overflow-hidden border border-[#18385E] bg-[#040F1E] shadow-2xl ${className}`}
      style={{ height, isolation: 'isolate', zIndex: 0 }}
    >
      {/* Overlay Status Command Center (Menyesuaikan warna maps & bebas tumpang tindih dengan kontrol Zoom) */}
      <div
        className={`absolute top-4 left-4 z-20 backdrop-blur-md border rounded-2xl p-3.5 max-w-xs text-xs pointer-events-auto transition-colors duration-200 ${
          isLightMap
            ? 'bg-white/95 border-slate-300/90 text-slate-800 shadow-[0_12px_28px_rgba(15,23,42,0.18)]'
            : 'bg-[#061527]/95 border-[#1E4472] text-[#D2E4F6] shadow-[0_12px_30px_rgba(0,0,0,0.65)]'
        }`}
      >
        <div
          className={`flex items-center gap-2 mb-2 pb-2 border-b ${
            isLightMap ? 'border-slate-200' : 'border-[#18385E]'
          }`}
        >
          <Radio className={`w-4 h-4 animate-pulse ${isLightMap ? 'text-cyan-600' : 'text-cyan-400'}`} />
          <span className={`font-bold tracking-wide ${isLightMap ? 'text-slate-900' : 'text-white'}`}>
            BEMS GIS RADAR
          </span>
          <span
            className={`ml-auto text-[10px] px-2 py-0.5 rounded-full font-mono font-bold border ${
              isLightMap
                ? 'bg-cyan-50 text-cyan-800 border-cyan-300'
                : 'bg-cyan-500/15 text-cyan-300 border-cyan-400/35'
            }`}
          >
            LIVE
          </span>
        </div>
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-1.5">
            <img src="/bank-marker.png" alt="Aman" className="w-3.5 h-3.5 object-contain" />
            <span className={`font-semibold ${isLightMap ? 'text-slate-800' : 'text-[#D2E4F6]'}`}>
              Aman: {banks.filter((b) => b.status === 'Aman').length}
            </span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-rose-500 animate-ping" />
            <span className={`font-bold ${isLightMap ? 'text-rose-600' : 'text-rose-400'}`}>
              Bahaya: {banks.filter((b) => b.status === 'Bahaya').length}
            </span>
          </div>
        </div>
        {selectedKecamatan && (
          <div
            className={`mt-2 pt-2 border-t flex items-center justify-between gap-2 text-[11px] ${
              isLightMap ? 'border-slate-200 text-cyan-800' : 'border-[#18385E] text-cyan-300'
            }`}
          >
            <span className="font-bold truncate">Wilayah: Kec. {selectedKecamatan}</span>
            <button
              type="button"
              onClick={() => {
                selectedKecamatanRef.current = null;
                setSelectedKecamatan(null);
                if (geoJsonLayerRef.current) {
                  geoJsonLayerRef.current.eachLayer((l) => (l as InteractiveGeoLayer).setStyle(geoJsonStyle));
                }
              }}
              className={`px-1.5 py-0.5 rounded text-[10px] font-bold cursor-pointer ${
                isLightMap ? 'hover:bg-slate-200 text-slate-600' : 'hover:bg-[#102E50] text-[#8EB0D0]'
              }`}
              title="Hapus sorotan wilayah kecamatan"
            >
              ✕
            </button>
          </div>
        )}
      </div>

      {/* Indikator Memuat GeoJSON */}
      {isLoadingGeo && (
        <div
          className={`absolute top-4 right-16 z-20 backdrop-blur-sm border text-[11px] px-3 py-1.5 rounded-full flex items-center gap-2 shadow-lg ${
            isLightMap
              ? 'bg-white/95 border-slate-300 text-slate-700'
              : 'bg-[#061527]/95 border-[#18385E] text-[#8EB0D0]'
          }`}
        >
          <div className="w-3 h-3 rounded-full border-2 border-cyan-500/30 border-t-cyan-400 animate-spin" />
          Memuat Batas Kecamatan...
        </div>
      )}

      {/* FLOATING ACTION PANEL: RUTE RESPON CEPAT POLISI */}
      {activeRouteTarget && routeStats && (
        <div className="absolute bottom-28 left-4 right-4 sm:left-auto sm:right-4 sm:max-w-xs z-20 bg-[#061527]/95 backdrop-blur-md border-2 border-rose-500/80 rounded-2xl p-3.5 shadow-2xl text-white pointer-events-auto animate-in slide-in-from-bottom-4 duration-300">
          <div className="flex items-start justify-between gap-3 pb-2.5 border-b border-[#143050]">
            <div className="flex items-center gap-2">
              <span className="w-3 h-3 rounded-full bg-rose-500 animate-ping"></span>
              <div>
                <span className="text-[10px] font-black uppercase tracking-widest text-rose-400 block">
                  {activeRouteTarget.status === 'Bahaya'
                    ? '🚨 RUTE DARURAT: TITIK BAHAYA AKTIF'
                    : 'NAVIGASI RUTE OPERASIONAL'}
                </span>
                <h4 className="text-sm font-bold text-white truncate max-w-[240px]">
                  {activeRouteTarget.name} ({activeRouteTarget.branch})
                </h4>
              </div>
            </div>

            <button
              onClick={() => {
                setRouteSelection(null);
                if (dangerBank) {
                  setDismissedDangerUid(dangerBank.deviceUid);
                }
              }}
              className="text-[#7F9FBF] hover:text-white text-xs px-2 py-0.5 rounded-md hover:bg-[#0E2644] transition-colors cursor-pointer"
              title="Tutup Panel Rute"
            >
              ✕
            </button>
          </div>

          {/* Rincian Jarak & Estimasi Waktu */}
          <div className="grid grid-cols-2 gap-2 my-3 text-xs">
            <div className="bg-[#0A1F38] p-2.5 rounded-xl border border-[#18385E] flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-rose-950/70 text-rose-400 flex items-center justify-center shrink-0">
                <Car className="w-4 h-4" />
              </div>
              <div>
                <span className="text-[10px] text-[#7D9EC0] uppercase tracking-wide block">
                  Jarak Tempuh
                </span>
                <span className="text-sm font-bold font-mono text-white">
                  {routeStats.roadDistKm} km
                </span>
              </div>
            </div>

            <div className="bg-[#0A1F38] p-2.5 rounded-xl border border-[#18385E] flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-cyan-500/15 text-cyan-300 flex items-center justify-center shrink-0">
                <Navigation className="w-4 h-4" />
              </div>
              <div>
                <span className="text-[10px] text-[#7D9EC0] uppercase tracking-wide block">
                  Estimasi Tiba
                </span>
                <span className="text-sm font-bold font-mono text-cyan-300">
                  ~{routeStats.etaMinutes} menit
                </span>
              </div>
            </div>
          </div>

          {/* Tombol Aksi Langsung: Google Maps GPS Turn-by-Turn */}
          <div className="flex items-center gap-2 pt-1">
            <a
              href={routeStats.googleMapsUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex-1 py-2.5 px-3 rounded-full bg-rose-600 hover:bg-rose-500 active:scale-95 text-white font-bold text-xs shadow-lg shadow-rose-600/30 flex items-center justify-center gap-2 transition-all"
            >
              <Navigation className="w-4 h-4" />
              <span>Buka Rute Google Maps GPS</span>
              <ExternalLink className="w-3.5 h-3.5 opacity-75" />
            </a>

            <button
              type="button"
              onClick={() => {
                alert(
                  `🚨 INSTRUKSI SAMAPTA: Regu Patroli Polresta Bandar Lampung diperintahkan meluncur ke ${activeRouteTarget.name} ${activeRouteTarget.branch} (Estimasi tiba ${routeStats.etaMinutes} menit). Sirene diaktifkan.`
                );
              }}
              className="py-2.5 px-3.5 rounded-full bg-[#0E2847] hover:bg-[#143761] text-cyan-200 text-xs font-semibold border border-cyan-400/35 flex items-center gap-1.5 transition-colors shrink-0 cursor-pointer"
              title="Kirim instruksi radio Samapta"
            >
              <ShieldAlert className="w-4 h-4 text-cyan-400" />
              <span>Kerahkan Samapta</span>
            </button>
          </div>
        </div>
      )}

      {/* ==================================================================== */}
      {/* GOOGLE MAPS STYLE LAYER SWITCHER (Dinaikkan agar tidak mepet bawah)   */}
      {/* ==================================================================== */}
      <div className="absolute bottom-8 sm:bottom-9 left-4 z-20 pointer-events-auto flex items-end gap-2.5 max-w-[calc(100%-2rem)]">
        {/* Tombol Utama Satelit / Standar (Google Maps Style) */}
        <button
          type="button"
          onClick={() => setMapType((prev) => (prev === 'satellite' ? 'standard' : 'satellite'))}
          className={`group relative w-15 h-15 sm:w-16 sm:h-16 rounded-2xl overflow-hidden border-2 shadow-2xl transition-all duration-200 cursor-pointer flex flex-col justify-end p-1.5 shrink-0 active:scale-95 ${
            mapType === 'satellite'
              ? 'border-cyan-400 ring-2 ring-cyan-400/50 shadow-cyan-500/30'
              : isLightMap
              ? 'border-white ring-1 ring-slate-300 hover:border-cyan-500'
              : 'border-[#1E4472] hover:border-cyan-400'
          }`}
          title={mapType === 'satellite' ? 'Kembali ke Google Maps Standar' : 'Ganti ke Citra Satelit Asli Google'}
        >
          {/* Preview Background Citra Satelit Asli Google */}
          <div
            className="absolute inset-0 bg-cover bg-center transition-transform duration-300 group-hover:scale-110"
            style={{
              backgroundImage:
                mapType === 'satellite'
                  ? 'url("https://mt1.google.com/vt/lyrs=m&x=410&y=261&z=9")'
                  : 'url("https://mt1.google.com/vt/lyrs=y&x=410&y=261&z=9")',
              backgroundColor: '#0A1F38',
            }}
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#030B17]/90 via-[#040E1C]/40 to-transparent" />
          <span className="relative z-10 text-[10px] sm:text-[11px] font-bold text-white tracking-wide text-center leading-tight drop-shadow-md">
            {mapType === 'satellite' ? 'Standar' : 'Satelit'}
          </span>
        </button>

        {/* Panel Menu Opsi Layer (Otomatis Terang di Maps Standar/Medan & Gelap di Satelit) */}
        <div
          className={`backdrop-blur-md border rounded-2xl p-1.5 sm:p-2 flex items-center gap-1.5 sm:gap-2.5 overflow-x-auto transition-colors duration-200 ${
            isLightMap
              ? 'bg-white/95 border-slate-300/90 shadow-[0_12px_30px_rgba(15,23,42,0.18)]'
              : 'bg-[#061527]/95 border-[#1E4472] shadow-[0_12px_32px_rgba(0,0,0,0.65)]'
          }`}
        >
          {/* 0. Standar (Peta Asli Google Maps) */}
          <button
            type="button"
            onClick={() => setMapType('standard')}
            className={`flex flex-col items-center gap-1 p-1 rounded-xl transition-all cursor-pointer shrink-0 ${
              mapType === 'standard'
                ? isLightMap
                  ? 'bg-cyan-50 text-cyan-900 ring-2 ring-cyan-500 font-bold'
                  : 'bg-[#103459] text-cyan-200 ring-1 ring-cyan-400/70 font-bold'
                : isLightMap
                ? 'text-slate-700 hover:text-slate-950 hover:bg-slate-100'
                : 'text-[#B8D2EA] hover:text-white hover:bg-[#0C2441]'
            }`}
            title="Tampilan Peta Jalan Asli Google Maps"
          >
            <div className={`w-10 h-10 rounded-xl overflow-hidden shadow-xs relative flex items-center justify-center border ${
              isLightMap ? 'bg-slate-100 border-slate-200' : 'bg-[#0A1F38] border-[#193A60]'
            }`}>
              <svg viewBox="0 0 40 40" className="w-full h-full">
                <rect width="40" height="40" fill="#f8fafc" />
                <path d="M0 14 L40 14 M0 26 L40 26 M14 0 L14 40 M26 0 L26 40" stroke="#cbd5e1" strokeWidth="2.5" />
                <path d="M0 20 Q 20 16 40 22" stroke="#f59e0b" strokeWidth="3" fill="none" />
                <circle cx="20" cy="20" r="3" fill="#ef4444" />
              </svg>
              {mapType === 'standard' && (
                <div className="absolute top-1 right-1 w-2.5 h-2.5 rounded-full bg-cyan-500 border border-white" />
              )}
            </div>
            <span className="text-[10px] sm:text-[11px] font-semibold leading-tight">Standar</span>
          </button>
          {/* 1. Medan (Terrain) */}
          <button
            type="button"
            onClick={() => setMapType((prev) => (prev === 'terrain' ? 'standard' : 'terrain'))}
            className={`flex flex-col items-center gap-1 p-1 rounded-xl transition-all cursor-pointer shrink-0 ${
              mapType === 'terrain'
                ? isLightMap
                  ? 'bg-emerald-50 text-emerald-900 ring-2 ring-emerald-500 font-bold'
                  : 'bg-[#103459] text-cyan-200 ring-1 ring-cyan-400/70 font-bold'
                : isLightMap
                ? 'text-slate-700 hover:text-slate-950 hover:bg-slate-100'
                : 'text-[#B8D2EA] hover:text-white hover:bg-[#0C2441]'
            }`}
            title="Tampilan Topografi & Kontur Medan"
          >
            <div className="w-10 h-10 rounded-xl overflow-hidden shadow-xs relative flex items-center justify-center bg-[#8f9f87]">
              <svg viewBox="0 0 40 40" className="w-full h-full">
                <rect width="40" height="40" fill="#9db093" />
                <path d="M0 40 Q 15 22 25 30 T 40 18 L 40 40 Z" fill="#7a8f70" />
                <path d="M0 40 Q 10 28 20 34 T 40 26 L 40 40 Z" fill="#627759" />
                <path d="M-5 20 Q 12 14 22 26 T 45 12" fill="none" stroke="#ffffff" strokeWidth="2.5" strokeLinecap="round" />
              </svg>
              {mapType === 'terrain' && (
                <div className="absolute top-1 right-1 w-2.5 h-2.5 rounded-full bg-emerald-500 border border-white" />
              )}
            </div>
            <span className="text-[10px] sm:text-[11px] font-semibold leading-tight">Medan</span>
          </button>

          {/* 2. Lalu Lintas (Traffic Overlay) */}
          <button
            type="button"
            onClick={() => setShowTraffic((prev) => !prev)}
            className={`flex flex-col items-center gap-1 p-1 rounded-xl transition-all cursor-pointer shrink-0 ${
              showTraffic
                ? isLightMap
                  ? 'bg-emerald-50 text-emerald-900 ring-2 ring-emerald-500 font-bold'
                  : 'bg-[#103459] text-cyan-200 ring-1 ring-cyan-400/70 font-bold'
                : isLightMap
                ? 'text-slate-700 hover:text-slate-950 hover:bg-slate-100'
                : 'text-[#B8D2EA] hover:text-white hover:bg-[#0C2441]'
            }`}
            title="Lapisan Realtime Kondisi Lalu Lintas (Hijau/Kuning/Merah)"
          >
            <div className="w-10 h-10 rounded-xl overflow-hidden shadow-xs relative flex items-center justify-center bg-slate-200">
              <svg viewBox="0 0 40 40" className="w-full h-full">
                <rect width="40" height="40" fill="#e2e8f0" />
                <rect x="15" y="0" width="10" height="40" fill="#94a3b8" />
                <rect x="0" y="15" width="40" height="10" fill="#94a3b8" />
                <path d="M20 0 L20 20 L0 20" fill="none" stroke="#22c55e" strokeWidth="3" strokeLinecap="round" />
                <path d="M20 20 L40 20" fill="none" stroke="#eab308" strokeWidth="3" strokeLinecap="round" />
                <path d="M20 20 L20 40" fill="none" stroke="#ef4444" strokeWidth="3" strokeLinecap="round" />
              </svg>
              {showTraffic && (
                <div className="absolute top-1 right-1 w-2.5 h-2.5 rounded-full bg-emerald-500 border border-white" />
              )}
            </div>
            <span className="text-[10px] sm:text-[11px] font-semibold leading-tight">
              {showTraffic ? 'Lalin (ON)' : 'Lalu lintas'}
            </span>
          </button>

          {/* Divider Pemisah */}
          <div className={`h-9 w-px shrink-0 ${isLightMap ? 'bg-slate-200' : 'bg-[#18385E]'}`} />

          {/* Batas Wilayah Kecamatan */}
          <button
            type="button"
            onClick={() => setShowKecamatan((prev) => !prev)}
            className={`flex flex-col items-center gap-1 p-1 rounded-xl transition-all cursor-pointer shrink-0 ${
              showKecamatan
                ? isLightMap
                  ? 'bg-emerald-50 text-emerald-900 ring-2 ring-emerald-500 font-bold'
                  : 'bg-[#103459] text-teal-300 ring-1 ring-teal-400/70 font-bold'
                : isLightMap
                ? 'text-slate-700 hover:text-slate-950 hover:bg-slate-100'
                : 'text-[#B8D2EA] hover:text-white hover:bg-[#0C2441]'
            }`}
            title="Tampilkan / Sembunyikan Batas Wilayah Kecamatan"
          >
            <div className="w-10 h-10 rounded-xl overflow-hidden shadow-xs relative flex items-center justify-center bg-emerald-50 border border-teal-400/40">
              <svg viewBox="0 0 40 40" className="w-full h-full">
                <rect width="40" height="40" fill="#ecfdf5" />
                <polygon points="8,10 32,8 36,30 18,34 6,24" fill="#a7f3d0" fillOpacity="0.7" stroke="#059669" strokeWidth="2" />
                <circle cx="20" cy="20" r="2" fill="#047857" />
              </svg>
              {showKecamatan && (
                <div className="absolute top-1 right-1 w-2.5 h-2.5 rounded-full bg-teal-500 border border-white" />
              )}
            </div>
            <span className="text-[10px] sm:text-[11px] font-semibold leading-tight">
              {showKecamatan ? 'Batas (ON)' : 'Batas Wil.'}
            </span>
          </button>

          {/* Simpul Server Kantor Polsek */}
          <button
            type="button"
            onClick={() => setShowPolsek((prev) => !prev)}
            className={`flex flex-col items-center gap-1 p-1 rounded-xl transition-all cursor-pointer shrink-0 ${
              showPolsek
                ? isLightMap
                  ? 'bg-sky-50 text-sky-900 ring-2 ring-sky-500 font-bold'
                  : 'bg-[#103459] text-cyan-200 ring-1 ring-cyan-400/70 font-bold'
                : isLightMap
                ? 'text-slate-700 hover:text-slate-950 hover:bg-slate-100'
                : 'text-[#B8D2EA] hover:text-white hover:bg-[#0C2441]'
            }`}
            title="Tampilkan / Sembunyikan Simpul Server Kantor Polsek"
          >
            <div className="w-10 h-10 rounded-xl overflow-hidden shadow-xs relative flex items-center justify-center bg-[#091D35] border border-cyan-400/40 text-cyan-300">
              <ShieldCheck className="w-5 h-5 text-cyan-400" />
              {showPolsek && (
                <div className="absolute top-1 right-1 w-2.5 h-2.5 rounded-full bg-cyan-400 border border-white" />
              )}
            </div>
            <span className="text-[10px] sm:text-[11px] font-semibold leading-tight">
              {showPolsek ? 'Polsek (ON)' : 'Polsek'}
            </span>
          </button>
        </div>
      </div>

      {/* Map Container Leaflet */}
      <MapContainer
        center={mapCenter}
        zoom={zoomLevel}
        zoomControl={false}
        scrollWheelZoom={true}
        className="z-0"
        style={{ height: '100%', width: '100%', backgroundColor: '#0f172a', zIndex: 0 }}
      >
        {/* Pindahkan kontrol Zoom (+ / -) ke pojok kanan atas agar tidak tertimpa panel BEMS GIS RADAR */}
        <ZoomControl position="topright" />
        {/* Kontroler Otomatis: Mengarahkan Kamera & Rute ke Titik Bahaya */}
        <AutoRouteController
          targetBank={activeRouteTarget}
          hqPosition={POLRESTA_HQ_POSITION}
          focusSeq={routeSelection?.focusSeq || 0}
        />

        {/* PETA DASAR BERDASARKAN TIPE PILIHAN */}
        {mapType === 'standard' && (
          <TileLayer
            key="google-standard"
            attribution='&copy; Google Maps | Polresta BEMS'
            url="https://mt{s}.google.com/vt/lyrs=m&x={x}&y={y}&z={z}"
            subdomains={['0', '1', '2', '3']}
            maxZoom={20}
          />
        )}

        {mapType === 'satellite' && (
          <TileLayer
            key="google-satellite"
            attribution='&copy; Google Satellite Imagery | Polresta BEMS'
            url="https://mt{s}.google.com/vt/lyrs=y&x={x}&y={y}&z={z}"
            subdomains={['0', '1', '2', '3']}
            maxZoom={20}
          />
        )}

        {mapType === 'terrain' && (
          <TileLayer
            key="google-terrain"
            attribution='&copy; Google Terrain | Polresta BEMS'
            url="https://mt{s}.google.com/vt/lyrs=p&x={x}&y={y}&z={z}"
            subdomains={['0', '1', '2', '3']}
            maxZoom={20}
          />
        )}

        {mapType === 'dark' && (
          <>
            {/* Esri Dark Canvas - 100% Bersih Bebas Watermark API Key */}
            <TileLayer
              key="esri-dark-base"
              attribution='&copy; Esri &mdash; Polresta BEMS'
              url="https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Base/MapServer/tile/{z}/{y}/{x}"
              maxZoom={16}
            />
            <TileLayer
              key="esri-dark-ref"
              attribution=''
              url="https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Reference/MapServer/tile/{z}/{y}/{x}"
              maxZoom={16}
              zIndex={300}
            />
          </>
        )}

        {/* LAPISAN KONDISI LALU LINTAS REALTIME (Overlay Traffic Flow) */}
        {showTraffic && (
          <TileLayer
            key="traffic-flow"
            attribution='&copy; Google Real-Time Traffic'
            url="https://mt{s}.google.com/vt/lyrs=m,traffic&x={x}&y={y}&z={z}"
            subdomains={['0', '1', '2', '3']}
            opacity={0.82}
            zIndex={450}
            maxZoom={20}
          />
        )}

        {/* Layer Batas Wilayah GeoJSON Bandar Lampung */}
        {showKecamatan && geoData && geoData.type === 'FeatureCollection' && Array.isArray(geoData.features) && (
          <GeoJSON
            ref={geoJsonLayerRef}
            key={`${geoData.features.length}-${mapType}`}
            data={geoData}
            style={getKecamatanStyle}
            onEachFeature={onEachKecamatan}
          />
        )}

        {/* MARKER KHUSUS: MAKO POLRESTA BANDAR LAMPUNG (Pusat Komando) */}
        <Marker position={POLRESTA_HQ_POSITION} icon={createPoliceHqIcon()}>
          <Popup className="bems-popup" minWidth={240}>
            <div className="p-1 font-sans text-slate-800">
              <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-bold mb-2 bg-emerald-950 text-emerald-400 border border-emerald-800/60">
                <ShieldCheck className="w-4 h-4 text-emerald-400" />
                <span>PUSAT KOMANDO POLRESTA</span>
              </div>
              <h4 className="text-sm font-bold text-slate-900">
                Mako Polresta Bandar Lampung
              </h4>
              <p className="text-xs text-slate-600 mt-0.5">
                Jl. MT Haryono No.15, Gotong Royong, Bandar Lampung
              </p>
              <p className="text-[11px] text-slate-500 mt-1 font-mono">
                Pusat Komando & Penyiagaan Regu Samapta 24 Jam
              </p>
            </div>
          </Popup>
        </Marker>

        {/* GARIS RUTE NAVIGASI DARURAT (Mako Polresta -> Titik Bahaya / Sasaran) */}
        {activeRouteTarget && (
          <>
            {/* Glow Outline Line */}
            <Polyline
              positions={[POLRESTA_HQ_POSITION, activeRouteTarget.position]}
              pathOptions={{
                color: activeRouteTarget.status === 'Bahaya' ? '#b91c1c' : '#059669',
                weight: 8,
                opacity: 0.45,
              }}
            />
            {/* Pulsing Dash Response Line */}
            <Polyline
              positions={[POLRESTA_HQ_POSITION, activeRouteTarget.position]}
              pathOptions={{
                color: activeRouteTarget.status === 'Bahaya' ? '#ef4444' : '#10b981',
                weight: 4,
                opacity: 0.95,
                dashArray: '8, 8',
              }}
            />
          </>
        )}

        {/* MARKER KANTOR POLSEK (SIMPUL SERVER WILAYAH) */}
        {showPolsek &&
          safePoliceStations.map((polsek) => {
            const pLat = Number(polsek.latitude);
            const pLng = Number(polsek.longitude);
            return (
              <Marker
                key={polsek.id}
                position={[pLat, pLng]}
                icon={createPolsekIcon()}
              >
              <Popup className="bems-popup" minWidth={250}>
                <div className="p-1 font-sans text-slate-800">
                  <div className="flex items-center justify-between gap-1.5 px-2.5 py-1 rounded-lg text-xs font-bold mb-2 bg-[#102A43] text-emerald-400 border border-emerald-500/30">
                    <div className="flex items-center gap-1.5">
                      <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
                      <span>SIMPUL SERVER POLSEK</span>
                    </div>
                    <span className="text-[9px] font-mono bg-emerald-500/20 text-emerald-300 px-1.5 py-0.2 rounded border border-emerald-400/30 font-bold">
                      SERVER
                    </span>
                  </div>
                  <h4 className="text-sm font-bold text-slate-900 leading-snug">
                    {polsek.name}
                  </h4>
                  <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                    {polsek.address}
                  </p>
                  <div className="mt-2.5 pt-2 border-t border-slate-100 flex items-center justify-between text-[11px]">
                    <span className="font-mono text-slate-400 text-[10px]">
                      {pLat.toFixed(4)}, {pLng.toFixed(4)}
                    </span>
                    <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
                      SERVER AKTIF
                    </span>
                  </div>
                  <div className="mt-2.5">
                    <a
                      href={`https://www.google.com/maps/search/${encodeURIComponent(
                        `${polsek.name} ${polsek.address}`
                      )}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="w-full flex items-center justify-center gap-1.5 px-3 py-1.5 bg-sky-50 hover:bg-sky-100 text-sky-800 font-semibold text-xs rounded-xl border border-sky-200 transition-colors"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                      Buka di Google Maps
                    </a>
                  </div>
                </div>
              </Popup>
            </Marker>
            );
          })}

        {/* Marker Bank dengan Status Aman & Bahaya */}
        {safeBanks.map((bank) => {
          const isDanger = bank.status === 'Bahaya';
          const isSelected = activeRouteTarget?.id === bank.id;

          return (
            <Marker
              key={bank.id}
              position={bank.position}
              icon={createBankIcon(bank.status)}
              eventHandlers={{
                click: () => {
                  if (bank.status === 'Bahaya') setDismissedDangerUid(null);
                  setRouteSelection({
                    uid: bank.deviceUid || bank.id,
                    wasDanger: bank.status === 'Bahaya',
                    focusSeq: Date.now(),
                  });
                },
              }}
            >
              <Popup className="bems-popup" minWidth={270}>
                <div className="p-1 font-sans text-slate-800">
                  {/* Status Banner */}
                  <div
                    className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-bold mb-2.5 ${
                      isDanger
                        ? 'bg-red-100 text-red-700 border border-red-200 animate-pulse'
                        : 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                    }`}
                  >
                    {isDanger ? (
                      <>
                        <AlertTriangle className="w-3.5 h-3.5 shrink-0 text-red-600" />
                        <span>DARURAT / TRIGGERED</span>
                      </>
                    ) : (
                      <>
                        <ShieldCheck className="w-3.5 h-3.5 shrink-0 text-emerald-600" />
                        <span>STATUS AMAN / STANDBY</span>
                      </>
                    )}
                  </div>

                  {/* Info Utama Bank */}
                  <div className="mb-2 flex items-start gap-2.5">
                    <img
                      src="/bank-marker.png"
                      alt="Bank Pin"
                      className="w-9 h-9 object-contain shrink-0 mt-0.5 filter drop-shadow-sm"
                    />
                    <div className="min-w-0">
                      <div className="flex items-center gap-1 text-[11px] font-mono text-slate-500 uppercase">
                        <Building2 className="w-3 h-3 text-slate-400" />
                        {bank.code}
                      </div>
                      <h4 className="text-sm font-bold text-slate-900 leading-tight">
                        {bank.name}
                      </h4>
                      <p className="text-xs font-semibold text-slate-600">
                        {bank.branch}
                      </p>
                    </div>
                  </div>

                  {/* Detail Alamat & Kontak */}
                  <div className="space-y-1.5 text-[11px] border-t border-slate-100 pt-2 text-slate-600">
                    <div className="flex items-start gap-1.5">
                      <MapPin className="w-3.5 h-3.5 shrink-0 text-slate-400 mt-0.5" />
                      <span>{bank.address}</span>
                    </div>

                    <div className="flex items-center gap-1.5 font-mono text-slate-700">
                      <Phone className="w-3.5 h-3.5 shrink-0 text-slate-400" />
                      {bank.phone && bank.phone.trim() !== '-' ? (
                        <a
                          href={`tel:${bank.phone.split('/')[0].trim()}`}
                          className="hover:text-blue-600 hover:underline"
                        >
                          {bank.phone}
                        </a>
                      ) : (
                        <span className="text-slate-400 italic">Kontak belum diisi</span>
                      )}
                    </div>
                  </div>

                  {/* Rute Navigasi Action di Popup */}
                  <div className="mt-3 pt-2.5 border-t border-slate-200 flex flex-col gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        if (bank.status === 'Bahaya') setDismissedDangerUid(null);
                        setRouteSelection({
                          uid: bank.deviceUid || bank.id,
                          wasDanger: bank.status === 'Bahaya',
                          focusSeq: Date.now(),
                        });
                      }}
                      className={`w-full py-1.5 px-2.5 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 transition-colors ${
                        isSelected
                          ? 'bg-slate-900 text-white'
                          : 'bg-slate-100 hover:bg-slate-200 text-slate-800'
                      }`}
                    >
                      <Crosshair className="w-3.5 h-3.5" />
                      <span>{isSelected ? '✓ Rute Sedang Tampil' : 'Pilih & Tampilkan Rute'}</span>
                    </button>

                    <a
                      href={`https://www.google.com/maps/dir/?api=1&origin=${POLRESTA_HQ_POSITION[0]},${POLRESTA_HQ_POSITION[1]}&destination=${bank.position[0]},${bank.position[1]}&travelmode=driving`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn-gmaps w-full py-2 px-3 rounded-xl bg-red-600 hover:bg-red-700 !text-white text-xs font-bold flex items-center justify-center gap-2 transition-all shadow-md shadow-red-600/30 active:scale-95 cursor-pointer"
                      style={{ color: '#ffffff' }}
                    >
                      <Navigation className="w-3.5 h-3.5 text-white shrink-0" style={{ color: '#ffffff' }} />
                      <span className="text-white font-bold" style={{ color: '#ffffff' }}>
                        Buka Google Maps GPS
                      </span>
                      <ExternalLink className="w-3 h-3 text-white opacity-90 shrink-0" style={{ color: '#ffffff' }} />
                    </a>
                  </div>

                  {/* Info Teknis BEMS */}
                  <div className="mt-2 pt-2 border-t border-dashed border-slate-200 flex items-center justify-between text-[10px] text-slate-500">
                    <span className="font-mono bg-slate-100 px-1.5 py-0.5 rounded">
                      {bank.deviceUid}
                    </span>
                    <span>{bank.policeSector}</span>
                  </div>
                </div>
              </Popup>
            </Marker>
          );
        })}
      </MapContainer>
    </div>
  );
};

export default MapDashboard;
