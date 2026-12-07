import React, { useState } from 'react';
import {
  Check,
  Cpu,
  Laptop,
  Monitor,
  PauseCircle,
  Pencil,
  PlayCircle,
  Plus,
  RotateCcw,
  Search,
  ShieldBan,
  Smartphone,
  Tablet,
  Tv,
  X,
} from 'lucide-react';
import { Translations } from '../i18n/translations';
import { ConnectedDevice, DeviceIconType, LanguageCode } from '../types/router';
import {
  DeviceAlias,
  DeviceAliasMap,
  normalizeMac,
  resolveDeviceDisplay,
} from '../utils/deviceAliases';

interface BandwidthViewProps {
  devices: ConnectedDevice[];
  deviceAliases: DeviceAliasMap;
  internetPaused: boolean;
  lang: LanguageCode;
  t: Translations;
  hasUnsavedChanges: boolean;
  onUpdateDevices: (devices: ConnectedDevice[]) => void;
  onSetDeviceAlias: (mac: string, alias: DeviceAlias | null) => void;
  onBlockDeviceByMac: (mac: string, label?: string) => void;
  onToggleHomePause: () => void;
  onSimulateJoin: () => void;
  onOpenMacFilter?: () => void;
  onSave: () => void;
  onDiscard: () => void;
}

const ICON_MAP: Record<DeviceIconType, React.ComponentType<{ className?: string }>> = {
  phone: Smartphone,
  laptop: Laptop,
  desktop: Monitor,
  tv: Tv,
  tablet: Tablet,
  iot: Cpu,
};

const ICON_OPTIONS: { id: DeviceIconType; label: string }[] = [
  { id: 'phone', label: 'Phone' },
  { id: 'laptop', label: 'Laptop' },
  { id: 'desktop', label: 'PC' },
  { id: 'tv', label: 'TV' },
  { id: 'tablet', label: 'Tablet' },
  { id: 'iot', label: 'IoT' },
];

function formatDataUsage(mb: number): string {
  if (mb >= 1024) return `${(mb / 1024).toFixed(2)} GB`;
  return `${Math.round(mb)} MB`;
}

