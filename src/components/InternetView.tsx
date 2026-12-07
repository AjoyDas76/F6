import React, { useState } from 'react';
import { Eye, EyeOff, RefreshCw } from 'lucide-react';
import { Translations } from '../i18n/translations';
import { LanguageCode, RouterConfig, WanMode } from '../types/router';

interface InternetViewProps {
  wan: RouterConfig['wan'];
  lang: LanguageCode;
  t: Translations;
  hasUnsavedChanges: boolean;
  onChange: (wan: RouterConfig['wan']) => void;
  onSave: () => void;
  onDiscard: () => void;
  onNotify: (msg: string) => void;
}

export function InternetView({
  wan,
  lang,
  t,
  hasUnsavedChanges,
  onChange,
  onSave,
  onDiscard,
  onNotify,
}: InternetViewProps) {
  const [showPass, setShowPass] = useState(false);
  const [testing, setTesting] = useState(false);
  const isBn = lang === 'bn';

  const update = (patch: Partial<RouterConfig['wan']>) => {
    onChange({ ...wan, ...patch });
  };

  const handleTestConnection = () => {
    setTesting(true);
    update({ status: 'Connecting' });
    window.setTimeout(() => {
      setTesting(false);
      update({ status: 'Connected' });
      onNotify(
        isBn
          ? 'WAN সংযোগ যাচাই সম্পন্ন (/goform/SetNetControl)'
          : 'WAN connection verified via /goform/SetNetControl'
      );
    }, 800);
  };

  return (
    <div className="space-y-3.5">
      {/* Main WAN Connection Card matching screenshot */}
      <section className="rounded-2xl border border-slate-200/90 dark:border-teal-500/15 bg-white dark:bg-[#0B1317] p-4 sm:p-5 shadow-sm shadow-teal-950/[0.03] dark:shadow-none space-y-3.5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <span className="h-4 w-0.5 rounded-full bg-teal-500" />
            <h2 className="font-display text-sm font-semibold text-slate-900 dark:text-slate-100">
              {isBn ? 'WAN সংযোগ' : 'WAN connection'}
            </h2>
          </div>

          <button
            type="button"
            onClick={handleTestConnection}
            disabled={testing}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-white/[0.1] bg-slate-50 dark:bg-[#070C0F] px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 hover:border-teal-500/40 disabled:opacity-60"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${testing ? 'animate-spin text-teal-500' : 'text-slate-400'}`} />
            <span>{testing ? (isBn ? 'যাচাই হচ্ছে...' : 'Dialing...') : isBn ? 'পুনরায় সংযুক্ত' : 'Reconnect'}</span>
          </button>
        </div>

        {/* Segmented Mode Pill Control */}
        <div>
          <div className="inline-flex rounded-xl border border-slate-200 dark:border-white/[0.08] bg-slate-100/70 dark:bg-[#070C0F] p-1">
            {(
              [
                { id: 'pppoe', label: 'PPPoE' },
                { id: 'dhcp', label: 'Dynamic IP' },
                { id: 'static', label: 'Static IP' },
              ] as { id: WanMode; label: string }[]
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => update({ mode: opt.id })}
                className={`px-4 py-1.5 rounded-lg text-xs font-medium transition-all whitespace-nowrap ${
                  wan.mode === opt.id
                    ? 'bg-white dark:bg-[#0B1317] text-teal-700 dark:text-teal-300 border border-teal-500/50 shadow-xs font-semibold'
                    : 'text-slate-600 dark:text-slate-400 border border-transparent hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <p className="mt-2.5 text-xs text-slate-500 dark:text-slate-400">
            {wan.mode === 'dhcp'
              ? isBn
                ? 'আপনার ইন্টারনেট সেবাদাতা স্বয়ংক্রিয়ভাবে IP অ্যাড্রেস প্রদান করবে।'
                : 'Your provider assigns the address automatically.'
              : wan.mode === 'pppoe'
                ? isBn
                  ? 'আপনার ISP প্রদত্ত PPPoE ইউজারনেম ও পাসওয়ার্ড দিয়ে ডায়াল করুন।'
                  : 'Authenticate with your ISP broadband username and password.'
                : isBn
                  ? 'ISP কর্তৃক নির্ধারিত স্ট্যাটিক IP, মাস্ক এবং গেটওয়ে লিখুন।'
                  : 'Manually specify static IPv4 addressing assigned by your ISP.'}
          </p>
        </div>

        {wan.mode === 'pppoe' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="pppoe-user" className="block text-xs text-slate-500 dark:text-slate-400 mb-1.5">
                {isBn ? 'PPPoE ইউজারনেম' : 'PPPoE Username'}
              </label>
              <input
                id="pppoe-user"
                type="text"
                value={wan.pppoeUser}
                onChange={(e) => update({ pppoeUser: e.target.value })}
                className="w-full rounded-xl border border-slate-200 dark:border-white/[0.08] bg-slate-50/70 dark:bg-[#070C0F] px-3.5 py-2.5 text-xs font-mono text-slate-900 dark:text-slate-100 focus:border-teal-500 focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="pppoe-pass" className="block text-xs text-slate-500 dark:text-slate-400 mb-1.5">
                {isBn ? 'PPPoE পাসওয়ার্ড' : 'PPPoE Password'}
              </label>
              <div className="relative">
                <input
                  id="pppoe-pass"
                  type={showPass ? 'text' : 'password'}
                  value={wan.pppoePass}
                  onChange={(e) => update({ pppoePass: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 dark:border-white/[0.08] bg-slate-50/70 dark:bg-[#070C0F] pl-3.5 pr-10 py-2.5 text-xs font-mono text-slate-900 dark:text-slate-100 focus:border-teal-500 focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowPass((v) => !v)}
                  aria-label={showPass ? 'Hide password' : 'Show password'}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
                >
                  {showPass ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>
          </div>
        )}

        {wan.mode === 'static' && (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label htmlFor="static-ip" className="block text-xs text-slate-500 dark:text-slate-400 mb-1.5">
                IP Address
              </label>
              <input
                id="static-ip"
                type="text"
                value={wan.staticIp}
                onChange={(e) => update({ staticIp: e.target.value, wanIp: e.target.value })}
                className="w-full rounded-xl border border-slate-200 dark:border-white/[0.08] bg-slate-50/70 dark:bg-[#070C0F] px-3.5 py-2.5 text-xs font-mono text-slate-900 dark:text-slate-100 focus:border-teal-500 focus:outline-none"
              />
            </div>
            <div>
              <label htmlFor="static-mask" className="block text-xs text-slate-500 dark:text-slate-400 mb-1.5">
                Subnet Mask
              </label>
              <input
                id="static-mask"
                type="text"
                value={wan.staticMask}
                onChange={(e) => update({ staticMask: e.target.value })}
                className="w-full rounded-xl border border-slate-200 dark:border-white/[0.08] bg-slate-50/70 dark:bg-[#070C0F] px-3.5 py-2.5 text-xs font-mono text-slate-900 dark:text-slate-100 focus:border-teal-500 focus:outline-none"
              />
            </div>
            <div>
              <label htmlFor="static-gw" className="block text-xs text-slate-500 dark:text-slate-400 mb-1.5">
                Default Gateway
              </label>
              <input
                id="static-gw"
                type="text"
                value={wan.staticGateway}
                onChange={(e) => update({ staticGateway: e.target.value, wanGateway: e.target.value })}
                className="w-full rounded-xl border border-slate-200 dark:border-white/[0.08] bg-slate-50/70 dark:bg-[#070C0F] px-3.5 py-2.5 text-xs font-mono text-slate-900 dark:text-slate-100 focus:border-teal-500 focus:outline-none"
              />
            </div>
          </div>
        )}

        {/* Primary / Secondary DNS */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="dns-primary" className="block text-xs text-slate-500 dark:text-slate-400 mb-1.5">
              Primary DNS
            </label>
            <input
              id="dns-primary"
              type="text"
              value={wan.dnsMode === 'auto' ? wan.wanGateway : wan.primaryDns}
              onChange={(e) => update({ dnsMode: 'manual', primaryDns: e.target.value })}
              className="w-full rounded-xl border border-slate-200 dark:border-white/[0.08] bg-slate-50/70 dark:bg-[#070C0F] px-3.5 py-2.5 text-xs font-mono text-slate-900 dark:text-slate-100 focus:border-teal-500 focus:outline-none"
            />
          </div>
          <div>
            <label htmlFor="dns-secondary" className="block text-xs text-slate-500 dark:text-slate-400 mb-1.5">
              Secondary DNS
            </label>
            <input
              id="dns-secondary"
              type="text"
              placeholder="Automatic"
              value={wan.dnsMode === 'auto' ? '' : wan.secondaryDns}
              onChange={(e) => update({ dnsMode: 'manual', secondaryDns: e.target.value })}
              className="w-full rounded-xl border border-slate-200 dark:border-white/[0.08] bg-slate-50/70 dark:bg-[#070C0F] px-3.5 py-2.5 text-xs font-mono text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:border-teal-500 focus:outline-none"
            />
          </div>
        </div>

        {hasUnsavedChanges && (
          <div className="flex items-center justify-end gap-3 pt-2">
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

      {/* MTU & MAC Clone Card */}
      <section className="rounded-2xl border border-slate-200/90 dark:border-teal-500/15 bg-white dark:bg-[#0B1317] p-4 sm:p-5 space-y-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="h-4 w-0.5 rounded-full bg-teal-500" />
            <h2 className="font-display text-sm font-semibold text-slate-900 dark:text-slate-100">
              {isBn ? 'MTU ও MAC অ্যাড্রেস ক্লোন' : 'MTU & MAC Address Clone'}
            </h2>
          </div>
          <span className="font-mono text-xs text-slate-400">/goform/setMacClone</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-end">
          <div>
            <label htmlFor="wan-mtu" className="block text-xs text-slate-500 dark:text-slate-400 mb-1.5">
              MTU Size (Bytes)
            </label>
            <input
              id="wan-mtu"
              type="number"
              min={576}
              max={1500}
              value={wan.mtu}
              onChange={(e) => update({ mtu: Number(e.target.value) || 1480 })}
              className="w-full rounded-xl border border-slate-200 dark:border-white/[0.08] bg-slate-50/70 dark:bg-[#070C0F] px-3.5 py-2.5 text-xs font-mono tabular-nums text-slate-900 dark:text-slate-100"
            />
          </div>

          <div>
            <label htmlFor="mac-clone-mode" className="block text-xs text-slate-500 dark:text-slate-400 mb-1.5">
              {isBn ? 'MAC ক্লোন মোড' : 'MAC Address Mode'}
            </label>
            <select
              id="mac-clone-mode"
              value={wan.macCloneMode}
              onChange={(e) => {
                const mode = e.target.value as RouterConfig['wan']['macCloneMode'];
                update({
                  macCloneMode: mode,
                  wanMac:
                    mode === 'default'
                      ? 'C8:3A:35:4E:9B:10'
                      : mode === 'pc'
                        ? 'A4:83:E7:19:4C:02'
                        : wan.wanMac,
                });
              }}
              className="w-full rounded-xl border border-slate-200 dark:border-white/[0.08] bg-slate-50/70 dark:bg-[#070C0F] px-3.5 py-2.5 text-xs text-slate-900 dark:text-slate-100"
            >
              <option value="default">{isBn ? 'ফ্যাক্টরি MAC রিস্টোর' : 'Restore Factory MAC'}</option>
              <option value="pc">{isBn ? 'বর্তমান PC MAC ক্লোন' : 'Clone Current Admin MAC'}</option>
              <option value="custom">{isBn ? 'ম্যানুয়াল MAC' : 'Manual MAC Address'}</option>
            </select>
          </div>

          <div>
            <label htmlFor="wan-mac" className="block text-xs text-slate-500 dark:text-slate-400 mb-1.5">
              WAN MAC Address
            </label>
            <input
              id="wan-mac"
              type="text"
              value={wan.wanMac}
              disabled={wan.macCloneMode !== 'custom'}
              onChange={(e) => update({ wanMac: e.target.value.toUpperCase() })}
              className="w-full rounded-xl border border-slate-200 dark:border-white/[0.08] bg-slate-50/70 dark:bg-[#070C0F] px-3.5 py-2.5 text-xs font-mono tabular-nums text-slate-900 dark:text-slate-100 disabled:opacity-70"
            />
          </div>
        </div>
      </section>
    </div>
  );
}
