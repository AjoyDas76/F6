import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Lock,
  Monitor,
  Moon,
  Pause,
  Play,
  RotateCcw,
  Smartphone,
  Square,
  Sun,
} from 'lucide-react';
import { LanguageCode, NavSection } from '../types/router';

export type SimulatorViewport = 'desktop' | 'mobile';

interface DeviceSimulatorStageProps {
  lang: LanguageCode;
  onChangeLang: (lang: LanguageCode) => void;
  onRequestPurchase: () => void;
}

interface TourScene {
  id: string;
  viewport: SimulatorViewport;
  theme: 'light' | 'dark';
  authenticated: boolean;
  section: NavSection;
  modal: 'none' | 'wizard' | 'more';
  titleEn: string;
  titleBn: string;
  captionEn: string;
  captionBn: string;
}

const TOUR_SCENES: TourScene[] = [
  {
    id: 'login',
    viewport: 'desktop',
    theme: 'dark',
    authenticated: false,
    section: 'status',
    modal: 'none',
    titleEn: 'Modern Login Lock Screen',
    titleBn: 'আধুনিক লগইন স্ক্রিন',
    captionEn: 'Clean authentication screen with live WAN status, SSID preview, and instant EN/বাংলা switch.',
    captionBn: 'লাইভ ইন্টারনেট স্ট্যাটাস, Wi-Fi নাম ও দ্রুত বাংলা/ইংরেজি ভাষা পরিবর্তনসহ নতুন লগইন পেজ।',
  },
  {
    id: 'dashboard',
    viewport: 'desktop',
    theme: 'dark',
    authenticated: true,
    section: 'status',
    modal: 'none',
    titleEn: 'Live Dashboard & Speed Telemetry',
    titleBn: 'লাইভ ড্যাশবোর্ড ও রিয়েল স্পিড',
    captionEn: 'Real-time download/upload speed chart, connected device count, Gamer Mode, and Security Shield.',
    captionBn: 'রিয়েল-টাইম ডাউনলোড ও আপলোড স্পিড গ্রাফ, যুক্ত ডিভাইস সংখ্যা, গেমার মোড ও সিকিউরিটি শিল্ড।',
  },
  {
    id: 'internet',
    viewport: 'desktop',
    theme: 'dark',
    authenticated: true,
    section: 'internet',
    modal: 'none',
    titleEn: 'Internet & WAN Configuration',
    titleBn: 'ইন্টারনেট ও WAN সেটআপ',
    captionEn: 'Switch between PPPoE, Dynamic IP, or Static IP with custom primary/secondary DNS and MTU controls.',
    captionBn: 'PPPoE, ডায়নামিক IP বা স্ট্যাটিক IP সংযোগের পাশাপাশি কাস্টম DNS ও MTU সেটিংস।',
  },
  {
    id: 'wireless',
    viewport: 'desktop',
    theme: 'dark',
    authenticated: true,
    section: 'wireless',
    modal: 'none',
    titleEn: 'Wi-Fi Controls & Instant QR Share',
    titleBn: 'Wi-Fi ও ইনস্ট্যান্ট QR শেয়ার',
    captionEn: 'Manage SSID, WPA2 passphrase, transmit power, guest network, and scannable Wi-Fi QR code.',
    captionBn: 'Wi-Fi নাম, পাসওয়ার্ড, সিগন্যাল পাওয়ার, গেস্ট নেটওয়ার্ক ও স্ক্যানযোগ্য QR কোড।',
  },
  {
    id: 'bandwidth',
    viewport: 'desktop',
    theme: 'dark',
    authenticated: true,
    section: 'bandwidth',
    modal: 'none',
    titleEn: 'Per-Device QoS Speed Limit & Block',
    titleBn: 'ডিভাইস অনুযায়ী QoS স্পিড ও ব্লক',
    captionEn: 'Inspect live KB/s usage per phone or laptop, cap download/upload speeds, or block MACs in 1 click.',
    captionBn: 'কোন ডিভাইসে কত গতি চলছে তা দেখে লিমিট সেট করুন অথবা ১-ক্লিকে অচেনা ডিভাইস ব্লক করুন।',
  },
  {
    id: 'wizard',
    viewport: 'desktop',
    theme: 'dark',
    authenticated: true,
    section: 'status',
    modal: 'wizard',
    titleEn: '3-Step Quick Setup Wizard',
    titleBn: '৩-ধাপের কুইক সেটআপ উইজার্ড',
    captionEn: 'Configure ISP connection, Wi-Fi name/password, and admin security in a guided 3-step modal.',
    captionBn: 'মাত্র ৩ ধাপে ইন্টারনেট, Wi-Fi এবং অ্যাডমিন পাসওয়ার্ড সেটআপ করার সহজ উইজার্ড।',
  },
  {
    id: 'repeating-light',
    viewport: 'desktop',
    theme: 'light',
    authenticated: true,
    section: 'repeating',
    modal: 'none',
    titleEn: 'Light Mode & Wireless Repeating',
    titleBn: 'লাইট থিম ও রিপিটার মোড',
    captionEn: 'Crisp daytime Light Mode showcasing WISP / Universal Repeater mode and nearby Wi-Fi scanner.',
    captionBn: 'পরিষ্কার লাইট থিমে WISP ও রিপিটার মোড এবং আশেপাশের Wi-Fi স্ক্যান করার সুবিধা।',
  },
  {
    id: 'parental',
    viewport: 'desktop',
    theme: 'dark',
    authenticated: true,
    section: 'parental',
    modal: 'none',
    titleEn: 'Parental Control & Schedules',
    titleBn: 'প্যারেন্টাল কন্ট্রোল ও সময়সূচি',
    captionEn: 'Schedule automatic Wi-Fi bedtime windows and pause internet access for selected devices.',
    captionBn: 'নির্দিষ্ট সময়ে ইন্টারনেট বন্ধ রাখা এবং ডিভাইসভিত্তিক প্যারেন্টাল নিয়ন্ত্রণ ব্যবস্থা।',
  },
  {
    id: 'advanced',
    viewport: 'desktop',
    theme: 'dark',
    authenticated: true,
    section: 'advanced',
    modal: 'none',
    titleEn: 'MAC Blacklist & Port Forwarding',
    titleBn: 'MAC ব্ল্যাকলিস্ট ও পোর্ট ফরওয়ার্ডিং',
    captionEn: 'Manage allowed/blocked MAC addresses, static DHCP leases, UPnP, and port forwarding rules.',
    captionBn: 'ব্ল্যাকলিস্ট/হোয়াইটলিস্ট MAC ফিল্টার, স্ট্যাটিক IP রিজার্ভেশন এবং পোর্ট ফরওয়ার্ডিং।',
  },
  {
    id: 'system',
    viewport: 'desktop',
    theme: 'dark',
    authenticated: true,
    section: 'administration',
    modal: 'none',
    titleEn: 'System Diagnostics & Firmware Upgrade',
    titleBn: 'সিস্টেম টুলস ও ফার্মওয়্যার আপগ্রেড',
    captionEn: 'Inspect uptime, hardware checksums, backup/restore settings, and safe local .bin flashing.',
    captionBn: 'রাউটারের আপটাইম, ব্যাকআপ/রিস্টোর এবং নিরাপদ লোকাল .bin ফার্মওয়্যার আপগ্রেড প্যানেল।',
  },
  {
    id: 'mobile-dashboard',
    viewport: 'mobile',
    theme: 'dark',
    authenticated: true,
    section: 'status',
    modal: 'none',
    titleEn: 'Responsive Mobile View (390px)',
    titleBn: 'মোবাইল ভিউ ড্যাশবোর্ড (390px)',
    captionEn: 'Thumb-ready mobile layout with fixed 5-tab bottom navigation designed specifically for phones.',
    captionBn: 'ফোন থেকে সহজে ব্যবহারের জন্য নিচে ফিক্সড ৫-বাটনের রেসপনসিভ মোবাইল ইন্টারফেস।',
  },
  {
    id: 'mobile-more',
    viewport: 'mobile',
    theme: 'dark',
    authenticated: true,
    section: 'status',
    modal: 'more',
    titleEn: 'Mobile Floating "More" Menu Sheet',
    titleBn: 'মোবাইলের ভাসমান "More" মেনু',
    captionEn: 'Tap "More" to access Repeating, Parental, Quick Setup, Language toggle, and 1-tap Reboot.',
    captionBn: 'More বাটনে ক্লিক করলেই রিপিটার, প্যারেন্টাল, কুইক সেটআপ, ভাষা ও রিবুট শিট ওপেন হয়।',
  },
];

