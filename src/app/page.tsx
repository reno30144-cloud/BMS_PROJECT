'use client';

import React, { useState, useEffect, useCallback, useMemo } from 'react';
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
import { AlertTriangle, Filter, Search, Radio, LayoutGrid, Map as MapIcon, PlusCircle, Cable, Navigation, PhoneCall, ExternalLink, Car, Volume2, ShieldCheck, Menu, Building2, History } from 'lucide-react';
import { MapWrapper } from '@/components/MapWrapper';
import { AddBankModal } from '@/components/AddBankModal';
import { EmergencyAlertModal } from '@/components/EmergencyAlertModal';
import { POLRESTA_HQ_POSITION, calculateDistanceKm } from '@/lib/geo-utils';

export default function DashboardPage() {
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
  const [emergencyAlertTargetDevice, setEmergencyAlertTargetDevice] = useState<Device | null>(null);
  const [isEmergencyAlertOpen, setIsEmergencyAlertOpen] = useState(false);
  const [lastAlertedTriggerTime, setLastAlertedTriggerTime] = useState<string | null>(null);
  const [dismissedIncidentTime, setDismissedIncidentTime] = useState<string | null>(null);

  // Kunci penahan pemulihan status: Mencegah race condition polling saat admin baru saja me-reset insiden
  const recentlyResetUidsRef = React.useRef<{ [uid: string]: number }>({});
  const resolvedTriggerTimesRef = React.useRef<Set<string>>(new Set());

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
  const serialPortRef = React.useRef<any>(null);
  const serialReaderRef = React.useRef<any>(null);
  const readableStreamClosedRef = React.useRef<Promise<void> | null>(null);
  const lastTriggeredTimestampRef = React.useRef<{ [key: string]: number }>({});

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
        setOperatorUser((prev) => ({
          ...prev,
          email: savedEmail || prev.email,
          name: savedName,
          role: savedRole === 'polsek' ? 'polsek' : 'admin',
          polsekId: savedPolsekId || undefined,
          polsekName: savedPolsekName || undefined,
        }));
      }
    }

    const fetchOperatorData = async () => {
      if (!isSupabaseConfigured || !supabase) return;
      try {
        const { data: { user }, error } = await supabase.auth.getUser();
        if (user && !error) {
          // 1. Coba ambil profile dari tabel public.profiles di database
          let profileRecord = null;
          try {
            const { data: prof } = await supabase
              .from('profiles')
              .select('*')
              .eq('id', user.id)
              .maybeSingle();
            profileRecord = prof;
          } catch (e) {
            // Abaikan jika tabel profiles belum dibuat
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

    fetchOperatorData();
  }, []);

  // Hydrate devices dari cache localStorage saat pertama kali render di browser
  // Mencegah kedipan angka total bank jadi 1 saat refresh halaman
  useEffect(() => {
    if (typeof window !== 'undefined') {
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
    }
  }, []);

  // Fetch device states from server API
  const fetchStatus = useCallback(async () => {
    try {
      const res = await fetch(`/api/v1/devices?_t=${Date.now()}`, {
        cache: 'no-store',
        headers: {
          'Cache-Control': 'no-cache, no-store, must-revalidate',
          'Pragma': 'no-cache',
        },
      });
      if (res.status === 401 && typeof window !== 'undefined') {
        clearAuthCookie();
        window.location.href = '/login';
        return;
      }
      if (res.ok) {
        const json = await res.json();
        if (json.data?.devices) {
          const now = Date.now();
          // Terapkan optimistic lock untuk mencegah race condition polling saat baru saja di-reset
          const incomingDevices: Device[] = json.data.devices.map((d: Device) => {
            const until = recentlyResetUidsRef.current[d.deviceUid.toLowerCase()] || 0;
            if (until > now && d.status === 'TRIGGERED') {
              return { ...d, status: 'STANDBY' as const };
            }
            return d;
          });

          // Sinkronkan daftar perangkat yang berstatus TRIGGERED langsung dari server
          const serverTriggered = incomingDevices
            .filter((d) => d.status === 'TRIGGERED')
            .map((d) => d.deviceUid);

          // Update activeEmergencyUids langsung mengikuti server
          activeEmergencyUidsRef.current = serverTriggered;
          setActiveEmergencyUids(serverTriggered);

          // Update state devices langsung dari server
          setDevices(incomingDevices);

          // Simpan ke cache lokal agar refresh berikutnya langsung instan sinkron
          if (typeof window !== 'undefined') {
            try {
              localStorage.setItem('bems_cached_devices', JSON.stringify(incomingDevices));
            } catch {}
          }

          // Jika SEMUA perangkat di server sudah berstatus STANDBY:
          // Otomatis matikan sirine dan tutup popup darurat di seluruh layar client yang sedang terbuka
          if (serverTriggered.length === 0) {
            alarmAudio.stop();
            setIsEmergencyAlertOpen(false);
            setEmergencyAlertTargetDevice(null);
            setResetTargetDevice(null);
          }
        }
        if (json.data?.logs) {
          setLogs(json.data.logs);
        }
      }

      // Ambil daftar simpul server kantor polsek dari API
      try {
        const polsekRes = await fetch(`/api/v1/polsek?_t=${Date.now()}`, {
          cache: 'no-store',
        });
        if (polsekRes.ok) {
          const polsekJson = await polsekRes.json();
          if (polsekJson.data && Array.isArray(polsekJson.data)) {
            setPoliceStations(polsekJson.data);
          }
        }
      } catch {
        // Fallback tetap menggunakan data polsek yang sudah ada
      }
    } catch {
      // Fallback gracefully to existing state in case of network glitch
    }
  }, []);

  // Supabase Realtime WebSocket subscription & Periodik Polling
  useEffect(() => {
    fetchStatus();

    // 1. WebSocket Realtime Supabase (untuk update sub-detik jika didukung)
    const client = supabase;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    let channel: any = null;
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
      const triggerTime = triggeredDev.lastTriggeredAt || (triggeredDev as any).updatedAt || `${triggeredDev.deviceUid}-active`;
      const isResolved = resolvedTriggerTimesRef.current.has(triggerTime);
      // Buka modal hanya jika belum pernah dibuka untuk insiden ini, belum di-resolve, dan belum ditutup manual oleh user
      if (!isResolved && triggerTime !== lastAlertedTriggerTime && triggerTime !== dismissedIncidentTime) {
        setEmergencyAlertTargetDevice(triggeredDev);
        setIsEmergencyAlertOpen(true);
        setLastAlertedTriggerTime(triggerTime);
      }
    } else {
      // Jika TIDAK ADA perangkat yang berstatus TRIGGERED (karena sudah diselesaikan oleh admin/polsek manapun)
      // Otomatis tutup popup darurat di semua layar client
      setIsEmergencyAlertOpen(false);
      setEmergencyAlertTargetDevice(null);
      setResetTargetDevice(null);
    }
  }, [devices, lastAlertedTriggerTime, dismissedIncidentTime]);

  // Handle Trigger from Simulator, Card button, or USB Serial
  const handleTriggerEmergency = async (deviceUid: string): Promise<number> => {
    const startTime = performance.now();
    const cleanUid = (deviceUid || '').trim().toLowerCase();

    // Hapus proteksi reset sebelumnya karena ada pemicu darurat baru yang sah
    delete recentlyResetUidsRef.current[cleanUid];

    // Debounce 2500ms per UID: Cegah trigger dobel jika tertekan 2 kali atau masuk via USB dan Wi-Fi bersamaan
    const now = Date.now();
    const lastTime = lastTriggeredTimestampRef.current[cleanUid] || 0;
    if (now - lastTime < 2500) {
      console.log('[DEBOUNCE] Mengabaikan pemicu darurat ganda untuk UID:', cleanUid);
      return 0;
    }
    lastTriggeredTimestampRef.current[cleanUid] = now;

    // 1. Identifikasi target perangkat yang mengalami situasi darurat
    const target =
      devicesRef.current.find((d) => d.deviceUid.toLowerCase() === cleanUid) ||
      INITIAL_DEVICES.find((d) => d.deviceUid.toLowerCase() === cleanUid) ||
      devicesRef.current[0] ||
      INITIAL_DEVICES[0];

    // 2. KUNCI UID ke activeEmergencyUids secara instan & sinkron agar sirine TIDAK PERNAH BERHENTI sebelum admin me-reset
    const targetUid = target.deviceUid.toLowerCase();
    if (!activeEmergencyUidsRef.current.some((u) => u.toLowerCase() === targetUid)) {
      const updated = [...activeEmergencyUidsRef.current, target.deviceUid];
      activeEmergencyUidsRef.current = updated;
      setActiveEmergencyUids(updated);
    }

    // 3. BUNYIKAN SIRINE KERAS SECARA INSTAN TANPA JEDA
    alarmAudio.start();

    // 4. Update status devices seketika di local state
    setDevices((prev) =>
      prev.map((d) =>
        d.deviceUid.toLowerCase() === target.deviceUid.toLowerCase()
          ? { ...d, status: 'TRIGGERED' as const, lastTriggeredAt: new Date().toISOString() }
          : d
      )
    );

    setIsSimulatorOpen(false);
    setEmergencyAlertTargetDevice({ ...target, status: 'TRIGGERED' });
    setIsEmergencyAlertOpen(true);

    // 5. Kirim sinyal ke server backend di background
    try {
      await fetch('/api/v1/emergency/trigger', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Device-Token': 'b3m5-p0lr35t4-53cr3t-t0k3n',
        },
        body: JSON.stringify({ device_uid: target.deviceUid }),
      });
    } catch (err) {
      console.warn('Network notice during trigger:', err);
    }

    const endTime = performance.now();
    await fetchStatus();

    return Math.round(endTime - startTime);
  };

  // Global Hardware USB Web Serial Stream Reader
  const startSerialReader = useCallback(async (port: any) => {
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
      const readableStreamClosed = port.readable.pipeTo(textDecoder.writable);
      readableStreamClosedRef.current = readableStreamClosed;
      const reader = textDecoder.readable.getReader();
      serialReaderRef.current = reader;

      let streamBuffer = '';

      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        if (value) {
          streamBuffer += value;
          const cleanVal = value.trim();
          if (cleanVal.length > 0) {
            setLastRawUsbData(cleanVal);
          }
          if (streamBuffer.length > 500) streamBuffer = streamBuffer.slice(-200);

          const upper = streamBuffer.toUpperCase();
          // Filter ketat pemicu tombol darurat: HANYA pemicu protokol resmi (cegah false trigger ganda)
          const isTrigger =
            upper.includes('PANIC:') ||
            upper.includes('TRIGGER:');

          if (isTrigger) {
            const match = streamBuffer.match(/PANIC:([A-Za-z0-9_-]+)/i) || streamBuffer.match(/TRIGGER:([A-Za-z0-9_-]+)/i);
            if (match) {
              const targetUid = match[1].trim();
              streamBuffer = '';

              setUsbButtonCount((prev) => prev + 1);
              setUsbFeedbackStatus('SUCCESS');

              // LANGSUNG PICU POPUP MERAH KE LAYAR SEKETIKA (0 MILIDETIK)
              handleTriggerEmergency(targetUid);
            }
          } else if (upper.includes('RESET:')) {
            streamBuffer = '';
          } else if (upper.includes('HEARTBEAT:')) {
            const match = streamBuffer.match(/HEARTBEAT:([A-Za-z0-9_-]+)/i);
            if (match) {
              handleHeartbeat(match[1].trim()).catch(() => {});
            }
            streamBuffer = '';
          }
        }
      }
    } catch (err: any) {
      console.warn('Web Serial global notice:', err?.message);
    } finally {
      setIsUsbConnected(false);
      isReadingUsbRef.current = false;
      serialPortRef.current = null;
      serialReaderRef.current = null;
      readableStreamClosedRef.current = null;
    }
  }, []);

  const handleConnectUsbGlobal = async () => {
    if (typeof navigator === 'undefined' || !('serial' in navigator)) {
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
      const existingPorts = await (navigator as any).serial.getPorts().catch(() => []);
      let port = existingPorts && existingPorts.length > 0 ? existingPorts[0] : null;

      // 2. Jika belum ada port terdaftar, buka pemilih port browser
      if (!port) {
        port = await (navigator as any).serial.requestPort();
      }

      await startSerialReader(port);
    } catch (e: any) {
      console.warn('User cancelled port picker or port busy:', e?.message);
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

  // Handle Reset from Operator Modal - SATU-SATUNYA TITIK PENGHENTIAN SIRINE OLEH ADMIN
  const handleConfirmReset = async (deviceUid: string, operatorName: string, notes: string) => {
    const cleanUid = (deviceUid || '').trim().toLowerCase();
    const now = Date.now();

    // 1. Kunci proteksi UID ini selama 5 detik dari polling server basi (stale in-flight polling)
    recentlyResetUidsRef.current[cleanUid] = now + 5000;

    // 2. Tandai timestamp pemicu darurat saat ini sebagai sudah diselesaikan agar popup TIDAK PERNAH memantul / muncul lagi
    const currentDev = devicesRef.current.find((d) => d.deviceUid.toLowerCase() === cleanUid);
    const currentTriggerTime = currentDev?.lastTriggeredAt || (currentDev as any)?.updatedAt || `${cleanUid}-active`;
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

    // 8. Kirim sinyal reset ke backend
    await fetch('/api/v1/emergency/reset', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        device_uid: deviceUid,
        operator_name: operatorName,
        resolution_notes: notes,
      }),
    });
    await fetchStatus();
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
    let result = devices.filter((d) => {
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

  const triggeredCount = devices.filter((d) => d.status === 'TRIGGERED').length;

  return (
    <div
      className="relative flex h-screen sm:h-screen min-h-[100dvh] max-h-[100dvh] bg-[#486B94] text-[#0B223D] overflow-hidden font-sans animate-view-transition"
      style={{
        backgroundImage:
          'linear-gradient(135deg, #2D4D73 0%, #4C709A 48%, #6D8FB4 100%)',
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
        <main className={`flex-1 overflow-y-auto ${activeTab === 'map' ? 'p-2 sm:p-4 lg:p-5 pb-20 lg:pb-5' : 'p-2.5 sm:p-5 lg:p-8 pb-24 lg:pb-8'}`}>
          <div className={activeTab === 'map' ? 'w-full max-w-none mx-auto' : 'max-w-7xl mx-auto'}>
            {/* Tab: Ruang Pantau */}
            {activeTab === 'monitoring' && (
              <div key="monitoring" className="animate-view-transition">
                {/* USB Reconnect Helper Alert if not connected (Khusus Desktop/Laptop) */}
                {!isUsbConnected && (
                  <div className="hidden md:flex mb-6 p-4 rounded-3xl bg-gradient-to-br from-white via-[#F6FAFF] to-[#E6F0FC] text-[#0B223D] flex-col sm:flex-row sm:items-center justify-between gap-3 border border-white/90 shadow-[0_12px_30px_rgba(8,25,48,0.18)]">
                    <div className="flex items-center gap-3">
                      <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-teal-50 to-cyan-100 text-teal-700 flex items-center justify-center shrink-0 border border-teal-200/80 shadow-2xs">
                        <Cable className="w-5 h-5" />
                      </div>
                      <div className="text-xs">
                        <span className="font-bold text-[#0B223D]">Status Alat Fisik ESP32:</span>{' '}
                        <span className="text-slate-600">
                          Setelah cabut-pasang kabel USB / upload Arduino, klik tombol di samping agar browser mendengarkan port COM8 dan popup merah otomatis muncul saat tombol ditekan.
                        </span>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={handleConnectUsbGlobal}
                      className="px-4 py-2 rounded-full bg-gradient-to-r from-[#0F2C4D] to-[#194A7A] hover:from-[#153A63] hover:to-[#1E5992] active:scale-95 text-white text-xs font-bold transition-all shadow-md shrink-0 flex items-center gap-2 justify-center cursor-pointer"
                    >
                      <Cable className="w-4 h-4 text-cyan-300" />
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
                              <div className="text-xs">
                                <h4 className="font-extrabold text-sm sm:text-base text-white truncate">
                                  {primaryTriggered.bank.name} • {primaryTriggered.bank.branchName}
                                </h4>
                                <p className="text-red-100 text-[11px] sm:text-xs font-medium line-clamp-1 mt-0.5">
                                  {primaryTriggered.bank.address}
                                </p>
                              </div>
                            )}

                            {/* Telepon darurat & estimasi jarak */}
                            {primaryTriggered && (
                              <div className="flex flex-wrap items-center gap-2 sm:gap-3 text-xs pt-0.5">
                                <a
                                  href={`tel:${primaryTriggered.bank.emergencyContact.split('/')[0].trim()}`}
                                  className="inline-flex items-center gap-1 font-mono font-bold text-emerald-800 bg-white hover:bg-emerald-50 px-2.5 py-0.5 rounded-lg shadow-xs text-[11px]"
                                  title="Panggil langsung kontak darurat bank"
                                >
                                  <PhoneCall className="w-3 h-3 text-emerald-600" />
                                  <span>{primaryTriggered.bank.emergencyContact}</span>
                                </a>
                                <span className="text-red-100 font-mono font-semibold flex items-center gap-1 text-[11px]">
                                  <Car className="w-3 h-3 text-white" />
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
                  <div className="flex items-center gap-2 sm:gap-3">
                    <div className="relative flex-1">
                      <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        placeholder="Cari bank, cabang, alamat..."
                        className="w-full pl-10 pr-4 py-2.5 rounded-2xl border border-white/90 text-xs text-[#0B223D] placeholder-slate-400 bg-gradient-to-r from-white to-[#F2F7FD] focus:bg-white focus:outline-hidden focus:ring-2 focus:ring-cyan-400/50 shadow-[0_8px_22px_rgba(8,25,48,0.14)] transition-all"
                      />
                    </div>

                    {/* Tombol Tambah Bank Mitra / Polsek */}
                    <button
                      onClick={() => setIsAddBankOpen(true)}
                      className="flex items-center gap-1.5 px-4 py-2.5 rounded-full bg-gradient-to-r from-[#0B2442] to-[#154374] hover:from-[#10325A] hover:to-[#1B5390] text-white text-xs font-bold transition-all shadow-[0_8px_20px_rgba(8,25,48,0.28)] active:scale-95 whitespace-nowrap border border-cyan-300/35 cursor-pointer shrink-0"
                      title="Tambah Bank Mitra Baru atau Kantor Polsek (Server)"
                    >
                      <PlusCircle className="w-3.5 h-3.5 text-cyan-300" />
                      <span className="hidden xs:inline">Tambah Bank</span>
                      <span className="xs:hidden">+ Bank</span>
                    </button>
                  </div>

                  {/* Baris 2: Filter Chips Horizontal Scrollable (Pearl Capsules) */}
                  <div className="flex items-center gap-2 overflow-x-auto w-full pb-0.5 no-scrollbar">
                    <span className="text-[10px] sm:text-xs font-bold text-white/95 uppercase tracking-wider flex items-center gap-1 mr-1 shrink-0 drop-shadow-xs">
                      <Filter className="w-3 h-3 text-cyan-200" />
                      Filter:
                    </span>
                    {(['ALL', 'STANDBY', 'TRIGGERED', 'OFFLINE'] as const).map((filterKey) => (
                      <button
                        key={filterKey}
                        onClick={() => setSelectedFilter(filterKey)}
                        className={`px-3.5 sm:px-4 py-1.5 rounded-full text-[11px] sm:text-xs font-semibold transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                          selectedFilter === filterKey
                            ? 'bg-gradient-to-r from-[#0B2442] to-[#144070] text-white border border-cyan-300/60 shadow-md font-bold'
                            : 'bg-gradient-to-br from-white/95 to-[#EBF3FC]/95 border border-white/80 text-[#18385C] hover:bg-white shadow-xs'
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
                  <div className="bg-gradient-to-br from-white via-[#F6FAFF] to-[#E6F0FC] rounded-3xl p-8 sm:p-12 text-center border border-white/90 shadow-[0_14px_34px_rgba(8,25,48,0.18)]">
                    <p className="text-sm font-semibold text-[#0B223D]">Tidak ada data bank yang cocok</p>
                    <p className="text-xs text-slate-500 mt-1">
                      Coba ubah filter status atau kata kunci pencarian Anda.
                    </p>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5 sm:gap-6">
                    {filteredDevices.map((device) => (
                      <BankCard
                        key={device.id}
                        device={device}
                        onReset={(d) => setResetTargetDevice(d)}
                        onSimulateTrigger={(uid) => handleTriggerEmergency(uid)}
                        onRefresh={fetchStatus}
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
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 bg-gradient-to-br from-white via-[#F6FAFF] to-[#E6F0FC] px-4 py-3.5 sm:px-5 sm:py-4 rounded-3xl border border-white/90 shadow-[0_14px_34px_rgba(8,25,48,0.18)]">
                  <div>
                    <div className="flex items-center gap-3">
                      <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-cyan-50 to-sky-100 border border-cyan-200 flex items-center justify-center text-cyan-700 shadow-2xs shrink-0">
                        <MapIcon className="w-4 h-4 text-cyan-700" />
                      </div>
                      <div>
                        <h3 className="text-base sm:text-lg font-bold text-[#0B223D] leading-tight">Peta GIS Radar & Sebaran Bank Mitra</h3>
                        <p className="text-[11px] sm:text-xs text-slate-600">
                          Monitoring geospasial titik lokasi teller bank dan rute armada respon cepat Polresta Bandar Lampung
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2.5">
                    {/* Filter Status Bank di Peta */}
                    <div className="flex items-center gap-1 p-1 bg-[#E5EFFA] rounded-full border border-[#C9DCF0]">
                      {(['ALL', 'TRIGGERED', 'STANDBY', 'OFFLINE'] as const).map((filter) => (
                        <button
                          key={filter}
                          onClick={() => setSelectedFilter(filter)}
                          className={`px-3 py-1 rounded-full text-[11px] sm:text-xs font-semibold transition-all cursor-pointer ${
                            selectedFilter === filter
                              ? 'bg-gradient-to-r from-[#0B2442] to-[#144070] text-white shadow-sm font-bold'
                              : 'text-slate-600 hover:text-[#0B223D]'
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

                {/* Komponen Peta GIS Interaktif (Diperbesar Lebar & Tinggi) */}
                <div className="relative z-0 isolate bg-gradient-to-br from-white via-[#F6FAFF] to-[#E6F0FC] rounded-3xl border border-white/90 p-1.5 sm:p-2 shadow-[0_16px_40px_rgba(8,25,48,0.22)] overflow-hidden" style={{ isolation: 'isolate' }}>
                  <MapWrapper 
                    height="clamp(650px, calc(100dvh - 185px), 980px)"
                    banks={filteredDevices.map((device) => ({
                      id: device.id,
                      name: device.bank?.name || 'Bank Tidak Diketahui',
                      code: device.bank?.code || '-',
                      branch: device.bank?.branchName || '-',
                      address: device.bank?.address || '-',
                      phone: device.bank?.emergencyContact || '-',
                      status: device.status === 'TRIGGERED' ? 'Bahaya' : 'Aman',
                      position: [
                        device.bank?.latitude ?? -5.418, 
                        device.bank?.longitude ?? 105.258,
                      ] as [number, number], 
                      deviceUid: device.deviceUid,
                      policeSector: device.bank?.policeSector || "Polresta Bandar Lampung", 
                      lastUpdate: device.lastHeartbeatAt 
                        ? new Date(device.lastHeartbeatAt).toLocaleTimeString('id-ID') + ' WIB'
                        : 'Belum ada data'
                    }))} 
                    policeStations={policeStations}
                  />
                </div>
              </div>
            )}

            {/* Tab: Direktori Bank Mitra */}
            {activeTab === 'banks' && (
              <div key="banks" className="animate-view-transition">
                <DirectoryView
                  devices={devices}
                  policeStations={policeStations}
                  onRefresh={fetchStatus}
                />
              </div>
            )}

            {/* Tab: Server Polsek */}
            {activeTab === 'polsek' && (
              <div key="polsek" className="animate-view-transition">
                <PolsekView
                  policeStations={policeStations}
                  onRefresh={fetchStatus}
                  onOpenAddPolsek={() => setIsAddBankOpen(true)}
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

        {/* Sticky Mobile Bottom Navigation Bar (Midnight Cyan) */}
        <nav className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-[#051324]/95 backdrop-blur-md border-t border-[#143154] px-3 py-1.5 flex items-center justify-around gap-1.5 shadow-[0_-8px_24px_rgba(0,0,0,0.6)]">
          {/* Ruang Pantau */}
          <button
            type="button"
            onClick={() => setActiveTab('monitoring')}
            className={`relative flex flex-col items-center justify-center py-1.5 px-2 rounded-xl flex-1 max-w-[84px] min-h-[52px] transition-all cursor-pointer active:scale-95 ${
              activeTab === 'monitoring'
                ? 'text-white font-bold bg-[#103459] border border-cyan-400/50 shadow-[0_0_12px_rgba(34,211,238,0.2)]'
                : 'text-[#7F9FBF] hover:text-white'
            }`}
          >
            <Radio className={`w-5 h-5 mb-0.5 ${activeTab === 'monitoring' ? 'text-cyan-400' : ''}`} />
            <span className="text-[11px] tracking-tight">Pantau</span>
            {triggeredCount > 0 && (
              <span className="absolute top-1.5 right-3.5 w-2.5 h-2.5 rounded-full bg-rose-600 animate-pulse ring-2 ring-[#051324]" />
            )}
          </button>

          {/* Peta GIS Radar */}
          <button
            type="button"
            onClick={() => setActiveTab('map')}
            className={`relative flex flex-col items-center justify-center py-1.5 px-2 rounded-xl flex-1 max-w-[84px] min-h-[52px] transition-all cursor-pointer active:scale-95 ${
              activeTab === 'map'
                ? 'text-white font-bold bg-[#103459] border border-cyan-400/50 shadow-[0_0_12px_rgba(34,211,238,0.2)]'
                : 'text-[#7F9FBF] hover:text-white'
            }`}
          >
            <MapIcon className={`w-5 h-5 mb-0.5 ${activeTab === 'map' ? 'text-cyan-400' : ''}`} />
            <span className="text-[11px] tracking-tight">Peta</span>
          </button>

          {/* Direktori Bank Mitra */}
          <button
            type="button"
            onClick={() => setActiveTab('banks')}
            className={`flex flex-col items-center justify-center py-1.5 px-2 rounded-xl flex-1 max-w-[84px] min-h-[52px] transition-all cursor-pointer active:scale-95 ${
              activeTab === 'banks'
                ? 'text-white font-bold bg-[#103459] border border-cyan-400/50 shadow-[0_0_12px_rgba(34,211,238,0.2)]'
                : 'text-[#7F9FBF] hover:text-white'
            }`}
          >
            <Building2 className={`w-5 h-5 mb-0.5 ${activeTab === 'banks' ? 'text-cyan-400' : ''}`} />
            <span className="text-[11px] tracking-tight">Bank</span>
          </button>

          {/* Server Polsek */}
          <button
            type="button"
            onClick={() => setActiveTab('polsek')}
            className={`flex flex-col items-center justify-center py-1.5 px-2 rounded-xl flex-1 max-w-[84px] min-h-[52px] transition-all cursor-pointer active:scale-95 ${
              activeTab === 'polsek'
                ? 'text-white font-bold bg-[#103459] border border-cyan-400/50 shadow-[0_0_12px_rgba(34,211,238,0.2)]'
                : 'text-[#7F9FBF] hover:text-white'
            }`}
          >
            <ShieldCheck className={`w-5 h-5 mb-0.5 ${activeTab === 'polsek' ? 'text-cyan-400' : ''}`} />
            <span className="text-[11px] tracking-tight">Polsek</span>
          </button>

          {/* Log Insiden & Riwayat */}
          <button
            type="button"
            onClick={() => setActiveTab('history')}
            className={`flex flex-col items-center justify-center py-1.5 px-2 rounded-xl flex-1 max-w-[84px] min-h-[52px] transition-all cursor-pointer active:scale-95 ${
              activeTab === 'history'
                ? 'text-white font-bold bg-[#103459] border border-cyan-400/50 shadow-[0_0_12px_rgba(34,211,238,0.2)]'
                : 'text-[#7F9FBF] hover:text-white'
            }`}
          >
            <History className={`w-5 h-5 mb-0.5 ${activeTab === 'history' ? 'text-cyan-400' : ''}`} />
            <span className="text-[11px] tracking-tight">Riwayat</span>
          </button>
        </nav>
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
        onClose={() => setIsAddBankOpen(false)}
        onSuccess={() => {
          fetchStatus();
        }}
      />

      {/* POPUP MERAH: Modal Peringatan Darurat Kritis */}
      <EmergencyAlertModal
        device={emergencyAlertTargetDevice}
        isOpen={isEmergencyAlertOpen}
        onClose={() => {
          setIsEmergencyAlertOpen(false);
          const currentTriggerTime =
            emergencyAlertTargetDevice?.lastTriggeredAt ||
            (emergencyAlertTargetDevice as any)?.updatedAt ||
            `${emergencyAlertTargetDevice?.deviceUid}-active`;
          setDismissedIncidentTime(currentTriggerTime);
        }}
        onOpenReset={(d) => {
          setIsEmergencyAlertOpen(false);
          setResetTargetDevice(d);
        }}
        onViewMap={() => {
          setIsEmergencyAlertOpen(false);
          setActiveTab('map');
        }}
      />

      {/* Mobile Bottom Navigation Bar (Khusus Smartphone / Layar < lg) */}
      <nav className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-[#051324]/95 backdrop-blur-md border-t border-[#143154] text-white px-2 py-1.5 shadow-[0_-8px_28px_rgba(0,0,0,0.65)] flex items-center justify-around select-none">
        <button
          type="button"
          onClick={() => setActiveTab('monitoring')}
          className={`flex flex-col items-center justify-center py-1 px-2.5 rounded-xl transition-all cursor-pointer min-w-[54px] relative active:scale-95 ${
            activeTab === 'monitoring' ? 'text-cyan-300 font-bold bg-cyan-500/10' : 'text-[#7F9FBF] hover:text-white'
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
            activeTab === 'map' ? 'text-cyan-300 font-bold bg-cyan-500/10' : 'text-[#7F9FBF] hover:text-white'
          }`}
        >
          <MapIcon className="w-5 h-5" />
          <span className="text-[10px] tracking-tight mt-0.5">Peta</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('banks')}
          className={`flex flex-col items-center justify-center py-1 px-2.5 rounded-xl transition-all cursor-pointer min-w-[54px] active:scale-95 ${
            activeTab === 'banks' ? 'text-cyan-300 font-bold bg-cyan-500/10' : 'text-[#7F9FBF] hover:text-white'
          }`}
        >
          <Building2 className="w-5 h-5" />
          <span className="text-[10px] tracking-tight mt-0.5">Bank</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('polsek')}
          className={`flex flex-col items-center justify-center py-1 px-2.5 rounded-xl transition-all cursor-pointer min-w-[54px] active:scale-95 ${
            activeTab === 'polsek' ? 'text-cyan-300 font-bold bg-cyan-500/10' : 'text-[#7F9FBF] hover:text-white'
          }`}
        >
          <ShieldCheck className="w-5 h-5" />
          <span className="text-[10px] tracking-tight mt-0.5">Polsek</span>
        </button>

        <button
          type="button"
          onClick={() => setIsMobileMenuOpen(true)}
          className="flex flex-col items-center justify-center py-1 px-2.5 rounded-xl text-[#7F9FBF] hover:text-white transition-all cursor-pointer min-w-[54px] active:scale-95"
        >
          <Menu className="w-5 h-5" />
          <span className="text-[10px] tracking-tight mt-0.5">Menu</span>
        </button>
      </nav>
    </div>
  );
}
