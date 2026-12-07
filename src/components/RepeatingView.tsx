import React, { useState } from 'react';
import { RefreshCw, Signal } from 'lucide-react';
import { SIMULATED_NEARBY_NETWORKS } from '../data/defaultRouterState';
import { Translations } from '../i18n/translations';
import { LanguageCode, NearbyNetwork, RepeatingMode, RouterConfig } from '../types/router';

interface RepeatingViewProps {
  repeating: RouterConfig['repeating'];
  lang: LanguageCode;
  t: Translations;
  hasUnsavedChanges: boolean;
  onChange: (repeating: RouterConfig['repeating']) => void;
  onSave: () => void;
  onDiscard: () => void;
}

export function RepeatingView({
  repeating,
  lang,
  t,
  hasUnsavedChanges,
  onChange,
  onSave,
  onDiscard,
}: RepeatingViewProps) {
  const [scanning, setScanning] = useState(false);
  const [networks, setNetworks] = useState<NearbyNetwork[]>([]);
  const isBn = lang === 'bn';

  const modes: { id: RepeatingMode; title: string; summary: string }[] = [
    {
      id: 'disabled',
      title: isBn ? 'বন্ধ (Router মোড)' : 'Disabled',
      summary: isBn
        ? 'সাধারণ ওয়্যারলেস রাউটার মোড (Ethernet WAN)।'
        : 'Standard wireless router mode using Ethernet WAN.',
    },
    {
      id: 'wisp',
      title: 'WISP',
      summary: isBn
        ? 'ওয়্যারলেস আপলিংক রিসিভ করে NAT রাউটিং চালায়।'
        : 'Receives wireless ISP uplink and routes via NAT.',
    },
    {
      id: 'repeater',
      title: 'Universal Repeater',
      summary: isBn
        ? 'অন্য Wi-Fi সিগন্যাল রিসিভ করে কভারেজ বাড়ায়।'
        : 'Extends an existing Wi-Fi network seamlessly.',
    },
    {
      id: 'ap',
      title: 'AP Mode',
      summary: isBn
        ? 'NAT ছাড়া কেবল তারযুক্ত অ্যাক্সেস পয়েন্ট হিসেবে কাজ করে।'
        : 'Operates as a wired access point without NAT routing.',
    },
  ];

  const update = (patch: Partial<RouterConfig['repeating']>) => {
    onChange({ ...repeating, ...patch });
  };

  const handleScan = () => {
    setScanning(true);
    window.setTimeout(() => {
      setNetworks(SIMULATED_NEARBY_NETWORKS);
      setScanning(false);
    }, 550);
  };

  const needsUpstream = repeating.mode === 'wisp' || repeating.mode === 'repeater';

  return (
    <div className="space-y-3.5">
      <section className="rounded-2xl border border-slate-200/90 dark:border-teal-500/15 bg-white dark:bg-[#0B1317] p-4 sm:p-5 shadow-sm shadow-teal-950/[0.03] dark:shadow-none space-y-3.5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <span className="h-4 w-0.5 rounded-full bg-teal-500" />
              <h2 className="font-display text-sm font-semibold text-slate-900 dark:text-slate-100">
                {isBn ? 'ওয়্যারলেস রিপিটার / রিলে মোড' : 'Wireless relay & operating mode'}
              </h2>
            </div>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Endpoint <span className="font-mono text-slate-700 dark:text-slate-300">/goform/getWifiRelay</span>
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {modes.map((m) => {
            const active = repeating.mode === m.id;
            return (
              <button
                key={m.id}
                type="button"
                onClick={() => update({ mode: m.id })}
                className={`text-left rounded-xl border p-4 transition-all ${
                  active
                    ? 'border-teal-500/60 bg-teal-50/70 dark:bg-teal-500/10 text-slate-900 dark:text-slate-50 shadow-xs'
                    : 'border-slate-200 dark:border-white/[0.08] bg-slate-50/70 dark:bg-[#070C0F] text-slate-700 dark:text-slate-300 hover:border-teal-500/30'
                }`}
              >
                <div className="text-xs font-semibold">{m.title}</div>
                <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                  {m.summary}
                </p>
              </button>
            );
          })}
        </div>

        {!needsUpstream && hasUnsavedChanges && (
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

      {needsUpstream && (
        <section className="rounded-2xl border border-slate-200/90 dark:border-teal-500/15 bg-white dark:bg-[#0B1317] p-4 sm:p-5 shadow-sm shadow-teal-950/[0.03] dark:shadow-none space-y-3.5">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2">
                <span className="h-4 w-0.5 rounded-full bg-teal-500" />
                <h2 className="font-display text-sm font-semibold text-slate-900 dark:text-slate-100">
                  {isBn ? 'আপস্ট্রিম বেস স্টেশন' : 'Upstream base station'}
                </h2>
              </div>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                {isBn
                  ? 'আশেপাশের ২.৪ GHz নেটওয়ার্ক স্ক্যান করুন অথবা ম্যানুয়ালি লিখুন'
                  : 'Scan nearby 2.4 GHz access points or enter upstream credentials manually'}
              </p>
            </div>
            <button
              type="button"
              onClick={handleScan}
              disabled={scanning}
              className="inline-flex items-center gap-2 rounded-xl bg-teal-600 hover:bg-teal-500 dark:bg-teal-500 dark:hover:bg-teal-400 px-4 py-2 text-xs font-semibold text-white dark:text-slate-950 disabled:opacity-60 whitespace-nowrap"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${scanning ? 'animate-spin' : ''}`} />
              <span>
                {scanning
                  ? isBn
                    ? 'স্ক্যান হচ্ছে...'
                    : 'Scanning 2.4 GHz...'
                  : isBn
                    ? 'নেটওয়ার্ক স্ক্যান করুন'
                    : 'Scan Nearby Networks'}
              </span>
            </button>
          </div>

          {scanning && (
            <div className="space-y-2">
              {[1, 2, 3].map((row) => (
                <div
                  key={row}
                  className="h-10 w-full rounded-xl bg-slate-100 dark:bg-white/[0.04] animate-pulse"
                />
              ))}
            </div>
          )}

          {!scanning && networks.length === 0 && (
            <div className="rounded-xl border border-dashed border-slate-200 dark:border-white/[0.1] bg-slate-50/50 dark:bg-[#070C0F]/70 py-5 px-4 text-center space-y-1">
              <p className="text-xs font-medium text-slate-700 dark:text-slate-300">
                {isBn ? 'এখনও কোনো Wi-Fi স্ক্যান করা হয়নি' : 'No scan results loaded yet'}
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {isBn
                  ? 'আশেপাশের নেটওয়ার্ক দেখতে উপরের স্ক্যান বাটনে চাপ দিন।'
                  : 'Click Scan Nearby Networks above to list available 2.4 GHz base stations.'}
              </p>
            </div>
          )}

          {!scanning && networks.length > 0 && (
            <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-white/[0.08] bg-slate-50/70 dark:bg-[#070C0F]">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-white/[0.06] text-slate-500 dark:text-slate-400">
                    <th className="py-2.5 px-4 font-medium">SSID</th>
                    <th className="py-2.5 px-4 font-medium">BSSID</th>
                    <th className="py-2.5 px-4 font-medium">Ch</th>
                    <th className="py-2.5 px-4 font-medium">Security</th>
                    <th className="py-2.5 px-4 font-medium text-right">Signal</th>
                    <th className="py-2.5 px-4 font-medium text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 dark:divide-white/[0.06]">
                  {networks.map((net) => {
                    const selected = repeating.upstreamSsid === net.ssid;
                    return (
                      <tr key={net.bssid} className="hover:bg-slate-100/60 dark:hover:bg-white/[0.02]">
                        <td className="py-2.5 px-4 font-medium text-slate-900 dark:text-slate-100">
                          {net.ssid}
                        </td>
                        <td className="py-2.5 px-4 font-mono tabular-nums text-slate-500 dark:text-slate-400">
                          {net.bssid}
                        </td>
                        <td className="py-2.5 px-4 font-mono tabular-nums text-slate-700 dark:text-slate-300">
                          {net.channel}
                        </td>
                        <td className="py-2.5 px-4 text-slate-700 dark:text-slate-300">{net.security}</td>
                        <td className="py-2.5 px-4 text-right font-mono tabular-nums text-teal-700 dark:text-teal-300">
                          <span className="inline-flex items-center gap-1.5">
                            <Signal className="h-3.5 w-3.5" />
                            {net.signalPercent}%
                          </span>
                        </td>
                        <td className="py-2.5 px-4 text-right">
                          <button
                            type="button"
                            onClick={() =>
                              update({
                                upstreamSsid: net.ssid,
                                upstreamBssid: net.bssid,
                                upstreamChannel: net.channel,
                                upstreamSecurity: net.security,
                              })
                            }
                            className={`rounded-lg px-3 py-1 text-xs font-medium whitespace-nowrap ${
                              selected
                                ? 'bg-emerald-500/20 text-emerald-700 dark:text-emerald-300'
                                : 'bg-white dark:bg-white/[0.06] border border-slate-200 dark:border-transparent text-slate-700 dark:text-slate-200 hover:border-teal-500/40'
                            }`}
                          >
                            {selected ? (isBn ? 'নির্বাচিত' : 'Selected') : isBn ? 'বাছাই' : 'Select'}
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="up-ssid" className="block text-xs text-slate-500 dark:text-slate-400 mb-1.5">
                {isBn ? 'টার্গেট বেস SSID' : 'Target Base SSID'}
              </label>
              <input
                id="up-ssid"
                type="text"
                value={repeating.upstreamSsid}
                placeholder="Select from scan or enter SSID"
                onChange={(e) => update({ upstreamSsid: e.target.value })}
                className="w-full rounded-xl border border-slate-200 dark:border-white/[0.08] bg-slate-50/70 dark:bg-[#070C0F] px-3.5 py-2.5 text-xs text-slate-900 dark:text-slate-100 focus:border-teal-500 focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="up-pass" className="block text-xs text-slate-500 dark:text-slate-400 mb-1.5">
                {isBn ? 'আপস্ট্রিম Wi-Fi পাসওয়ার্ড' : 'Upstream Wi-Fi Password'}
              </label>
              <input
                id="up-pass"
                type="password"
                disabled={repeating.upstreamSecurity === 'Open'}
                value={repeating.upstreamPassword}
                placeholder={
                  repeating.upstreamSecurity === 'Open' ? 'Open network' : 'Enter upstream passphrase'
                }
                onChange={(e) => update({ upstreamPassword: e.target.value })}
                className="w-full rounded-xl border border-slate-200 dark:border-white/[0.08] bg-slate-50/70 dark:bg-[#070C0F] px-3.5 py-2.5 text-xs font-mono text-slate-900 dark:text-slate-100 disabled:opacity-50 focus:border-teal-500 focus:outline-none"
              />
            </div>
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
      )}
    </div>
  );
}
