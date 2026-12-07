import React, { useState } from 'react';
import { CheckCircle2, Plus, ShieldBan, ShieldCheck, Trash2, Users } from 'lucide-react';
import { Translations } from '../i18n/translations';
import {
  ConnectedDevice,
  DhcpReservation,
  LanguageCode,
  MacFilterEntry,
  MacFilterMode,
  PortForwardRule,
  RouterConfig,
} from '../types/router';
import { DeviceAliasMap, resolveDeviceDisplay } from '../utils/deviceAliases';

interface AdvancedViewProps {
  advanced: RouterConfig['advanced'];
  devices: ConnectedDevice[];
  deviceAliases: DeviceAliasMap;
  lang: LanguageCode;
  t: Translations;
  hasUnsavedChanges: boolean;
  onChange: (advanced: RouterConfig['advanced']) => void;
  onSave: () => void;
  onDiscard: () => void;
}

export function AdvancedView({
  advanced,
  devices,
  deviceAliases,
  lang,
  t,
  hasUnsavedChanges,
  onChange,
  onSave,
  onDiscard,
}: AdvancedViewProps) {
  const isBn = lang === 'bn';

  const [macForm, setMacForm] = useState({ mac: '', remark: '' });
  const [macError, setMacError] = useState<string | null>(null);

  const [pfForm, setPfForm] = useState({
    name: '',
    internalIp: '192.168.0.',
    internalPort: '',
    externalPort: '',
    protocol: 'TCP/UDP' as PortForwardRule['protocol'],
  });

  const [resForm, setResForm] = useState({
    label: '',
    mac: '',
    ip: '192.168.0.',
  });

  const update = (patch: Partial<RouterConfig['advanced']>) => {
    onChange({ ...advanced, ...patch });
  };

  const updateIpv6 = (patch: Partial<RouterConfig['advanced']['ipv6']>) => {
    update({ ipv6: { ...advanced.ipv6, ...patch } });
  };

  const addPortForward = (e: React.FormEvent) => {
    e.preventDefault();
    if (!pfForm.name.trim() || !pfForm.internalPort || !pfForm.externalPort) return;
    const rule: PortForwardRule = {
      id: `pf-${Date.now()}`,
      name: pfForm.name.trim(),
      internalIp: pfForm.internalIp.trim(),
      internalPort: pfForm.internalPort.trim(),
      externalPort: pfForm.externalPort.trim(),
      protocol: pfForm.protocol,
      enabled: true,
    };
    update({ portForwards: [...advanced.portForwards, rule] });
    setPfForm({
      name: '',
      internalIp: '192.168.0.',
      internalPort: '',
      externalPort: '',
      protocol: 'TCP/UDP',
    });
  };

  const macFilter = advanced.macFilter ?? { mode: 'blacklist' as MacFilterMode, entries: [] };
  const activeMacEntries = macFilter.entries.filter((e) => e.mode === macFilter.mode);

  const updateMacFilter = (patch: Partial<RouterConfig['advanced']['macFilter']>) => {
    update({ macFilter: { ...macFilter, ...patch } });
  };

  const addMacRule = (rawMac: string, remark: string) => {
    const clean = rawMac.trim().replace(/-/g, ':').toUpperCase();
    if (!/^([0-9A-F]{2}:){5}[0-9A-F]{2}$/.test(clean) || clean === '00:00:00:00:00:00') {
      setMacError(
        isBn
          ? 'সঠিক MAC অ্যাড্রেস লিখুন (যেমন AA:BB:CC:11:22:33)'
          : 'Enter a valid MAC address (e.g. AA:BB:CC:11:22:33)'
      );
      return false;
    }
    const exists = macFilter.entries.some(
      (item) => item.mode === macFilter.mode && item.mac.toUpperCase() === clean
    );
    if (exists) {
      setMacError(
        isBn ? 'এই MAC অ্যাড্রেসটি ইতোমধ্যে তালিকায় আছে।' : 'This MAC address is already listed.'
      );
      return false;
    }
    const nextEntry: MacFilterEntry = {
      id: `mf-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      mac: clean,
      remark: remark.trim() || (macFilter.mode === 'whitelist' ? 'Trusted Device' : 'Blocked Device'),
      mode: macFilter.mode,
    };
    updateMacFilter({ entries: [...macFilter.entries, nextEntry] });
    setMacError(null);
    return true;
  };

  const handleAddMacSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (addMacRule(macForm.mac, macForm.remark)) {
      setMacForm({ mac: '', remark: '' });
    }
  };

  const handleWhitelistAllOnline = () => {
    const existingSet = new Set(
      macFilter.entries
        .filter((e) => e.mode === 'whitelist')
        .map((e) => e.mac.toUpperCase())
    );
    const additions: MacFilterEntry[] = [];
    for (const dev of devices) {
      if (dev.blocked) continue;
      const upper = dev.mac.toUpperCase();
      if (!existingSet.has(upper)) {
        existingSet.add(upper);
        const { displayName } = resolveDeviceDisplay(dev, deviceAliases);
        additions.push({
          id: `mf-${Date.now()}-${dev.id}`,
          mac: upper,
          remark: displayName,
          mode: 'whitelist',
        });
      }
    }
    if (additions.length > 0) {
      updateMacFilter({
        mode: 'whitelist',
        entries: [...macFilter.entries, ...additions],
      });
    }
    setMacError(null);
  };

  const addReservation = (e: React.FormEvent) => {
    e.preventDefault();
    if (!resForm.label.trim() || !resForm.mac.trim() || !resForm.ip.trim()) return;
    const res: DhcpReservation = {
      id: `res-${Date.now()}`,
      label: resForm.label.trim(),
      mac: resForm.mac.trim().toUpperCase(),
      ip: resForm.ip.trim(),
    };
    update({ dhcpReservations: [...advanced.dhcpReservations, res] });
    setResForm({ label: '', mac: '', ip: '192.168.0.' });
  };

  return (
    <div className="space-y-3.5">
      {/* MAC Address Filter: Blacklist / Whitelist (/goform/getNAT) */}
      <section className="rounded-2xl border border-slate-200/90 dark:border-teal-500/15 bg-white dark:bg-[#0B1317] p-4 sm:p-5 shadow-sm shadow-teal-950/[0.03] dark:shadow-none space-y-3.5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="h-4 w-0.5 rounded-full bg-teal-500" />
              <h2 className="font-display text-sm font-semibold text-slate-900 dark:text-slate-100">
                {isBn
                  ? 'MAC অ্যাড্রেস ফিল্টার (Blacklist / Whitelist)'
                  : 'MAC address filter (Blacklist / Whitelist)'}
              </h2>
            </div>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Endpoint <span className="font-mono text-slate-700 dark:text-slate-300">/goform/getNAT</span> ·{' '}
              {macFilter.mode === 'blacklist'
                ? isBn
                  ? 'তালিকার বাইরের সব ডিভাইস কানেক্ট হতে পারবে, শুধু তালিকাভুক্ত MAC ব্লক থাকবে।'
                  : 'Disallow only listed MAC addresses; all other devices may access the internet.'
                : isBn
                  ? 'শুধুমাত্র হোয়াইটলিস্টে থাকা MAC ডিভাইস ইন্টারনেট/রাউটারে ঢুকতে পারবে।'
                  : 'Allow only listed MAC addresses; unknown devices are blocked automatically.'}
            </p>
          </div>

          <div className="inline-flex rounded-xl border border-slate-200 dark:border-white/[0.08] bg-slate-100 dark:bg-[#070C0F] p-0.5">
            <button
              type="button"
              onClick={() => {
                setMacError(null);
                updateMacFilter({ mode: 'blacklist' });
              }}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                macFilter.mode === 'blacklist'
                  ? 'bg-rose-600 text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              <ShieldBan className="h-3.5 w-3.5" />
              <span>{isBn ? 'ব্ল্যাকলিস্ট (Blacklist)' : 'Blacklist'}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setMacError(null);
                updateMacFilter({ mode: 'whitelist' });
              }}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                macFilter.mode === 'whitelist'
                  ? 'bg-teal-600 dark:bg-teal-500 text-white dark:text-slate-950 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              <ShieldCheck className="h-3.5 w-3.5" />
              <span>{isBn ? 'হোয়াইটলিস্ট (Whitelist)' : 'Whitelist'}</span>
            </button>
          </div>
        </div>

        {/* Connected Devices Quick-Add Strip */}
        <div className="rounded-xl border border-slate-200/80 dark:border-white/[0.08] bg-slate-50/70 dark:bg-[#070C0F] px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400 mr-1">
              {isBn ? 'সংযুক্ত ডিভাইস থেকে যোগ:' : 'Quick add from online:'}
            </span>
            {devices.slice(0, 5).map((dev) => {
              const { displayName } = resolveDeviceDisplay(dev, deviceAliases);
              const alreadyListed = activeMacEntries.some(
                (e) => e.mac.toUpperCase() === dev.mac.toUpperCase()
              );
              return (
                <button
                  key={dev.id}
                  type="button"
                  disabled={alreadyListed}
                  onClick={() => addMacRule(dev.mac, displayName)}
                  className={`inline-flex items-center gap-1 rounded-lg border px-2 py-1 text-[11px] font-medium transition-colors ${
                    alreadyListed
                      ? 'border-teal-500/30 bg-teal-500/10 text-teal-700 dark:text-teal-300 opacity-75 cursor-default'
                      : 'border-slate-200 dark:border-white/[0.1] bg-white dark:bg-[#0B1317] text-slate-700 dark:text-slate-200 hover:border-teal-500/40'
                  }`}
                >
                  {alreadyListed ? (
                    <CheckCircle2 className="h-3 w-3 text-teal-500" />
                  ) : (
                    <Plus className="h-3 w-3 text-teal-500" />
                  )}
                  <span className="truncate max-w-[120px]">{displayName}</span>
                </button>
              );
            })}
          </div>

          {macFilter.mode === 'whitelist' && (
            <button
              type="button"
              onClick={handleWhitelistAllOnline}
              className="inline-flex items-center gap-1.5 rounded-lg border border-teal-500/40 bg-teal-50 dark:bg-teal-500/10 px-2.5 py-1 text-[11px] font-semibold text-teal-700 dark:text-teal-300 hover:bg-teal-100 dark:hover:bg-teal-500/20 whitespace-nowrap"
            >
              <Users className="h-3.5 w-3.5" />
              <span>
                {isBn ? 'সব অনলাইন ডিভাইস হোয়াইটলিস্ট করুন' : 'Whitelist all online devices'}
              </span>
            </button>
          )}
        </div>

        <form onSubmit={handleAddMacSubmit} className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
          <div className="sm:col-span-5">
            <label className="block text-xs text-slate-500 dark:text-slate-400 mb-1">
              {isBn ? 'MAC অ্যাড্রেস' : 'MAC Address'}
            </label>
            <input
              type="text"
              value={macForm.mac}
              onChange={(e) => {
                setMacForm({ ...macForm, mac: e.target.value });
                if (macError) setMacError(null);
              }}
              placeholder="AA:BB:CC:DD:EE:FF"
              className="w-full rounded-xl border border-slate-200 dark:border-white/[0.08] bg-slate-50/70 dark:bg-[#070C0F] px-3 py-2 text-xs font-mono uppercase text-slate-900 dark:text-slate-100 focus:border-teal-500 focus:outline-none"
            />
          </div>
          <div className="sm:col-span-5">
            <label className="block text-xs text-slate-500 dark:text-slate-400 mb-1">
              {isBn ? 'নোট / ডিভাইসের নাম (ঐচ্ছিক)' : 'Remark (Optional)'}
            </label>
            <input
              type="text"
              value={macForm.remark}
              onChange={(e) => setMacForm({ ...macForm, remark: e.target.value })}
              placeholder={isBn ? 'যেমন: আমার ফোন' : 'e.g. Living Room TV'}
              className="w-full rounded-xl border border-slate-200 dark:border-white/[0.08] bg-slate-50/70 dark:bg-[#070C0F] px-3 py-2 text-xs text-slate-900 dark:text-slate-100 focus:border-teal-500 focus:outline-none"
            />
          </div>
          <div className="sm:col-span-2">
            <button
              type="submit"
              className="w-full inline-flex items-center justify-center gap-1.5 rounded-xl bg-teal-600 hover:bg-teal-500 dark:bg-teal-500 dark:hover:bg-teal-400 px-3 py-2 text-xs font-semibold text-white dark:text-slate-950 whitespace-nowrap"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>{isBn ? 'যোগ' : 'Add'}</span>
            </button>
          </div>
        </form>

        {macError && (
          <p className="text-xs text-rose-600 dark:text-rose-400 font-medium">{macError}</p>
        )}

        {activeMacEntries.length === 0 ? (
          <p className="py-5 text-center text-xs text-slate-500 dark:text-slate-400 border-t border-slate-200/80 dark:border-white/[0.06]">
            {macFilter.mode === 'blacklist'
              ? isBn
                ? 'ব্ল্যাকলিস্টে কোনো MAC অ্যাড্রেস নেই।'
                : 'No MAC addresses in Blacklist.'
              : isBn
                ? 'হোয়াইটলিস্টে কোনো MAC অ্যাড্রেস নেই — সেভ করার আগে অন্তত আপনার নিজের ডিভাইস যোগ করুন।'
                : 'No MAC addresses in Whitelist — add your own device or click "Whitelist all online devices" before saving.'}
          </p>
        ) : (
          <div className="overflow-x-auto border-t border-slate-200/80 dark:border-white/[0.06]">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-200/80 dark:border-white/[0.06] text-slate-500 dark:text-slate-400">
                  <th className="py-2.5 pr-4 font-medium">
                    {macFilter.mode === 'blacklist'
                      ? isBn
                        ? 'ব্ল্যাকলিস্ট করা MAC'
                        : 'Blacklisted MAC Address'
                      : isBn
                        ? 'হোয়াইটলিস্ট করা MAC'
                        : 'Whitelisted MAC Address'}
                  </th>
                  <th className="py-2.5 px-4 font-medium">{isBn ? 'নোট' : 'Remark'}</th>
                  <th className="py-2.5 pl-4 font-medium text-right">{isBn ? 'অ্যাকশন' : 'Action'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200/80 dark:divide-white/[0.06]">
                {activeMacEntries.map((entry) => (
                  <tr key={entry.id}>
                    <td className="py-2.5 pr-4 font-mono tabular-nums text-slate-900 dark:text-slate-100">
                      {entry.mac}
                    </td>
                    <td className="py-2.5 px-4 text-slate-600 dark:text-slate-300">
                      {entry.remark}
                    </td>
                    <td className="py-2.5 pl-4 text-right">
                      <button
                        type="button"
                        aria-label={`Remove ${entry.mac}`}
                        onClick={() =>
                          updateMacFilter({
                            entries: macFilter.entries.filter((item) => item.id !== entry.id),
                          })
                        }
                        className="p-1 text-slate-400 hover:text-rose-500"
                      >
                        <Trash2 className="h-3.5 w-3.5 inline" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
      {/* IPv6 Settings (/goform/getIPV6) */}
      <section className="rounded-2xl border border-slate-200/90 dark:border-teal-500/15 bg-white dark:bg-[#0B1317] p-4 sm:p-5 shadow-sm shadow-teal-950/[0.03] dark:shadow-none space-y-3.5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="h-4 w-0.5 rounded-full bg-teal-500" />
              <h2 className="font-display text-sm font-semibold text-slate-900 dark:text-slate-100">
                {isBn ? 'IPv6 নেটওয়ার্ক সেটিংস' : 'IPv6 configuration'}
              </h2>
            </div>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Endpoint <span className="font-mono text-slate-700 dark:text-slate-300">/goform/getIPV6</span>
            </p>
          </div>

          <button
            type="button"
            role="switch"
            aria-checked={advanced.ipv6.enabled}
            onClick={() => updateIpv6({ enabled: !advanced.ipv6.enabled })}
            className={`rounded-xl px-4 py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
              advanced.ipv6.enabled
                ? 'bg-teal-600 text-white dark:bg-teal-500 dark:text-slate-950'
                : 'border border-slate-200 dark:border-white/[0.1] bg-slate-100 dark:bg-[#070C0F] text-slate-700 dark:text-slate-300'
            }`}
          >
            {advanced.ipv6.enabled ? (isBn ? 'IPv6 চালু' : 'IPv6 Enabled') : isBn ? 'IPv6 বন্ধ' : 'IPv6 Disabled'}
          </button>
        </div>

        {advanced.ipv6.enabled && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs text-slate-500 dark:text-slate-400 mb-1.5">
                {isBn ? 'WAN IPv6 মোড' : 'WAN IPv6 Mode'}
              </label>
              <select
                value={advanced.ipv6.mode}
                onChange={(e) =>
                  updateIpv6({ mode: e.target.value as RouterConfig['advanced']['ipv6']['mode'] })
                }
                className="w-full rounded-xl border border-slate-200 dark:border-white/[0.08] bg-slate-50/70 dark:bg-[#070C0F] px-3 py-2.5 text-xs text-slate-900 dark:text-slate-100 focus:border-teal-500 focus:outline-none"
              >
                <option value="dhcpv6">DHCPv6 (Prefix Delegation)</option>
                <option value="pppoev6">PPPoEv6</option>
                <option value="static">Static IPv6</option>
              </select>
            </div>

            <div>
              <label className="block text-xs text-slate-500 dark:text-slate-400 mb-1.5">
                {isBn ? 'LAN অ্যাড্রেস বণ্টন' : 'LAN Assignment'}
              </label>
              <select
                value={advanced.ipv6.lanAssignment}
                onChange={(e) =>
                  updateIpv6({ lanAssignment: e.target.value as 'slaac' | 'dhcpv6' })
                }
                className="w-full rounded-xl border border-slate-200 dark:border-white/[0.08] bg-slate-50/70 dark:bg-[#070C0F] px-3 py-2.5 text-xs text-slate-900 dark:text-slate-100 focus:border-teal-500 focus:outline-none"
              >
                <option value="slaac">SLAAC + RDNSS</option>
                <option value="dhcpv6">Stateful DHCPv6</option>
              </select>
            </div>

            <div>
              <label className="block text-xs text-slate-500 dark:text-slate-400 mb-1.5">
                IPv6 DNS Server
              </label>
              <input
                type="text"
                value={advanced.ipv6.dnsv6}
                onChange={(e) => updateIpv6({ dnsv6: e.target.value })}
                className="w-full rounded-xl border border-slate-200 dark:border-white/[0.08] bg-slate-50/70 dark:bg-[#070C0F] px-3 py-2.5 text-xs font-mono text-slate-900 dark:text-slate-100 focus:border-teal-500 focus:outline-none"
              />
            </div>

            <div className="sm:col-span-2 lg:col-span-3 flex flex-wrap items-center justify-between gap-2 rounded-xl bg-slate-50/70 dark:bg-[#070C0F] border border-slate-200 dark:border-white/[0.08] px-4 py-2.5 text-xs font-mono">
              <span className="text-slate-500 dark:text-slate-400">Assigned WAN IPv6 Prefix</span>
              <span className="text-teal-700 dark:text-teal-300 tabular-nums">
                {advanced.ipv6.wanIpv6} (/{advanced.ipv6.prefixLength})
              </span>
            </div>
          </div>
        )}
      </section>

      {/* NAT & Port Forwarding (/goform/getNAT) */}
      <section className="rounded-2xl border border-slate-200/90 dark:border-teal-500/15 bg-white dark:bg-[#0B1317] p-4 sm:p-5 shadow-sm shadow-teal-950/[0.03] dark:shadow-none space-y-3.5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="h-4 w-0.5 rounded-full bg-teal-500" />
              <h2 className="font-display text-sm font-semibold text-slate-900 dark:text-slate-100">
                {isBn ? 'NAT ও পোর্ট ফরোয়ার্ডিং (Virtual Server)' : 'NAT & port forwarding'}
              </h2>
            </div>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Endpoint <span className="font-mono text-slate-700 dark:text-slate-300">/goform/getNAT</span>
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => update({ natEnabled: !advanced.natEnabled })}
              className={`rounded-xl px-3.5 py-1.5 text-xs font-semibold ${
                advanced.natEnabled
                  ? 'bg-teal-600 text-white dark:bg-teal-500 dark:text-slate-950'
                  : 'border border-slate-200 dark:border-white/[0.1] bg-slate-100 dark:bg-[#070C0F] text-slate-700 dark:text-slate-300'
              }`}
            >
              NAT: {advanced.natEnabled ? (isBn ? 'চালু' : 'On') : isBn ? 'বন্ধ' : 'Off'}
            </button>
            <button
              type="button"
              onClick={() => update({ hardwareNat: !advanced.hardwareNat })}
              className={`rounded-xl px-3.5 py-1.5 text-xs font-semibold ${
                advanced.hardwareNat
                  ? 'bg-emerald-600 text-white dark:bg-emerald-500/20 dark:text-emerald-300'
                  : 'border border-slate-200 dark:border-white/[0.1] bg-slate-100 dark:bg-[#070C0F] text-slate-700 dark:text-slate-300'
              }`}
            >
              HW NAT: {advanced.hardwareNat ? 'On' : 'Off'}
            </button>
          </div>
        </div>

        <form onSubmit={addPortForward} className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
          <div className="sm:col-span-3">
            <label className="block text-xs text-slate-500 dark:text-slate-400 mb-1">Service Name</label>
            <input
              type="text"
              value={pfForm.name}
              onChange={(e) => setPfForm({ ...pfForm, name: e.target.value })}
              placeholder="Web Server"
              className="w-full rounded-xl border border-slate-200 dark:border-white/[0.08] bg-slate-50/70 dark:bg-[#070C0F] px-3 py-2 text-xs text-slate-900 dark:text-slate-100 focus:border-teal-500 focus:outline-none"
            />
          </div>
          <div className="sm:col-span-3">
            <label className="block text-xs text-slate-500 dark:text-slate-400 mb-1">Internal IP</label>
            <input
              type="text"
              value={pfForm.internalIp}
              onChange={(e) => setPfForm({ ...pfForm, internalIp: e.target.value })}
              className="w-full rounded-xl border border-slate-200 dark:border-white/[0.08] bg-slate-50/70 dark:bg-[#070C0F] px-3 py-2 text-xs font-mono text-slate-900 dark:text-slate-100 focus:border-teal-500 focus:outline-none"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-xs text-slate-500 dark:text-slate-400 mb-1">Int / Ext Port</label>
            <div className="flex gap-1">
              <input
                type="text"
                placeholder="80"
                value={pfForm.internalPort}
                onChange={(e) => setPfForm({ ...pfForm, internalPort: e.target.value })}
                className="w-1/2 rounded-xl border border-slate-200 dark:border-white/[0.08] bg-slate-50/70 dark:bg-[#070C0F] px-2 py-2 text-xs font-mono text-slate-900 dark:text-slate-100 focus:border-teal-500 focus:outline-none"
              />
              <input
                type="text"
                placeholder="80"
                value={pfForm.externalPort}
                onChange={(e) => setPfForm({ ...pfForm, externalPort: e.target.value })}
                className="w-1/2 rounded-xl border border-slate-200 dark:border-white/[0.08] bg-slate-50/70 dark:bg-[#070C0F] px-2 py-2 text-xs font-mono text-slate-900 dark:text-slate-100 focus:border-teal-500 focus:outline-none"
              />
            </div>
          </div>
          <div className="sm:col-span-2">
            <label className="block text-xs text-slate-500 dark:text-slate-400 mb-1">Protocol</label>
            <select
              value={pfForm.protocol}
              onChange={(e) =>
                setPfForm({ ...pfForm, protocol: e.target.value as PortForwardRule['protocol'] })
              }
              className="w-full rounded-xl border border-slate-200 dark:border-white/[0.08] bg-slate-50/70 dark:bg-[#070C0F] px-2.5 py-2 text-xs text-slate-900 dark:text-slate-100 focus:border-teal-500 focus:outline-none"
            >
              <option value="TCP">TCP</option>
              <option value="UDP">UDP</option>
              <option value="TCP/UDP">TCP/UDP</option>
            </select>
          </div>
          <div className="sm:col-span-2">
            <button
              type="submit"
              className="w-full inline-flex items-center justify-center gap-1.5 rounded-xl bg-teal-600 hover:bg-teal-500 dark:bg-teal-500 dark:hover:bg-teal-400 px-3 py-2 text-xs font-semibold text-white dark:text-slate-950 whitespace-nowrap"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>{isBn ? 'যোগ' : 'Add'}</span>
            </button>
          </div>
        </form>

        {advanced.portForwards.length === 0 ? (
          <p className="py-6 text-center text-xs text-slate-500 dark:text-slate-400 border-t border-slate-200/80 dark:border-white/[0.06]">
            {isBn ? 'কোনো পোর্ট ফরোয়ার্ডিং নিয়ম নেই।' : 'No port forwarding rules configured.'}
          </p>
        ) : (
          <div className="overflow-x-auto border-t border-slate-200/80 dark:border-white/[0.06]">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-200/80 dark:border-white/[0.06] text-slate-500 dark:text-slate-400">
                  <th className="py-2.5 pr-4 font-medium">Service</th>
                  <th className="py-2.5 px-4 font-medium">Internal IP</th>
                  <th className="py-2.5 px-4 font-medium">Ports (Int → Ext)</th>
                  <th className="py-2.5 px-4 font-medium">Protocol</th>
                  <th className="py-2.5 pl-4 font-medium text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200/80 dark:divide-white/[0.06]">
                {advanced.portForwards.map((rule) => (
                  <tr key={rule.id}>
                    <td className="py-3 pr-4 font-medium text-slate-900 dark:text-slate-100">{rule.name}</td>
                    <td className="py-3 px-4 font-mono tabular-nums text-slate-700 dark:text-slate-300">
                      {rule.internalIp}
                    </td>
                    <td className="py-3 px-4 font-mono tabular-nums text-slate-700 dark:text-slate-300">
                      {rule.internalPort} → {rule.externalPort}
                    </td>
                    <td className="py-3 px-4 font-mono text-slate-700 dark:text-slate-300">{rule.protocol}</td>
                    <td className="py-3 pl-4 text-right space-x-2">
                      <button
                        type="button"
                        onClick={() =>
                          update({
                            portForwards: advanced.portForwards.map((p) =>
                              p.id === rule.id ? { ...p, enabled: !p.enabled } : p
                            ),
                          })
                        }
                        className={`px-2.5 py-1 rounded-lg text-[11px] font-medium ${
                          rule.enabled
                            ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                            : 'bg-slate-100 dark:bg-white/[0.05] text-slate-500 dark:text-slate-400'
                        }`}
                      >
                        {rule.enabled ? 'Active' : 'Paused'}
                      </button>
                      <button
                        type="button"
                        aria-label={`Remove ${rule.name}`}
                        onClick={() =>
                          update({
                            portForwards: advanced.portForwards.filter((p) => p.id !== rule.id),
                          })
                        }
                        className="p-1 text-slate-400 hover:text-rose-500"
                      >
                        <Trash2 className="h-3.5 w-3.5 inline" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Static IP Reservations */}
      <section className="rounded-2xl border border-slate-200/90 dark:border-teal-500/15 bg-white dark:bg-[#0B1317] p-4 sm:p-5 shadow-sm shadow-teal-950/[0.03] dark:shadow-none space-y-3.5">
        <div className="flex items-center gap-2">
          <span className="h-4 w-0.5 rounded-full bg-teal-500" />
          <h2 className="font-display text-sm font-semibold text-slate-900 dark:text-slate-100">
            {isBn ? 'স্ট্যাটিক IP বাইন্ডিং (ARP / DHCP)' : 'Static IP assignment (ARP / DHCP binding)'}
          </h2>
        </div>

        <form onSubmit={addReservation} className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
          <div className="sm:col-span-4">
            <label className="block text-xs text-slate-500 dark:text-slate-400 mb-1">Device Label</label>
            <input
              type="text"
              value={resForm.label}
              onChange={(e) => setResForm({ ...resForm, label: e.target.value })}
              placeholder="NAS Server"
              className="w-full rounded-xl border border-slate-200 dark:border-white/[0.08] bg-slate-50/70 dark:bg-[#070C0F] px-3 py-2 text-xs text-slate-900 dark:text-slate-100 focus:border-teal-500 focus:outline-none"
            />
          </div>
          <div className="sm:col-span-3">
            <label className="block text-xs text-slate-500 dark:text-slate-400 mb-1">MAC Address</label>
            <input
              type="text"
              value={resForm.mac}
              onChange={(e) => setResForm({ ...resForm, mac: e.target.value })}
              placeholder="AA:BB:CC:DD:EE:FF"
              className="w-full rounded-xl border border-slate-200 dark:border-white/[0.08] bg-slate-50/70 dark:bg-[#070C0F] px-3 py-2 text-xs font-mono text-slate-900 dark:text-slate-100 focus:border-teal-500 focus:outline-none"
            />
          </div>
          <div className="sm:col-span-3">
            <label className="block text-xs text-slate-500 dark:text-slate-400 mb-1">Reserved IP</label>
            <input
              type="text"
              value={resForm.ip}
              onChange={(e) => setResForm({ ...resForm, ip: e.target.value })}
              className="w-full rounded-xl border border-slate-200 dark:border-white/[0.08] bg-slate-50/70 dark:bg-[#070C0F] px-3 py-2 text-xs font-mono text-slate-900 dark:text-slate-100 focus:border-teal-500 focus:outline-none"
            />
          </div>
          <div className="sm:col-span-2">
            <button
              type="submit"
              className="w-full inline-flex items-center justify-center gap-1.5 rounded-xl bg-teal-600 hover:bg-teal-500 dark:bg-teal-500 dark:hover:bg-teal-400 px-3 py-2 text-xs font-semibold text-white dark:text-slate-950 whitespace-nowrap"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Bind</span>
            </button>
          </div>
        </form>

        <div className="divide-y divide-slate-200/80 dark:divide-white/[0.06] border-t border-slate-200/80 dark:border-white/[0.06]">
          {advanced.dhcpReservations.map((r) => (
            <div key={r.id} className="py-3 flex items-center justify-between text-xs">
              <div>
                <span className="font-medium text-slate-900 dark:text-slate-100">{r.label}</span>
                <span className="mx-2 text-slate-400">·</span>
                <span className="font-mono tabular-nums text-slate-500 dark:text-slate-400">{r.mac}</span>
              </div>
              <div className="flex items-center gap-4">
                <span className="font-mono tabular-nums text-teal-700 dark:text-teal-300">{r.ip}</span>
                <button
                  type="button"
                  onClick={() =>
                    update({
                      dhcpReservations: advanced.dhcpReservations.filter((item) => item.id !== r.id),
                    })
                  }
                  className="text-slate-400 hover:text-rose-500"
                >
                  {isBn ? 'মুছুন' : 'Remove'}
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* DMZ, UPnP & Firewall Switches */}
      <section className="rounded-2xl border border-slate-200/90 dark:border-teal-500/15 bg-white dark:bg-[#0B1317] p-4 sm:p-5 shadow-sm shadow-teal-950/[0.03] dark:shadow-none space-y-3.5">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-3">
          <div className="rounded-xl border border-slate-200/80 dark:border-white/[0.08] bg-slate-50/70 dark:bg-[#070C0F] p-3.5 flex flex-col justify-between gap-3">
            <div>
              <div className="text-xs font-semibold text-slate-900 dark:text-slate-100">DMZ Host</div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                Expose one LAN IP to incoming WAN traffic
              </div>
            </div>
            <div className="flex items-center justify-between gap-2">
              {advanced.dmzEnabled ? (
                <input
                  type="text"
                  value={advanced.dmzIp}
                  onChange={(e) => update({ dmzIp: e.target.value })}
                  aria-label="DMZ Host IP"
                  className="w-28 rounded-lg border border-slate-200 dark:border-white/[0.08] bg-white dark:bg-[#0B1317] px-2.5 py-1 text-xs font-mono tabular-nums text-slate-900 dark:text-slate-100"
                />
              ) : (
                <span className="text-[11px] text-slate-400">Inactive</span>
              )}
              <button
                type="button"
                onClick={() => update({ dmzEnabled: !advanced.dmzEnabled })}
                className={`rounded-xl px-3 py-1.5 text-xs font-semibold ${
                  advanced.dmzEnabled
                    ? 'bg-teal-600 text-white dark:bg-teal-500 dark:text-slate-950'
                    : 'border border-slate-200 dark:border-white/[0.1] bg-white dark:bg-[#0B1317] text-slate-700 dark:text-slate-300'
                }`}
              >
                {advanced.dmzEnabled ? 'Enabled' : 'Disabled'}
              </button>
            </div>
          </div>

          <div className="rounded-xl border border-slate-200/80 dark:border-white/[0.08] bg-slate-50/70 dark:bg-[#070C0F] p-3.5 flex flex-col justify-between gap-3">
            <div>
              <div className="text-xs font-semibold text-slate-900 dark:text-slate-100">UPnP Service</div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                Allow trusted LAN apps to auto-open ports
              </div>
            </div>
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => update({ upnpEnabled: !advanced.upnpEnabled })}
                className={`rounded-xl px-3 py-1.5 text-xs font-semibold ${
                  advanced.upnpEnabled
                    ? 'bg-teal-600 text-white dark:bg-teal-500 dark:text-slate-950'
                    : 'border border-slate-200 dark:border-white/[0.1] bg-white dark:bg-[#0B1317] text-slate-700 dark:text-slate-300'
                }`}
              >
                {advanced.upnpEnabled ? 'Enabled' : 'Disabled'}
              </button>
            </div>
          </div>

          <div className="rounded-xl border border-slate-200/80 dark:border-white/[0.08] bg-slate-50/70 dark:bg-[#070C0F] p-3.5 flex flex-col justify-between gap-3">
            <div>
              <div className="text-xs font-semibold text-slate-900 dark:text-slate-100">Respond to WAN Ping</div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                Reply to external ICMP echo requests
              </div>
            </div>
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => update({ wanPingEnabled: !advanced.wanPingEnabled })}
                className={`rounded-xl px-3 py-1.5 text-xs font-semibold ${
                  advanced.wanPingEnabled
                    ? 'bg-teal-600 text-white dark:bg-teal-500 dark:text-slate-950'
                    : 'border border-slate-200 dark:border-white/[0.1] bg-white dark:bg-[#0B1317] text-slate-700 dark:text-slate-300'
                }`}
              >
                {advanced.wanPingEnabled ? 'Enabled' : 'Disabled'}
              </button>
            </div>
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
    </div>
  );
}
