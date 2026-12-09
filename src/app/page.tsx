'use client';

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import type { RealtimeChannel } from '@supabase/supabase-js';
import { Sidebar } from '@/components/Sidebar';
import { Header } from '@/components/Header';
import { StatSummary } from '@/components/StatSummary';
import { BankCard } from '@/components/BankCard';
import { ResetModal } from '@/components/ResetModal';
import { IoTSimulatorModal } from '@/components/IoTSimulatorModal';
import { DirectoryView } from '@/components/DirectoryView';
import { PolsekView } from '@/components/PolsekView';
import { IncidentHistoryView } from '@/components/IncidentHistoryView';
import { Device, EmergencyLog, PoliceStation, UserProfile } from '@/types/bems';
import { resolveUserProfile } from '@/lib/rbac';
import { alarmAudio } from '@/lib/audio-alert';
import { supabase, isSupabaseConfigured, clearAuthCookie } from '@/lib/supabase';
import { INITIAL_DEVICES } from '@/lib/demo-data';
import { INITIAL_POLSEKS } from '@/lib/polsek-store';
import { AlertTriangle, Filter, Search, Radio, Map as MapIcon, PlusCircle, Cable, PhoneCall, ExternalLink, Car, ShieldCheck, Menu, Building2, X } from 'lucide-react';
import { MapWrapper } from '@/components/MapWrapper';
import { AddBankModal } from '@/components/AddBankModal';
import { EmergencyAlertModal } from '@/components/EmergencyAlertModal';
import { POLRESTA_HQ_POSITION, calculateDistanceKm } from '@/lib/geo-utils';

interface SerialReaderLike {
  read: () => Promise<{ value?: string; done: boolean }>;
  cancel: () => Promise<void>;
}

interface SerialPortLike {
  readable?: ReadableStream<BufferSource> | null;
  writable?: WritableStream<Uint8Array> | null;
  open: (options: { baudRate: number }) => Promise<void>;
  close: () => Promise<void>;
}

type SerialNavigator = Navigator & {
  serial?: {
    getPorts: () => Promise<SerialPortLike[]>;
    requestPort: () => Promise<SerialPortLike>;
  };
};

type DeviceWithMeta = Device & { updatedAt?: string };
type BemsWindowCache = Window & {
  __bemsBandarLampungGeoJson?: unknown;
};

