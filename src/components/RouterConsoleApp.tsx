import React, { useEffect, useState } from 'react';
import { BellRing, CheckCircle2 } from 'lucide-react';
import { AnimatePresence, MotionConfig, motion } from 'motion/react';
import { DEFAULT_ROUTER_CONFIG } from '../data/defaultRouterState';
import { TRANSLATIONS } from '../i18n/translations';
import {
  ConnectedDevice,
  HardwareRevision,
  LanguageCode,
  NavSection,
  RouterConfig,
  ThemePreference,
  TrafficSample,
  WanMode,
} from '../types/router';
import {
  DeviceAlias,
  DeviceAliasMap,
  loadDeviceAliases,
  normalizeMac,
  resolveDeviceDisplay,
  saveDeviceAliases,
} from '../utils/deviceAliases';
import { Sidebar } from './Sidebar';
import { MobileBottomNav } from './MobileBottomNav';
import { TopBar } from './TopBar';
import { StatusView } from './StatusView';
import { InternetView } from './InternetView';
import { WirelessView } from './WirelessView';
import { BandwidthView } from './BandwidthView';
import { RepeatingView } from './RepeatingView';
import { ParentalView } from './ParentalView';
import { AdvancedView } from './AdvancedView';
import { AdministrationView } from './AdministrationView';
import { RebootModal } from './RebootModal';
import { ConfirmModal } from './ConfirmModal';
import { QuickSetupModal } from './QuickSetupModal';
import { LoginView } from './LoginView';

const STORAGE_KEY = 'tenda_f6_prototype_config_v3';
const THEME_KEY = 'tenda_f6_theme_pref';
const LANG_KEY = 'tenda_f6_lang_pref';
const ADMIN_PASS_KEY = 'tenda_f6_admin_pass';
const AUTH_SESSION_KEY = 'tenda_f6_auth_session';

function createInitialTraffic(): TrafficSample[] {
  const samples: TrafficSample[] = [];
  for (let i = 0; i < 24; i++) {
    samples.push({
      timestamp: `${i}s`,
      downloadMbps: Number((6.2 + Math.sin(i * 0.45) * 2.1 + (i % 3) * 0.4).toFixed(2)),
      uploadMbps: Number((1.1 + Math.cos(i * 0.35) * 0.45).toFixed(2)),
    });
  }
  return samples;
}

function serializePersistentConfig(cfg: RouterConfig): string {
  return JSON.stringify({
    ...cfg,
    administration: {
      ...cfg.administration,
      uptimeSeconds: 0,
    },
    devices: cfg.devices.map(
      ({ downRateKbps: _d, upRateKbps: _u, sessionDataMB: _m, ...rest }) => rest
    ),
  });
}

function ViewSkeleton() {
  return (
    <div className="space-y-3.5 animate-pulse" aria-busy="true" aria-label="Loading router view">
      <div className="h-24 rounded-2xl border border-slate-200/90 dark:border-teal-500/15 bg-white dark:bg-[#0B1317]" />
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3.5">
        {[1, 2, 3, 4].map((i) => (
          <div
            key={i}
            className="h-24 rounded-2xl border border-slate-200/90 dark:border-teal-500/15 bg-white dark:bg-[#0B1317]"
          />
        ))}
      </div>
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-3.5">
        <div className="xl:col-span-8 h-52 rounded-2xl border border-slate-200/90 dark:border-teal-500/15 bg-white dark:bg-[#0B1317]" />
        <div className="xl:col-span-4 h-52 rounded-2xl border border-slate-200/90 dark:border-teal-500/15 bg-white dark:bg-[#0B1317]" />
      </div>
    </div>
  );
}

type PendingConfirmation =
  | { kind: 'factoryReset' }
  | { kind: 'restore'; config: RouterConfig }
  | { kind: 'pauseHome' }
  | { kind: 'saveCritical' }
  | null;

export interface RouterConsoleAppProps {
  embedded?: boolean;
  demoProtected?: boolean;
  initialLang?: LanguageCode;
  initialTheme?: ThemePreference;
  initialAuthenticated?: boolean;
  initialSection?: NavSection;
}

