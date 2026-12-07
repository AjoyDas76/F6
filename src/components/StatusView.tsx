import React, { useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Cpu,
  Gauge,
  Globe,
  Laptop,
  Monitor,
  Pause,
  PauseCircle,
  Play,
  PlayCircle,
  Router as RouterIcon,
  Smartphone,
  Tablet,
  Tv,
} from 'lucide-react';
import { HARDWARE_SPECS } from '../data/defaultRouterState';
import { Translations } from '../i18n/translations';
import {
  DeviceIconType,
  HardwareRevision,
  LanguageCode,
  NavSection,
  RouterConfig,
  SpeedTestResult,
  TrafficSample,
} from '../types/router';
import { QrCodeBox } from './QrCodeBox';
import { DeviceAliasMap, resolveDeviceDisplay } from '../utils/deviceAliases';

interface StatusViewProps {
  config: RouterConfig;
  deviceAliases: DeviceAliasMap;
  lang: LanguageCode;
  t: Translations;
  trafficHistory: TrafficSample[];
  liveTrafficPaused: boolean;
  onToggleLiveTraffic: () => void;
  onToggleHomePause: () => void;
  onChangeRevision: (rev: HardwareRevision) => void;
  onToggleGamerMode: (enabled: boolean, deviceId?: string) => void;
  onToggleShield: (key: 'adBlocker' | 'familyShield' | 'intruderAlert') => void;
  onTrustAllDevices: () => void;
  onSimulateUnknownMac: () => void;
  onNavigate: (section: NavSection) => void;
}

const ICON_MAP: Record<DeviceIconType, React.ComponentType<{ className?: string }>> = {
  phone: Smartphone,
  laptop: Laptop,
  desktop: Monitor,
  tv: Tv,
  tablet: Tablet,
  iot: Cpu,
};

function formatUptime(seconds: number): string {
  const days = Math.floor(seconds / 86400);
  const hours = Math.floor((seconds % 86400) / 3600);
  const mins = Math.floor((seconds % 3600) / 60);
  if (days > 0) return `${days}d ${hours}h`;
  if (hours > 0) return `${hours}h ${mins}m`;
  return `${mins}m`;
}

function RadialGauge({
  percent,
  label,
  size = 78,
  strokeWidth = 7,
}: {
  percent: number;
  label: string;
  size?: number;
  strokeWidth?: number;
}) {
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference - (Math.min(100, Math.max(0, percent)) / 100) * circumference;

  return (
    <div className="flex flex-col items-center gap-1.5">
      <div className="relative flex items-center justify-center" style={{ width: size, height: size }}>
        <svg width={size} height={size} className="-rotate-90">
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke="currentColor"
            strokeWidth={strokeWidth}
            className="text-slate-200 dark:text-white/[0.08]"
          />
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke="currentColor"
            strokeWidth={strokeWidth}
            strokeDasharray={circumference}
            strokeDashoffset={dashOffset}
            strokeLinecap="round"
            className="text-teal-600 dark:text-teal-400 transition-all duration-500"
          />
        </svg>
        <span className="absolute font-display text-base font-bold tabular-nums text-slate-900 dark:text-slate-50">
          {percent}%
        </span>
      </div>
      <span className="text-[11px] text-slate-500 dark:text-slate-400">{label}</span>
    </div>
  );
}