export function BandwidthView({
  devices,
  deviceAliases,
  internetPaused,
  lang,
  t,
  hasUnsavedChanges,
  onUpdateDevices,
  onSetDeviceAlias,
  onBlockDeviceByMac,
  onToggleHomePause,
  onSimulateJoin,
  onOpenMacFilter,
  onSave,
  onDiscard,
}: BandwidthViewProps) {
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<'all' | 'online' | 'blocked'>('all');
  const [editingMac, setEditingMac] = useState<string | null>(null);
  const [draftName, setDraftName] = useState('');
  const [draftIcon, setDraftIcon] = useState<DeviceIconType>('phone');
  const isBn = lang === 'bn';

  const totalSessionMB = Math.max(
    1,
    devices.reduce((sum, d) => sum + d.sessionDataMB, 0)
  );
  const hasAnyLimits = devices.some((d) => d.downLimitKbps > 0 || d.upLimitKbps > 0);

  const filtered = devices.filter((dev) => {
    const matchesFilter =
      filter === 'all' ||
      (filter === 'online' && !dev.blocked) ||
      (filter === 'blocked' && dev.blocked);
    const q = query.trim().toLowerCase();
    const { displayName } = resolveDeviceDisplay(dev, deviceAliases);
    const matchesQuery =
      !q ||
      displayName.toLowerCase().includes(q) ||
      dev.name.toLowerCase().includes(q) ||
      dev.ip.toLowerCase().includes(q) ||
      dev.mac.toLowerCase().includes(q);
    return matchesFilter && matchesQuery;
  });

  const sortedByUsage = [...devices].sort((a, b) => b.sessionDataMB - a.sessionDataMB);

  const updateDevice = (id: string, patch: Partial<ConnectedDevice>) => {
    onUpdateDevices(
      devices.map((d) =>
        d.id === id
          ? {
              ...d,
              ...patch,
              downRateKbps: patch.blocked ? 0 : d.downRateKbps,
              upRateKbps: patch.blocked ? 0 : d.upRateKbps,
            }
          : d
      )
    );
  };

  return (
    <div className="space-y-3.5">
      {/* Main QoS Card matching screenshot image_6bc667a6.png */}
      <section className="rounded-2xl border border-slate-200/90 dark:border-teal-500/15 bg-white dark:bg-[#0B1317] p-4 sm:p-5 space-y-3.5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="h-4 w-0.5 rounded-full bg-teal-500" />
              <h2 className="font-display text-sm font-semibold text-slate-900 dark:text-slate-100">
                {isBn ? 'ব্যান্ডউইথ কন্ট্রোল' : 'Bandwidth control'}
              </h2>
            </div>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              {isBn
                ? 'সীমা KB/s এককে দিন। আনলিমিটেড রাখতে খালি রাখুন। লাল ক্রস (×) দিয়ে ডিভাইস ব্লক করা যায়।'
                : 'Limits are per device in KB/s. Leave a box empty for unlimited. The cross bans a device from the internet.'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {onOpenMacFilter && (
              <button
                type="button"
                onClick={onOpenMacFilter}
                className="inline-flex items-center gap-1.5 rounded-xl border border-teal-500/35 bg-teal-50/70 dark:bg-teal-500/10 px-3 py-1.5 text-xs font-semibold text-teal-700 dark:text-teal-300 hover:bg-teal-100 dark:hover:bg-teal-500/20"
              >
                <ShieldBan className="h-3.5 w-3.5" />
                <span>{isBn ? 'MAC ব্ল্যাকলিস্ট / হোয়াইটলিস্ট' : 'MAC Blacklist / Whitelist'}</span>
              </button>
            )}

            <button
              type="button"
              onClick={onSimulateJoin}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-white/[0.1] bg-slate-50 dark:bg-[#070C0F] px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 hover:border-teal-500/40"
            >
              <Plus className="h-3.5 w-3.5 text-teal-600 dark:text-teal-400" />
              <span>{isBn ? 'নতুন ডিভাইস টেস্ট' : 'Simulate Join'}</span>
            </button>

            <button
              type="button"
              onClick={onToggleHomePause}
              className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition-colors ${
                internetPaused
                  ? 'bg-emerald-600 text-white'
                  : 'border border-amber-500/40 bg-amber-50 text-amber-800 dark:bg-amber-500/10 dark:text-amber-300'
              }`}
            >
              {internetPaused ? <PlayCircle className="h-3.5 w-3.5" /> : <PauseCircle className="h-3.5 w-3.5" />}
              <span>{internetPaused ? t.actions.resumeHomeInternet : t.actions.pauseHomeInternet}</span>
            </button>
          </div>
        </div>

        {/* Search & Filter Row */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="relative flex-1 min-w-[210px] max-w-xs">
            <Search className="h-3.5 w-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={isBn ? 'ডিভাইস, IP বা MAC খুঁজুন...' : 'Search device, IP or MAC...'}
              className="w-full rounded-xl border border-slate-200 dark:border-white/[0.08] bg-slate-50 dark:bg-[#070C0F] pl-8 pr-3 py-1.5 text-xs text-slate-900 dark:text-slate-100"
            />
          </div>

          <div className="flex items-center gap-2">
            {hasAnyLimits && (
              <button
                type="button"
                onClick={() =>
                  onUpdateDevices(devices.map((d) => ({ ...d, downLimitKbps: 0, upLimitKbps: 0 })))
                }
                className="inline-flex items-center gap-1 rounded-xl border border-slate-200 dark:border-white/[0.1] px-2.5 py-1.5 text-xs text-slate-600 dark:text-slate-300"
              >
                <RotateCcw className="h-3 w-3" />
                <span>{isBn ? 'সীমা রিসেট' : 'Clear Caps'}</span>
              </button>
            )}

            <div className="inline-flex rounded-xl border border-slate-200 dark:border-white/[0.08] bg-slate-100 dark:bg-[#070C0F] p-0.5">
              {(
                [
                  { id: 'all', label: `${t.common.all} (${devices.length})` },
                  { id: 'online', label: `${t.common.online} (${devices.filter((d) => !d.blocked).length})` },
                  { id: 'blocked', label: `${t.common.blocked} (${devices.filter((d) => d.blocked).length})` },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setFilter(tab.id)}
                  className={`px-3 py-1 rounded-lg text-xs font-medium transition-colors ${
                    filter === tab.id
                      ? 'bg-white dark:bg-teal-500 text-teal-700 dark:text-slate-950 font-semibold shadow-xs'
                      : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* QoS Device Table */}
        {filtered.length === 0 ? (
          <div className="py-7 text-center space-y-2.5 border-t border-slate-200 dark:border-white/[0.06]">
            <p className="text-sm font-medium text-slate-800 dark:text-slate-200">
              {isBn ? 'কোনো ডিভাইস পাওয়া যায়নি' : 'No matching devices'}
            </p>
            <button
              type="button"
              onClick={() => {
                setQuery('');
                setFilter('all');
              }}
              className="rounded-xl border border-teal-500/35 px-4 py-1.5 text-xs font-semibold text-teal-700 dark:text-teal-300"
            >
              {t.common.resetFilters}
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 dark:border-white/[0.06] text-xs font-medium text-slate-500 dark:text-slate-400">
                  <th className="py-2 pr-4">{isBn ? 'ডিভাইস' : 'Device'}</th>
                  <th className="py-2 px-4">IP</th>
                  <th className="py-2 px-4">Download (KB/s)</th>
                  <th className="py-2 px-4">Upload (KB/s)</th>
                  <th className="py-2 pl-4 text-center">Ban</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200/80 dark:divide-white/[0.06] text-xs">
                {filtered.map((dev) => {
                  const { displayName, displayIcon, hasLocalName, hasLocalIcon } =
                    resolveDeviceDisplay(dev, deviceAliases);
                  const Icon = ICON_MAP[displayIcon] ?? Smartphone;
                  const macKey = normalizeMac(dev.mac);
                  const isEditingLocal = editingMac === macKey;
                  const hasAlias = hasLocalName || hasLocalIcon;

                  return (
                    <tr key={dev.id} className={dev.blocked ? 'opacity-60' : ''}>
                      <td className="py-2.5 pr-4">
                        <div className="flex items-start gap-2.5">
                          <button
                            type="button"
                            title={
                              isBn
                                ? 'লোকাল আইকন ও নাম পরিবর্তন (ব্রাউজারে সংরক্ষিত)'
                                : 'Customize local icon & name (browser only)'
                            }
                            onClick={() => {
                              if (isEditingLocal) {
                                setEditingMac(null);
                              } else {
                                setEditingMac(macKey);
                                setDraftName(hasLocalName ? displayName : '');
                                setDraftIcon(displayIcon);
                              }
                            }}
                            className={`mt-0.5 inline-flex items-center justify-center rounded-lg border p-1.5 transition-colors ${
                              hasAlias
                                ? 'border-teal-500/45 bg-teal-50/80 dark:bg-teal-500/15 text-teal-600 dark:text-teal-300'
                                : 'border-slate-200 dark:border-white/[0.08] bg-slate-50 dark:bg-[#070C0F] text-teal-600 dark:text-teal-400 hover:border-teal-500/40'
                            }`}
                          >
                            <Icon className="h-4 w-4" />
                          </button>

                          <div className="min-w-0 space-y-1">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span className="font-semibold text-slate-900 dark:text-slate-100">
                                {displayName}
                              </span>
                              {hasAlias && (
                                <span className="rounded px-1.5 py-0.5 text-[10px] font-semibold bg-teal-500/15 text-teal-700 dark:text-teal-300">
                                  {isBn ? 'লোকাল' : 'Local'}
                                </span>
                              )}
                              {!dev.trusted && !dev.blocked && (
                                <span className="rounded px-1.5 py-0.5 text-[10px] font-semibold bg-amber-500/15 text-amber-700 dark:text-amber-300">
                                  {isBn ? 'অপরিচিত' : 'Unknown'}
                                </span>
                              )}
                              <button
                                type="button"
                                aria-label={`Edit local alias for ${displayName}`}
                                onClick={() => {
                                  if (isEditingLocal) {
                                    setEditingMac(null);
                                  } else {
                                    setEditingMac(macKey);
                                    setDraftName(hasLocalName ? displayName : '');
                                    setDraftIcon(displayIcon);
                                  }
                                }}
                                className="p-0.5 text-slate-400 hover:text-teal-500 transition-colors"
                              >
                                <Pencil className="h-3 w-3" />
                              </button>
                            </div>

                            <div className="text-[11px] font-mono text-slate-400">
                              ↓ {dev.blocked ? 0 : dev.downRateKbps} KB/s · {dev.interfaceType}
                              {hasLocalName && dev.name !== displayName && (
                                <span className="ml-1.5 text-slate-400/80">({dev.name})</span>
                              )}
                            </div>

                            {isEditingLocal && (
                              <div className="mt-2 rounded-xl border border-teal-500/35 bg-slate-50/90 dark:bg-[#070C0F] p-2.5 space-y-2 max-w-xs">
                                <div className="text-[10px] font-medium text-teal-700 dark:text-teal-300">
                                  {isBn
                                    ? 'লোকাল নাম ও আইকন (রাউটারের আসল ডেটা বদলাবে না)'
                                    : 'Local alias & icon (saved only in this browser)'}
                                </div>
                                <div className="flex flex-wrap gap-1">
                                  {ICON_OPTIONS.map((opt) => {
                                    const OptIcon = ICON_MAP[opt.id];
                                    const active = draftIcon === opt.id;
                                    return (
                                      <button
                                        key={opt.id}
                                        type="button"
                                        title={opt.label}
                                        onClick={() => setDraftIcon(opt.id)}
                                        className={`inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[10px] font-medium border transition-colors ${
                                          active
                                            ? 'border-teal-500 bg-teal-600 text-white dark:bg-teal-500 dark:text-slate-950'
                                            : 'border-slate-200 dark:border-white/[0.08] bg-white dark:bg-[#0B1317] text-slate-600 dark:text-slate-300'
                                        }`}
                                      >
                                        <OptIcon className="h-3 w-3" />
                                        <span>{opt.label}</span>
                                      </button>
                                    );
                                  })}
                                </div>
                                <input
                                  type="text"
                                  value={draftName}
                                  onChange={(e) => setDraftName(e.target.value)}
                                  placeholder={dev.name}
                                  className="w-full rounded-lg border border-slate-200 dark:border-white/[0.1] bg-white dark:bg-[#0B1317] px-2.5 py-1.5 text-xs text-slate-900 dark:text-slate-100 focus:border-teal-500 focus:outline-none"
                                />
                                <div className="flex items-center justify-between gap-2">
                                  {hasAlias ? (
                                    <button
                                      type="button"
                                      onClick={() => {
                                        onSetDeviceAlias(dev.mac, null);
                                        setEditingMac(null);
                                      }}
                                      className="text-[11px] text-rose-500 hover:underline"
                                    >
                                      {isBn ? 'রিসেট' : 'Reset'}
                                    </button>
                                  ) : (
                                    <span />
                                  )}
                                  <div className="flex items-center gap-1.5">
                                    <button
                                      type="button"
                                      onClick={() => setEditingMac(null)}
                                      className="rounded-lg px-2 py-1 text-[11px] text-slate-500 hover:text-slate-700 dark:text-slate-400"
                                    >
                                      {t.actions.cancel}
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => {
                                        onSetDeviceAlias(dev.mac, {
                                          name: draftName.trim() || undefined,
                                          icon: draftIcon,
                                        });
                                        setEditingMac(null);
                                      }}
                                      className="inline-flex items-center gap-1 rounded-lg bg-teal-600 dark:bg-teal-500 px-2.5 py-1 text-[11px] font-semibold text-white dark:text-slate-950"
                                    >
                                      <Check className="h-3 w-3" />
                                      <span>{isBn ? 'সেভ' : 'Save'}</span>
                                    </button>
                                  </div>
                                </div>
                              </div>
                            )}
                          </div>
                        </div>
                      </td>

                      <td className="py-2 px-4 font-mono tabular-nums text-slate-700 dark:text-slate-300">
                        <div>{dev.ip}</div>
                        <div className="text-[10px] text-slate-400">{dev.mac}</div>
                      </td>

                      <td className="py-2 px-4">
                        <input
                          type="number"
                          min={0}
                          placeholder="No limit"
                          value={dev.downLimitKbps === 0 ? '' : dev.downLimitKbps}
                          onChange={(e) =>
                            updateDevice(dev.id, { downLimitKbps: Math.max(0, Number(e.target.value) || 0) })
                          }
                          className="w-32 rounded-xl border border-slate-200 dark:border-white/[0.08] bg-slate-50/70 dark:bg-[#070C0F] px-3 py-1.5 font-mono text-xs text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:border-teal-500 focus:outline-none"
                        />
                      </td>

                      <td className="py-2 px-4">
                        <input
                          type="number"
                          min={0}
                          placeholder="No limit"
                          value={dev.upLimitKbps === 0 ? '' : dev.upLimitKbps}
                          onChange={(e) =>
                            updateDevice(dev.id, { upLimitKbps: Math.max(0, Number(e.target.value) || 0) })
                          }
                          className="w-32 rounded-xl border border-slate-200 dark:border-white/[0.08] bg-slate-50/70 dark:bg-[#070C0F] px-3 py-1.5 font-mono text-xs text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:border-teal-500 focus:outline-none"
                        />
                      </td>

                      <td className="py-2 pl-4 text-center">
                        <button
                          type="button"
                          onClick={() => {
                            if (dev.blocked) {
                              updateDevice(dev.id, { blocked: false });
                            } else {
                              onBlockDeviceByMac(dev.mac, displayName);
                            }
                          }}
                          aria-label={dev.blocked ? `Unban ${displayName}` : `Ban ${displayName}`}
                          title={
                            dev.blocked
                              ? isBn
                                ? 'আনব্লক করুন'
                                : 'Unban device'
                              : isBn
                                ? 'সরাসরি ব্লক ও MAC ব্ল্যাকলিস্ট করুন'
                                : 'Block & add MAC to blacklist'
                          }
                          className={`inline-flex items-center justify-center rounded-lg p-2 transition-colors ${
                            dev.blocked
                              ? 'bg-rose-500/20 text-rose-600 dark:text-rose-400'
                              : 'text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-500/10'
                          }`}
                        >
                          <X className="h-4 w-4" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {hasUnsavedChanges && (
          <div className="flex items-center justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={onDiscard}
              className="rounded-xl border border-teal-500/35 px-4 py-2 text-xs font-semibold text-teal-700 dark:text-teal-300 hover:bg-teal-50 dark:hover:bg-teal-500/10"
            >
              {t.actions.discard}
            </button>
            <button
              type="button"
              onClick={onSave}
              className="rounded-xl bg-teal-600 hover:bg-teal-500 dark:bg-teal-500 dark:hover:bg-teal-400 px-5 py-2 text-xs font-semibold text-white dark:text-slate-950"
            >
              {t.actions.saveChanges}
            </button>
          </div>
        )}
      </section>

      {/* Estimated Data Usage Chart by Device (QoS) */}
      <section className="rounded-2xl border border-slate-200/90 dark:border-teal-500/15 bg-white dark:bg-[#0B1317] p-4 sm:p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-slate-200 dark:border-white/[0.06]">
          <div className="flex items-center gap-2">
            <span className="h-4 w-0.5 rounded-full bg-teal-500" />
            <h2 className="font-display text-sm font-semibold text-slate-900 dark:text-slate-100">
              {isBn
                ? 'ডিভাইস অনুযায়ী ডেটা ব্যবহার (সেশন)'
                : 'Per-Device Data Usage (Session)'}
            </h2>
          </div>
          <div className="flex items-center gap-2.5">
            <span className="text-xs font-mono text-slate-500 dark:text-slate-400">
              {isBn ? 'মোট:' : 'Total:'} {formatDataUsage(totalSessionMB)}
            </span>
            <button
              type="button"
              onClick={() => onUpdateDevices(devices.map((d) => ({ ...d, sessionDataMB: 0 })))}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 dark:border-white/[0.1] px-2 py-1 text-[11px] font-medium text-slate-600 dark:text-slate-300 hover:border-teal-500/40"
            >
              <RotateCcw className="h-3 w-3" />
              <span>{isBn ? 'রিসেট' : 'Reset'}</span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-3">
          {sortedByUsage.map((dev) => {
            const { displayName, displayIcon } = resolveDeviceDisplay(dev, deviceAliases);
            const Icon = ICON_MAP[displayIcon] ?? Smartphone;
            const pct = totalSessionMB > 0 ? Math.round((dev.sessionDataMB / totalSessionMB) * 100) : 0;
            return (
              <div key={dev.id} className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <div className="flex items-center gap-2 font-medium text-slate-800 dark:text-slate-200 min-w-0">
                    <Icon className="h-3.5 w-3.5 text-teal-600 dark:text-teal-400 shrink-0" />
                    <span className="truncate">{displayName}</span>
                    <span className="text-[10px] font-mono text-slate-400 hidden sm:inline">
                      {dev.ip}
                    </span>
                  </div>
                  <div className="font-mono tabular-nums text-slate-600 dark:text-slate-300 shrink-0">
                    {formatDataUsage(dev.sessionDataMB)}{' '}
                    <span className="text-slate-400">({pct}%)</span>
                  </div>
                </div>
                <div className="h-2 w-full rounded-full bg-slate-100 dark:bg-[#070C0F] overflow-hidden">
                  <div
                    className="h-full bg-teal-500 dark:bg-teal-400 transition-all duration-500"
                    style={{ width: `${dev.sessionDataMB > 0 ? Math.max(2, pct) : 0}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