export default function DashboardPage() {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<'monitoring' | 'map' | 'banks' | 'polsek' | 'history' | 'simulator'>('monitoring');
  const [devices, setDevices] = useState<Device[]>(INITIAL_DEVICES);
  const [logs, setLogs] = useState<EmergencyLog[]>([]);
  const [policeStations, setPoliceStations] = useState<PoliceStation[]>(INITIAL_POLSEKS);
  const [selectedFilter, setSelectedFilter] = useState<'ALL' | 'STANDBY' | 'TRIGGERED' | 'OFFLINE'>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  // Modal States
  const [resetTargetDevice, setResetTargetDevice] = useState<Device | null>(null);
  const [isSimulatorOpen, setIsSimulatorOpen] = useState(false);
  const [isAddBankOpen, setIsAddBankOpen] = useState(false);
  const [addModalEntityType, setAddModalEntityType] = useState<'BANK' | 'POLSEK'>('BANK');
  const [emergencyAlertTargetDevice, setEmergencyAlertTargetDevice] = useState<Device | null>(null);
  const [isEmergencyAlertOpen, setIsEmergencyAlertOpen] = useState(false);
  const [lastAlertedTriggerTime, setLastAlertedTriggerTime] = useState<string | null>(null);
  const [dismissedIncidentTime, setDismissedIncidentTime] = useState<string | null>(null);

  // Kunci penahan pemulihan status & cache signature agar polling 1.5s tidak memicu kedipan / render berulang
  const recentlyResetUidsRef = React.useRef<{ [uid: string]: number }>({});
  const recentlyTriggeredUidsRef = React.useRef<{ [uid: string]: { until: number; triggeredAt: string } }>({});
  const resolvedTriggerTimesRef = React.useRef<Set<string>>(new Set());
  const lastAlertedUidRef = React.useRef<string | null>(null);
  const dismissedAlertUidRef = React.useRef<string | null>(null);
  const isFetchingStatusRef = React.useRef<boolean>(false);
  const mutationEpochRef = React.useRef<number>(0);
  const requestSeqRef = React.useRef<number>(0);
  const latestAppliedSeqRef = React.useRef<number>(0);
  const lastDevicesSigRef = React.useRef<string>('');
  const lastLogsSigRef = React.useRef<string>('');
  const lastPolsekSigRef = React.useRef<string>('');

  // Kunci Status Darurat Aktif: Sirine TIDAK AKAN PERNAH BERHENTI sebelum admin menekan Reset
  const [activeEmergencyUids, setActiveEmergencyUids] = useState<string[]>([]);
  const activeEmergencyUidsRef = React.useRef<string[]>(activeEmergencyUids);
  React.useEffect(() => {
    activeEmergencyUidsRef.current = activeEmergencyUids;
  }, [activeEmergencyUids]);

  // Global Hardware USB Web Serial State & Telemetry
  const [isUsbConnected, setIsUsbConnected] = useState(false);
  const [usbButtonCount, setUsbButtonCount] = useState<number>(0);
  const [usbFeedbackStatus, setUsbFeedbackStatus] = useState<'NONE' | 'SUCCESS' | 'FAILED'>('NONE');
  const [lastRawUsbData, setLastRawUsbData] = useState<string>('-');
  const isReadingUsbRef = React.useRef(false);
  const serialPortRef = React.useRef<SerialPortLike | null>(null);
  const serialReaderRef = React.useRef<SerialReaderLike | null>(null);
  const readableStreamClosedRef = React.useRef<Promise<void> | null>(null);
  const lastTriggeredTimestampRef = React.useRef<{ [key: string]: number }>({});
  const triggerHandlerRef = React.useRef<(uid: string) => Promise<number>>(async () => 0);
  const heartbeatHandlerRef = React.useRef<(uid: string) => Promise<void>>(async () => {});

  // Operator Auth State & RBAC (Role: 'admin' | 'polsek')
  const [operatorUser, setOperatorUser] = useState<UserProfile>({
    email: 'admin@polresta.id',
    name: 'Admin Command Center SPKT',
    role: 'admin',
  });

  // Ambil email, data user, dan hak akses RBAC dari Supabase Auth & LocalStorage
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const savedEmail = localStorage.getItem('bems_operator_email');
      const savedName = localStorage.getItem('bems_operator_name');
      const savedRole = localStorage.getItem('bems_operator_role');
      const savedPolsekId = localStorage.getItem('bems_operator_polsek_id');
      const savedPolsekName = localStorage.getItem('bems_operator_polsek_name');
      if (savedName && !savedName.toLowerCase().includes('bripka') && !savedName.toLowerCase().includes('dimas')) {
        queueMicrotask(() => {
          setOperatorUser((prev) => ({
            ...prev,
            email: savedEmail || prev.email,
            name: savedName,
            role: savedRole === 'polsek' ? 'polsek' : 'admin',
            polsekId: savedPolsekId || undefined,
            polsekName: savedPolsekName || undefined,
          }));
        });
      }
    }

    const fetchOperatorData = async () => {
      if (!isSupabaseConfigured || !supabase) return;
      try {
        const { data: { user }, error } = await supabase.auth.getUser();
        if (user && !error) {
          // Hanya query public.profiles jika user_metadata belum lengkap (hindari 404 console berulang)
          let profileRecord = null;
          const meta = user.user_metadata || {};
          if (!meta.role || (!meta.full_name && !meta.name)) {
            try {
              const { data: prof } = await supabase
                .from('profiles')
                .select('*')
                .eq('id', user.id)
                .maybeSingle();
              profileRecord = prof;
            } catch {
              // Abaikan jika tabel profiles belum dibuat
            }
          }

          // 2. Selesaikan role dan informasi profile secara tangguh
          const resolved = resolveUserProfile(user, profileRecord);
          setOperatorUser(resolved);

          if (typeof window !== 'undefined') {
            localStorage.setItem('bems_operator_name', resolved.name);
            localStorage.setItem('bems_operator_role', resolved.role);
          }
        }
      } catch (err) {
        console.error('Error fetching operator session:', err);
      }
    };

    // Tunda sinkronisasi sesi latar belakang agar tidak berebut bandwidth dengan fetch data dashboard awal
    const idleSyncTimer = setTimeout(() => {
      void fetchOperatorData();
    }, 600);
    return () => clearTimeout(idleSyncTimer);
  }, []);

  // Hydrate devices dari cache localStorage saat pertama kali render di browser
  // Mencegah kedipan angka total bank jadi 1 saat refresh halaman
  useEffect(() => {
    if (typeof window !== 'undefined') {
      queueMicrotask(() => {
        try {
          const cached = localStorage.getItem('bems_cached_devices');
          if (cached) {
            const parsed = JSON.parse(cached);
            if (Array.isArray(parsed) && parsed.length > 0) {
              setDevices(parsed);
            }
          }
        } catch (err) {
          console.warn('Gagal membaca cache lokal perangkat:', err);
        }
      });
    }
  }, []);

  // Fetch device & polsek states from server API secara paralel tanpa memicu kedipan atau race condition
  const fetchStatus = useCallback(async (force = false) => {
    if (isFetchingStatusRef.current && !force) return;
    isFetchingStatusRef.current = true;
    const reqSeq = ++requestSeqRef.current;
    const startEpoch = mutationEpochRef.current;
    try {
      const ts = Date.now();
      const [res, polsekRes] = await Promise.all([
        fetch(`/api/v1/devices?_t=${ts}`, {
          cache: 'no-store',
          headers: {
            'Cache-Control': 'no-cache, no-store, must-revalidate',
            'Pragma': 'no-cache',
          },
        }),
        fetch(`/api/v1/polsek?_t=${ts}`, {
          cache: 'no-store',
        }).catch(() => null),
      ]);

      // Abaikan respons polling basi yang dimulai sebelum trigger/reset terbaru atau datang terlambat (out-of-order)
      if (startEpoch !== mutationEpochRef.current || reqSeq < latestAppliedSeqRef.current) {
        return;
      }
      latestAppliedSeqRef.current = reqSeq;

      if (res.status === 401 && typeof window !== 'undefined') {
        clearAuthCookie();
        router.replace('/login');
        return;
      }

      if (res.ok) {
        const json = await res.json();
        if (json.data?.devices) {
          const now = Date.now();
          // Terapkan optimistic lock dua arah (reset & trigger) agar status tidak berkedip hilang-muncul saat polling
          const incomingDevices: Device[] = json.data.devices.map((d: Device) => {
            const uidKey = d.deviceUid.toLowerCase();
            const resetUntil = recentlyResetUidsRef.current[uidKey] || 0;
            if (resetUntil > now && d.status === 'TRIGGERED') {
              return { ...d, status: 'STANDBY' as const };
            }

            const trigLock = recentlyTriggeredUidsRef.current[uidKey];
            if (trigLock && trigLock.until > now) {
              if (d.status === 'TRIGGERED') {
                // Server DB sudah mengonfirmasi status TRIGGERED -> lepas proteksi optimistic
                delete recentlyTriggeredUidsRef.current[uidKey];
                return d;
              }
              return {
                ...d,
                status: 'TRIGGERED' as const,
                lastTriggeredAt: d.lastTriggeredAt || trigLock.triggeredAt,
              };
            }

            return d;
          });

          const devicesSig = JSON.stringify(incomingDevices);
          if (force || devicesSig !== lastDevicesSigRef.current) {
            lastDevicesSigRef.current = devicesSig;

            // Sinkronkan daftar perangkat yang berstatus TRIGGERED langsung dari server
            const serverTriggered = incomingDevices
              .filter((d) => d.status === 'TRIGGERED')
              .map((d) => d.deviceUid);

            activeEmergencyUidsRef.current = serverTriggered;
            setActiveEmergencyUids(serverTriggered);
            setDevices(incomingDevices);

            if (typeof window !== 'undefined') {
              try {
                localStorage.setItem('bems_cached_devices', devicesSig);
              } catch {}
            }

            if (serverTriggered.length === 0) {
              alarmAudio.stop();
              lastAlertedUidRef.current = null;
              dismissedAlertUidRef.current = null;
              setIsEmergencyAlertOpen(false);
              setEmergencyAlertTargetDevice(null);
              setResetTargetDevice(null);
            }
          }
        }
        if (json.data?.logs) {
          const logsSig = JSON.stringify(json.data.logs);
          if (force || logsSig !== lastLogsSigRef.current) {
            lastLogsSigRef.current = logsSig;
            setLogs(json.data.logs);
          }
        }
      }

      if (polsekRes && polsekRes.ok) {
        const polsekJson = await polsekRes.json();
        if (polsekJson.data && Array.isArray(polsekJson.data)) {
          const polsekSig = JSON.stringify(polsekJson.data);
          if (force || polsekSig !== lastPolsekSigRef.current) {
            lastPolsekSigRef.current = polsekSig;
            setPoliceStations(polsekJson.data);
          }
        }
      }
    } catch {
      // Fallback gracefully to existing state in case of network glitch
    } finally {
      isFetchingStatusRef.current = false;
    }
  }, [router]);

  // Preload komponen MapDashboard & GeoJSON saat idle agar klik tab Peta GIS Radar instan
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const warmupTimer = setTimeout(() => {
      void import('@/components/MapDashboard').catch(() => {});
      if (!(window as BemsWindowCache).__bemsBandarLampungGeoJson) {
        fetch('/bandarlampung.json')
          .then((r) => (r.ok ? r.json() : null))
          .then((data: unknown) => {
            if (data) (window as BemsWindowCache).__bemsBandarLampungGeoJson = data;
          })
          .catch(() => {});
      }
    }, 350);
    return () => clearTimeout(warmupTimer);
  }, []);

  // Supabase Realtime WebSocket subscription & Periodik Polling
  useEffect(() => {
    fetchStatus(true);

    // 1. WebSocket Realtime Supabase (untuk update sub-detik jika didukung)
    const client = supabase;
    let channel: RealtimeChannel | null = null;
    if (isSupabaseConfigured && client) {
      channel = client
        .channel('realtime:devices_and_logs')
        .on(
          'postgres_changes',
          { event: '*', schema: 'public', table: 'banks' },
          () => {
            fetchStatus();
          }
        )
        .on(
          'postgres_changes',
          { event: '*', schema: 'public', table: 'devices' },
          () => {
            fetchStatus();
          }
        )
        .on(
          'postgres_changes',
          { event: '*', schema: 'public', table: 'emergency_logs' },
          () => {
            fetchStatus();
          }
        )
        .subscribe();
    }

    // 2. Polling periodik 1.5 detik (Wajib berjalan terus agar status offline akurat seketika saat alat dicabut)
    const pollInterval = setInterval(fetchStatus, 1500);

    return () => {
      if (channel && client) {
        client.removeChannel(channel);
      }
      clearInterval(pollInterval);
    };
  }, [fetchStatus]);

  // Audio siren trigger management: Berbunyi terus-menerus selagi masih ada bank berstatus darurat
  const hasTriggered = useMemo(() => {
    return activeEmergencyUids.length > 0 || devices.some((d) => d.status === 'TRIGGERED');
  }, [activeEmergencyUids, devices]);

  useEffect(() => {
    if (hasTriggered) {
      alarmAudio.start();
    } else {
      alarmAudio.stop();
    }
  }, [hasTriggered]);

  // Siren Continuous Watchdog: Memastikan sirine dijamin 100% berbunyi keras tanpa jeda sampai admin me-reset
  useEffect(() => {
    if (!hasTriggered) return;

    const watchdog = setInterval(() => {
      if (!alarmAudio.getIsPlaying() && !alarmAudio.getMuted()) {
        alarmAudio.start();
      } else {
        alarmAudio.resumeIfSuspended();
      }
    }, 1000);

    return () => clearInterval(watchdog);
  }, [hasTriggered]);

  // Reference to current devices to prevent stale closure in event listeners
  const devicesRef = React.useRef(devices);
  React.useEffect(() => {
    devicesRef.current = devices;
  }, [devices]);

  // Otomatis Buka POPUP MERAH (EmergencyAlertModal) saat status TRIGGERED aktif
  useEffect(() => {
    const now = Date.now();
    const triggeredDev = devices.find((d) => {
      const until = recentlyResetUidsRef.current[d.deviceUid.toLowerCase()] || 0;
      return d.status === 'TRIGGERED' && until <= now;
    });

    if (triggeredDev) {
      const triggerTime =
        triggeredDev.lastTriggeredAt ||
        (triggeredDev as DeviceWithMeta).updatedAt ||
        `${triggeredDev.deviceUid}-active`;
      const isResolved = resolvedTriggerTimesRef.current.has(triggerTime);
      const isDismissed =
        triggerTime === dismissedIncidentTime ||
        dismissedAlertUidRef.current === triggeredDev.deviceUid.toLowerCase();
      // Buka panel peringatan darurat, otomatis pindah ke Peta GIS Radar & pastikan titik bahaya terlihat
      if (!isResolved && !isDismissed && triggerTime !== lastAlertedTriggerTime) {
        const isNewAlertUid = lastAlertedUidRef.current !== triggeredDev.deviceUid;
        lastAlertedUidRef.current = triggeredDev.deviceUid;
        queueMicrotask(() => {
          setEmergencyAlertTargetDevice(triggeredDev);
          setIsEmergencyAlertOpen(true);
          setLastAlertedTriggerTime(triggerTime);
          if (isNewAlertUid) {
            setActiveTab('map');
            setSearchQuery('');
            setSelectedFilter((prev) => (prev === 'STANDBY' || prev === 'OFFLINE' ? 'ALL' : prev));
          }
        });
      }
    } else {
      // Jika TIDAK ADA perangkat yang berstatus TRIGGERED (karena sudah diselesaikan oleh admin/polsek manapun)
      // Otomatis tutup popup darurat di semua layar client (dengan penjagaan state terbaru agar tidak balapan dengan trigger baru)
      queueMicrotask(() => {
        const checkNow = Date.now();
        const stillHasTriggered = devicesRef.current.some((d) => {
          const until = recentlyResetUidsRef.current[d.deviceUid.toLowerCase()] || 0;
          return d.status === 'TRIGGERED' && until <= checkNow;
        });
        if (stillHasTriggered) return;

        lastAlertedUidRef.current = null;
        dismissedAlertUidRef.current = null;
        setIsEmergencyAlertOpen(false);
        setEmergencyAlertTargetDevice(null);
        setResetTargetDevice(null);
      });
    }
  }, [devices, lastAlertedTriggerTime, dismissedIncidentTime]);

  // Handle Trigger from Simulator, Card button, or USB Serial
  const handleTriggerEmergency = async (deviceUid: string): Promise<number> => {
    const startTime = performance.now();
    const cleanUid = (deviceUid || '').trim().toLowerCase();

    // Debounce 2500ms per UID: Cegah trigger dobel jika tertekan berulang atau masuk via USB dan Wi-Fi bersamaan
    const now = Date.now();
    const lastTime = lastTriggeredTimestampRef.current[cleanUid] || 0;
    if (now - lastTime < 2500) {
      console.log('[DEBOUNCE] Mengabaikan pemicu darurat ganda untuk UID:', cleanUid);
      return 0;
    }
    lastTriggeredTimestampRef.current[cleanUid] = now;

    // Identifikasi target perangkat dan naikkan epoch mutasi agar polling in-flight sebelumnya dibatalkan
    mutationEpochRef.current += 1;
    delete recentlyResetUidsRef.current[cleanUid];

    const target =
      devicesRef.current.find((d) => d.deviceUid.toLowerCase() === cleanUid) ||
      INITIAL_DEVICES.find((d) => d.deviceUid.toLowerCase() === cleanUid) ||
      devicesRef.current[0] ||
      INITIAL_DEVICES[0];

    const triggerIso = new Date().toISOString();
    const canonicalUidKey = target.deviceUid.toLowerCase();
    delete recentlyResetUidsRef.current[canonicalUidKey];
    lastAlertedUidRef.current = target.deviceUid;
    dismissedAlertUidRef.current = null;

    // Kunci proteksi trigger 12 detik agar polling sebelum DB commit tidak menghapus status TRIGGERED
    recentlyTriggeredUidsRef.current[canonicalUidKey] = {
      until: now + 12000,
      triggeredAt: triggerIso,
    };

    // 2. KUNCI UID ke activeEmergencyUids secara instan & sinkron agar sirine TIDAK PERNAH BERHENTI sebelum admin me-reset
    if (!activeEmergencyUidsRef.current.some((u) => u.toLowerCase() === canonicalUidKey)) {
      const updated = [...activeEmergencyUidsRef.current, target.deviceUid];
      activeEmergencyUidsRef.current = updated;
      setActiveEmergencyUids(updated);
    }

    // 3. BUNYIKAN SIRINE KERAS SECARA INSTAN TANPA JEDA
    alarmAudio.start();

    // 4. Update status devices seketika di local state
    setDevices((prev) =>
      prev.map((d) =>
        d.deviceUid.toLowerCase() === canonicalUidKey
          ? { ...d, status: 'TRIGGERED' as const, lastTriggeredAt: triggerIso }
          : d
      )
    );

    setIsSimulatorOpen(false);
    setDismissedIncidentTime(null);
    setLastAlertedTriggerTime(triggerIso);
    setEmergencyAlertTargetDevice({ ...target, status: 'TRIGGERED', lastTriggeredAt: triggerIso });
    setIsEmergencyAlertOpen(true);
    setSearchQuery('');
    setSelectedFilter((prev) => (prev === 'STANDBY' || prev === 'OFFLINE' ? 'ALL' : prev));
    setActiveTab('map');

    // 5. Kirim sinyal ke server backend secara andal sebelum sinkronisasi ulang
    try {
      const triggerRes = await fetch('/api/v1/emergency/trigger', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Device-Token': 'b3m5-p0lr35t4-53cr3t-t0k3n',
        },
        body: JSON.stringify({ device_uid: target.deviceUid }),
      });

      if (triggerRes.ok) {
        void fetchStatus(true);
      }
    } catch (err) {
      console.warn('Network notice during trigger:', err);
    }

    const endTime = performance.now();
    return Math.round(endTime - startTime);
  };

  // Global Hardware USB Web Serial Stream Reader
  const startSerialReader = useCallback(async (port: SerialPortLike) => {
    if (isReadingUsbRef.current) return;
    try {
      if (!port.readable) {
        await port.open({ baudRate: 115200 });
      }
      serialPortRef.current = port;
      setIsUsbConnected(true);
      isReadingUsbRef.current = true;
      setUsbFeedbackStatus('NONE');

      const textDecoder = new TextDecoderStream();
      const readableStreamClosed = port.readable!.pipeTo(textDecoder.writable);
      readableStreamClosedRef.current = readableStreamClosed;
      const reader = textDecoder.readable.getReader();
      serialReaderRef.current = reader;

      let streamBuffer = '';

      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        if (value) {
          streamBuffer += value;
          if (streamBuffer.length > 1000) streamBuffer = streamBuffer.slice(-400);

          const lines = streamBuffer.split(/\r?\n/);
          streamBuffer = lines.pop() || '';

          for (const rawLine of lines) {
            const cleanLine = rawLine.trim();
            if (!cleanLine) continue;
            setLastRawUsbData(cleanLine);

            const upperLine = cleanLine.toUpperCase();
            if (upperLine.includes('PANIC:') || upperLine.includes('TRIGGER:')) {
              const match = cleanLine.match(/PANIC:([A-Za-z0-9_-]+)/i) || cleanLine.match(/TRIGGER:([A-Za-z0-9_-]+)/i);
              if (match) {
                const targetUid = match[1].trim();
                setUsbButtonCount((prev) => prev + 1);
                setUsbFeedbackStatus('SUCCESS');
                // LANGSUNG PICU POPUP MERAH KE LAYAR SEKETIKA (0 MILIDETIK)
                void triggerHandlerRef.current(targetUid);
              }
            } else if (upperLine.includes('HEARTBEAT:')) {
              const match = cleanLine.match(/HEARTBEAT:([A-Za-z0-9_-]+)/i);
              if (match) {
                heartbeatHandlerRef.current(match[1].trim()).catch(() => {});
              }
            }
          }
        }
      }
    } catch (err: unknown) {
      console.warn('Web Serial global notice:', err instanceof Error ? err.message : err);
    } finally {
      setIsUsbConnected(false);
      isReadingUsbRef.current = false;
      serialPortRef.current = null;
      serialReaderRef.current = null;
      readableStreamClosedRef.current = null;
    }
  }, []);

  const handleConnectUsbGlobal = async () => {
    const serialApi = typeof navigator !== 'undefined' ? (navigator as SerialNavigator).serial : undefined;
    if (!serialApi) {
      alert('Browser Anda belum mendukung Web Serial API. Gunakan browser Google Chrome atau Microsoft Edge terbaru.');
      return;
    }

    // Jika sedang terhubung, klik ini akan MELEPAS port agar Arduino IDE bisa upload tanpa error
    if (isUsbConnected) {
      try {
        if (serialReaderRef.current) {
          await serialReaderRef.current.cancel().catch(() => {});
        }
        if (readableStreamClosedRef.current) {
          await readableStreamClosedRef.current.catch(() => {});
        }
        if (serialPortRef.current) {
          await serialPortRef.current.close().catch(() => {});
        }
      } catch (err) {
        console.warn('Error releasing port:', err);
      } finally {
        setIsUsbConnected(false);
        isReadingUsbRef.current = false;
        serialPortRef.current = null;
        serialReaderRef.current = null;
        readableStreamClosedRef.current = null;
      }
      return;
    }

    try {
      // 1. Coba pakai port yang sudah pernah diizinkan sebelumnya agar langsung tersambung 1-klik
      const existingPorts = await serialApi.getPorts().catch(() => []);
      let port = existingPorts && existingPorts.length > 0 ? existingPorts[0] : null;

      // 2. Jika belum ada port terdaftar, buka pemilih port browser
      if (!port) {
        port = await serialApi.requestPort();
      }

      await startSerialReader(port);
    } catch (e: unknown) {
      console.warn('User cancelled port picker or port busy:', e instanceof Error ? e.message : e);
    }
  };

  // Koneksi port USB hanya dilakukan saat tombol Sambungkan USB diklik secara manual
  // agar port COM8 tidak terkunci saat pengguna ingin upload di Arduino IDE

  // Handle Heartbeat from Simulator
  const handleHeartbeat = async (deviceUid: string) => {
    await fetch('/api/v1/emergency/heartbeat', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Device-Token': 'b3m5-p0lr35t4-53cr3t-t0k3n',
      },
      body: JSON.stringify({
        device_uid: deviceUid,
        rssi: -55,
        battery_level: 95,
      }),
    });
    await fetchStatus();
  };

  // Sinkronkan ref handler terbaru di dalam effect agar USB Web Serial tidak memakai closure lama
  useEffect(() => {
    triggerHandlerRef.current = handleTriggerEmergency;
    heartbeatHandlerRef.current = handleHeartbeat;
  });

  // Handle Reset from Operator Modal - SATU-SATUNYA TITIK PENGHENTIAN SIRINE OLEH ADMIN
  const handleConfirmReset = async (deviceUid: string, operatorName: string, notes: string) => {
    const cleanUid = (deviceUid || '').trim().toLowerCase();
    const now = Date.now();

    // 1. Batalkan proteksi trigger & polling basi sebelum reset, lalu pasang kunci reset 8 detik
    const resetEpoch = ++mutationEpochRef.current;
    delete recentlyTriggeredUidsRef.current[cleanUid];
    lastAlertedUidRef.current = null;
    dismissedAlertUidRef.current = null;
    recentlyResetUidsRef.current[cleanUid] = now + 8000;

    // 2. Tandai timestamp pemicu darurat saat ini sebagai sudah diselesaikan agar popup TIDAK PERNAH memantul / muncul lagi
    const currentDev = devicesRef.current.find((d) => d.deviceUid.toLowerCase() === cleanUid);
    const currentTriggerTime =
      currentDev?.lastTriggeredAt ||
      (currentDev as DeviceWithMeta | undefined)?.updatedAt ||
      `${cleanUid}-active`;
    resolvedTriggerTimesRef.current.add(currentTriggerTime);
    setDismissedIncidentTime(currentTriggerTime);
    setLastAlertedTriggerTime(currentTriggerTime);

    // 3. Lepaskan kunci dari daftar insiden aktif secara instan dan sinkron
    const remainingUids = activeEmergencyUidsRef.current.filter((u) => u.toLowerCase() !== cleanUid);
    activeEmergencyUidsRef.current = remainingUids;
    setActiveEmergencyUids(remainingUids);

    // 4. Periksa apakah masih ada perangkat lain yang statusnya TRIGGERED
    const remainingInDevices = devicesRef.current.some(
      (d) => d.status === 'TRIGGERED' && d.deviceUid.toLowerCase() !== cleanUid
    );

    // 5. Sirine & Modal HANYA berhenti jika SEMUA insiden darurat sudah di-reset oleh admin
    if (remainingUids.length === 0 && !remainingInDevices) {
      alarmAudio.stop();
      setIsEmergencyAlertOpen(false);
      setEmergencyAlertTargetDevice(null);
    }
    setResetTargetDevice(null);

    // 6. Kembalikan status perangkat ke STANDBY di local state seketika
    setDevices((prev) =>
      prev.map((d) =>
        d.deviceUid.toLowerCase() === cleanUid
          ? { ...d, status: 'STANDBY' as const }
          : d
      )
    );

    // 7. Jika port USB sedang terhubung, kirim sinyal RESET ke hardware ESP32 agar LED mati
    if (serialPortRef.current?.writable) {
      try {
        const writer = serialPortRef.current.writable.getWriter();
        await writer.write(new TextEncoder().encode(`RESET:${deviceUid}\n`));
        writer.releaseLock();
      } catch (err) {
        console.warn('Gagal mengirim sinyal RESET ke USB serial:', err);
      }
    }

    // 8. Kirim sinyal reset ke backend secara non-blocking agar UI langsung bebas jeda
    void fetch('/api/v1/emergency/reset', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        device_uid: deviceUid,
        operator_name: operatorName,
        resolution_notes: notes,
      }),
    })
      .then(() => {
        if (resetEpoch === mutationEpochRef.current) {
          void fetchStatus(true);
        }
      })
      .catch(() => {});
  };

  // Membersihkan seluruh jejak audit log insiden (Khusus Super Admin SPKT)
  const handleClearLogs = async () => {
    if (operatorUser.role !== 'admin') {
      alert('Akses Ditolak: Role Polsek tidak memiliki hak akses menghapus jejak audit log insiden.');
      return;
    }
    try {
      const res = await fetch('/api/v1/logs', {
        method: 'DELETE',
      });
      if (res.ok) {
        setLogs([]);
      }
    } catch (err) {
      console.error('Error clearing logs:', err);
    }
  };

  // Filtered & Sorted Devices (Triggered cards always pinned at top)
  const filteredDevices = useMemo(() => {
    const result = devices.filter((d) => {
      // Status filter
      if (selectedFilter !== 'ALL' && d.status !== selectedFilter) {
        return false;
      }
      // Search filter
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        return (
          d.bank.name.toLowerCase().includes(q) ||
          d.bank.branchName.toLowerCase().includes(q) ||
          d.bank.address.toLowerCase().includes(q) ||
          d.deviceUid.toLowerCase().includes(q)
        );
      }
      return true;
    });

    // Sort order: TRIGGERED first, then OFFLINE, then STANDBY
    result.sort((a, b) => {
      if (a.status === 'TRIGGERED' && b.status !== 'TRIGGERED') return -1;
      if (b.status === 'TRIGGERED' && a.status !== 'TRIGGERED') return 1;
      if (a.status === 'OFFLINE' && b.status !== 'OFFLINE') return -1;
      if (b.status === 'OFFLINE' && a.status !== 'OFFLINE') return 1;
      return a.bank.name.localeCompare(b.bank.name);
    });

    return result;
  }, [devices, selectedFilter, searchQuery]);

  // Data peta tidak terpengaruh kolom pencarian teks Ruang Pantau agar titik darurat selalu muncul di peta
  const mapDevices = useMemo(() => {
    if (selectedFilter === 'ALL') return devices;
    return devices.filter((d) => d.status === selectedFilter);
  }, [devices, selectedFilter]);

  const triggeredCount = devices.filter((d) => d.status === 'TRIGGERED').length;

  return (
    <div
      className="relative flex h-screen sm:h-screen min-h-[100dvh] max-h-[100dvh] bg-[#071320] text-slate-100 overflow-hidden font-sans animate-view-transition"
      style={{
        backgroundImage:
          'radial-gradient(ellipse at 14% 6%, rgba(16, 42, 67, 0.85) 0%, rgba(9, 27, 46, 0.92) 40%, #071320 75%, #050E18 100%)',
      }}
    >
      {/* Fullscreen Red Strobe Flashing Emergency Alert (Layar Berkedip Merah Darurat) */}
      {hasTriggered && (
        <div
          className="fixed inset-0 pointer-events-none z-[85] border-[10px] sm:border-[16px] animate-screen-strobe transition-all"
          aria-hidden="true"
        />
      )}

      {/* Sidebar Deep Navy & Amber Executive */}
      <Sidebar
        activeTab={activeTab}
        setActiveTab={(tab) => {
          if (tab === 'simulator') {
            setIsSimulatorOpen(true);
          } else {
            setActiveTab(tab);
          }
        }}
        triggeredCount={triggeredCount}
        polsekCount={policeStations.length}
        operatorName={operatorUser.name}
        operatorRole={
          operatorUser.role === 'admin'
            ? `Piket SPKT • ${operatorUser.email}`
            : `Piket Wilayah • ${operatorUser.polsekName || operatorUser.email}`
        }
        operatorEmail={operatorUser.email}
        userRole={operatorUser.role}
        onUpdateName={(newName) => {
          setOperatorUser((prev) => ({ ...prev, name: newName }));
        }}
        isMobileOpen={isMobileMenuOpen}
        onCloseMobile={() => setIsMobileMenuOpen(false)}
      />

      {/* Main Container */}
      <div className="flex-1 flex flex-col h-full min-w-0 overflow-hidden">
        {/* Header Bar */}
        <Header
          onOpenSimulator={() => setIsSimulatorOpen(true)}
          hasActiveAlarm={hasTriggered}
          isUsbConnected={isUsbConnected}
          onConnectUsb={handleConnectUsbGlobal}
          onToggleMobileMenu={() => setIsMobileMenuOpen(true)}
        />

        {/* Content View */}
        <main className={`flex-1 overflow-y-auto ${activeTab === 'map' ? 'p-2 sm:p-4 lg:p-5 pb-20 lg:pb-5' : 'px-3 py-3 sm:px-5 sm:py-5 lg:px-6 lg:py-6 pb-24 lg:pb-6'}`}>
          <div className="w-full max-w-none mx-auto">
            {/* Tab: Ruang Pantau */}
            {activeTab === 'monitoring' && (
              <div key="monitoring" className="animate-view-transition">
                {/* USB Reconnect Helper Alert if not connected (Khusus Desktop/Laptop) */}
                {!isUsbConnected && (
                  <div className="hidden md:flex mb-4 sm:mb-5 px-4 py-3 sm:px-5 sm:py-3.5 rounded-3xl bg-gradient-to-br from-[#0B2038] via-[#091B2E] to-[#061322] text-white flex-col sm:flex-row sm:items-center justify-between gap-3 border border-white/15 shadow-[0_14px_34px_rgba(0,0,0,0.45)]">
                    <div className="flex items-center gap-3">
                      <div className="w-9 h-9 rounded-xl bg-amber-500/15 text-amber-400 flex items-center justify-center shrink-0 border border-amber-400/35">
                        <Cable className="w-5 h-5" />
                      </div>
                      <div className="text-sm sm:text-[15px] leading-relaxed">
                        <span className="font-bold text-amber-300">Status Alat Fisik ESP32:</span>{' '}
                        <span className="text-slate-100">
                          Setelah cabut-pasang kabel USB / upload Arduino, klik tombol di samping agar browser mendengarkan port COM8 dan popup merah otomatis muncul saat tombol ditekan.
                        </span>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={handleConnectUsbGlobal}
                      className="px-5 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 active:scale-95 text-slate-950 text-sm font-black transition-all shadow-lg shadow-amber-500/20 border border-amber-300 shrink-0 flex items-center gap-2 justify-center cursor-pointer"
                    >
                      <Cable className="w-4 h-4 text-slate-950" />
                      <span>Sambungkan COM8</span>
                    </button>
                  </div>
                )}

                {/* Active Emergency Alert Tactical Callout HUD */}
                {triggeredCount > 0 && (() => {
                  const primaryTriggered = devices.find((d) => d.status === 'TRIGGERED');
                  const bankLat = primaryTriggered?.bank?.latitude ?? -5.429;
                  const bankLng = primaryTriggered?.bank?.longitude ?? 105.261;
                  const straightDist = calculateDistanceKm(POLRESTA_HQ_POSITION, [bankLat, bankLng]);
                  const roadDistKm = Math.round(straightDist * 1.28 * 10) / 10;
                  const etaMinutes = Math.max(2, Math.round((roadDistKm / 48) * 60));
                  const googleMapsUrl = `https://www.google.com/maps/dir/?api=1&origin=${POLRESTA_HQ_POSITION[0]},${POLRESTA_HQ_POSITION[1]}&destination=${bankLat},${bankLng}&travelmode=driving`;

                  return (
                    <div className="mb-3.5 sm:mb-6 p-3.5 sm:p-5 rounded-2xl bg-red-600 text-white shadow-xl shadow-red-600/25 border-2 border-red-500 relative overflow-hidden">
                      <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-3 sm:gap-4">
                        {/* Left: Emergency Status & Bank Info */}
                        <div className="flex items-start gap-3 sm:gap-4">
                          <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-xl sm:rounded-2xl bg-white text-red-600 flex items-center justify-center shadow-md shrink-0">
                            <AlertTriangle className="w-5 h-5 sm:w-6 sm:h-6 text-red-600 animate-bounce" />
                          </div>

                          <div className="space-y-1 min-w-0">
                            <div className="flex items-center gap-1.5 sm:gap-2 flex-wrap">
                              <span className="px-2 sm:px-2.5 py-0.5 rounded-full text-[9px] sm:text-[10px] font-black uppercase tracking-wider bg-red-800 text-white shadow-xs flex items-center gap-1">
                                <span className="w-1.5 h-1.5 rounded-full bg-white"></span>
                                PERINGATAN DARURAT: {triggeredCount} BANK BAHAYA
                              </span>
                              {primaryTriggered && (
                                <span className="text-[10px] sm:text-[11px] font-mono font-bold text-red-100 bg-red-700 px-1.5 sm:px-2 py-0.5 rounded border border-red-500">
                                  UID: {primaryTriggered.deviceUid}
                                </span>
                              )}
                            </div>

                            {primaryTriggered && (
                              <div className="text-sm">
                                <h4 className="font-extrabold text-base sm:text-lg text-white truncate">
                                  {primaryTriggered.bank.name} • {primaryTriggered.bank.branchName}
                                </h4>
                                <p className="text-red-100 text-xs sm:text-sm font-medium line-clamp-1 mt-0.5">
                                  {primaryTriggered.bank.address}
                                </p>
                              </div>
                            )}

                            {/* Telepon darurat & estimasi jarak */}
                            {primaryTriggered && (
                              <div className="flex flex-wrap items-center gap-2 sm:gap-3 text-sm pt-0.5">
                                {primaryTriggered.bank.emergencyContact &&
                                primaryTriggered.bank.emergencyContact.trim() !== '-' ? (
                                  <a
                                    href={`tel:${primaryTriggered.bank.emergencyContact.split('/')[0].trim()}`}
                                    className="inline-flex items-center gap-1 font-mono font-bold text-emerald-800 bg-white hover:bg-emerald-50 px-3 py-1 rounded-lg shadow-xs text-xs sm:text-sm"
                                    title="Panggil langsung kontak darurat bank"
                                  >
                                    <PhoneCall className="w-3.5 h-3.5 text-emerald-600" />
                                    <span>{primaryTriggered.bank.emergencyContact}</span>
                                  </a>
                                ) : (
                                  <span className="inline-flex items-center gap-1 font-mono font-semibold text-red-100 bg-red-800/70 px-3 py-1 rounded-lg text-xs sm:text-sm">
                                    <PhoneCall className="w-3.5 h-3.5 text-red-200" />
                                    <span>Kontak belum diatur</span>
                                  </span>
                                )}
                                <span className="text-red-100 font-mono font-semibold flex items-center gap-1 text-xs sm:text-sm">
                                  <Car className="w-3.5 h-3.5 text-white" />
                                  <span>{roadDistKm} km (~{etaMinutes} min)</span>
                                </span>
                              </div>
                            )}
                          </div>
                        </div>

                        {/* Right: Quick Action Buttons */}
                        <div className="flex flex-wrap items-center gap-2 shrink-0 pt-2 lg:pt-0 border-t border-red-500/60 lg:border-t-0">
                          {/* Tombol Utama: Tangani & Reset */}
                          <button
                            type="button"
                            onClick={() => {
                              if (primaryTriggered) {
                                setResetTargetDevice(primaryTriggered);
                              }
                            }}
                            className="flex-1 sm:flex-none px-3.5 sm:px-4 py-2 sm:py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-900 text-xs font-black transition-all shadow-md active:scale-95 flex items-center justify-center gap-1.5 cursor-pointer"
                            title="Selesaikan dan reset status darurat bank ini"
                          >
                            <ShieldCheck className="w-4 h-4 text-slate-900" />
                            <span>Tangani & Reset</span>
                          </button>

                          {/* Tombol GPS Google Maps */}
                          <a
                            href={googleMapsUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="px-3 py-2 sm:py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold transition-all shadow-md flex items-center justify-center gap-1.5 active:scale-95 border border-slate-700"
                            title="Buka rute Google Maps GPS langsung"
                          >
                            <ExternalLink className="w-3.5 h-3.5 text-emerald-400" />
                            <span>GPS</span>
                          </a>

                          {/* Tombol Detail SOP */}
                          <button
                            type="button"
                            onClick={() => {
                              if (primaryTriggered) {
                                setEmergencyAlertTargetDevice(primaryTriggered);
                                setIsEmergencyAlertOpen(true);
                              }
                            }}
                            className="px-3 py-2 sm:py-2.5 rounded-xl bg-white text-red-700 hover:bg-red-50 text-xs font-black transition-all shadow-md active:scale-95 cursor-pointer"
                          >
                            SOP
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })()}

                {/* Stat Metric Cards */}
                <StatSummary
                  devices={devices}
                  selectedFilter={selectedFilter}
                  onSelectFilter={setSelectedFilter}
                />

                {/* Filter & Search Bar */}
                <div className="space-y-3 mb-4 sm:mb-6">
                  {/* Baris 1: Pencarian & Tambah Bank */}
                  <div className="flex items-center gap-2.5 sm:gap-3">
                    <div className="relative flex-1">
                      <Search className="w-4 h-4 sm:w-5 sm:h-5 text-slate-300 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        type="text"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        placeholder="Cari bank, cabang, alamat..."
                        className="w-full pl-11 pr-10 py-3 rounded-xl border border-white/20 text-sm sm:text-base text-white placeholder-slate-400 bg-[#061322] focus:outline-hidden focus:ring-2 focus:ring-amber-400 focus:border-amber-400 shadow-inner transition-all"
                      />
                      {searchQuery && (
                        <button
                          type="button"
                          onClick={() => setSearchQuery('')}
                          className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 rounded-lg text-slate-300 hover:text-white hover:bg-white/10 transition-all cursor-pointer active:scale-90"
                          title="Bersihkan pencarian"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      )}
                    </div>

                    {/* Tombol Tambah Bank Mitra / Polsek */}
                    <button
                      onClick={() => {
                        setAddModalEntityType('BANK');
                        setIsAddBankOpen(true);
                      }}
                      className="flex items-center gap-2 px-5 py-3 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-sm sm:text-base font-black transition-all shadow-lg shadow-amber-500/20 active:scale-95 whitespace-nowrap border border-amber-300 cursor-pointer shrink-0"
                      title="Tambah Bank Mitra Baru atau Kantor Polsek (Server)"
                    >
                      <PlusCircle className="w-4 h-4 sm:w-5 sm:h-5 text-slate-950" />
                      <span className="hidden xs:inline">Tambah Bank</span>
                      <span className="xs:hidden">+ Bank</span>
                    </button>
                  </div>

                  {/* Baris 2: Filter Chips Horizontal Scrollable */}
                  <div className="flex items-center gap-2 overflow-x-auto w-full pb-0.5 no-scrollbar">
                    <span className="text-xs sm:text-sm font-bold text-slate-200 uppercase tracking-wider flex items-center gap-1.5 mr-1 shrink-0">
                      <Filter className="w-4 h-4 text-amber-400" />
                      Filter:
                    </span>
                    {(['ALL', 'STANDBY', 'TRIGGERED', 'OFFLINE'] as const).map((filterKey) => (
                      <button
                        key={filterKey}
                        onClick={() => setSelectedFilter(filterKey)}
                        className={`px-4 sm:px-5 py-2 rounded-full text-xs sm:text-sm font-semibold transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                          selectedFilter === filterKey
                            ? 'bg-amber-500 text-slate-950 border border-amber-300 shadow-[0_0_16px_rgba(245,158,11,0.28)] font-black'
                            : 'bg-[#091B2E] border border-white/20 text-slate-200 hover:text-white hover:border-amber-400/50 hover:bg-[#0D253E]'
                        }`}
                      >
                        {filterKey === 'ALL'
                          ? 'Semua Status'
                          : filterKey === 'STANDBY'
                          ? 'Aman (Standby)'
                          : filterKey === 'TRIGGERED'
                          ? '🚨 Bahaya'
                          : 'Terputus (Offline)'}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Grid Kartu Bank */}
                {filteredDevices.length === 0 ? (
                  <div className="bg-gradient-to-br from-[#0B2038] via-[#091B2E] to-[#061322] rounded-3xl p-8 sm:p-12 text-center border border-white/20 shadow-[0_14px_34px_rgba(0,0,0,0.45)]">
                    <p className="text-lg font-bold text-white">Tidak ada data bank yang cocok</p>
                    <p className="text-sm sm:text-base text-slate-200 mt-1">
                      Coba ubah filter status atau kata kunci pencarian Anda.
                    </p>
                  </div>
                ) : (
                  <div
                    className={`grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 ${
                      filteredDevices.length > 3 ? '2xl:grid-cols-4' : ''
                    } gap-4 sm:gap-5`}
                  >
                    {filteredDevices.map((device) => (
                      <BankCard
                        key={device.id}
                        device={device}
                        onReset={(d) => setResetTargetDevice(d)}
                        onSimulateTrigger={(uid) => handleTriggerEmergency(uid)}
                        onRefresh={() => fetchStatus(true)}
                        canDelete={operatorUser.role === 'admin'}
                      />
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Tab: Peta GIS Radar */}
            {activeTab === 'map' && (
              <div key="map" className="space-y-3.5 animate-view-transition">
                {/* Header & Filter Peta Ringkas agar Ruang Peta Maksimal */}
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 bg-gradient-to-br from-[#0B2038] via-[#091B2E] to-[#061322] px-4 py-3.5 sm:px-5 sm:py-4 rounded-3xl border border-white/15 shadow-[0_14px_34px_rgba(0,0,0,0.45)]">
                  <div>
                    <div className="flex items-center gap-3">
                      <div className="w-9 h-9 rounded-xl bg-amber-500/15 border border-amber-400/35 flex items-center justify-center text-amber-400 shrink-0">
                        <MapIcon className="w-4 h-4 text-amber-400" />
                      </div>
                      <div>
                        <h3 className="text-lg sm:text-xl font-bold text-white leading-tight">
                          <span className="text-amber-300">Peta GIS Radar</span> &amp; Sebaran Bank Mitra
                        </h3>
                        <p className="text-xs sm:text-sm text-slate-200 mt-0.5">
                          Monitoring geospasial titik lokasi teller bank dan rute armada respon cepat Polresta Bandar Lampung
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2.5">
                    {/* Filter Status Bank di Peta */}
                    <div className="flex items-center gap-1 p-1 bg-[#061322] rounded-full border border-white/20">
                      {(['ALL', 'TRIGGERED', 'STANDBY', 'OFFLINE'] as const).map((filter) => (
                        <button
                          key={filter}
                          onClick={() => setSelectedFilter(filter)}
                          className={`px-3.5 py-1.5 rounded-full text-xs sm:text-sm font-semibold transition-all cursor-pointer ${
                            selectedFilter === filter
                              ? 'bg-amber-500 text-slate-950 shadow-sm font-black'
                              : 'text-slate-200 hover:text-white'
                          }`}
                        >
                          {filter === 'ALL'
                            ? 'Semua'
                            : filter === 'STANDBY'
                            ? 'Standby'
                            : filter === 'TRIGGERED'
                            ? '🚨 Bahaya'
                            : 'Offline'}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Area Peta GIS Interaktif + Panel Peringatan Darurat Berdampingan */}
                {(() => {
                  const showSideAlert = Boolean(isEmergencyAlertOpen && emergencyAlertTargetDevice);
                  return (
                    <div
                      className={
                        showSideAlert
                          ? 'grid grid-cols-1 lg:grid-cols-12 gap-3.5 sm:gap-4 items-stretch'
                          : 'w-full'
                      }
                    >
                      {/* Kiri / Penuh: Peta GIS Interaktif */}
                      <div
                        className={`${
                          showSideAlert ? 'lg:col-span-7 xl:col-span-8' : 'w-full'
                        } relative z-0 isolate bg-[#091B2E] rounded-3xl border border-white/15 p-1.5 sm:p-2 shadow-[0_16px_40px_rgba(0,0,0,0.5)] overflow-hidden`}
                        style={{ isolation: 'isolate' }}
                      >
                        <MapWrapper
                          height="clamp(650px, calc(100dvh - 185px), 980px)"
                          banks={mapDevices.map((device) => {
                            const rawLat = Number(device.bank?.latitude);
                            const rawLng = Number(device.bank?.longitude);
                            return {
                              id: device.id,
                              name: device.bank?.name || 'Bank Tidak Diketahui',
                              code: device.bank?.code || '-',
                              branch: device.bank?.branchName || '-',
                              address: device.bank?.address || '-',
                              phone: device.bank?.emergencyContact || '-',
                              status: device.status === 'TRIGGERED' ? 'Bahaya' : 'Aman',
                              position: [
                                Number.isFinite(rawLat) ? rawLat : -5.418,
                                Number.isFinite(rawLng) ? rawLng : 105.258,
                              ] as [number, number],
                              deviceUid: device.deviceUid,
                              policeSector: device.bank?.policeSector || 'Polresta Bandar Lampung',
                              lastUpdate: device.lastHeartbeatAt
                                ? new Date(device.lastHeartbeatAt).toLocaleTimeString('id-ID') + ' WIB'
                                : 'Belum ada data',
                            };
                          })}
                          policeStations={policeStations}
                        />
                      </div>

                      {/* Kanan: Panel Peringatan Darurat Berdampingan dengan Maps */}
                      {showSideAlert && (
                        <div className="lg:col-span-5 xl:col-span-4 min-h-0">
                          <EmergencyAlertModal
                            variant="panel"
                            device={emergencyAlertTargetDevice}
                            isOpen={true}
                            onClose={() => {
                              setIsEmergencyAlertOpen(false);
                              if (emergencyAlertTargetDevice?.deviceUid) {
                                dismissedAlertUidRef.current = emergencyAlertTargetDevice.deviceUid.toLowerCase();
                              }
                              const currentTriggerTime =
                                emergencyAlertTargetDevice?.lastTriggeredAt ||
                                (emergencyAlertTargetDevice as DeviceWithMeta | null)?.updatedAt ||
                                `${emergencyAlertTargetDevice?.deviceUid}-active`;
                              setDismissedIncidentTime(currentTriggerTime);
                            }}
                            onOpenReset={(d) => {
                              setResetTargetDevice(d);
                            }}
                          />
                        </div>
                      )}
                    </div>
                  );
                })()}
              </div>
            )}

            {/* Tab: Direktori Bank Mitra */}
            {activeTab === 'banks' && (
              <div key="banks" className="animate-view-transition">
                <DirectoryView
                  devices={devices}
                  policeStations={policeStations}
                  onRefresh={() => fetchStatus(true)}
                />
              </div>
            )}

            {/* Tab: Server Polsek */}
            {activeTab === 'polsek' && (
              <div key="polsek" className="animate-view-transition">
                <PolsekView
                  policeStations={policeStations}
                  onRefresh={() => fetchStatus(true)}
                  onOpenAddPolsek={() => {
                    setAddModalEntityType('POLSEK');
                    setIsAddBankOpen(true);
                  }}
                  userRole={operatorUser.role}
                />
              </div>
            )}

            {/* Tab: Riwayat Log */}
            {activeTab === 'history' && (
              <div key="history" className="animate-view-transition">
                <IncidentHistoryView
                  logs={logs}
                  onClearLogs={operatorUser.role === 'admin' ? handleClearLogs : undefined}
                  canDelete={operatorUser.role === 'admin'}
                />
              </div>
            )}
          </div>
        </main>
      </div>

      {/* Modal Tindak Lanjut / Reset */}
      <ResetModal
        device={resetTargetDevice}
        isOpen={Boolean(resetTargetDevice)}
        onClose={() => setResetTargetDevice(null)}
        onConfirm={handleConfirmReset}
        defaultOperatorName={operatorUser.name}
      />

      {/* Modal Simulator IoT ESP32-C3 */}
      <IoTSimulatorModal
        devices={devices}
        isOpen={isSimulatorOpen}
        onClose={() => setIsSimulatorOpen(false)}
        onTrigger={handleTriggerEmergency}
        onHeartbeat={handleHeartbeat}
        isUsbConnected={isUsbConnected}
        onConnectUsb={handleConnectUsbGlobal}
        buttonCount={usbButtonCount}
        feedbackStatus={usbFeedbackStatus}
        lastRawData={lastRawUsbData}
        onResetButtonCount={() => {
          setUsbButtonCount(0);
          setUsbFeedbackStatus('NONE');
          setLastRawUsbData('-');
        }}
      />

      {/* Modal Registrasi Bank Mitra & Perangkat IoT */}
      <AddBankModal
        isOpen={isAddBankOpen}
        initialEntityType={addModalEntityType}
        onClose={() => setIsAddBankOpen(false)}
        onSuccess={() => {
          fetchStatus(true);
        }}
      />

      {/* POPUP MERAH: Fallback Modal Peringatan Darurat saat operator membuka tab selain Peta */}
      <EmergencyAlertModal
        device={emergencyAlertTargetDevice}
        isOpen={isEmergencyAlertOpen && activeTab !== 'map'}
        onClose={() => {
          setIsEmergencyAlertOpen(false);
          if (emergencyAlertTargetDevice?.deviceUid) {
            dismissedAlertUidRef.current = emergencyAlertTargetDevice.deviceUid.toLowerCase();
          }
          const currentTriggerTime =
            emergencyAlertTargetDevice?.lastTriggeredAt ||
            (emergencyAlertTargetDevice as DeviceWithMeta | null)?.updatedAt ||
            `${emergencyAlertTargetDevice?.deviceUid}-active`;
          setDismissedIncidentTime(currentTriggerTime);
        }}
        onOpenReset={(d) => {
          setIsEmergencyAlertOpen(false);
          setResetTargetDevice(d);
        }}
        onViewMap={() => {
          setActiveTab('map');
        }}
      />

      {/* Mobile Bottom Navigation Bar (Khusus Smartphone / Layar < lg) */}
      <nav className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-[#091B2E]/95 backdrop-blur-md border-t border-white/15 text-white px-2 py-1.5 shadow-[0_-8px_28px_rgba(0,0,0,0.65)] flex items-center justify-around select-none">
        <button
          type="button"
          onClick={() => setActiveTab('monitoring')}
          className={`flex flex-col items-center justify-center py-1 px-2.5 rounded-xl transition-all cursor-pointer min-w-[54px] relative active:scale-95 ${
            activeTab === 'monitoring' ? 'text-amber-400 font-bold bg-amber-500/15' : 'text-blue-200/70 hover:text-white'
          }`}
        >
          <div className="relative">
            <Radio className="w-5 h-5" />
            {triggeredCount > 0 && (
              <span className="absolute -top-1 -right-1.5 w-2.5 h-2.5 rounded-full bg-rose-600 animate-ping" />
            )}
            {triggeredCount > 0 && (
              <span className="absolute -top-1 -right-1.5 w-2.5 h-2.5 rounded-full bg-rose-600" />
            )}
          </div>
          <span className="text-[10px] tracking-tight mt-0.5">Pantau</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('map')}
          className={`flex flex-col items-center justify-center py-1 px-2.5 rounded-xl transition-all cursor-pointer min-w-[54px] active:scale-95 ${
            activeTab === 'map' ? 'text-amber-400 font-bold bg-amber-500/15' : 'text-blue-200/70 hover:text-white'
          }`}
        >
          <MapIcon className="w-5 h-5" />
          <span className="text-[10px] tracking-tight mt-0.5">Peta</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('banks')}
          className={`flex flex-col items-center justify-center py-1 px-2.5 rounded-xl transition-all cursor-pointer min-w-[54px] active:scale-95 ${
            activeTab === 'banks' ? 'text-amber-400 font-bold bg-amber-500/15' : 'text-blue-200/70 hover:text-white'
          }`}
        >
          <Building2 className="w-5 h-5" />
          <span className="text-[10px] tracking-tight mt-0.5">Bank</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('polsek')}
          className={`flex flex-col items-center justify-center py-1 px-2.5 rounded-xl transition-all cursor-pointer min-w-[54px] active:scale-95 ${
            activeTab === 'polsek' ? 'text-amber-400 font-bold bg-amber-500/15' : 'text-blue-200/70 hover:text-white'
          }`}
        >
          <ShieldCheck className="w-5 h-5" />
          <span className="text-[10px] tracking-tight mt-0.5">Polsek</span>
        </button>

        <button
          type="button"
          onClick={() => setIsMobileMenuOpen(true)}
          className="flex flex-col items-center justify-center py-1 px-2.5 rounded-xl text-blue-200/70 hover:text-white transition-all cursor-pointer min-w-[54px] active:scale-95"
        >
          <Menu className="w-5 h-5" />
          <span className="text-[10px] tracking-tight mt-0.5">Menu</span>
        </button>
      </nav>
    </div>
  );
}