export function StatusView({
  config,
  deviceAliases,
  lang,
  t,
  trafficHistory,
  liveTrafficPaused,
  onToggleLiveTraffic,
  onToggleHomePause,
  onChangeRevision,
  onToggleGamerMode,
  onToggleShield,
  onTrustAllDevices,
  onSimulateUnknownMac,
  onNavigate,
}: StatusViewProps) {
  const [hoverIndex, setHoverIndex] = useState<number | null>(null);
  const [speedTesting, setSpeedTesting] = useState(false);
  const [speedProgress, setSpeedProgress] = useState(0);
  const [speedResult, setSpeedResult] = useState<SpeedTestResult>({
    pingMs: 11.4,
    downloadMbps: 48.6,
    uploadMbps: 24.2,
    testedAt: '12m ago',
  });

  const isBn = lang === 'bn';
  const activeDevices = config.devices.filter((d) => !d.blocked);
  const wirelessClients = activeDevices.filter((d) => d.interfaceType === '2.4GHz');
  const wiredClients = activeDevices.filter((d) => d.interfaceType === 'LAN');

  const currentSample = trafficHistory[trafficHistory.length - 1] ?? {
    downloadMbps: 0,
    uploadMbps: 0,
    timestamp: 'Now',
  };
  const inspectedSample =
    hoverIndex !== null && trafficHistory[hoverIndex]
      ? trafficHistory[hoverIndex]
      : currentSample;

  const spec = HARDWARE_SPECS[config.hardwareRevision];
  const wanConnected = config.wan.status === 'Connected' && !config.internetPaused;

  const healthScore = config.internetPaused
    ? 64
    : config.wan.status !== 'Connected'
      ? 45
      : config.wireless.enabled
        ? 100
        : 88;

  const cpuLoadPercent = Math.min(
    88,
    Math.max(12, Math.round(14 + currentSample.downloadMbps * 2.2 + activeDevices.length * 1.5))
  );
  const ramUsedMB =
    spec.ramMB <= 8
      ? Number((4.8 + activeDevices.length * 0.18).toFixed(1))
      : Number((14.2 + activeDevices.length * 0.45).toFixed(1));
  const ramPercent = Math.min(92, Math.round((ramUsedMB / spec.ramMB) * 100));

  const handleRunSpeedTest = () => {
    if (speedTesting || config.internetPaused) return;
    setSpeedTesting(true);
    setSpeedProgress(20);
    window.setTimeout(() => setSpeedProgress(58), 550);
    window.setTimeout(() => setSpeedProgress(86), 1150);
    window.setTimeout(() => {
      setSpeedResult({
        pingMs: Number((9.5 + Math.random() * 4.5).toFixed(1)),
        downloadMbps: Number((42 + Math.random() * 14).toFixed(1)),
        uploadMbps: Number((21 + Math.random() * 8).toFixed(1)),
        testedAt: isBn ? 'এইমাত্র' : 'Just now',
      });
      setSpeedProgress(100);
      setSpeedTesting(false);
    }, 1750);
  };

  // Sparkline SVG helper for top KPI cards
  const buildSparkline = (key: 'downloadMbps' | 'uploadMbps') => {
    const w = 220;
    const h = 28;
    const slice = trafficHistory.slice(-16);
    const max = Math.max(2, ...slice.map((s) => s[key]));
    return slice
      .map((s, i) => {
        const x = (i / Math.max(1, slice.length - 1)) * w;
        const y = h - (s[key] / max) * (h - 6) - 3;
        return `${i === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${y.toFixed(1)}`;
      })
      .join(' ');
  };

  // Main Real-Time Traffic chart
  const chartWidth = 640;
  const chartHeight = 136;
  const maxVal = Math.max(
    5,
    ...trafficHistory.map((s) => Math.max(s.downloadMbps, s.uploadMbps))
  );
  const getCoords = (idx: number, val: number) => {
    const x = (idx / Math.max(1, trafficHistory.length - 1)) * chartWidth;
    const y = chartHeight - (val / maxVal) * (chartHeight - 16) - 8;
    return { x, y };
  };
  const buildLinePath = (key: 'downloadMbps' | 'uploadMbps') =>
    trafficHistory
      .map((pt, idx) => {
        const { x, y } = getCoords(idx, pt[key]);
        return `${idx === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${y.toFixed(1)}`;
      })
      .join(' ');

  const downLine = buildLinePath('downloadMbps');
  const upLine = buildLinePath('uploadMbps');
  const downArea = downLine ? `${downLine} L ${chartWidth} ${chartHeight} L 0 ${chartHeight} Z` : '';

  const hoverCoords =
    hoverIndex !== null && trafficHistory[hoverIndex]
      ? {
          down: getCoords(hoverIndex, trafficHistory[hoverIndex].downloadMbps),
          up: getCoords(hoverIndex, trafficHistory[hoverIndex].uploadMbps),
        }
      : null;

  // Health Score circle math
  const ringR = 34;
  const ringC = 2 * Math.PI * ringR;
  const ringOffset = ringC - (healthScore / 100) * ringC;

  // Radial Orbital Network Map positions
  const mapWidth = 680;
  const mapHeight = 224;
  const centerX = mapWidth / 2;
  const centerY = 134;
  const internetX = centerX;
  const internetY = 34;

  // Arrange up to 6 active devices evenly on left/right arcs around center
  const mapDevices = config.devices.slice(0, 6);
  const nodePositions = mapDevices.map((dev, i) => {
    const side = i % 2 === 0 ? -1 : 1;
    const row = Math.floor(i / 2);
    const angleDeg = side === -1 ? 155 + row * 28 : 25 - row * 28;
    const rad = (angleDeg * Math.PI) / 180;
    const distX = 215;
    const distY = 74;
    return {
      dev,
      x: centerX + Math.cos(rad) * distX,
      y: centerY - Math.sin(rad) * distY,
    };
  });

  const wifiSharePct =
    activeDevices.length > 0 ? Math.round((wirelessClients.length / activeDevices.length) * 100) : 0;

  return (
    <div className="space-y-3.5">
      {/* Row 1: Hero Network Status Banner */}
      <section className="rounded-2xl border border-teal-500/20 dark:border-teal-400/20 bg-gradient-to-r from-teal-50/90 via-white to-emerald-50/70 dark:from-[#0B1F22] dark:via-[#0B1418] dark:to-[#081215] px-5 py-4 shadow-sm shadow-teal-950/[0.04] dark:shadow-none flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-2">
          <div className="inline-flex items-center gap-2 rounded-full border border-teal-500/25 bg-white/80 dark:bg-teal-500/10 px-2.5 py-0.5 text-[11px] font-medium text-teal-800 dark:text-teal-300">
            <span className={`h-2 w-2 rounded-full ${wanConnected ? 'bg-emerald-500' : 'bg-amber-500'}`} />
            <span>{t.status.networkStatusLabel}</span>
          </div>

          <div>
            <h2 className="font-display text-xl font-bold text-slate-900 dark:text-slate-50">
              {config.internetPaused ? t.status.heroPaused : t.status.heroHealthy}
            </h2>
            <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
              {isBn
                ? `${config.wan.wanIp}-এ সংযুক্ত · ${activeDevices.length}টি ডিভাইস অনলাইনে`
                : `Connected at ${config.wan.wanIp} · ${activeDevices.length} devices online`}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 pt-1">
            <span className="rounded-full border border-teal-500/25 bg-white/70 dark:bg-teal-500/10 px-3 py-1 text-xs font-medium text-teal-800 dark:text-teal-300">
              {wanConnected ? (isBn ? 'WAN অনলাইন' : 'WAN online') : isBn ? 'WAN পজড' : 'WAN paused'}
            </span>
            <span className="rounded-full border border-teal-500/25 bg-white/70 dark:bg-teal-500/10 px-3 py-1 text-xs font-mono tabular-nums text-teal-800 dark:text-teal-300">
              {t.sidebar.uptimeLabel} {formatUptime(config.administration.uptimeSeconds)}
            </span>
            <span className="rounded-full border border-teal-500/25 bg-white/70 dark:bg-teal-500/10 px-3 py-1 text-xs font-mono tabular-nums text-teal-800 dark:text-teal-300">
              {activeDevices.length} {isBn ? 'টি ডিভাইস' : 'devices'}
            </span>
            <button
              type="button"
              onClick={onToggleHomePause}
              className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1 text-xs font-semibold transition-colors ${
                config.internetPaused
                  ? 'bg-emerald-600 text-white hover:bg-emerald-500'
                  : 'border border-amber-500/40 bg-amber-50 text-amber-800 dark:bg-amber-500/15 dark:text-amber-300 hover:bg-amber-100'
              }`}
            >
              {config.internetPaused ? <PlayCircle className="h-3.5 w-3.5" /> : <PauseCircle className="h-3.5 w-3.5" />}
              <span>{config.internetPaused ? t.actions.resumeHomeInternet : t.actions.pauseHomeInternet}</span>
            </button>
          </div>
        </div>

        {/* Glowing Health Score Ring */}
        <div className="relative flex items-center justify-center shrink-0">
          <svg width="84" height="84" className="-rotate-90 drop-shadow-[0_0_10px_rgba(20,184,166,0.28)]">
            <circle
              cx="42"
              cy="42"
              r={ringR}
              fill="none"
              stroke="currentColor"
              strokeWidth="6.5"
              className="text-teal-500/15"
            />
            <circle
              cx="42"
              cy="42"
              r={ringR}
              fill="none"
              stroke="currentColor"
              strokeWidth="6.5"
              strokeDasharray={ringC}
              strokeDashoffset={ringOffset}
              strokeLinecap="round"
              className="text-teal-600 dark:text-teal-400 transition-all duration-500"
            />
          </svg>
          <div className="absolute flex flex-col items-center">
            <span className="font-display text-xl font-bold tabular-nums text-slate-900 dark:text-white leading-none">
              {healthScore}
            </span>
            <span className="mt-0.5 text-[10px] text-slate-500 dark:text-slate-400">
              {t.status.healthScore}
            </span>
          </div>
        </div>
      </section>

      {/* Row 2: 4 KPI Cards */}
      <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3.5">
        {/* Download Card */}
        <div className="rounded-2xl border border-slate-200/90 dark:border-teal-500/15 bg-white dark:bg-[#0B1317] p-4 shadow-sm shadow-teal-950/[0.03] dark:shadow-none flex flex-col justify-between gap-2.5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-xs font-medium text-slate-600 dark:text-slate-300">
              <span className="h-3.5 w-0.5 rounded-full bg-teal-500" />
              <span>{t.status.download}</span>
            </div>
            <div className="rounded-lg bg-teal-50 dark:bg-teal-500/10 p-1.5 text-teal-600 dark:text-teal-400">
              <ArrowDown className="h-3.5 w-3.5" />
            </div>
          </div>
          <div className="font-display text-2xl font-bold font-mono tabular-nums text-slate-900 dark:text-white">
            {currentSample.downloadMbps.toFixed(1)}{' '}
            <span className="text-xs font-normal text-slate-500">Mbps</span>
          </div>
          <svg viewBox="0 0 220 28" className="w-full h-7 overflow-visible" aria-hidden="true">
            <path
              d={buildSparkline('downloadMbps')}
              fill="none"
              stroke="#14B8A6"
              strokeWidth="1.75"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </div>

        {/* Upload Card */}
        <div className="rounded-2xl border border-slate-200/90 dark:border-teal-500/15 bg-white dark:bg-[#0B1317] p-4 shadow-sm shadow-teal-950/[0.03] dark:shadow-none flex flex-col justify-between gap-2.5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-xs font-medium text-slate-600 dark:text-slate-300">
              <span className="h-3.5 w-0.5 rounded-full bg-violet-500" />
              <span>{t.status.upload}</span>
            </div>
            <div className="rounded-lg bg-teal-50 dark:bg-teal-500/10 p-1.5 text-teal-600 dark:text-teal-400">
              <ArrowUp className="h-3.5 w-3.5" />
            </div>
          </div>
          <div className="font-display text-2xl font-bold font-mono tabular-nums text-slate-900 dark:text-white">
            {currentSample.uploadMbps.toFixed(1)}{' '}
            <span className="text-xs font-normal text-slate-500">Mbps</span>
          </div>
          <svg viewBox="0 0 220 28" className="w-full h-7 overflow-visible" aria-hidden="true">
            <path
              d={buildSparkline('uploadMbps')}
              fill="none"
              stroke="#8B5CF6"
              strokeWidth="1.75"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </div>

        {/* Connected Devices Card */}
        <div
          onClick={() => onNavigate('bandwidth')}
          className="cursor-pointer rounded-2xl border border-slate-200/90 dark:border-teal-500/15 bg-white dark:bg-[#0B1317] p-4 shadow-sm shadow-teal-950/[0.03] dark:shadow-none hover:border-teal-500/40 transition-colors flex flex-col justify-between gap-2.5"
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-xs font-medium text-slate-600 dark:text-slate-300">
              <span className="h-3.5 w-0.5 rounded-full bg-teal-500" />
              <span>{t.status.connectedDevices}</span>
            </div>
            <div className="rounded-lg bg-teal-50 dark:bg-teal-500/10 p-1.5 text-teal-600 dark:text-teal-400">
              <Monitor className="h-3.5 w-3.5" />
            </div>
          </div>
          <div className="font-display text-2xl font-bold font-mono tabular-nums text-slate-900 dark:text-white">
            {activeDevices.length}{' '}
            <span className="text-xs font-normal text-slate-500">{t.common.online}</span>
          </div>
          <div className="space-y-1">
            <div className="h-1.5 w-full rounded-full bg-emerald-500/30 overflow-hidden flex">
              <div className="h-full bg-teal-500" style={{ width: `${wifiSharePct}%` }} />
              <div className="h-full bg-emerald-500 flex-1" />
            </div>
            <div className="flex items-center justify-between text-[11px] font-mono text-slate-500 dark:text-slate-400">
              <span>{wirelessClients.length} Wi-Fi</span>
              <span>{wiredClients.length} Wired</span>
            </div>
          </div>
        </div>

        {/* Public IP Card */}
        <div className="rounded-2xl border border-slate-200/90 dark:border-teal-500/15 bg-white dark:bg-[#0B1317] p-4 shadow-sm shadow-teal-950/[0.03] dark:shadow-none flex flex-col justify-between gap-2.5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-xs font-medium text-slate-600 dark:text-slate-300">
              <span className="h-3.5 w-0.5 rounded-full bg-teal-500" />
              <span>{t.status.publicIp}</span>
            </div>
            <div className="rounded-lg bg-teal-50 dark:bg-teal-500/10 p-1.5 text-teal-600 dark:text-teal-400">
              <Globe className="h-3.5 w-3.5" />
            </div>
          </div>
          <div className="font-mono text-lg font-semibold tabular-nums text-slate-900 dark:text-white truncate">
            {config.wan.wanIp}
          </div>
          <div className="flex items-center gap-2 text-[11px] font-mono">
            <span className="rounded-full border border-teal-500/25 bg-teal-50/70 dark:bg-teal-500/10 px-2.5 py-0.5 text-teal-700 dark:text-teal-300">
              IPv4
            </span>
            <span className="rounded-full border border-teal-500/25 bg-teal-50/70 dark:bg-teal-500/10 px-2.5 py-0.5 text-teal-700 dark:text-teal-300 tabular-nums">
              {t.sidebar.uptimeLabel} {formatUptime(config.administration.uptimeSeconds)}
            </span>
          </div>
        </div>
      </section>

      {/* Row 3: Real-time traffic (8 cols) + System load dual gauges (4 cols) */}
      <section className="grid grid-cols-1 xl:grid-cols-12 gap-3.5 items-stretch">
        <div className="xl:col-span-8 rounded-2xl border border-slate-200/90 dark:border-teal-500/15 bg-white dark:bg-[#0B1317] p-4 flex flex-col justify-between space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <span className="h-4 w-0.5 rounded-full bg-teal-500" />
              <h2 className="font-display text-sm font-semibold text-slate-900 dark:text-slate-100">
                {t.status.realtimeTraffic}
              </h2>
            </div>

            <div className="flex items-center gap-3">
              <span className="font-mono text-xs tabular-nums text-slate-500 dark:text-slate-400">
                ↓ {inspectedSample.downloadMbps.toFixed(1)} · ↑ {inspectedSample.uploadMbps.toFixed(1)} Mbps
              </span>
              <button
                type="button"
                onClick={onToggleLiveTraffic}
                className="inline-flex items-center gap-1.5 rounded-full border border-teal-500/30 bg-teal-50 dark:bg-teal-500/10 px-3 py-1 text-xs font-medium text-teal-700 dark:text-teal-300"
              >
                {liveTrafficPaused ? <Play className="h-3 w-3" /> : <Pause className="h-3 w-3" />}
                <span>{liveTrafficPaused ? 'Paused' : 'Live'}</span>
              </button>
            </div>
          </div>

          <div className="w-full overflow-hidden rounded-xl bg-slate-50/70 dark:bg-[#070C0F] p-2.5 border border-slate-200/60 dark:border-white/[0.04]">
            <svg
              viewBox={`0 0 ${chartWidth} ${chartHeight}`}
              className="w-full h-32 overflow-visible cursor-crosshair"
              role="img"
              aria-label="Real-time WAN traffic chart"
              onMouseLeave={() => setHoverIndex(null)}
              onMouseMove={(e) => {
                const rect = e.currentTarget.getBoundingClientRect();
                const relX = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
                const idx = Math.round(relX * Math.max(0, trafficHistory.length - 1));
                setHoverIndex(idx);
              }}
            >
              <defs>
                <linearGradient id="tealDownGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#14B8A6" stopOpacity="0.25" />
                  <stop offset="100%" stopColor="#14B8A6" stopOpacity="0.0" />
                </linearGradient>
              </defs>
              {[0.25, 0.5, 0.75].map((ratio) => (
                <line
                  key={ratio}
                  x1={0}
                  y1={chartHeight * ratio}
                  x2={chartWidth}
                  y2={chartHeight * ratio}
                  stroke="rgba(148, 163, 184, 0.14)"
                />
              ))}
              {downArea && <path d={downArea} fill="url(#tealDownGrad)" />}
              {downLine && (
                <path
                  d={downLine}
                  fill="none"
                  stroke="#14B8A6"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              )}
              {upLine && (
                <path
                  d={upLine}
                  fill="none"
                  stroke="#8B5CF6"
                  strokeWidth="1.75"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              )}
              {hoverCoords && (
                <>
                  <line
                    x1={hoverCoords.down.x}
                    y1={0}
                    x2={hoverCoords.down.x}
                    y2={chartHeight}
                    stroke="rgba(20, 184, 166, 0.45)"
                    strokeDasharray="3 3"
                  />
                  <circle cx={hoverCoords.down.x} cy={hoverCoords.down.y} r="4" fill="#14B8A6" stroke="#fff" strokeWidth="2" />
                  <circle cx={hoverCoords.up.x} cy={hoverCoords.up.y} r="3.5" fill="#8B5CF6" stroke="#fff" strokeWidth="2" />
                </>
              )}
            </svg>
          </div>

          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <div className="flex items-center gap-4">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-xs bg-teal-500" />
                <span>{t.status.download}</span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-xs bg-violet-500" />
                <span>{t.status.upload}</span>
              </span>
            </div>
            <span className="font-mono tabular-nums">{inspectedSample.timestamp}</span>
          </div>
        </div>

        {/* System Load Card with Dual Circular Radial Gauges */}
        <div className="xl:col-span-4 rounded-2xl border border-slate-200/90 dark:border-teal-500/15 bg-white dark:bg-[#0B1317] p-4 flex flex-col justify-between space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="h-4 w-0.5 rounded-full bg-teal-500" />
              <h2 className="font-display text-sm font-semibold text-slate-900 dark:text-slate-100">
                {t.status.systemLoad}
              </h2>
            </div>
            <div className="grid grid-cols-4 gap-0.5 rounded-lg bg-slate-100 dark:bg-[#070C0F] p-0.5">
              {(['V1', 'V3', 'V5', 'V6'] as HardwareRevision[]).map((rev) => (
                <button
                  key={rev}
                  type="button"
                  onClick={() => onChangeRevision(rev)}
                  className={`px-1.5 py-0.5 rounded text-[10px] font-mono font-semibold ${
                    config.hardwareRevision === rev
                      ? 'bg-teal-600 text-white dark:bg-teal-500 dark:text-slate-950'
                      : 'text-slate-500 dark:text-slate-400'
                  }`}
                >
                  {rev}
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center justify-around py-1">
            <RadialGauge percent={cpuLoadPercent} label="CPU" />
            <RadialGauge percent={ramPercent} label="RAM" />
          </div>

          <div className="pt-2.5 border-t border-slate-200/80 dark:border-white/[0.06] space-y-1.5 text-xs">
            <div className="flex items-center justify-between">
              <span className="text-slate-500 dark:text-slate-400">
                {isBn ? 'ব্যবহৃত মেমোরি' : 'Memory in use'}
              </span>
              <span className="font-mono font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                {ramUsedMB} / {spec.ramMB} MB
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-500 dark:text-slate-400">
                {isBn ? 'টার্গেট প্ল্যাটফর্ম' : 'Hardware Flash'}
              </span>
              <span className="font-mono font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                F6 {spec.revision} · {spec.flashMB} MB
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* Row 4: Live Network Map (Orbital Radar Topology matching image_a64c936e.png) */}
      <section className="rounded-2xl border border-slate-200/90 dark:border-teal-500/15 bg-white dark:bg-[#0B1317] p-4 space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="h-4 w-0.5 rounded-full bg-teal-500" />
            <h2 className="font-display text-sm font-semibold text-slate-900 dark:text-slate-100">
              {t.status.liveNetworkMap}
            </h2>
          </div>
          <span className="text-xs font-mono text-slate-500 dark:text-slate-400">
            {spec.soc} · {config.administration.lanIp}
          </span>
        </div>

        <div className="relative overflow-x-auto rounded-xl bg-slate-50/70 dark:bg-[#070C0F] border border-slate-200/70 dark:border-white/[0.04] px-3 py-2">
          <svg
            viewBox={`0 0 ${mapWidth} ${mapHeight}`}
            className="w-full min-w-[540px] h-52 mx-auto"
            role="img"
            aria-label="Orbital live network topology map"
          >
            {/* Concentric Radar Rings */}
            <circle
              cx={centerX}
              cy={centerY}
              r="54"
              fill="none"
              stroke="rgba(20, 184, 166, 0.22)"
              strokeWidth="1"
            />
            <circle
              cx={centerX}
              cy={centerY}
              r="98"
              fill="none"
              stroke="rgba(20, 184, 166, 0.12)"
              strokeWidth="1"
            />

            {/* Dashed connection from Internet to Router Core */}
            <line
              x1={internetX}
              y1={internetY + 20}
              x2={centerX}
              y2={centerY - 24}
              stroke={wanConnected ? '#14B8A6' : '#94A3B8'}
              strokeWidth="1.5"
              className={wanConnected && !liveTrafficPaused ? 'animate-flow-dash' : ''}
            />

            {/* Dashed connections to client nodes */}
            {nodePositions.map(({ dev, x, y }) => (
              <line
                key={dev.id}
                x1={centerX}
                y1={centerY}
                x2={x}
                y2={y}
                stroke={dev.blocked || config.internetPaused ? 'rgba(244, 63, 94, 0.35)' : '#14B8A6'}
                strokeWidth="1.4"
                className={!dev.blocked && !config.internetPaused && !liveTrafficPaused ? 'animate-flow-dash' : ''}
              />
            ))}

            {/* Internet Node at top */}
            <g
              onClick={() => onNavigate('internet')}
              className="cursor-pointer"
            >
              <circle
                cx={internetX}
                cy={internetY}
                r="19"
                className="fill-teal-50 dark:fill-[#0B1E21] stroke-teal-500"
                strokeWidth="1.5"
              />
              <text
                x={internetX}
                y={internetY + 32}
                textAnchor="middle"
                className="fill-slate-800 dark:fill-slate-100 text-[11px] font-semibold"
              >
                Internet
              </text>
              <text
                x={internetX}
                y={internetY + 45}
                textAnchor="middle"
                className="fill-slate-500 dark:fill-slate-400 font-mono text-[10px]"
              >
                {config.wan.wanIp}
              </text>
            </g>

            {/* Center Router Core Node */}
            <g onClick={() => onNavigate('administration')} className="cursor-pointer">
              <circle
                cx={centerX}
                cy={centerY}
                r="26"
                className="fill-teal-500/20 stroke-teal-500 dark:stroke-teal-400"
                strokeWidth="2"
              />
              <text
                x={centerX}
                y={centerY + 42}
                textAnchor="middle"
                className="fill-slate-900 dark:fill-white text-[12px] font-semibold"
              >
                Tenda F6 {config.hardwareRevision}
              </text>
              <text
                x={centerX}
                y={centerY + 55}
                textAnchor="middle"
                className="fill-slate-500 dark:fill-slate-400 font-mono text-[10px]"
              >
                {config.administration.lanIp}
              </text>
            </g>

            {/* Client Nodes */}
            {nodePositions.map(({ dev, x, y }) => {
              const { displayName, displayIcon } = resolveDeviceDisplay(dev, deviceAliases);
              const Icon = ICON_MAP[displayIcon] ?? Smartphone;
              return (
                <g
                  key={dev.id}
                  onClick={() => onNavigate('bandwidth')}
                  className="cursor-pointer"
                >
                  <circle
                    cx={x}
                    cy={y}
                    r="18"
                    className={`${
                      dev.blocked
                        ? 'fill-rose-50 dark:fill-rose-950/50 stroke-rose-500/70'
                        : 'fill-teal-50 dark:fill-[#0B1E21] stroke-teal-500/80'
                    }`}
                    strokeWidth="1.5"
                  />
                  <foreignObject x={x - 9} y={y - 9} width="18" height="18">
                    <div className="flex h-full w-full items-center justify-center">
                      <Icon
                        className={`h-3.5 w-3.5 ${
                          dev.blocked ? 'text-rose-500' : 'text-teal-600 dark:text-teal-300'
                        }`}
                      />
                    </div>
                  </foreignObject>
                  <text
                    x={x}
                    y={y + 30}
                    textAnchor="middle"
                    className="fill-slate-900 dark:fill-slate-100 text-[11px] font-semibold"
                  >
                    {displayName}
                  </text>
                  <text
                    x={x}
                    y={y + 42}
                    textAnchor="middle"
                    className="fill-slate-500 dark:fill-slate-400 font-mono text-[10px]"
                  >
                    {dev.ip} · {dev.blocked ? 'Blocked' : dev.interfaceType}
                  </text>
                </g>
              );
            })}
          </svg>
          {/* Globe & Router icons centered cleanly inside SVG */}
          <div className="pointer-events-none sr-only">
            <RouterIcon />
          </div>
        </div>
      </section>

      {/* Row 5: Gamer Mode | Network Shield | Intruder Alert Trio (matching image_a64c936e.png) */}
      <section className="grid grid-cols-1 lg:grid-cols-3 gap-3.5">
        {/* Gamer Mode */}
        <div className="rounded-2xl border border-slate-200/90 dark:border-teal-500/15 bg-white dark:bg-[#0B1317] p-4 space-y-3">
          <div className="flex items-center gap-2">
            <span className="h-3.5 w-0.5 rounded-full bg-teal-500" />
            <h3 className="font-display text-sm font-semibold text-slate-900 dark:text-slate-100">
              {t.status.gamerMode}
            </h3>
          </div>

          <div className="flex items-center justify-between gap-3">
            <div>
              <div className="text-xs font-semibold text-slate-800 dark:text-slate-100">
                {isBn ? 'আল্ট্রা-লো পিং মোড' : 'Ultra-low ping'}
              </div>
              <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                {isBn
                  ? 'নির্বাচিত ডিভাইসে ফুল স্পিড, অন্যগুলোতে ২৫৬ KB/s সীমা'
                  : 'Your device keeps full speed, others are capped at 256 KB/s'}
              </p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={config.gamerMode.enabled}
              onClick={() => onToggleGamerMode(!config.gamerMode.enabled)}
              className={`relative inline-flex h-6 w-11 shrink-0 rounded-full transition-colors ${
                config.gamerMode.enabled ? 'bg-teal-500' : 'bg-slate-300 dark:bg-slate-700'
              }`}
            >
              <span
                className={`inline-block h-5 w-5 transform rounded-full bg-white shadow transition-transform mt-0.5 ${
                  config.gamerMode.enabled ? 'translate-x-5.5' : 'translate-x-0.5'
                }`}
              />
            </button>
          </div>

          <div>
            <label className="block text-[11px] text-slate-500 dark:text-slate-400 mb-1.5">
              {isBn ? 'গেমিং ডিভাইস' : 'Gaming device'}
            </label>
            <select
              value={config.gamerMode.deviceId}
              onChange={(e) => onToggleGamerMode(config.gamerMode.enabled, e.target.value)}
              className="w-full rounded-xl border border-slate-200 dark:border-white/[0.08] bg-slate-50 dark:bg-[#070C0F] px-3 py-2 text-xs text-slate-900 dark:text-slate-100"
            >
              {config.devices.map((d) => {
                const { displayName } = resolveDeviceDisplay(d, deviceAliases);
                return (
                  <option key={d.id} value={d.id}>
                    {displayName} ({d.ip})
                  </option>
                );
              })}
            </select>
          </div>
        </div>

        {/* Network Shield */}
        <div className="rounded-2xl border border-slate-200/90 dark:border-teal-500/15 bg-white dark:bg-[#0B1317] p-4 space-y-3">
          <div className="flex items-center gap-2">
            <span className="h-3.5 w-0.5 rounded-full bg-teal-500" />
            <h3 className="font-display text-sm font-semibold text-slate-900 dark:text-slate-100">
              {t.status.networkShield}
            </h3>
          </div>

          <div className="flex items-center justify-between gap-3">
            <div>
              <div className="text-xs font-semibold text-slate-800 dark:text-slate-100">
                {isBn ? 'অ্যাড ব্লকার (AdGuard DNS)' : 'Ad Blocker'}
              </div>
              <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                {isBn
                  ? 'সব ডিভাইসে অ্যাড ও ট্র্যাকার ব্লক করে'
                  : 'AdGuard DNS removes ads and trackers on every device'}
              </p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={config.shield.adBlocker}
              onClick={() => onToggleShield('adBlocker')}
              className={`relative inline-flex h-6 w-11 shrink-0 rounded-full transition-colors ${
                config.shield.adBlocker ? 'bg-teal-500' : 'bg-slate-300 dark:bg-slate-700'
              }`}
            >
              <span
                className={`inline-block h-5 w-5 transform rounded-full bg-white shadow transition-transform mt-0.5 ${
                  config.shield.adBlocker ? 'translate-x-5.5' : 'translate-x-0.5'
                }`}
              />
            </button>
          </div>

          <div className="flex items-center justify-between gap-3 pt-1 border-t border-slate-200/70 dark:border-white/[0.05]">
            <div>
              <div className="text-xs font-semibold text-slate-800 dark:text-slate-100">
                {isBn ? 'ফ্যামিলি শিল্ড (Cloudflare)' : 'Family Shield'}
              </div>
              <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                {isBn
                  ? 'Cloudflare Family DNS ক্ষতিকর সাইট বন্ধ রাখে'
                  : 'Cloudflare Family DNS blocks adult content'}
              </p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={config.shield.familyShield}
              onClick={() => onToggleShield('familyShield')}
              className={`relative inline-flex h-6 w-11 shrink-0 rounded-full transition-colors ${
                config.shield.familyShield ? 'bg-teal-500' : 'bg-slate-300 dark:bg-slate-700'
              }`}
            >
              <span
                className={`inline-block h-5 w-5 transform rounded-full bg-white shadow transition-transform mt-0.5 ${
                  config.shield.familyShield ? 'translate-x-5.5' : 'translate-x-0.5'
                }`}
              />
            </button>
          </div>
        </div>

        {/* Intruder Alert */}
        <div className="rounded-2xl border border-slate-200/90 dark:border-teal-500/15 bg-white dark:bg-[#0B1317] p-4 flex flex-col justify-between space-y-3">
          <div className="space-y-3">
            <div className="flex items-center gap-2">
              <span className="h-3.5 w-0.5 rounded-full bg-teal-500" />
              <h3 className="font-display text-sm font-semibold text-slate-900 dark:text-slate-100">
                {t.status.intruderAlert}
              </h3>
            </div>

            <div className="flex items-center justify-between gap-3">
              <div>
                <div className="text-xs font-semibold text-slate-800 dark:text-slate-100">
                  {isBn ? 'অজানা ডিভাইস অ্যালার্ট' : 'Alert on unknown devices'}
                </div>
                <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                  {isBn
                    ? 'নতুন ডিভাইস যুক্ত হলে সাথে সাথে ব্লক করার অপশন দেখাবে'
                    : 'A new device triggers a one-tap ban prompt'}
                </p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={config.shield.intruderAlert}
                onClick={() => onToggleShield('intruderAlert')}
                className={`relative inline-flex h-6 w-11 shrink-0 rounded-full transition-colors ${
                  config.shield.intruderAlert ? 'bg-teal-500' : 'bg-slate-300 dark:bg-slate-700'
                }`}
              >
                <span
                  className={`inline-block h-5 w-5 transform rounded-full bg-white shadow transition-transform mt-0.5 ${
                    config.shield.intruderAlert ? 'translate-x-5.5' : 'translate-x-0.5'
                  }`}
                />
              </button>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={onTrustAllDevices}
              className="flex-1 rounded-xl border border-teal-500/35 bg-teal-50/50 dark:bg-teal-500/10 px-3 py-2 text-xs font-semibold text-teal-700 dark:text-teal-300 hover:bg-teal-100/70 dark:hover:bg-teal-500/20 transition-colors whitespace-nowrap"
            >
              {isBn ? 'সব ডিভাইস বিশ্বস্ত করুন' : 'Trust all devices'}
            </button>
            <button
              type="button"
              onClick={onSimulateUnknownMac}
              className="rounded-xl border border-amber-500/40 bg-amber-50/70 dark:bg-amber-500/10 px-3 py-2 text-xs font-semibold text-amber-800 dark:text-amber-300 hover:bg-amber-100 dark:hover:bg-amber-500/20 transition-colors whitespace-nowrap"
            >
              {isBn ? 'অপরিচিত MAC টেস্ট' : 'Test Unknown MAC'}
            </button>
          </div>
        </div>
      </section>

      {/* Row 6: Speed Test Card + Guest Wi-Fi QR Card */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-3.5 items-stretch">
        <div className="rounded-2xl border border-slate-200/90 dark:border-teal-500/15 bg-white dark:bg-[#0B1317] p-4 flex flex-col justify-between space-y-3">
          <div className="flex items-center justify-between gap-4 pb-3 border-b border-slate-200 dark:border-white/[0.06]">
            <div className="flex items-center gap-2.5">
              <Gauge className="h-5 w-5 text-teal-600 dark:text-teal-400" />
              <div>
                <h2 className="font-display text-sm font-semibold text-slate-900 dark:text-slate-100">
                  {t.status.speedTestTitle}
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {isBn ? 'সর্বশেষ পরীক্ষা:' : 'Last run:'} {speedResult.testedAt}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={handleRunSpeedTest}
              disabled={speedTesting || config.internetPaused}
              className="rounded-xl bg-teal-600 dark:bg-teal-500 px-4 py-2 text-xs font-semibold text-white dark:text-slate-950 hover:bg-teal-500 dark:hover:bg-teal-400 disabled:opacity-50 whitespace-nowrap"
            >
              {speedTesting ? t.status.testingSpeed : t.status.runSpeedTest}
            </button>
          </div>

          {speedTesting && (
            <div className="h-1.5 w-full rounded-full bg-slate-100 dark:bg-[#070C0F] overflow-hidden">
              <div
                className="h-full bg-teal-500 transition-all duration-300"
                style={{ width: `${speedProgress}%` }}
              />
            </div>
          )}

          <div className="grid grid-cols-3 gap-3">
            <div className="rounded-xl bg-slate-50 dark:bg-[#070C0F] p-3.5 border border-slate-200/80 dark:border-white/[0.06]">
              <div className="text-xs text-slate-500 dark:text-slate-400">{t.status.ping}</div>
              <div className="mt-1 font-mono text-xl font-bold tabular-nums text-slate-900 dark:text-white">
                {speedResult.pingMs} <span className="text-xs font-normal text-slate-500">ms</span>
              </div>
            </div>
            <div className="rounded-xl bg-slate-50 dark:bg-[#070C0F] p-3.5 border border-slate-200/80 dark:border-white/[0.06]">
              <div className="text-xs text-slate-500 dark:text-slate-400">{t.status.download}</div>
              <div className="mt-1 font-mono text-xl font-bold tabular-nums text-teal-600 dark:text-teal-400">
                {speedResult.downloadMbps}{' '}
                <span className="text-xs font-normal text-slate-500">Mbps</span>
              </div>
            </div>
            <div className="rounded-xl bg-slate-50 dark:bg-[#070C0F] p-3.5 border border-slate-200/80 dark:border-white/[0.06]">
              <div className="text-xs text-slate-500 dark:text-slate-400">{t.status.upload}</div>
              <div className="mt-1 font-mono text-xl font-bold tabular-nums text-violet-600 dark:text-violet-400">
                {speedResult.uploadMbps}{' '}
                <span className="text-xs font-normal text-slate-500">Mbps</span>
              </div>
            </div>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200/90 dark:border-teal-500/15 bg-white dark:bg-[#0B1317] p-4 flex flex-col justify-between space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="h-3.5 w-0.5 rounded-full bg-teal-500" />
              <h2 className="font-display text-sm font-semibold text-slate-900 dark:text-slate-100">
                {t.status.guestQrQuick}
              </h2>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('wireless')}
              className="text-xs font-medium text-teal-600 dark:text-teal-400 hover:underline"
            >
              {isBn ? 'Wi-Fi ও গেস্ট সেটিংস' : 'Configure Wi-Fi'}
            </button>
          </div>

          {config.wireless.guestEnabled ? (
            <QrCodeBox
              ssid={config.wireless.guestSsid}
              password={config.wireless.guestPassword}
              security={config.wireless.guestPassword ? 'WPA' : 'nopass'}
              title={isBn ? 'গেস্ট Wi-Fi স্ক্যান করে যুক্ত হোন' : 'Scan to Join Guest Wi-Fi'}
              subtitle={
                config.wireless.guestBandwidthKbps > 0
                  ? isBn
                    ? `ব্যান্ডউইথ সীমা: ${config.wireless.guestBandwidthKbps} KB/s (${(config.wireless.guestBandwidthKbps / 128).toFixed(1)} Mbps) · গেস্ট আইসোলেশন`
                    : `Cap: ${config.wireless.guestBandwidthKbps} KB/s (${(config.wireless.guestBandwidthKbps / 128).toFixed(1)} Mbps) · Client Isolation ${
                        config.wireless.guestIsolation ? 'On' : 'Off'
                      }`
                  : isBn
                    ? 'ব্যান্ডউইথ সীমা: সীমাহীন · গেস্ট আইসোলেশন'
                    : `Cap: Unlimited · Client Isolation ${config.wireless.guestIsolation ? 'On' : 'Off'}`
              }
              copyLabel={isBn ? 'পাসওয়ার্ড কপি' : 'Copy Key'}
            />
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-200 dark:border-white/[0.1] p-6 text-center space-y-2">
              <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
                {isBn ? 'গেস্ট Wi-Fi বর্তমানে বন্ধ আছে' : 'Guest Wi-Fi is currently disabled'}
              </p>
              <button
                type="button"
                onClick={() => onNavigate('wireless')}
                className="rounded-xl bg-teal-600 dark:bg-teal-500 px-3.5 py-1.5 text-xs font-semibold text-white dark:text-slate-950"
              >
                {isBn ? 'গেস্ট নেটওয়ার্ক চালু করুন' : 'Enable Guest Network'}
              </button>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