export function RouterConsoleApp({
  embedded = false,
  demoProtected = false,
  initialLang,
  initialTheme,
  initialAuthenticated,
  initialSection,
}: RouterConsoleAppProps) {
  const [config, setConfig] = useState<RouterConfig>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved) as Partial<RouterConfig>;
        return {
          ...DEFAULT_ROUTER_CONFIG,
          ...parsed,
          gamerMode: { ...DEFAULT_ROUTER_CONFIG.gamerMode, ...parsed.gamerMode },
          shield: { ...DEFAULT_ROUTER_CONFIG.shield, ...parsed.shield },
          wan: { ...DEFAULT_ROUTER_CONFIG.wan, ...parsed.wan },
          wireless: { ...DEFAULT_ROUTER_CONFIG.wireless, ...parsed.wireless },
          repeating: { ...DEFAULT_ROUTER_CONFIG.repeating, ...parsed.repeating },
          parental: { ...DEFAULT_ROUTER_CONFIG.parental, ...parsed.parental },
          advanced: {
            ...DEFAULT_ROUTER_CONFIG.advanced,
            ...parsed.advanced,
            macFilter: parsed.advanced?.macFilter ?? DEFAULT_ROUTER_CONFIG.advanced.macFilter,
          },
          administration: { ...DEFAULT_ROUTER_CONFIG.administration, ...parsed.administration },
        };
      }
    } catch {
      // ignore invalid storage
    }
    return DEFAULT_ROUTER_CONFIG;
  });

  const [theme, setTheme] = useState<ThemePreference>(() => {
    if (initialTheme) return initialTheme;
    try {
      const saved = localStorage.getItem(THEME_KEY);
      return saved === 'light' || saved === 'dark' || saved === 'auto' ? saved : 'auto';
    } catch {
      return 'auto';
    }
  });

  const [lang, setLang] = useState<LanguageCode>(() => {
    if (initialLang) return initialLang;
    try {
      const saved = localStorage.getItem(LANG_KEY);
      return saved === 'bn' ? 'bn' : 'en';
    } catch {
      return 'en';
    }
  });

  const [adminPassword, setAdminPassword] = useState<string>(() => {
    try {
      return localStorage.getItem(ADMIN_PASS_KEY) || 'admin';
    } catch {
      return 'admin';
    }
  });

  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(() => {
    if (typeof initialAuthenticated === 'boolean') return initialAuthenticated;
    try {
      return sessionStorage.getItem(AUTH_SESSION_KEY) === '1';
    } catch {
      return false;
    }
  });

  const [savedConfig, setSavedConfig] = useState<RouterConfig>(config);
  const [savedSnapshot, setSavedSnapshot] = useState<string>(() =>
    serializePersistentConfig(config)
  );
  const [activeSection, setActiveSection] = useState<NavSection>(initialSection ?? 'status');
  const [sectionLoading, setSectionLoading] = useState(false);
  const [rebootOpen, setRebootOpen] = useState(false);
  const [rebootAuto, setRebootAuto] = useState(false);
  const [rebootReason, setRebootReason] = useState<string | undefined>(undefined);
  const [wizardOpen, setWizardOpen] = useState(false);
  const [mobileMoreOpen, setMobileMoreOpen] = useState(false);
  const [pendingConfirm, setPendingConfirm] = useState<PendingConfirmation>(null);
  const [newDeviceAlert, setNewDeviceAlert] = useState<ConnectedDevice | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [liveTrafficPaused, setLiveTrafficPaused] = useState(false);
  const [trafficHistory, setTrafficHistory] = useState<TrafficSample[]>(createInitialTraffic);
  const [deviceAliases, setDeviceAliases] = useState<DeviceAliasMap>(() => loadDeviceAliases());

  const t = TRANSLATIONS[lang];
  const hasUnsavedChanges = serializePersistentConfig(config) !== savedSnapshot;

  const notify = (msg: string) => {
    setToast(msg);
  };

  // Bridge postMessage commands when running embedded inside the dual-view simulator showcase
  useEffect(() => {
    if (!embedded) return;
    const handleMessage = (event: MessageEvent) => {
      if (event.origin !== window.location.origin) return;
      const data = event.data as
        | { type: 'F6_SIM_SET_LANG'; lang: LanguageCode }
        | { type: 'F6_SIM_SET_THEME'; theme: ThemePreference }
        | { type: 'F6_SIM_NAV'; section: NavSection }
        | { type: 'F6_SIM_LOCK'; showLogin: boolean }
        | {
            type: 'F6_SIM_TOUR_STEP';
            authenticated: boolean;
            section: NavSection;
            theme: ThemePreference;
            modal?: 'none' | 'wizard' | 'more';
          }
        | { type: 'F6_SIM_RESET' }
        | null;
      if (!data || typeof data !== 'object') return;
      if (data.type === 'F6_SIM_SET_LANG') {
        setLang(data.lang);
      } else if (data.type === 'F6_SIM_SET_THEME') {
        setTheme(data.theme);
      } else if (data.type === 'F6_SIM_NAV') {
        setWizardOpen(false);
        setMobileMoreOpen(false);
        setIsAuthenticated(true);
        setActiveSection(data.section);
      } else if (data.type === 'F6_SIM_LOCK') {
        setWizardOpen(false);
        setMobileMoreOpen(false);
        setIsAuthenticated(!data.showLogin);
      } else if (data.type === 'F6_SIM_TOUR_STEP') {
        setTheme(data.theme);
        setIsAuthenticated(data.authenticated);
        setActiveSection(data.section);
        setWizardOpen(data.modal === 'wizard');
        setMobileMoreOpen(data.modal === 'more');
      } else if (data.type === 'F6_SIM_RESET') {
        try {
          localStorage.removeItem(STORAGE_KEY);
        } catch {
          // ignore storage errors
        }
        setConfig(DEFAULT_ROUTER_CONFIG);
        setSavedConfig(DEFAULT_ROUTER_CONFIG);
        setSavedSnapshot(serializePersistentConfig(DEFAULT_ROUTER_CONFIG));
        setWizardOpen(false);
        setMobileMoreOpen(false);
        setActiveSection('status');
        setIsAuthenticated(true);
      }
    };
    window.addEventListener('message', handleMessage);
    return () => window.removeEventListener('message', handleMessage);
  }, [embedded]);

  useEffect(() => {
    if (!embedded || window.parent === window) return;
    window.parent.postMessage(
      {
        type: 'F6_SIM_STATE',
        section: activeSection,
        authenticated: isAuthenticated,
        lang,
        theme,
      },
      window.location.origin
    );
  }, [embedded, activeSection, isAuthenticated, lang, theme]);

  const handleSetDeviceAlias = (mac: string, alias: DeviceAlias | null) => {
    const key = normalizeMac(mac);
    setDeviceAliases((prev) => {
      const next = { ...prev };
      if (!alias || (!alias.name?.trim() && !alias.icon)) {
        delete next[key];
      } else {
        next[key] = {
          ...(alias.name?.trim() ? { name: alias.name.trim() } : {}),
          ...(alias.icon ? { icon: alias.icon } : {}),
        };
      }
      saveDeviceAliases(next);
      return next;
    });
    notify(
      alias && (alias.name?.trim() || alias.icon)
        ? lang === 'bn'
          ? 'ব্রাউজারে লোকাল নাম ও আইকন সেভ হয়েছে (রাউটার ডেটা অপরিবর্তিত)'
          : 'Saved local alias & icon in browser (router data unchanged)'
        : lang === 'bn'
          ? 'লোকাল নাম ও আইকন রিসেট হয়েছে'
          : 'Local alias & icon cleared'
    );
  };

  const handleBlockDeviceByMac = (mac: string, label?: string) => {
    const cleanMac = normalizeMac(mac);
    setConfig((prev) => {
      const macFilter = prev.advanced.macFilter ?? { mode: 'blacklist' as const, entries: [] };
      const alreadyInBlacklist = macFilter.entries.some(
        (e) => e.mode === 'blacklist' && normalizeMac(e.mac) === cleanMac
      );
      const nextEntries = alreadyInBlacklist
        ? macFilter.entries
        : [
            ...macFilter.entries,
            {
              id: `mf-${Date.now()}`,
              mac: cleanMac,
              remark: label?.trim() || 'Blocked Unknown MAC',
              mode: 'blacklist' as const,
            },
          ];

      return {
        ...prev,
        devices: prev.devices.map((d) =>
          normalizeMac(d.mac) === cleanMac
            ? { ...d, blocked: true, downRateKbps: 0, upRateKbps: 0 }
            : d
        ),
        advanced: {
          ...prev.advanced,
          macFilter: {
            ...macFilter,
            entries: nextEntries,
          },
        },
        logs: [
          {
            id: `log-${Date.now()}`,
            time: new Date().toLocaleTimeString([], { hour12: false }),
            category: 'Security',
            message: `Blocked MAC ${cleanMac} (${label || 'Unknown'}) via quick block shortcut`,
          },
          ...prev.logs,
        ],
      };
    });
    setNewDeviceAlert((curr) => (curr && normalizeMac(curr.mac) === cleanMac ? null : curr));
    notify(
      lang === 'bn'
        ? `${label ? `${label} (${cleanMac})` : cleanMac} সরাসরি ব্লক ও ব্ল্যাকলিস্ট করা হয়েছে`
        : `Blocked & blacklisted ${label ? `${label} (${cleanMac})` : cleanMac}`
    );
  };

  // Sync Auto/Dark/Light theme with <html> class & OS preference
  useEffect(() => {
    if (!embedded) {
      try {
        localStorage.setItem(THEME_KEY, theme);
      } catch {
        // ignore storage errors
      }
    }
    const media = window.matchMedia('(prefers-color-scheme: dark)');

    const applyTheme = () => {
      const useDark = theme === 'dark' || (theme === 'auto' && media.matches);
      document.documentElement.classList.toggle('dark', useDark);
    };

    applyTheme();
    media.addEventListener('change', applyTheme);
    return () => media.removeEventListener('change', applyTheme);
  }, [theme, embedded]);

  useEffect(() => {
    if (!embedded) {
      try {
        localStorage.setItem(LANG_KEY, lang);
      } catch {
        // ignore storage errors
      }
    }
    document.documentElement.lang = lang;
  }, [lang, embedded]);

  const handleChangeTheme = (nextTheme: ThemePreference) => {
    setTheme(nextTheme);
    const label =
      nextTheme === 'light'
        ? lang === 'bn'
          ? 'লাইট থিম চালু'
          : 'Theme set to Light'
        : nextTheme === 'dark'
          ? lang === 'bn'
            ? 'ডার্ক থিম চালু'
            : 'Theme set to Dark'
          : lang === 'bn'
            ? 'অটো (সিস্টেম) থিম চালু'
            : 'Theme set to Auto';
    notify(label);
  };

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 2800);
    return () => window.clearTimeout(timer);
  }, [toast]);

  // Simulate live WAN throughput, QoS data accumulation, & uptime tick
  useEffect(() => {
    if (liveTrafficPaused) return;
    const interval = window.setInterval(() => {
      setConfig((prev) => {
        const paused = prev.internetPaused;
        const updatedDevices = prev.devices.map((dev) => {
          if (dev.blocked || paused) {
            return { ...dev, downRateKbps: 0, upRateKbps: 0 };
          }
          const jitterDown = Math.round((Math.random() - 0.48) * 180);
          const jitterUp = Math.round((Math.random() - 0.48) * 45);
          const capDown = dev.downLimitKbps > 0 ? dev.downLimitKbps : 8500;
          const capUp = dev.upLimitKbps > 0 ? dev.upLimitKbps : 2400;
          const nextDown = Math.max(24, Math.min(capDown, (dev.downRateKbps || 320) + jitterDown));
          const nextUp = Math.max(8, Math.min(capUp, (dev.upRateKbps || 60) + jitterUp));
          return {
            ...dev,
            downRateKbps: nextDown,
            upRateKbps: nextUp,
            sessionDataMB: Number((dev.sessionDataMB + (nextDown + nextUp) / 4096).toFixed(2)),
          };
        });

        const totalDownMbps = paused
          ? 0
          : updatedDevices.reduce((s, d) => s + (d.blocked ? 0 : d.downRateKbps), 0) / 1000;
        const totalUpMbps = paused
          ? 0
          : updatedDevices.reduce((s, d) => s + (d.blocked ? 0 : d.upRateKbps), 0) / 1000;

        setTrafficHistory((hist) => [
          ...hist.slice(-23),
          {
            timestamp: new Date().toLocaleTimeString([], { second: '2-digit' }),
            downloadMbps: Number(totalDownMbps.toFixed(2)),
            uploadMbps: Number(totalUpMbps.toFixed(2)),
          },
        ]);

        return {
          ...prev,
          administration: {
            ...prev.administration,
            uptimeSeconds: prev.administration.uptimeSeconds + 2,
          },
          devices: updatedDevices,
        };
      });
    }, 2000);

    return () => window.clearInterval(interval);
  }, [liveTrafficPaused]);

  const handleUpdateAdminPassword = (nextPass: string) => {
    setAdminPassword(nextPass);
    try {
      localStorage.setItem(ADMIN_PASS_KEY, nextPass);
    } catch {
      // ignore storage quota errors
    }
  };

  const handleAuthenticate = (passwordAttempt: string): boolean => {
    if (passwordAttempt !== adminPassword) {
      return false;
    }
    try {
      sessionStorage.setItem(AUTH_SESSION_KEY, '1');
    } catch {
      // ignore session storage errors
    }
    setConfig((prev) => ({
      ...prev,
      logs: [
        {
          id: `log-${Date.now()}`,
          time: new Date().toLocaleTimeString([], { hour12: false }),
          category: 'Security',
          message: 'Admin session unlocked via /login/Auth',
        },
        ...prev.logs,
      ],
    }));
    setIsAuthenticated(true);
    notify(lang === 'bn' ? 'রাউটার কনসোলে স্বাগতম' : 'Authenticated to Tenda F6 Console');
    return true;
  };

  const handleLogout = () => {
    try {
      sessionStorage.removeItem(AUTH_SESSION_KEY);
    } catch {
      // ignore
    }
    setIsAuthenticated(false);
    setActiveSection('status');
    notify(lang === 'bn' ? 'সেশন লক করা হয়েছে' : 'Session locked');
  };

  const handleSelectSection = (section: NavSection) => {
    if (section === activeSection) return;
    setSectionLoading(true);
    setActiveSection(section);
    window.setTimeout(() => setSectionLoading(false), 160);
  };

  const commitSave = () => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(config));
    } catch {
      // ignore storage quota errors
    }
    setSavedConfig(config);
    setSavedSnapshot(serializePersistentConfig(config));
    notify(
      lang === 'bn'
        ? 'রাউটার সেটিংস সফলভাবে সেভ হয়েছে'
        : 'Router configuration saved & applied'
    );
  };

  const handleDiscardChanges = () => {
    setConfig((prev) => ({
      ...savedConfig,
      administration: {
        ...savedConfig.administration,
        uptimeSeconds: prev.administration.uptimeSeconds,
      },
    }));
    notify(lang === 'bn' ? 'অসংরক্ষিত পরিবর্তন বাতিল করা হয়েছে' : 'Unsaved changes discarded');
  };

  const getRebootReason = (prevCfg: RouterConfig, nextCfg: RouterConfig): string | null => {
    if (
      prevCfg.administration.lanIp !== nextCfg.administration.lanIp ||
      prevCfg.administration.lanMask !== nextCfg.administration.lanMask
    ) {
      return lang === 'bn'
        ? `নতুন LAN IP (${nextCfg.administration.lanIp}) কার্যকর করতে রাউটার রিস্টার্ট হচ্ছে...`
        : `Rebooting to apply new LAN IP (${nextCfg.administration.lanIp}) and redirect admin gateway...`;
    }
    if (
      prevCfg.administration.dhcpEnabled !== nextCfg.administration.dhcpEnabled ||
      prevCfg.administration.dhcpStart !== nextCfg.administration.dhcpStart ||
      prevCfg.administration.dhcpEnd !== nextCfg.administration.dhcpEnd
    ) {
      return lang === 'bn'
        ? 'DHCP সার্ভারের নতুন সেটিংস কার্যকর করতে রাউটার রিস্টার্ট হচ্ছে...'
        : 'Rebooting to reinitialize DHCP server leases and LAN pool...';
    }
    if (
      prevCfg.repeating.mode !== nextCfg.repeating.mode ||
      prevCfg.repeating.upstreamSsid !== nextCfg.repeating.upstreamSsid ||
      prevCfg.repeating.upstreamSecurity !== nextCfg.repeating.upstreamSecurity ||
      prevCfg.repeating.upstreamPassword !== nextCfg.repeating.upstreamPassword
    ) {
      return lang === 'bn'
        ? 'ওয়্যারলেস রিপিটার/AP মোড কার্যকর করতে রাউটার রিস্টার্ট হচ্ছে...'
        : 'Rebooting to switch wireless repeating / bridge mode...';
    }
    return null;
  };

  const triggerAutoReboot = (reasonMsg: string) => {
    setRebootAuto(true);
    setRebootReason(reasonMsg);
    setRebootOpen(true);
  };

  const handleRequestSave = () => {
    const savedParsed = JSON.parse(savedSnapshot) as RouterConfig;
    const rebootMsg = getRebootReason(savedParsed, config);
    const criticalChanged = rebootMsg !== null || savedParsed.wan.mode !== config.wan.mode;
    if (criticalChanged) {
      setPendingConfirm({ kind: 'saveCritical' });
    } else {
      commitSave();
    }
  };

  const handleToggleHomePause = () => {
    if (!config.internetPaused) {
      setPendingConfirm({ kind: 'pauseHome' });
    } else {
      setConfig((prev) => ({ ...prev, internetPaused: false }));
      notify(lang === 'bn' ? 'পুরো বাসার ইন্টারনেট চালু হয়েছে' : 'Whole-home internet resumed');
    }
  };

  const handleToggleGamerMode = (enabled: boolean, deviceId?: string) => {
    setConfig((prev) => {
      const targetId = deviceId ?? prev.gamerMode.deviceId ?? prev.devices[0]?.id ?? '';
      return {
        ...prev,
        gamerMode: {
          enabled,
          deviceId: targetId,
        },
        devices: prev.devices.map((dev) =>
          enabled && dev.id === targetId
            ? { ...dev, downLimitKbps: 0, upLimitKbps: 0, blocked: false }
            : dev
        ),
      };
    });
    notify(
      enabled
        ? lang === 'bn'
          ? 'গেমার মোড চালু হয়েছে'
          : 'Gamer Mode prioritized selected device'
        : lang === 'bn'
          ? 'গেমার মোড বন্ধ করা হয়েছে'
          : 'Gamer Mode disabled'
    );
  };

  const handleToggleShield = (key: 'adBlocker' | 'familyShield' | 'intruderAlert') => {
    setConfig((prev) => {
      const nextValue = !prev.shield[key];
      const nextShield = {
        ...prev.shield,
        [key]: nextValue,
        ...(key === 'adBlocker' && nextValue ? { familyShield: false } : {}),
        ...(key === 'familyShield' && nextValue ? { adBlocker: false } : {}),
      };

      let nextWan = prev.wan;
      if (key === 'adBlocker' || key === 'familyShield') {
        if (nextShield.adBlocker) {
          nextWan = {
            ...prev.wan,
            dnsMode: 'manual',
            primaryDns: '94.140.14.14',
            secondaryDns: '94.140.15.15',
          };
        } else if (nextShield.familyShield) {
          nextWan = {
            ...prev.wan,
            dnsMode: 'manual',
            primaryDns: '1.1.1.3',
            secondaryDns: '1.0.0.3',
          };
        } else {
          nextWan = {
            ...prev.wan,
            dnsMode: 'auto',
            primaryDns: '1.1.1.1',
            secondaryDns: '8.8.8.8',
          };
        }
      }

      return {
        ...prev,
        shield: nextShield,
        wan: nextWan,
      };
    });

    notify(
      lang === 'bn'
        ? 'নেটওয়ার্ক শিল্ড সেটিংস আপডেট হয়েছে'
        : 'Network Shield policy updated'
    );
  };

  const handleTrustAllDevices = () => {
    setConfig((prev) => ({
      ...prev,
      devices: prev.devices.map((d) => ({ ...d, trusted: true })),
    }));
    setNewDeviceAlert(null);
    notify(
      lang === 'bn'
        ? 'সব সংযুক্ত ডিভাইসকে বিশ্বস্ত হিসেবে চিহ্নিত করা হয়েছে'
        : 'All connected devices marked as trusted'
    );
  };

  const handleSimulateNewDevice = () => {
    const randomOctet = 135 + Math.floor(Math.random() * 50);
    const macByte = Math.floor(10 + Math.random() * 88)
      .toString(16)
      .toUpperCase()
      .padStart(2, '0');
    const joined: ConnectedDevice = {
      id: `dev-${Date.now()}`,
      name: lang === 'bn' ? 'অচেনা ফোন (Realme)' : 'New Phone (Realme)',
      icon: 'phone',
      mac: `B4:AE:2B:77:1C:${macByte}`,
      ip: `192.168.0.${randomOctet}`,
      interfaceType: '2.4GHz',
      signalDbm: -53,
      downRateKbps: 380,
      upRateKbps: 65,
      downLimitKbps: 0,
      upLimitKbps: 0,
      sessionDataMB: 12,
      blocked: false,
      trusted: false,
      leaseRemaining: '24h 00m',
    };

    setConfig((prev) => ({
      ...prev,
      devices: [joined, ...prev.devices],
      logs: [
        {
          id: `log-${Date.now()}`,
          time: new Date().toLocaleTimeString([], { hour12: false }),
          category: 'Wi-Fi',
          message: `New client associated: ${joined.mac} (${joined.ip})`,
        },
        ...prev.logs,
      ],
    }));

    if (config.shield.intruderAlert) {
      setNewDeviceAlert(joined);
    }
  };

  const handleChangeRevision = (rev: HardwareRevision) => {
    setConfig((prev) => ({
      ...prev,
      hardwareRevision: rev,
      administration: {
        ...prev.administration,
        firmwareVersion:
          rev === 'V1'
            ? 'V12.01.01.38_multi'
            : rev === 'V3'
              ? 'V12.01.01.48_multi'
              : rev === 'V5'
                ? 'V12.01.02.14_multi'
                : 'V12.01.02.21_multi',
      },
    }));
  };

  const handleApplyWizard = (patch: {
    wanMode: WanMode;
    pppoeUser: string;
    pppoePass: string;
    ssid: string;
    wifiPassword: string;
    adminPassword?: string;
  }) => {
    if (patch.adminPassword) {
      handleUpdateAdminPassword(patch.adminPassword);
    }
    setConfig((prev) => ({
      ...prev,
      wan: {
        ...prev.wan,
        mode: patch.wanMode,
        pppoeUser: patch.pppoeUser,
        pppoePass: patch.pppoePass,
      },
      wireless: {
        ...prev.wireless,
        ssid: patch.ssid,
        password: patch.wifiPassword,
      },
    }));
    notify(
      lang === 'bn'
        ? 'কুইক সেটআপ সম্পন্ন হয়েছে (/goform/setWizard)'
        : 'Quick Setup applied via /goform/setWizard'
    );
  };

  const confirmModalProps = (() => {
    if (!pendingConfirm) return null;
    if (pendingConfirm.kind === 'factoryReset') {
      return {
        title: t.confirmations.factoryResetTitle,
        body: t.confirmations.factoryResetBody,
        tone: 'danger' as const,
        onConfirm: () => {
          try {
            localStorage.removeItem(STORAGE_KEY);
          } catch {
            // ignore storage errors
          }
          handleUpdateAdminPassword('admin');
          setConfig(DEFAULT_ROUTER_CONFIG);
          setSavedConfig(DEFAULT_ROUTER_CONFIG);
          setSavedSnapshot(serializePersistentConfig(DEFAULT_ROUTER_CONFIG));
          setPendingConfirm(null);
          triggerAutoReboot(
            lang === 'bn'
              ? 'ফ্যাক্টরি ডিফল্ট সেটিংস রিস্টোর হয়েছে। রাউটার রিস্টার্ট হচ্ছে...'
              : 'Factory defaults restored. Router is rebooting...'
          );
        },
      };
    }
    if (pendingConfirm.kind === 'restore') {
      return {
        title: t.confirmations.restoreTitle,
        body: t.confirmations.restoreBody,
        tone: 'warning' as const,
        onConfirm: () => {
          setConfig(pendingConfirm.config);
          setSavedConfig(pendingConfirm.config);
          setSavedSnapshot(serializePersistentConfig(pendingConfirm.config));
          setPendingConfirm(null);
          triggerAutoReboot(
            lang === 'bn'
              ? 'ব্যাকআপ কনফিগারেশন রিস্টোর হয়েছে। রাউটার রিস্টার্ট হচ্ছে...'
              : 'Backup configuration imported. Router is rebooting...'
          );
        },
      };
    }
    if (pendingConfirm.kind === 'pauseHome') {
      return {
        title: t.confirmations.pauseHomeTitle,
        body: t.confirmations.pauseHomeBody,
        tone: 'warning' as const,
        onConfirm: () => {
          setConfig((prev) => ({ ...prev, internetPaused: true }));
          setPendingConfirm(null);
          notify(lang === 'bn' ? 'পুরো বাসার ইন্টারনেট পজ করা হয়েছে' : 'Whole-home internet paused');
        },
      };
    }
    const savedParsed = JSON.parse(savedSnapshot) as RouterConfig;
    const rebootMsg = getRebootReason(savedParsed, config);
    return {
      title: t.confirmations.saveCriticalTitle,
      body: rebootMsg
        ? lang === 'bn'
          ? 'এই পরিবর্তনটি (LAN IP, DHCP বা Repeating মোড) কার্যকর করতে রাউটারটি অটোমেটিক রিবুট নেবে এবং সংযোগ সাময়িকভাবে বিচ্ছিন্ন হবে।'
          : 'Applying this change (LAN IP, DHCP, or Repeating mode) will automatically reboot the router and temporarily disconnect active clients.'
        : t.confirmations.saveCriticalBody,
      tone: 'warning' as const,
      onConfirm: () => {
        setPendingConfirm(null);
        commitSave();
        if (rebootMsg) {
          triggerAutoReboot(rebootMsg);
        }
      },
    };
  })();

  const handleRequestPurchaseFromDemo = () => {
    if (embedded && window.parent !== window) {
      window.parent.postMessage({ type: 'F6_SIM_GOTO_ORDER' }, window.location.origin);
    }
  };

  return (
    <MotionConfig reducedMotion="user">
      {!isAuthenticated ? (
        <LoginView
          lanIp={config.administration.lanIp}
          wanConnected={!config.internetPaused}
          ssid={config.wireless.ssid}
          hardwareRevision={config.hardwareRevision}
          firmwareVersion={config.administration.firmwareVersion}
          theme={theme}
          lang={lang}
          isDefaultPassword={adminPassword === 'admin'}
          onChangeTheme={handleChangeTheme}
          onChangeLang={setLang}
          onAuthenticate={handleAuthenticate}
          onResetDemoPassword={() => {
            handleUpdateAdminPassword('admin');
            notify(
              lang === 'bn'
                ? 'প্রোটোটাইপ পাসওয়ার্ড "admin"-এ রিসেট হয়েছে'
                : 'Prototype password reset to "admin"'
            );
          }}
        />
      ) : (
        <div className="min-h-screen flex router-canvas-bg text-slate-900 dark:text-slate-100 transition-colors duration-150">
          <Sidebar
            activeSection={activeSection}
            onSelectSection={handleSelectSection}
            uptimeSeconds={config.administration.uptimeSeconds}
            internetPaused={config.internetPaused}
            lang={lang}
            onChangeLang={setLang}
            onOpenWizard={() => setWizardOpen(true)}
            onRequestReboot={() => {
              setRebootAuto(false);
              setRebootReason(undefined);
              setRebootOpen(true);
            }}
            onLogout={handleLogout}
            t={t}
          />

          <div className="flex-1 flex flex-col min-w-0">
            <TopBar
              activeSection={activeSection}
              hasUnsavedChanges={hasUnsavedChanges}
              internetPaused={config.internetPaused}
              theme={theme}
              lang={lang}
              onChangeTheme={handleChangeTheme}
              onSave={handleRequestSave}
              onLogout={handleLogout}
              t={t}
            />

            <main className="flex-1 px-4 sm:px-6 pt-4 pb-20 lg:pb-5 max-w-[1440px] w-full mx-auto space-y-3.5">
              {newDeviceAlert && (() => {
                const resolved = resolveDeviceDisplay(newDeviceAlert, deviceAliases);
                return (
                  <div
                    role="alert"
                    className="rounded-2xl border border-amber-500/40 dark:border-teal-500/40 bg-amber-50/90 dark:bg-teal-500/10 px-5 py-3.5 flex flex-wrap items-center justify-between gap-4"
                  >
                    <div className="flex items-center gap-3 text-xs sm:text-sm text-slate-900 dark:text-teal-100">
                      <BellRing className="h-4 w-4 text-amber-600 dark:text-teal-400 shrink-0" />
                      <span>
                        <strong className="font-semibold">{t.alerts.newDevicePrefix}</strong>{' '}
                        {resolved.displayName}{' '}
                        <span className="font-mono text-xs text-slate-600 dark:text-slate-300">
                          ({newDeviceAlert.ip} · {newDeviceAlert.mac})
                        </span>
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setConfig((prev) => ({
                            ...prev,
                            devices: prev.devices.map((d) =>
                              d.id === newDeviceAlert.id ? { ...d, trusted: true } : d
                            ),
                          }));
                          setNewDeviceAlert(null);
                          notify(
                            lang === 'bn'
                              ? `${resolved.displayName} বিশ্বস্ত হিসেবে অনুমোদিত হয়েছে`
                              : `Trusted ${resolved.displayName}`
                          );
                        }}
                        className="rounded-xl bg-teal-600 dark:bg-teal-500 px-3 py-1.5 text-xs font-semibold text-white dark:text-slate-950"
                      >
                        {t.alerts.allow}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleBlockDeviceByMac(newDeviceAlert.mac, resolved.displayName)}
                        className="rounded-xl bg-rose-600 hover:bg-rose-500 px-3 py-1.5 text-xs font-semibold text-white"
                      >
                        {lang === 'bn' ? 'সরাসরি ব্লক করুন' : 'Block MAC'}
                      </button>
                      <button
                        type="button"
                        onClick={() => setNewDeviceAlert(null)}
                        className="rounded-xl px-2.5 py-1.5 text-xs text-slate-600 dark:text-slate-300 hover:underline"
                      >
                        {t.alerts.dismiss}
                      </button>
                    </div>
                  </div>
                );
              })()}

              {sectionLoading ? (
                <ViewSkeleton />
              ) : (
                <AnimatePresence mode="wait" initial={false}>
                  <motion.div
                    key={activeSection}
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -4 }}
                    transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
                  >
                    {activeSection === 'status' && (
                      <StatusView
                        config={config}
                        deviceAliases={deviceAliases}
                        lang={lang}
                        t={t}
                        trafficHistory={trafficHistory}
                        liveTrafficPaused={liveTrafficPaused}
                        onToggleLiveTraffic={() => setLiveTrafficPaused((v) => !v)}
                        onToggleHomePause={handleToggleHomePause}
                        onChangeRevision={handleChangeRevision}
                        onToggleGamerMode={handleToggleGamerMode}
                        onToggleShield={handleToggleShield}
                        onTrustAllDevices={handleTrustAllDevices}
                        onSimulateUnknownMac={handleSimulateNewDevice}
                        onNavigate={handleSelectSection}
                      />
                    )}

                    {activeSection === 'internet' && (
                      <InternetView
                        wan={config.wan}
                        lang={lang}
                        t={t}
                        hasUnsavedChanges={hasUnsavedChanges}
                        onChange={(wan) => setConfig((prev) => ({ ...prev, wan }))}
                        onSave={handleRequestSave}
                        onDiscard={handleDiscardChanges}
                        onNotify={notify}
                      />
                    )}

                    {activeSection === 'wireless' && (
                      <WirelessView
                        wireless={config.wireless}
                        lang={lang}
                        t={t}
                        hasUnsavedChanges={hasUnsavedChanges}
                        onChange={(wireless) => setConfig((prev) => ({ ...prev, wireless }))}
                        onSave={handleRequestSave}
                        onDiscard={handleDiscardChanges}
                      />
                    )}

                    {activeSection === 'bandwidth' && (
                      <BandwidthView
                        devices={config.devices}
                        deviceAliases={deviceAliases}
                        internetPaused={config.internetPaused}
                        lang={lang}
                        t={t}
                        hasUnsavedChanges={hasUnsavedChanges}
                        onUpdateDevices={(devices) => setConfig((prev) => ({ ...prev, devices }))}
                        onSetDeviceAlias={handleSetDeviceAlias}
                        onBlockDeviceByMac={handleBlockDeviceByMac}
                        onToggleHomePause={handleToggleHomePause}
                        onSimulateJoin={handleSimulateNewDevice}
                        onOpenMacFilter={() => handleSelectSection('advanced')}
                        onSave={handleRequestSave}
                        onDiscard={handleDiscardChanges}
                      />
                    )}

                    {activeSection === 'repeating' && (
                      <RepeatingView
                        repeating={config.repeating}
                        lang={lang}
                        t={t}
                        hasUnsavedChanges={hasUnsavedChanges}
                        onChange={(repeating) => setConfig((prev) => ({ ...prev, repeating }))}
                        onSave={handleRequestSave}
                        onDiscard={handleDiscardChanges}
                      />
                    )}

                    {activeSection === 'parental' && (
                      <ParentalView
                        parental={config.parental}
                        devices={config.devices}
                        deviceAliases={deviceAliases}
                        internetPaused={config.internetPaused}
                        lang={lang}
                        t={t}
                        hasUnsavedChanges={hasUnsavedChanges}
                        onChange={(parental) => setConfig((prev) => ({ ...prev, parental }))}
                        onToggleHomePause={handleToggleHomePause}
                        onToggleDeviceBlock={(deviceId) =>
                          setConfig((prev) => ({
                            ...prev,
                            devices: prev.devices.map((d) =>
                              d.id === deviceId ? { ...d, blocked: !d.blocked } : d
                            ),
                          }))
                        }
                        onSave={handleRequestSave}
                        onDiscard={handleDiscardChanges}
                      />
                    )}

                    {activeSection === 'advanced' && (
                      <AdvancedView
                        advanced={config.advanced}
                        devices={config.devices}
                        deviceAliases={deviceAliases}
                        lang={lang}
                        t={t}
                        hasUnsavedChanges={hasUnsavedChanges}
                        onChange={(advanced) => setConfig((prev) => ({ ...prev, advanced }))}
                        onSave={handleRequestSave}
                        onDiscard={handleDiscardChanges}
                      />
                    )}

                    {activeSection === 'administration' && (
                      <AdministrationView
                        config={config}
                        lang={lang}
                        t={t}
                        hasUnsavedChanges={hasUnsavedChanges}
                        onChangeAdmin={(administration) =>
                          setConfig((prev) => ({ ...prev, administration }))
                        }
                        onRequestRestoreConfig={(parsed) =>
                          setPendingConfirm({ kind: 'restore', config: parsed })
                        }
                        onRequestFactoryReset={() => setPendingConfirm({ kind: 'factoryReset' })}
                        onSave={handleRequestSave}
                        onDiscard={handleDiscardChanges}
                        onNotify={notify}
                        onUpdateAdminPassword={handleUpdateAdminPassword}
                        demoProtected={demoProtected}
                        onRequestPurchase={handleRequestPurchaseFromDemo}
                      />
                    )}
                  </motion.div>
                </AnimatePresence>
              )}
            </main>
          </div>

          <RebootModal
            open={rebootOpen}
            lang={lang}
            autoStart={rebootAuto}
            reason={rebootReason}
            onClose={() => {
              setRebootOpen(false);
              setRebootAuto(false);
              setRebootReason(undefined);
            }}
            onRebootComplete={() => {
              setConfig((prev) => ({
                ...prev,
                administration: { ...prev.administration, uptimeSeconds: 12 },
              }));
              notify(
                lang === 'bn' ? 'Tenda F6 সফলভাবে রিবুট হয়েছে' : 'Tenda F6 rebooted successfully'
              );
            }}
          />

          <QuickSetupModal
            open={wizardOpen}
            lang={lang}
            config={config}
            onClose={() => setWizardOpen(false)}
            onApplyWizard={handleApplyWizard}
          />

          {confirmModalProps && (
            <ConfirmModal
              open={true}
              title={confirmModalProps.title}
              body={confirmModalProps.body}
              tone={confirmModalProps.tone}
              confirmLabel={t.actions.confirm}
              cancelLabel={t.actions.cancel}
              onConfirm={confirmModalProps.onConfirm}
              onCancel={() => setPendingConfirm(null)}
            />
          )}

          <MobileBottomNav
            activeSection={activeSection}
            onSelectSection={handleSelectSection}
            uptimeSeconds={config.administration.uptimeSeconds}
            internetPaused={config.internetPaused}
            lang={lang}
            onChangeLang={setLang}
            onOpenWizard={() => setWizardOpen(true)}
            onRequestReboot={() => {
              setRebootAuto(false);
              setRebootReason(undefined);
              setRebootOpen(true);
            }}
            onLogout={handleLogout}
            t={t}
            moreOpen={mobileMoreOpen}
            onMoreOpenChange={setMobileMoreOpen}
          />
        </div>
      )}

      {toast && (
        <div
          role="status"
          className="fixed bottom-20 lg:bottom-5 right-4 lg:right-5 z-50 flex items-center gap-2.5 rounded-xl border border-slate-200/90 dark:border-teal-500/25 bg-white dark:bg-[#0B1317] px-4 py-3 text-xs font-medium text-slate-900 dark:text-slate-100 shadow-lg"
        >
          <CheckCircle2 className="h-4 w-4 text-teal-500 dark:text-teal-400 shrink-0" />
          <span>{toast}</span>
        </div>
      )}
    </MotionConfig>
  );
}
