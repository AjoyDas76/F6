import React, { useState } from 'react';
import { Check, Globe, Lock, Wifi, X } from 'lucide-react';
import { LanguageCode, RouterConfig, WanMode } from '../types/router';

interface QuickSetupModalProps {
  open: boolean;
  lang: LanguageCode;
  config: RouterConfig;
  onClose: () => void;
  onApplyWizard: (patch: {
    wanMode: WanMode;
    pppoeUser: string;
    pppoePass: string;
    ssid: string;
    wifiPassword: string;
    adminPassword?: string;
  }) => void;
}

export function QuickSetupModal({
  open,
  lang,
  config,
  onClose,
  onApplyWizard,
}: QuickSetupModalProps) {
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [wanMode, setWanMode] = useState<WanMode>(config.wan.mode);
  const [pppoeUser, setPppoeUser] = useState(config.wan.pppoeUser);
  const [pppoePass, setPppoePass] = useState(config.wan.pppoePass);
  const [ssid, setSsid] = useState(config.wireless.ssid);
  const [wifiPassword, setWifiPassword] = useState(config.wireless.password);
  const [adminPin, setAdminPin] = useState('');

  if (!open) return null;

  const isBn = lang === 'bn';

  const handleFinish = () => {
    onApplyWizard({
      wanMode,
      pppoeUser,
      pppoePass,
      ssid,
      wifiPassword,
      adminPassword: adminPin.trim() || undefined,
    });
    setAdminPin('');
    setStep(1);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 dark:bg-black/75 backdrop-blur-xs p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="wizard-title"
    >
      <div className="w-full max-w-lg rounded-2xl border border-slate-200/90 dark:border-teal-500/20 bg-white dark:bg-[#0B1317] p-6 shadow-xl">
        <div className="flex items-center justify-between pb-4 border-b border-slate-200/80 dark:border-white/[0.08]">
          <div>
            <h2 id="wizard-title" className="font-display text-lg font-semibold text-slate-900 dark:text-slate-100">
              {isBn ? 'Tenda F6 কুইক সেটআপ উইজার্ড' : 'Tenda F6 Quick Setup Wizard'}
            </h2>
            <p className="mt-0.5 text-xs font-mono text-slate-500 dark:text-slate-400">
              /goform/getWizard → /goform/setWizard
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close wizard"
            className="rounded-xl p-1.5 text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-white/[0.06]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Step Indicator */}
        <div className="mt-4 grid grid-cols-3 gap-2">
          {[
            { num: 1 as const, label: isBn ? '১. ইন্টারনেট' : '1. Internet', icon: Globe },
            { num: 2 as const, label: isBn ? '২. Wi-Fi' : '2. Wireless', icon: Wifi },
            { num: 3 as const, label: isBn ? '৩. নিশ্চিতকরণ' : '3. Confirm', icon: Lock },
          ].map((s) => {
            const Icon = s.icon;
            const active = step === s.num;
            const completed = step > s.num;
            return (
              <div
                key={s.num}
                className={`flex items-center gap-2 rounded-xl px-3 py-2 text-xs font-medium border ${
                  active
                    ? 'border-teal-500/60 bg-teal-50 dark:bg-teal-500/15 text-teal-700 dark:text-teal-300'
                    : completed
                      ? 'border-emerald-500/40 bg-emerald-50 dark:bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
                      : 'border-slate-200 dark:border-white/[0.06] text-slate-500 dark:text-slate-400'
                }`}
              >
                {completed ? <Check className="h-3.5 w-3.5 shrink-0" /> : <Icon className="h-3.5 w-3.5 shrink-0" />}
                <span className="truncate">{s.label}</span>
              </div>
            );
          })}
        </div>

        {/* Step Content */}
        <div className="mt-5 space-y-4 min-h-[180px]">
          {step === 1 && (
            <>
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-2">
                  {isBn ? 'WAN সংযোগের ধরন বাছাই করুন' : 'Select WAN Connection Type'}
                </label>
                <div className="grid grid-cols-3 gap-1 p-1 rounded-xl border border-slate-200 dark:border-white/[0.08] bg-slate-100/70 dark:bg-[#070C0F]">
                  {(['pppoe', 'dhcp', 'static'] as WanMode[]).map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => setWanMode(m)}
                      className={`py-2 rounded-lg text-xs font-medium uppercase transition-all ${
                        wanMode === m
                          ? 'bg-white dark:bg-[#0B1317] text-teal-700 dark:text-teal-300 border border-teal-500/50 shadow-xs font-semibold'
                          : 'text-slate-600 dark:text-slate-400 border border-transparent'
                      }`}
                    >
                      {m === 'dhcp' ? 'Dynamic IP' : m}
                    </button>
                  ))}
                </div>
              </div>

              {wanMode === 'pppoe' ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs text-slate-600 dark:text-slate-400 mb-1">
                      {isBn ? 'ISP ইউজারনেম' : 'PPPoE Username'}
                    </label>
                    <input
                      type="text"
                      value={pppoeUser}
                      onChange={(e) => setPppoeUser(e.target.value)}
                      className="w-full rounded-xl border border-slate-200 dark:border-white/[0.08] bg-slate-50/70 dark:bg-[#070C0F] px-3 py-2 text-xs font-mono text-slate-900 dark:text-slate-100 focus:border-teal-500 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-slate-600 dark:text-slate-400 mb-1">
                      {isBn ? 'ISP পাসওয়ার্ড' : 'PPPoE Password'}
                    </label>
                    <input
                      type="password"
                      value={pppoePass}
                      onChange={(e) => setPppoePass(e.target.value)}
                      className="w-full rounded-xl border border-slate-200 dark:border-white/[0.08] bg-slate-50/70 dark:bg-[#070C0F] px-3 py-2 text-xs font-mono text-slate-900 dark:text-slate-100 focus:border-teal-500 focus:outline-none"
                    />
                  </div>
                </div>
              ) : (
                <p className="text-xs text-slate-600 dark:text-slate-400 pt-2">
                  {isBn
                    ? 'রাউটারটি স্বয়ংক্রিয়ভাবে ISP গেটওয়ে থেকে IP তথ্য সংগ্রহ করবে।'
                    : 'The router will negotiate WAN addressing with your upstream ISP modem automatically.'}
                </p>
              )}
            </>
          )}

          {step === 2 && (
            <div className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                  {isBn ? 'প্রাথমিক Wi-Fi নাম (SSID)' : 'Primary Wi-Fi Name (SSID)'}
                </label>
                <input
                  type="text"
                  value={ssid}
                  onChange={(e) => setSsid(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 dark:border-white/[0.08] bg-slate-50/70 dark:bg-[#070C0F] px-3 py-2.5 text-sm text-slate-900 dark:text-slate-100 focus:border-teal-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                  {isBn ? 'Wi-Fi পাসওয়ার্ড (ন্যূনতম ৮ অক্ষর)' : 'Wi-Fi Password (min 8 chars)'}
                </label>
                <input
                  type="text"
                  value={wifiPassword}
                  onChange={(e) => setWifiPassword(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 dark:border-white/[0.08] bg-slate-50/70 dark:bg-[#070C0F] px-3 py-2.5 text-sm font-mono text-slate-900 dark:text-slate-100 focus:border-teal-500 focus:outline-none"
                />
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                  {isBn ? 'রাউটার লগইন পাসওয়ার্ড (ঐচ্ছিক)' : 'New Admin Login Password (optional)'}
                </label>
                <input
                  type="password"
                  value={adminPin}
                  onChange={(e) => setAdminPin(e.target.value)}
                  placeholder={isBn ? 'অপরিবর্তিত রাখতে খালি রাখুন' : 'Leave blank to keep existing'}
                  className="w-full rounded-xl border border-slate-200 dark:border-white/[0.08] bg-slate-50/70 dark:bg-[#070C0F] px-3 py-2 text-xs font-mono text-slate-900 dark:text-slate-100 focus:border-teal-500 focus:outline-none"
                />
              </div>

              <div className="rounded-xl border border-slate-200 dark:border-white/[0.08] bg-slate-50/70 dark:bg-[#070C0F] p-3.5 text-xs space-y-1.5 font-mono">
                <div className="flex justify-between">
                  <span className="text-slate-500 dark:text-slate-400">WAN Mode</span>
                  <span className="text-slate-900 dark:text-slate-100 uppercase">{wanMode}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500 dark:text-slate-400">Wi-Fi SSID</span>
                  <span className="text-slate-900 dark:text-slate-100">{ssid}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500 dark:text-slate-400">Security</span>
                  <span className="text-emerald-600 dark:text-emerald-400">WPA2-PSK (AES)</span>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Footer Controls */}
        <div className="mt-6 pt-4 border-t border-slate-200/80 dark:border-white/[0.08] flex items-center justify-between">
          <button
            type="button"
            onClick={() => (step > 1 ? setStep((step - 1) as 1 | 2) : onClose())}
            className="rounded-xl border border-slate-200 dark:border-white/[0.1] px-4 py-2 text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/[0.05]"
          >
            {step > 1 ? (isBn ? 'পেছনে' : 'Back') : isBn ? 'বাতিল' : 'Cancel'}
          </button>

          {step < 3 ? (
            <button
              type="button"
              onClick={() => setStep((step + 1) as 2 | 3)}
              className="rounded-xl bg-teal-600 hover:bg-teal-500 dark:bg-teal-500 dark:hover:bg-teal-400 px-4 py-2 text-xs font-semibold text-white dark:text-slate-950"
            >
              {isBn ? 'পরবর্তী ধাপ' : 'Next Step'}
            </button>
          ) : (
            <button
              type="button"
              onClick={handleFinish}
              className="rounded-xl bg-teal-600 hover:bg-teal-500 dark:bg-teal-500 dark:hover:bg-teal-400 px-4 py-2 text-xs font-semibold text-white dark:text-slate-950"
            >
              {isBn ? 'সেটআপ সম্পন্ন করুন' : 'Apply & Connect'}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
