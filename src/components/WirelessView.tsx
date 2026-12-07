import React, { useEffect, useRef, useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';
import { SIMULATED_NEARBY_NETWORKS } from '../data/defaultRouterState';
import { Translations } from '../i18n/translations';
import { LanguageCode, RouterConfig } from '../types/router';
import { QrCodeBox } from './QrCodeBox';

interface WirelessViewProps {
  wireless: RouterConfig['wireless'];
  lang: LanguageCode;
  t: Translations;
  hasUnsavedChanges: boolean;
  onChange: (wireless: RouterConfig['wireless']) => void;
  onSave: () => void;
  onDiscard: () => void;
}

function buildSpectrumCurve(
  centerChannel: number,
  widthChannels: number,
  amplitude: number,
  svgWidth: number,
  svgHeight: number
): string {
  const minCh = -1;
  const maxCh = 15;
  const span = maxCh - minCh;
  const baseY = svgHeight - 20;
  const pts: string[] = [];

  for (let i = 0; i <= 120; i++) {
    const ch = minCh + (i / 120) * span;
    const dist = Math.abs(ch - centerChannel);
    const halfW = widthChannels / 2;
    let yOffset = 0;
    if (dist <= halfW) {
      const normalized = dist / halfW;
      yOffset = amplitude * (0.5 + 0.5 * Math.cos(Math.PI * normalized));
    }
    const x = (i / 120) * svgWidth;
    const y = baseY - yOffset;
    pts.push(`${i === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${y.toFixed(1)}`);
  }

  return `${pts.join(' ')} L ${svgWidth} ${baseY} L 0 ${baseY} Z`;
}

export function WirelessView({
  wireless,
  lang,
  t,
  hasUnsavedChanges,
  onChange,
  onSave,
  onDiscard,
}: WirelessViewProps) {
  const [showKey, setShowKey] = useState(false);
  const [capUnit, setCapUnit] = useState<'kbps' | 'mbps'>('kbps');
  const [capDraft, setCapDraft] = useState<string>(() => String(wireless.guestBandwidthKbps));
  const capFocusedRef = useRef(false);
  const isBn = lang === 'bn';

  const update = (patch: Partial<RouterConfig['wireless']>) => {
    onChange({ ...wireless, ...patch });
  };

  const formatCapValue = (kbps: number, unit: 'kbps' | 'mbps') => {
    if (kbps <= 0) return '0';
    return unit === 'mbps' ? String(Number((kbps / 128).toFixed(2))) : String(kbps);
  };

  useEffect(() => {
    if (!capFocusedRef.current) {
      setCapDraft(formatCapValue(wireless.guestBandwidthKbps, capUnit));
    }
  }, [wireless.guestBandwidthKbps, capUnit]);

  const handleCapUnitSwitch = (nextUnit: 'kbps' | 'mbps') => {
    setCapUnit(nextUnit);
    setCapDraft(formatCapValue(wireless.guestBandwidthKbps, nextUnit));
  };

  const handleCapDraftChange = (raw: string) => {
    setCapDraft(raw);
    if (raw.trim() === '') return;
    const num = Number(raw);
    if (!Number.isFinite(num) || num < 0) return;
    const nextKbps =
      capUnit === 'mbps'
        ? Math.min(102400, Math.round(num * 128))
        : Math.min(102400, Math.round(num));
    update({ guestBandwidthKbps: nextKbps });
  };

  const handleCapPreset = (kbps: number) => {
    update({ guestBandwidthKbps: kbps });
    setCapDraft(formatCapValue(kbps, capUnit));
  };

  const activeChannelNum = wireless.channel === 'auto' ? 6 : Number(wireless.channel);
  const channelSpan =
    wireless.bandwidth === '40' ? 7.4 : wireless.bandwidth === '20/40' ? 6.8 : 4.2;
  const powerAmp = Math.max(22, Math.round(wireless.transmitPowerPercent * 0.72));
  const svgWidth = 640;
  const svgHeight = 108;
  const routerCurve = wireless.enabled
    ? buildSpectrumCurve(activeChannelNum, channelSpan, powerAmp, svgWidth, svgHeight)
    : '';

  return (
    <div className="space-y-3.5">
      {/* Card 1: Primary Home Wi-Fi - Compact Grid */}
      <section className="rounded-2xl border border-slate-200/90 dark:border-teal-500/15 bg-white dark:bg-[#0B1317] p-4 sm:p-5 space-y-3.5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <span className="h-4 w-0.5 rounded-full bg-teal-500" />
              <h2 className="font-display text-sm font-semibold text-slate-900 dark:text-slate-100">
                {isBn ? 'প্রাথমিক হোম Wi-Fi' : 'Primary Home Wi-Fi'}
              </h2>
            </div>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              {isBn
                ? 'মূল পারিবারিক নেটওয়ার্ক, ২.৪ GHz ব্রডকাস্ট (/goform/setWifi)'
                : 'Main family network, standard 2.4 GHz broadcast.'}
            </p>
          </div>

          <button
            type="button"
            role="switch"
            aria-checked={wireless.enabled}
            onClick={() => update({ enabled: !wireless.enabled })}
            className={`relative inline-flex h-6 w-11 shrink-0 rounded-full transition-colors ${
              wireless.enabled ? 'bg-teal-500' : 'bg-slate-300 dark:bg-slate-700'
            }`}
          >
            <span
              className={`inline-block h-5 w-5 transform rounded-full bg-white shadow transition-transform mt-0.5 ${
                wireless.enabled ? 'translate-x-5.5' : 'translate-x-0.5'
              }`}
            />
          </button>
        </div>

        <div className={`space-y-3.5 ${!wireless.enabled ? 'opacity-50 pointer-events-none' : ''}`}>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
            <div>
              <label htmlFor="wifi-ssid" className="block text-xs text-slate-500 dark:text-slate-400 mb-1">
                {isBn ? 'Wi-Fi নাম (SSID)' : 'Wi-Fi name (SSID)'}
              </label>
              <input
                id="wifi-ssid"
                type="text"
                maxLength={32}
                value={wireless.ssid}
                onChange={(e) => update({ ssid: e.target.value })}
                className="w-full rounded-xl border border-slate-200 dark:border-white/[0.08] bg-slate-50/70 dark:bg-[#070C0F] px-3 py-2 text-xs text-slate-900 dark:text-slate-100 focus:border-teal-500 focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="wifi-pass" className="block text-xs text-slate-500 dark:text-slate-400 mb-1">
                {isBn ? 'পাসওয়ার্ড' : 'Password'}
              </label>
              <div className="relative">
                <input
                  id="wifi-pass"
                  type={showKey ? 'text' : 'password'}
                  disabled={wireless.securityMode === 'none'}
                  value={wireless.securityMode === 'none' ? '' : wireless.password}
                  onChange={(e) => update({ password: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 dark:border-white/[0.08] bg-slate-50/70 dark:bg-[#070C0F] pl-3 pr-9 py-2 text-xs font-mono text-slate-900 dark:text-slate-100 disabled:opacity-50 focus:border-teal-500 focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowKey((v) => !v)}
                  aria-label={showKey ? 'Hide password' : 'Show password'}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
                >
                  {showKey ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                </button>
              </div>
            </div>

            <div>
              <label htmlFor="wifi-sec" className="block text-xs text-slate-500 dark:text-slate-400 mb-1">
                {isBn ? 'সিকিউরিটি' : 'Security'}
              </label>
              <select
                id="wifi-sec"
                value={wireless.securityMode}
                onChange={(e) =>
                  update({ securityMode: e.target.value as RouterConfig['wireless']['securityMode'] })
                }
                className="w-full rounded-xl border border-slate-200 dark:border-white/[0.08] bg-slate-50/70 dark:bg-[#070C0F] px-3 py-2 text-xs text-slate-900 dark:text-slate-100 focus:border-teal-500 focus:outline-none"
              >
                <option value="none">None</option>
                <option value="wpa-psk">WPA-PSK</option>
                <option value="wpa2-aes">WPA2-PSK</option>
                <option value="wpa-mixed">WPA/WPA2-PSK Mixed</option>
              </select>
            </div>
          </div>

          <QrCodeBox
            ssid={wireless.ssid}
            password={wireless.securityMode === 'none' ? '' : wireless.password}
            security={wireless.securityMode === 'none' ? 'nopass' : 'WPA'}
            title={isBn ? 'হোম Wi-Fi QR কোড' : 'Home Wi-Fi QR Code'}
            subtitle={
              isBn
                ? 'ফোন দিয়ে স্ক্যান করলেই সরাসরি যুক্ত হবে'
                : 'Scan with your phone camera to join instantly'
            }
            copyLabel={isBn ? 'পাসওয়ার্ড কপি' : 'Copy Key'}
          />
        </div>
      </section>

      {/* Card 2: Radio (2.4 GHz) + Card 3: Guest Wi-Fi side-by-side on wide screens or stacked tightly */}
      <section className="rounded-2xl border border-slate-200/90 dark:border-teal-500/15 bg-white dark:bg-[#0B1317] p-4 sm:p-5 space-y-3.5">
        <div className="flex items-center gap-2">
          <span className="h-4 w-0.5 rounded-full bg-teal-500" />
          <h2 className="font-display text-sm font-semibold text-slate-900 dark:text-slate-100">
            Radio (2.4 GHz)
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-center">
          <div>
            <label htmlFor="wifi-channel" className="block text-xs text-slate-500 dark:text-slate-400 mb-1">
              {isBn ? 'চ্যানেল' : 'Channel'}
            </label>
            <select
              id="wifi-channel"
              value={wireless.channel}
              onChange={(e) => update({ channel: e.target.value })}
              className="w-full rounded-xl border border-slate-200 dark:border-white/[0.08] bg-slate-50/70 dark:bg-[#070C0F] px-3 py-2 text-xs text-slate-900 dark:text-slate-100"
            >
              <option value="auto">Auto</option>
              {Array.from({ length: 13 }, (_, i) => String(i + 1)).map((ch) => (
                <option key={ch} value={ch}>
                  Channel {ch} ({2407 + Number(ch) * 5} MHz)
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="wifi-bw" className="block text-xs text-slate-500 dark:text-slate-400 mb-1">
              {isBn ? 'চ্যানেল প্রস্থ' : 'Channel width'}
            </label>
            <select
              id="wifi-bw"
              value={wireless.bandwidth}
              onChange={(e) => update({ bandwidth: e.target.value as '20' | '40' | '20/40' })}
              className="w-full rounded-xl border border-slate-200 dark:border-white/[0.08] bg-slate-50/70 dark:bg-[#070C0F] px-3 py-2 text-xs text-slate-900 dark:text-slate-100"
            >
              <option value="20">20MHz</option>
              <option value="40">40MHz</option>
              <option value="20/40">20/40 MHz Auto</option>
            </select>
          </div>

          <div>
            <label htmlFor="tx-power" className="block text-xs text-slate-500 dark:text-slate-400 mb-1.5">
              {isBn ? 'ট্রান্সমিট পাওয়ার' : 'Transmit power'}
            </label>
            <div className="flex items-center gap-3">
              <input
                id="tx-power"
                type="range"
                min={20}
                max={100}
                step={5}
                value={wireless.transmitPowerPercent}
                onChange={(e) => {
                  const val = Number(e.target.value);
                  update({
                    transmitPowerPercent: val,
                    signalStrength: val >= 80 ? 'high' : val >= 50 ? 'medium' : 'low',
                  });
                }}
                className="flex-1 accent-teal-600 dark:accent-teal-400 cursor-pointer"
              />
              <span className="font-mono text-xs tabular-nums text-slate-700 dark:text-slate-200 w-10 text-right">
                {wireless.transmitPowerPercent}%
              </span>
            </div>
          </div>
        </div>

        {/* Compact 2.4 GHz Channel Spectrum Analyzer */}
        <div className="rounded-xl bg-slate-50/70 dark:bg-[#070C0F] px-3 py-2.5 border border-slate-200/70 dark:border-white/[0.05]">
          <svg
            viewBox={`0 0 ${svgWidth} ${svgHeight}`}
            className="w-full h-24 overflow-visible"
            role="img"
            aria-label="2.4 GHz Wi-Fi channel spectrum"
          >
            <line
              x1={0}
              y1={svgHeight - 20}
              x2={svgWidth}
              y2={svgHeight - 20}
              stroke="rgba(148, 163, 184, 0.25)"
            />
            {SIMULATED_NEARBY_NETWORKS.map((net) => (
              <path
                key={net.bssid}
                d={buildSpectrumCurve(net.channel, 4.0, Math.round(net.signalPercent * 0.65), svgWidth, svgHeight)}
                fill="rgba(148, 163, 184, 0.1)"
                stroke="rgba(148, 163, 184, 0.35)"
                strokeWidth="1"
                strokeDasharray="3 3"
              />
            ))}
            {routerCurve && (
              <path d={routerCurve} fill="rgba(20, 184, 166, 0.2)" stroke="#14B8A6" strokeWidth="2" />
            )}
            {Array.from({ length: 13 }, (_, idx) => {
              const ch = idx + 1;
              const x = ((ch - -1) / 16) * svgWidth;
              return (
                <text
                  key={ch}
                  x={x}
                  y={svgHeight - 4}
                  textAnchor="middle"
                  className={`font-mono text-[10px] ${
                    ch === activeChannelNum ? 'fill-teal-600 dark:fill-teal-300 font-semibold' : 'fill-slate-400'
                  }`}
                >
                  {ch}
                </text>
              );
            })}
          </svg>
        </div>

        {hasUnsavedChanges && (
          <div className="flex items-center justify-end gap-3">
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

      {/* Card 3: Guest / VIP Wi-Fi Profile & QR Code */}
      <section className="rounded-2xl border border-slate-200/90 dark:border-teal-500/15 bg-white dark:bg-[#0B1317] p-4 sm:p-5 space-y-3.5">
        <div className="flex items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="h-4 w-0.5 rounded-full bg-teal-500" />
              <h2 className="font-display text-sm font-semibold text-slate-900 dark:text-slate-100">
                {isBn ? 'গেস্ট Wi-Fi ও QR কোড' : 'Guest Wi-Fi & QR Access'}
              </h2>
            </div>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              {isBn
                ? 'অতিথিদের জন্য আলাদা SSID, ব্যান্ডউইথ সীমা ও স্ক্যানেবল QR'
                : 'Isolated visitor network with instant scan-to-connect QR code.'}
            </p>
          </div>

          <button
            type="button"
            role="switch"
            aria-checked={wireless.guestEnabled}
            onClick={() => update({ guestEnabled: !wireless.guestEnabled })}
            className={`relative inline-flex h-6 w-11 shrink-0 rounded-full transition-colors ${
              wireless.guestEnabled ? 'bg-teal-500' : 'bg-slate-300 dark:bg-slate-700'
            }`}
          >
            <span
              className={`inline-block h-5 w-5 transform rounded-full bg-white shadow transition-transform mt-0.5 ${
                wireless.guestEnabled ? 'translate-x-5.5' : 'translate-x-0.5'
              }`}
            />
          </button>
        </div>

        {wireless.guestEnabled && (
          <div className="space-y-3.5">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
              <div>
                <label className="block text-xs text-slate-500 dark:text-slate-400 mb-1">
                  Network name (SSID)
                </label>
                <input
                  type="text"
                  value={wireless.guestSsid}
                  onChange={(e) => update({ guestSsid: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 dark:border-white/[0.08] bg-slate-50/70 dark:bg-[#070C0F] px-3 py-2 text-xs text-slate-900 dark:text-slate-100"
                />
              </div>
              <div>
                <label className="block text-xs text-slate-500 dark:text-slate-400 mb-1">
                  Password (blank = Open)
                </label>
                <input
                  type="text"
                  value={wireless.guestPassword}
                  onChange={(e) => update({ guestPassword: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 dark:border-white/[0.08] bg-slate-50/70 dark:bg-[#070C0F] px-3 py-2 text-xs font-mono text-slate-900 dark:text-slate-100"
                />
              </div>
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label htmlFor="guest-speed-cap" className="text-xs text-slate-500 dark:text-slate-400">
                    {isBn ? 'স্পিড ক্যাপ (কাস্টম)' : 'Speed Cap (Custom)'}
                  </label>
                  <div className="inline-flex rounded-lg border border-slate-200 dark:border-white/[0.08] overflow-hidden text-[10px] font-mono">
                    <button
                      type="button"
                      onClick={() => handleCapUnitSwitch('kbps')}
                      className={`px-1.5 py-0.5 transition-colors ${
                        capUnit === 'kbps'
                          ? 'bg-teal-600 text-white dark:bg-teal-500 dark:text-slate-950 font-semibold'
                          : 'bg-slate-100 dark:bg-[#070C0F] text-slate-500 dark:text-slate-400'
                      }`}
                    >
                      KB/s
                    </button>
                    <button
                      type="button"
                      onClick={() => handleCapUnitSwitch('mbps')}
                      className={`px-1.5 py-0.5 transition-colors ${
                        capUnit === 'mbps'
                          ? 'bg-teal-600 text-white dark:bg-teal-500 dark:text-slate-950 font-semibold'
                          : 'bg-slate-100 dark:bg-[#070C0F] text-slate-500 dark:text-slate-400'
                      }`}
                    >
                      Mbps
                    </button>
                  </div>
                </div>
                <div className="relative">
                  <input
                    id="guest-speed-cap"
                    type="number"
                    min={0}
                    max={capUnit === 'mbps' ? 800 : 102400}
                    step={capUnit === 'mbps' ? '0.5' : '1'}
                    value={capDraft}
                    onFocus={() => {
                      capFocusedRef.current = true;
                    }}
                    onChange={(e) => handleCapDraftChange(e.target.value)}
                    onBlur={() => {
                      capFocusedRef.current = false;
                      setCapDraft(formatCapValue(wireless.guestBandwidthKbps, capUnit));
                    }}
                    placeholder={capUnit === 'mbps' ? 'e.g. 5 (0 = Unlimited)' : 'e.g. 1500 (0 = Unlimited)'}
                    className="w-full rounded-xl border border-slate-200 dark:border-white/[0.08] bg-slate-50/70 dark:bg-[#070C0F] pl-3 pr-14 py-2 text-xs font-mono text-slate-900 dark:text-slate-100 focus:border-teal-500 focus:outline-none"
                  />
                  <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-[11px] font-mono text-slate-400">
                    {capUnit === 'mbps' ? 'Mbps' : 'KB/s'}
                  </span>
                </div>
                <div className="mt-1.5 flex flex-wrap items-center justify-between gap-1.5">
                  <span className="text-[11px] font-mono text-slate-500 dark:text-slate-400">
                    {wireless.guestBandwidthKbps <= 0
                      ? isBn
                        ? 'সীমাহীন (Unlimited)'
                        : 'Unlimited (0)'
                      : capUnit === 'kbps'
                        ? `≈ ${(wireless.guestBandwidthKbps / 128).toFixed(1)} Mbps`
                        : `= ${wireless.guestBandwidthKbps} KB/s`}
                  </span>
                  <div className="flex flex-wrap gap-1">
                    {[
                      { kbps: 512, label: '4M' },
                      { kbps: 1024, label: '8M' },
                      { kbps: 2048, label: '16M' },
                      { kbps: 0, label: isBn ? 'সীমাহীন' : '∞' },
                    ].map((preset) => (
                      <button
                        key={preset.kbps}
                        type="button"
                        onClick={() => handleCapPreset(preset.kbps)}
                        className={`rounded-md border px-1.5 py-0.5 text-[10px] font-mono transition-colors ${
                          wireless.guestBandwidthKbps === preset.kbps
                            ? 'border-teal-500/60 bg-teal-500/15 text-teal-700 dark:text-teal-300 font-semibold'
                            : 'border-slate-200 dark:border-white/[0.08] text-slate-500 dark:text-slate-400 hover:border-teal-500/40'
                        }`}
                      >
                        {preset.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            <QrCodeBox
              ssid={wireless.guestSsid}
              password={wireless.guestPassword}
              security={wireless.guestPassword ? 'WPA' : 'nopass'}
              title={isBn ? 'গেস্ট Wi-Fi স্ক্যান করুন' : 'Guest Wi-Fi QR Code'}
              subtitle={
                isBn
                  ? 'স্ক্যান করলেই অতিথি গেস্ট Wi-Fi-তে যুক্ত হবেন'
                  : 'Guests can scan to connect without knowing your main Wi-Fi key'
              }
              copyLabel={isBn ? 'পাসওয়ার্ড কপি' : 'Copy Key'}
            />

            {hasUnsavedChanges && (
              <div className="flex items-center justify-end gap-3 pt-1">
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
          </div>
        )}
      </section>
    </div>
  );
}
