import React, { useState } from 'react';
import { PauseCircle, PlayCircle, Plus, Trash2 } from 'lucide-react';
import { Translations } from '../i18n/translations';
import { ConnectedDevice, LanguageCode, ParentalRule, RouterConfig } from '../types/router';
import { DeviceAliasMap, resolveDeviceDisplay } from '../utils/deviceAliases';

interface ParentalViewProps {
  parental: RouterConfig['parental'];
  devices: ConnectedDevice[];
  deviceAliases: DeviceAliasMap;
  internetPaused: boolean;
  lang: LanguageCode;
  t: Translations;
  hasUnsavedChanges: boolean;
  onChange: (parental: RouterConfig['parental']) => void;
  onToggleDeviceBlock: (deviceId: string) => void;
  onToggleHomePause: () => void;
  onSave: () => void;
  onDiscard: () => void;
}

const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

export function ParentalView({
  parental,
  devices,
  deviceAliases,
  internetPaused,
  lang,
  t,
  hasUnsavedChanges,
  onChange,
  onToggleDeviceBlock,
  onToggleHomePause,
  onSave,
  onDiscard,
}: ParentalViewProps) {
  const [newKeyword, setNewKeyword] = useState('');
  const [selectedDeviceId, setSelectedDeviceId] = useState(devices[0]?.id ?? '');
  const [startTime, setStartTime] = useState('22:00');
  const [endTime, setEndTime] = useState('06:30');
  const [selectedDays, setSelectedDays] = useState<string[]>(['Mon', 'Tue', 'Wed', 'Thu', 'Sun']);
  const isBn = lang === 'bn';

  const update = (patch: Partial<RouterConfig['parental']>) => {
    onChange({ ...parental, ...patch });
  };

  const handleAddKeyword = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = newKeyword.trim().toLowerCase();
    if (!cleaned || parental.blockedKeywords.includes(cleaned)) return;
    update({ blockedKeywords: [...parental.blockedKeywords, cleaned] });
    setNewKeyword('');
  };

  const handleAddRule = () => {
    const dev = devices.find((d) => d.id === selectedDeviceId);
    if (!dev || selectedDays.length === 0) return;
    const { displayName } = resolveDeviceDisplay(dev, deviceAliases);
    const rule: ParentalRule = {
      id: `pr-${Date.now()}`,
      deviceName: displayName,
      mac: dev.mac,
      startTime,
      endTime,
      days: selectedDays,
      enabled: true,
    };
    update({ rules: [...parental.rules, rule] });
  };

  const toggleDay = (day: string) => {
    setSelectedDays((prev) =>
      prev.includes(day) ? prev.filter((d) => d !== day) : [...prev, day]
    );
  };

  return (
    <div className="space-y-3.5">
      {/* Quick One-Tap Pause for Whole Home or Individual Device */}
      <section className="rounded-2xl border border-slate-200/90 dark:border-teal-500/15 bg-white dark:bg-[#0B1317] p-4 sm:p-5 shadow-sm shadow-teal-950/[0.03] dark:shadow-none space-y-3.5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="h-4 w-0.5 rounded-full bg-teal-500" />
              <h2 className="font-display text-sm font-semibold text-slate-900 dark:text-slate-100">
                {isBn ? 'এক ট্যাপে ইন্টারনেট পজ' : 'Instant internet pause'}
              </h2>
            </div>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Endpoint <span className="font-mono text-slate-700 dark:text-slate-300">/goform/getParentControl</span>
            </p>
          </div>
          <button
            type="button"
            onClick={onToggleHomePause}
            className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
              internetPaused
                ? 'bg-emerald-600 hover:bg-emerald-500 text-white'
                : 'bg-amber-500 hover:bg-amber-400 text-slate-950'
            }`}
          >
            {internetPaused ? <PlayCircle className="h-4 w-4" /> : <PauseCircle className="h-4 w-4" />}
            <span>
              {internetPaused
                ? isBn
                  ? 'পুরো বাসার ইন্টারনেট চালু করুন'
                  : 'Resume Whole Home'
                : isBn
                  ? 'পুরো বাসার ইন্টারনেট পজ করুন'
                  : 'Pause Whole Home'}
            </span>
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
          {devices.map((dev) => {
            const { displayName } = resolveDeviceDisplay(dev, deviceAliases);
            return (
            <div
              key={dev.id}
              className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 dark:border-white/[0.08] bg-slate-50/70 dark:bg-[#070C0F] px-3.5 py-2.5"
            >
              <div className="min-w-0">
                <div className="text-xs font-medium text-slate-900 dark:text-slate-100 truncate">
                  {displayName}
                </div>
                <div className="font-mono text-[11px] tabular-nums text-slate-500 truncate">{dev.ip}</div>
              </div>
              <button
                type="button"
                onClick={() => onToggleDeviceBlock(dev.id)}
                className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold whitespace-nowrap ${
                  dev.blocked
                    ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                    : 'bg-rose-500/15 text-rose-700 dark:text-rose-300'
                }`}
              >
                {dev.blocked ? (isBn ? 'চালু' : 'Resume') : isBn ? 'পজ' : 'Pause'}
              </button>
            </div>
            );
          })}
        </div>
      </section>

      {/* Schedule Rules */}
      <section className="rounded-2xl border border-slate-200/90 dark:border-teal-500/15 bg-white dark:bg-[#0B1317] p-4 sm:p-5 shadow-sm shadow-teal-950/[0.03] dark:shadow-none space-y-3.5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="h-4 w-0.5 rounded-full bg-teal-500" />
              <h2 className="font-display text-sm font-semibold text-slate-900 dark:text-slate-100">
                {isBn ? 'ডিভাইস ধরে সময়সূচি নিয়ন্ত্রণ' : 'Client access schedules'}
              </h2>
            </div>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              {isBn
                ? 'নির্দিষ্ট সময়ে নির্বাচিত ডিভাইসের ইন্টারনেট বন্ধ রাখুন'
                : 'Restrict internet access by client MAC address during scheduled hours'}
            </p>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={parental.enabled}
            onClick={() => update({ enabled: !parental.enabled })}
            className={`rounded-xl px-4 py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
              parental.enabled
                ? 'bg-teal-600 text-white dark:bg-teal-500 dark:text-slate-950'
                : 'border border-slate-200 dark:border-white/[0.1] bg-slate-100 dark:bg-[#070C0F] text-slate-700 dark:text-slate-300'
            }`}
          >
            {parental.enabled
              ? isBn
                ? 'সময়সূচি চালু'
                : 'Controls Active'
              : isBn
                ? 'সময়সূচি বন্ধ'
                : 'Controls Paused'}
          </button>
        </div>

        {/* Add new schedule row */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-end pb-4 border-b border-slate-200/80 dark:border-white/[0.06]">
          <div className="md:col-span-4">
            <label htmlFor="parental-client" className="block text-xs text-slate-500 dark:text-slate-400 mb-1.5">
              {isBn ? 'ডিভাইস নির্বাচন করুন' : 'Target Client'}
            </label>
            <select
              id="parental-client"
              value={selectedDeviceId}
              onChange={(e) => setSelectedDeviceId(e.target.value)}
              className="w-full rounded-xl border border-slate-200 dark:border-white/[0.08] bg-slate-50/70 dark:bg-[#070C0F] px-3 py-2.5 text-xs text-slate-900 dark:text-slate-100 focus:border-teal-500 focus:outline-none"
            >
              {devices.map((d) => {
                const { displayName } = resolveDeviceDisplay(d, deviceAliases);
                return (
                  <option key={d.id} value={d.id}>
                    {displayName} ({d.mac})
                  </option>
                );
              })}
            </select>
          </div>

          <div className="md:col-span-3 flex items-center gap-2">
            <div className="flex-1">
              <label htmlFor="p-start" className="block text-xs text-slate-500 dark:text-slate-400 mb-1.5">
                {isBn ? 'শুরু' : 'Deny From'}
              </label>
              <input
                id="p-start"
                type="time"
                value={startTime}
                onChange={(e) => setStartTime(e.target.value)}
                className="w-full rounded-xl border border-slate-200 dark:border-white/[0.08] bg-slate-50/70 dark:bg-[#070C0F] px-2.5 py-2 text-xs font-mono text-slate-900 dark:text-slate-100 focus:border-teal-500 focus:outline-none"
              />
            </div>
            <div className="flex-1">
              <label htmlFor="p-end" className="block text-xs text-slate-500 dark:text-slate-400 mb-1.5">
                {isBn ? 'শেষ' : 'Until'}
              </label>
              <input
                id="p-end"
                type="time"
                value={endTime}
                onChange={(e) => setEndTime(e.target.value)}
                className="w-full rounded-xl border border-slate-200 dark:border-white/[0.08] bg-slate-50/70 dark:bg-[#070C0F] px-2.5 py-2 text-xs font-mono text-slate-900 dark:text-slate-100 focus:border-teal-500 focus:outline-none"
              />
            </div>
          </div>

          <div className="md:col-span-3">
            <span className="block text-xs text-slate-500 dark:text-slate-400 mb-1.5">
              {isBn ? 'দিনসমূহ' : 'Active Days'}
            </span>
            <div className="flex flex-wrap gap-1">
              {WEEKDAYS.map((day) => {
                const active = selectedDays.includes(day);
                return (
                  <button
                    key={day}
                    type="button"
                    onClick={() => toggleDay(day)}
                    className={`px-2 py-1.5 rounded-lg text-[11px] font-medium transition-colors ${
                      active
                        ? 'bg-teal-600 text-white dark:bg-teal-500 dark:text-slate-950 font-semibold'
                        : 'bg-slate-100 dark:bg-[#070C0F] text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    {day}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="md:col-span-2 flex justify-end">
            <button
              type="button"
              onClick={handleAddRule}
              className="w-full inline-flex items-center justify-center gap-1.5 rounded-xl bg-teal-600 hover:bg-teal-500 dark:bg-teal-500 dark:hover:bg-teal-400 px-3 py-2.5 text-xs font-semibold text-white dark:text-slate-950 whitespace-nowrap"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>{isBn ? 'যোগ করুন' : 'Add Rule'}</span>
            </button>
          </div>
        </div>

        {/* Rules List */}
        {parental.rules.length === 0 ? (
          <div className="py-8 text-center space-y-1">
            <p className="text-sm font-medium text-slate-700 dark:text-slate-200">
              {isBn ? 'কোনো সময়সূচি সেট করা নেই' : 'No scheduled client restrictions'}
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {isBn
                ? 'উপর থেকে ডিভাইস ও সময় নির্বাচন করে নতুন নিয়ম যোগ করুন।'
                : 'Select a device and time window above to schedule automatic offline hours.'}
            </p>
          </div>
        ) : (
          <div className="divide-y divide-slate-200/80 dark:divide-white/[0.06]">
            {parental.rules.map((rule) => (
              <div key={rule.id} className="py-3.5 flex flex-wrap items-center justify-between gap-4">
                <div>
                  <div className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                    {rule.deviceName}
                  </div>
                  <div className="mt-0.5 text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
                    {rule.mac} · {rule.startTime}–{rule.endTime} · {rule.days.join(', ')}
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() =>
                      update({
                        rules: parental.rules.map((r) =>
                          r.id === rule.id ? { ...r, enabled: !r.enabled } : r
                        ),
                      })
                    }
                    className={`rounded-lg px-3 py-1.5 text-xs font-medium whitespace-nowrap ${
                      rule.enabled
                        ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                        : 'bg-slate-100 dark:bg-white/[0.05] text-slate-500 dark:text-slate-400'
                    }`}
                  >
                    {rule.enabled ? (isBn ? 'চালু' : 'Enabled') : isBn ? 'বন্ধ' : 'Disabled'}
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      update({ rules: parental.rules.filter((r) => r.id !== rule.id) })
                    }
                    aria-label={`Delete rule for ${rule.deviceName}`}
                    className="p-1.5 text-slate-400 hover:text-rose-500 transition-colors"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* URL Filter */}
      <section className="rounded-2xl border border-slate-200/90 dark:border-teal-500/15 bg-white dark:bg-[#0B1317] p-4 sm:p-5 shadow-sm shadow-teal-950/[0.03] dark:shadow-none space-y-3.5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="h-4 w-0.5 rounded-full bg-teal-500" />
              <h2 className="font-display text-sm font-semibold text-slate-900 dark:text-slate-100">
                {isBn ? 'ওয়েবসাইট ও ডোমেইন ফিল্টার' : 'Domain & site blocker'}
              </h2>
            </div>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              {isBn
                ? 'নির্দিষ্ট ওয়েবসাইট বা কীওয়ার্ড ব্লক করুন'
                : 'Inspects HTTP/DNS domain patterns at the router firewall'}
            </p>
          </div>
          <div className="inline-flex items-center gap-1 p-1 rounded-xl border border-slate-200 dark:border-white/[0.08] bg-slate-100/70 dark:bg-[#070C0F]">
            {(['blacklist', 'whitelist'] as const).map((mode) => (
              <button
                key={mode}
                type="button"
                onClick={() => update({ urlFilterMode: mode })}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium capitalize transition-all whitespace-nowrap ${
                  parental.urlFilterMode === mode
                    ? 'bg-white dark:bg-[#0B1317] text-teal-700 dark:text-teal-300 border border-teal-500/50 shadow-xs font-semibold'
                    : 'text-slate-600 dark:text-slate-400 border border-transparent'
                }`}
              >
                {mode}
              </button>
            ))}
          </div>
        </div>

        <form onSubmit={handleAddKeyword} className="flex gap-3">
          <input
            type="text"
            value={newKeyword}
            onChange={(e) => setNewKeyword(e.target.value)}
            placeholder={isBn ? 'ডোমেইন লিখুন (যেমন: tiktok.com)' : 'Add domain or keyword (e.g. example.com)'}
            className="flex-1 rounded-xl border border-slate-200 dark:border-white/[0.08] bg-slate-50/70 dark:bg-[#070C0F] px-3.5 py-2.5 text-xs font-mono text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:border-teal-500 focus:outline-none"
          />
          <button
            type="submit"
            className="inline-flex items-center gap-1.5 rounded-xl bg-teal-600 hover:bg-teal-500 dark:bg-teal-500 dark:hover:bg-teal-400 px-4 py-2.5 text-xs font-semibold text-white dark:text-slate-950 whitespace-nowrap"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>{isBn ? 'ব্লক লিস্টে যোগ' : 'Add Pattern'}</span>
          </button>
        </form>

        <div className="divide-y divide-slate-200/80 dark:divide-white/[0.06] border-t border-slate-200/80 dark:border-white/[0.06]">
          {parental.blockedKeywords.length === 0 ? (
            <p className="py-6 text-center text-xs text-slate-500 dark:text-slate-400">
              {isBn ? 'কোনো ডোমেইন ফিল্টার যোগ করা হয়নি।' : 'No domain patterns configured.'}
            </p>
          ) : (
            parental.blockedKeywords.map((kw) => (
              <div key={kw} className="py-2.5 flex items-center justify-between text-xs">
                <span className="font-mono text-slate-800 dark:text-slate-200">{kw}</span>
                <button
                  type="button"
                  onClick={() =>
                    update({
                      blockedKeywords: parental.blockedKeywords.filter((item) => item !== kw),
                    })
                  }
                  className="text-slate-400 hover:text-rose-500 transition-colors"
                >
                  {isBn ? 'মুছুন' : 'Remove'}
                </button>
              </div>
            ))
          )}
        </div>

        {hasUnsavedChanges && (
          <div className="flex items-center justify-end gap-3 pt-1">
            <button
              type="button"
              onClick={onDiscard}
              className="rounded-xl border border-teal-500/35 px-4 py-2 text-xs font-semibold text-teal-700 dark:text-teal-300 hover:bg-teal-50 dark:hover:bg-teal-500/10 whitespace-nowrap"
            >
              {t.actions.discard}
            </button>
            <button
              type="button"
              onClick={onSave}
              className="rounded-xl bg-teal-600 hover:bg-teal-500 dark:bg-teal-500 dark:hover:bg-teal-400 px-5 py-2 text-xs font-semibold text-white dark:text-slate-950 whitespace-nowrap"
            >
              {t.actions.saveChanges}
            </button>
          </div>
        )}
      </section>
    </div>
  );
}