const DESKTOP_W = 1280;
const DESKTOP_H = 760;
const MOBILE_W = 390;
const MOBILE_H = 780;

export function DeviceSimulatorStage({
  lang,
  onChangeLang,
  onRequestPurchase,
}: DeviceSimulatorStageProps) {
  const isBn = lang === 'bn';
  const [viewport, setViewport] = useState<SimulatorViewport>('desktop');
  const [simTheme, setSimTheme] = useState<'light' | 'dark'>('dark');
  const [activeSection, setActiveSection] = useState<NavSection>('status');
  const [showLoginScreen, setShowLoginScreen] = useState(false);

  // Auto-Tour state
  const [tourActive, setTourActive] = useState(false);
  const [tourPaused, setTourPaused] = useState(false);
  const [tourIndex, setTourIndex] = useState(0);
  const [tourPaceMs, setTourPaceMs] = useState<number>(4500);

  const stageRef = useRef<HTMLDivElement | null>(null);
  const iframeRef = useRef<HTMLIFrameElement | null>(null);
  const [stageWidth, setStageWidth] = useState<number>(1280);

  // Capture initial URL params once so toggling viewport/lang never reloads the iframe
  const initialSrc = useMemo(() => {
    const base = typeof window !== 'undefined' ? window.location.pathname : './';
    return `${base}?sim=1&autologin=1&lang=${lang}&theme=dark`;
  }, []);

  useEffect(() => {
    const el = stageRef.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const update = () => {
      setStageWidth(el.clientWidth || 1280);
    };
    update();
    const observer = new ResizeObserver(update);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  // Listen to state updates or purchase jump requests from the embedded simulator iframe
  useEffect(() => {
    const onMessage = (event: MessageEvent) => {
      if (event.origin !== window.location.origin) return;
      const data = event.data as
        | {
            type: 'F6_SIM_STATE';
            section: NavSection;
            authenticated: boolean;
            lang: LanguageCode;
          }
        | { type: 'F6_SIM_GOTO_ORDER' }
        | null;
      if (!data || typeof data !== 'object') return;
      if (data.type === 'F6_SIM_STATE') {
        setActiveSection(data.section);
        setShowLoginScreen(!data.authenticated);
      } else if (data.type === 'F6_SIM_GOTO_ORDER') {
        onRequestPurchase();
      }
    };
    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, [onRequestPurchase]);

  const postToSim = (payload: Record<string, unknown>) => {
    const win = iframeRef.current?.contentWindow;
    if (win) {
      win.postMessage(payload, window.location.origin);
    }
  };

  // Keep simulator language synced when showcase language changes
  useEffect(() => {
    postToSim({ type: 'F6_SIM_SET_LANG', lang });
  }, [lang]);

  const applyTourScene = (scene: TourScene) => {
    setViewport(scene.viewport);
    setSimTheme(scene.theme);
    setActiveSection(scene.section);
    setShowLoginScreen(!scene.authenticated);
    postToSim({
      type: 'F6_SIM_TOUR_STEP',
      authenticated: scene.authenticated,
      section: scene.section,
      theme: scene.theme,
      modal: scene.modal,
    });
  };

  // Advance tour scenes automatically when active & unpaused
  useEffect(() => {
    if (!tourActive || tourPaused) return;
    const timer = window.setTimeout(() => {
      const nextIdx = (tourIndex + 1) % TOUR_SCENES.length;
      setTourIndex(nextIdx);
      applyTourScene(TOUR_SCENES[nextIdx]);
    }, tourPaceMs);
    return () => window.clearTimeout(timer);
  }, [tourActive, tourPaused, tourIndex, tourPaceMs]);

  const startTour = () => {
    setTourIndex(0);
    setTourPaused(false);
    setTourActive(true);
    applyTourScene(TOUR_SCENES[0]);
  };

  const stopTour = () => {
    setTourActive(false);
    setTourPaused(false);
    setShowLoginScreen(false);
    setActiveSection('status');
    setSimTheme('dark');
    postToSim({
      type: 'F6_SIM_TOUR_STEP',
      authenticated: true,
      section: 'status',
      theme: 'dark',
      modal: 'none',
    });
  };

  const goToTourStep = (nextIdx: number) => {
    const wrapped = (nextIdx + TOUR_SCENES.length) % TOUR_SCENES.length;
    setTourIndex(wrapped);
    applyTourScene(TOUR_SCENES[wrapped]);
  };

  const stopTourOnManualAction = () => {
    if (tourActive) {
      setTourActive(false);
      setTourPaused(false);
    }
  };

  const handleThemeSwitch = (next: 'light' | 'dark') => {
    stopTourOnManualAction();
    setSimTheme(next);
    postToSim({ type: 'F6_SIM_SET_THEME', theme: next });
  };

  const handleJumpSection = (sec: NavSection) => {
    stopTourOnManualAction();
    setShowLoginScreen(false);
    setActiveSection(sec);
    postToSim({ type: 'F6_SIM_NAV', section: sec });
  };

  const handleToggleLoginPreview = () => {
    stopTourOnManualAction();
    const next = !showLoginScreen;
    setShowLoginScreen(next);
    postToSim({ type: 'F6_SIM_LOCK', showLogin: next });
  };

  const handleResetDemo = () => {
    stopTourOnManualAction();
    setShowLoginScreen(false);
    setActiveSection('status');
    setSimTheme('dark');
    postToSim({ type: 'F6_SIM_RESET' });
  };

  const currentScene = TOUR_SCENES[tourIndex];
  const targetW = viewport === 'desktop' ? DESKTOP_W : MOBILE_W;
  const targetH = viewport === 'desktop' ? DESKTOP_H : MOBILE_H;
  const maxAvail = Math.max(280, stageWidth - (viewport === 'mobile' ? 24 : 0));
  const scale = Math.min(1, maxAvail / targetW);
  const scaledW = Math.round(targetW * scale);
  const scaledH = Math.round(targetH * scale);

  const quickScreens: { id: NavSection; labelEn: string; labelBn: string }[] = [
    { id: 'status', labelEn: 'Dashboard', labelBn: 'ড্যাশবোর্ড' },
    { id: 'internet', labelEn: 'Internet', labelBn: 'ইন্টারনেট' },
    { id: 'wireless', labelEn: 'Wi-Fi & QR', labelBn: 'Wi-Fi ও QR' },
    { id: 'bandwidth', labelEn: 'QoS Speed', labelBn: 'QoS গতি' },
    { id: 'repeating', labelEn: 'Repeating', labelBn: 'রিপিটার' },
    { id: 'parental', labelEn: 'Parental', labelBn: 'প্যারেন্টাল' },
    { id: 'advanced', labelEn: 'Advanced', labelBn: 'অ্যাডভান্সড' },
    { id: 'administration', labelEn: 'System', labelBn: 'সিস্টেম' },
  ];

  return (
    <div className="space-y-4">
      {/* Workspace Controls Bar */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1317] p-3.5 sm:p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          {/* Desktop View vs Mobile View Switcher */}
          <div className="flex flex-wrap items-center gap-2.5">
            <div
              role="group"
              aria-label={isBn ? 'ভিউপোর্ট পরিবর্তন' : 'Switch preview viewport'}
              className="inline-flex items-center p-1 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-[#070C0F]"
            >
              <button
                type="button"
                onClick={() => {
                  stopTourOnManualAction();
                  setViewport('desktop');
                }}
                className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  viewport === 'desktop'
                    ? 'bg-white dark:bg-teal-500 text-teal-700 dark:text-slate-950 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                }`}
              >
                <Monitor className="h-3.5 w-3.5" />
                <span>{isBn ? 'ডেস্কটপ ভিউ' : 'Desktop View'}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  stopTourOnManualAction();
                  setViewport('mobile');
                }}
                className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  viewport === 'mobile'
                    ? 'bg-white dark:bg-teal-500 text-teal-700 dark:text-slate-950 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                }`}
              >
                <Smartphone className="h-3.5 w-3.5" />
                <span>{isBn ? 'মোবাইল ভিউ' : 'Mobile View'}</span>
              </button>
            </div>

            {/* Auto-Tour Presentation Button */}
            <button
              type="button"
              onClick={() => {
                if (!tourActive) {
                  startTour();
                } else {
                  setTourPaused((p) => !p);
                }
              }}
              className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                tourActive
                  ? 'bg-amber-500 hover:bg-amber-400 text-slate-950'
                  : 'bg-teal-600 hover:bg-teal-500 dark:bg-teal-500 dark:hover:bg-teal-400 text-white dark:text-slate-950'
              }`}
            >
              {tourActive && !tourPaused ? (
                <Pause className="h-3.5 w-3.5" />
              ) : (
                <Play className="h-3.5 w-3.5" />
              )}
              <span>
                {!tourActive
                  ? isBn
                    ? 'অটো-ডেমো (Auto-Tour)'
                    : 'Start Auto-Tour'
                  : tourPaused
                    ? isBn
                      ? 'ডেমো চালান'
                      : 'Resume Tour'
                    : isBn
                      ? 'ডেমো পজ করুন'
                      : 'Pause Tour'}
              </span>
            </button>
          </div>

          {/* Right Utility Controls */}
          <div className="flex flex-wrap items-center gap-2">
            {/* Simulator Language Toggle */}
            <div className="inline-flex items-center p-0.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-[#070C0F]">
              {(['en', 'bn'] as const).map((code) => (
                <button
                  key={code}
                  type="button"
                  onClick={() => onChangeLang(code)}
                  className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    lang === code
                      ? 'bg-white dark:bg-teal-500 text-teal-700 dark:text-slate-950 shadow-xs'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                  }`}
                >
                  {code === 'en' ? 'EN' : 'বাংলা'}
                </button>
              ))}
            </div>

            {/* Simulator Theme Switch */}
            <div className="inline-flex items-center p-0.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-[#070C0F]">
              <button
                type="button"
                onClick={() => handleThemeSwitch('light')}
                aria-label={isBn ? 'লাইট থিম' : 'Light theme'}
                className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  simTheme === 'light'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-500 dark:text-slate-400'
                }`}
              >
                <Sun className="h-3.5 w-3.5" />
                <span>{isBn ? 'লাইট' : 'Light'}</span>
              </button>
              <button
                type="button"
                onClick={() => handleThemeSwitch('dark')}
                aria-label={isBn ? 'ডার্ক থিম' : 'Dark theme'}
                className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  simTheme === 'dark'
                    ? 'bg-slate-800 text-teal-300 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                <Moon className="h-3.5 w-3.5" />
                <span>{isBn ? 'ডার্ক' : 'Dark'}</span>
              </button>
            </div>

            <button
              type="button"
              onClick={handleResetDemo}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#070C0F] px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 hover:border-teal-500/40 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>{isBn ? 'রিসেট' : 'Reset'}</span>
            </button>

            <a
              href={`${typeof window !== 'undefined' ? window.location.pathname : './'}?sim=1&autologin=1&lang=${lang}&theme=${simTheme}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#070C0F] px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 hover:border-teal-500/40 whitespace-nowrap shrink-0"
            >
              <ExternalLink className="h-3.5 w-3.5" />
              <span>{isBn ? 'নতুন ট্যাবে খুলুন' : 'Full View'}</span>
            </a>
          </div>
        </div>

        {/* Active Auto-Tour Narration & Playback Bar */}
        {tourActive && (
          <div className="rounded-xl border border-teal-500/35 bg-teal-50/70 dark:bg-teal-500/[0.08] p-3.5 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="space-y-0.5 min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2 text-xs text-teal-800 dark:text-teal-300 font-semibold">
                  <span className="font-mono tabular-nums">
                    {String(tourIndex + 1).padStart(2, '0')} / {TOUR_SCENES.length}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>
                    {currentScene.viewport === 'desktop'
                      ? isBn
                        ? 'ডেস্কটপ ভিউ'
                        : 'Desktop'
                      : isBn
                        ? 'মোবাইল ভিউ'
                        : 'Mobile'}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="text-slate-900 dark:text-slate-50">
                    {isBn ? currentScene.titleBn : currentScene.titleEn}
                  </span>
                </div>
                <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
                  {isBn ? currentScene.captionBn : currentScene.captionEn}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                <div className="inline-flex items-center p-0.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#070C0F] text-[11px]">
                  {[
                    { ms: 3000, label: '3s' },
                    { ms: 4500, label: '4.5s' },
                    { ms: 7000, label: '7s' },
                  ].map((opt) => (
                    <button
                      key={opt.ms}
                      type="button"
                      onClick={() => setTourPaceMs(opt.ms)}
                      className={`px-2 py-1 rounded-md font-mono font-semibold cursor-pointer ${
                        tourPaceMs === opt.ms
                          ? 'bg-teal-600 text-white dark:bg-teal-500 dark:text-slate-950'
                          : 'text-slate-600 dark:text-slate-400'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>

                <button
                  type="button"
                  onClick={() => goToTourStep(tourIndex - 1)}
                  aria-label={isBn ? 'পূর্ববর্তী স্লাইড' : 'Previous scene'}
                  className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#070C0F] p-1.5 text-slate-700 dark:text-slate-200 hover:border-teal-500/40 cursor-pointer"
                >
                  <ChevronLeft className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => goToTourStep(tourIndex + 1)}
                  aria-label={isBn ? 'পরবর্তী স্লাইড' : 'Next scene'}
                  className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#070C0F] p-1.5 text-slate-700 dark:text-slate-200 hover:border-teal-500/40 cursor-pointer"
                >
                  <ChevronRight className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={stopTour}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#070C0F] px-2.5 py-1.5 text-xs font-semibold text-rose-600 dark:text-rose-400 hover:border-rose-500/40 cursor-pointer"
                >
                  <Square className="h-3 w-3" />
                  <span>{isBn ? 'বন্ধ করুন' : 'Stop'}</span>
                </button>
              </div>
            </div>

            {/* Scene Progress Dots/Bar */}
            <div className="grid grid-cols-12 gap-1 pt-0.5">
              {TOUR_SCENES.map((scene, idx) => (
                <button
                  key={scene.id}
                  type="button"
                  onClick={() => goToTourStep(idx)}
                  aria-label={isBn ? scene.titleBn : scene.titleEn}
                  className={`h-1.5 rounded-full transition-colors cursor-pointer ${
                    idx === tourIndex
                      ? 'bg-teal-600 dark:bg-teal-400'
                      : idx < tourIndex
                        ? 'bg-teal-500/45 dark:bg-teal-500/40'
                        : 'bg-slate-300/80 dark:bg-slate-700'
                  }`}
                />
              ))}
            </div>
          </div>
        )}

        {/* Quick Page Jump Tabs */}
        <div className="flex flex-wrap items-center gap-1.5 pt-2.5 border-t border-slate-200/80 dark:border-slate-800/80">
          <button
            type="button"
            onClick={handleToggleLoginPreview}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              showLoginScreen
                ? 'bg-teal-600 text-white dark:bg-teal-500 dark:text-slate-950 font-semibold'
                : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-white/[0.05]'
            }`}
          >
            <Lock className="h-3 w-3" />
            <span>{isBn ? 'লগইন স্ক্রিন' : 'Login Screen'}</span>
          </button>

          {quickScreens.map((scr) => {
            const active = !showLoginScreen && activeSection === scr.id;
            return (
              <button
                key={scr.id}
                type="button"
                onClick={() => handleJumpSection(scr.id)}
                className={`px-2.5 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'bg-teal-500/15 text-teal-800 dark:text-teal-300 border border-teal-500/30 font-semibold'
                    : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-white/[0.05] border border-transparent'
                }`}
              >
                {isBn ? scr.labelBn : scr.labelEn}
              </button>
            );
          })}
        </div>
      </div>

      {/* Live Scaled Simulator Viewport Stage */}
      <div
        ref={stageRef}
        className="w-full flex flex-col items-center justify-center rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-100/80 dark:bg-[#04080A] p-3 sm:p-5 overflow-hidden"
      >
        {viewport === 'desktop' ? (
          <div className="w-full flex flex-col items-center">
            <div
              className="rounded-xl border border-slate-300/90 dark:border-slate-700/80 bg-[#070C0F] shadow-2xl overflow-hidden"
              style={{ width: scaledW, height: scaledH + 34 }}
            >
              {/* Clean Browser Chrome Bar */}
              <div className="h-[34px] px-3.5 bg-slate-100 dark:bg-[#0D1519] border-b border-slate-200 dark:border-slate-800 flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
                <span className="font-mono tabular-nums truncate">
                  http://192.168.0.1 · tendawifi.com
                </span>
                <span className="font-mono tabular-nums shrink-0">
                  1280 × 760
                </span>
              </div>

              <div
                className="relative overflow-hidden"
                style={{ width: scaledW, height: scaledH }}
              >
                <iframe
                  ref={iframeRef}
                  src={initialSrc}
                  title="Tenda F6 V5 Live Firmware Simulator"
                  className="border-0 block"
                  style={{
                    width: DESKTOP_W,
                    height: DESKTOP_H,
                    transform: `scale(${scale})`,
                    transformOrigin: 'top left',
                  }}
                />
              </div>
            </div>
          </div>
        ) : (
          <div className="w-full flex flex-col items-center py-2">
            {/* Smartphone Bezel */}
            <div
              className="rounded-[38px] border-[6px] border-slate-800 dark:border-slate-700 bg-slate-900 shadow-2xl overflow-hidden relative"
              style={{ width: scaledW + 12, height: scaledH + 32 }}
            >
              {/* Top Speaker Ear-slot */}
              <div className="h-[20px] bg-slate-900 flex items-center justify-center">
                <span className="w-16 h-1.5 rounded-full bg-slate-700" />
              </div>

              <div
                className="relative overflow-hidden bg-[#060B0E]"
                style={{ width: scaledW, height: scaledH }}
              >
                <iframe
                  ref={iframeRef}
                  src={initialSrc}
                  title="Tenda F6 V5 Mobile Firmware Simulator"
                  className="border-0 block"
                  style={{
                    width: MOBILE_W,
                    height: MOBILE_H,
                    transform: `scale(${scale})`,
                    transformOrigin: 'top left',
                  }}
                />
              </div>
            </div>
            <p className="mt-3 text-xs text-slate-500 dark:text-slate-400 text-center">
              {isBn
                ? 'টিপস: নিচের বারে "আরও (More)" বাটনে ট্যাপ করে মোবাইল মেনু, কুইক সেটআপ এবং রিবুট শিট পরীক্ষা করুন।'
                : 'Tip: Tap "More" in the mobile bottom navigation bar to test the floating menu sheet, Quick Setup, and Reboot.'}
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
