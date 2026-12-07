import React, { useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  Eye,
  EyeOff,
  HelpCircle,
  KeyRound,
  Lock,
  Monitor,
  Moon,
  Router,
  ShieldCheck,
  Sun,
  Wifi,
} from 'lucide-react';
import { motion } from 'motion/react';
import { HardwareRevision, LanguageCode, ThemePreference } from '../types/router';

interface LoginViewProps {
  lanIp: string;
  wanConnected: boolean;
  ssid: string;
  hardwareRevision: HardwareRevision;
  firmwareVersion: string;
  theme: ThemePreference;
  lang: LanguageCode;
  isDefaultPassword: boolean;
  onChangeTheme: (theme: ThemePreference) => void;
  onChangeLang: (lang: LanguageCode) => void;
  onAuthenticate: (password: string) => boolean;
  onResetDemoPassword: () => void;
}

export function LoginView({
  lanIp,
  wanConnected,
  ssid,
  hardwareRevision,
  firmwareVersion,
  theme,
  lang,
  isDefaultPassword,
  onChangeTheme,
  onChangeLang,
  onAuthenticate,
  onResetDemoPassword,
}: LoginViewProps) {
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [shakeTick, setShakeTick] = useState(0);
  const [verifying, setVerifying] = useState(false);
  const [showHelp, setShowHelp] = useState(false);

  const isBn = lang === 'bn';

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!password.trim()) {
      setError(isBn ? 'অ্যাডমিন পাসওয়ার্ড দিন' : 'Please enter the admin password');
      setShakeTick((n) => n + 1);
      return;
    }

    setVerifying(true);
    setError(null);
    window.setTimeout(() => {
      const ok = onAuthenticate(password);
      setVerifying(false);
      if (!ok) {
        setError(
          isBn
            ? 'পাসওয়ার্ড ভুল হয়েছে। ডিফল্ট পাসওয়ার্ড "admin" দিয়ে চেষ্টা করুন।'
            : 'Incorrect password. Try the default password "admin".'
        );
        setShakeTick((n) => n + 1);
      }
    }, 180);
  };

  const handleDemoFill = () => {
    setPassword('admin');
    setError(null);
  };

  return (
    <div className="min-h-[100dvh] flex flex-col justify-between router-canvas-bg text-slate-900 dark:text-slate-100 p-4 sm:p-6 transition-colors duration-150">
      {/* Top Utility Bar */}
      <header className="w-full max-w-5xl mx-auto flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="h-8 w-8 rounded-xl bg-teal-500/15 border border-teal-500/30 flex items-center justify-center text-teal-700 dark:text-teal-300">
            <Router className="h-4 w-4" />
          </div>
          <div className="flex items-center gap-2">
            <span className="font-display text-lg font-bold tracking-tight text-teal-700 dark:text-teal-400">
              Tenda F6
            </span>
            <span className="rounded-md border border-teal-500/25 bg-teal-500/10 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-teal-700 dark:text-teal-300">
              {hardwareRevision}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {/* EN / বাং Toggle */}
          <div className="grid grid-cols-2 p-0.5 rounded-xl border border-slate-200 dark:border-white/[0.08] bg-white/90 dark:bg-[#0B1317]/90">
            {(
              [
                { id: 'en', label: 'EN' },
                { id: 'bn', label: 'বাং' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => onChangeLang(opt.id)}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-colors ${
                  lang === opt.id
                    ? 'bg-teal-600 dark:bg-teal-500 text-white dark:text-slate-950 shadow-xs'
                    : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          {/* Theme Switcher */}
          <div
            className="flex items-center gap-0.5 rounded-xl border border-slate-200 dark:border-white/[0.08] bg-white/90 dark:bg-[#0B1317]/90 p-1"
            role="group"
            aria-label="Theme mode"
          >
            {(
              [
                { id: 'light', icon: Sun, title: isBn ? 'লাইট থিম' : 'Light theme' },
                { id: 'dark', icon: Moon, title: isBn ? 'ডার্ক থিম' : 'Dark theme' },
                { id: 'auto', icon: Monitor, title: isBn ? 'অটো থিম' : 'Auto theme' },
              ] as const
            ).map(({ id, icon: Icon, title }) => (
              <button
                key={id}
                type="button"
                title={title}
                aria-label={title}
                onClick={() => onChangeTheme(id)}
                className={`rounded-lg p-1.5 transition-colors ${
                  theme === id
                    ? 'bg-teal-500/15 text-teal-700 dark:text-teal-300 border border-teal-500/30'
                    : 'text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 border border-transparent'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
              </button>
            ))}
          </div>
        </div>
      </header>

      {/* Center Futuristic Auth Card */}
      <main className="my-auto py-4 flex items-center justify-center">
        <motion.div
          key={shakeTick}
          initial={shakeTick > 0 ? { x: -6 } : { opacity: 0, y: 12 }}
          animate={
            shakeTick > 0
              ? { x: [0, -6, 6, -4, 4, 0] }
              : { opacity: 1, y: 0 }
          }
          transition={{ duration: shakeTick > 0 ? 0.28 : 0.22, ease: [0.16, 1, 0.3, 1] }}
          className="relative w-full max-w-[420px] rounded-2xl border border-slate-200/90 dark:border-teal-500/25 bg-white/95 dark:bg-[#0B1317]/95 backdrop-blur-md p-5 sm:p-6 shadow-xl shadow-teal-950/[0.06] dark:shadow-black/50 overflow-hidden"
        >
          {/* Subtle Top Accent Line */}
          <div className="absolute inset-x-0 top-0 h-0.5 bg-gradient-to-r from-transparent via-teal-500 to-transparent opacity-80" />

          {/* Orbital Emblem + Status */}
          <div className="flex flex-col items-center text-center">
            <div className="relative flex items-center justify-center h-16 w-16 mb-3">
              <span className="absolute inset-0 rounded-full border border-teal-500/25 animate-ping [animation-duration:3s]" />
              <span className="absolute inset-1 rounded-full border border-dashed border-teal-500/35" />
              <div className="relative h-11 w-11 rounded-2xl bg-gradient-to-br from-teal-500/20 to-emerald-500/10 border border-teal-500/40 flex items-center justify-center text-teal-600 dark:text-teal-300 shadow-sm shadow-teal-500/10">
                <ShieldCheck className="h-5 w-5" />
              </div>
            </div>

            <div className="inline-flex items-center gap-2 rounded-lg border border-slate-200 dark:border-white/[0.08] bg-slate-50 dark:bg-[#070C0F] px-2.5 py-1 text-[11px] font-mono text-slate-500 dark:text-slate-400 mb-2">
              <span
                className={`h-1.5 w-1.5 rounded-full ${
                  wanConnected ? 'bg-emerald-500' : 'bg-amber-500'
                }`}
              />
              <span>{wanConnected ? (isBn ? 'WAN অনলাইন' : 'WAN Online') : isBn ? 'WAN পজড' : 'WAN Paused'}</span>
              <span className="text-slate-300 dark:text-slate-600">|</span>
              <span className="text-teal-700 dark:text-teal-400">/login/Auth</span>
            </div>

            <h1 className="font-display text-xl font-bold tracking-tight text-slate-900 dark:text-slate-50">
              {isBn ? 'রাউটার অ্যাডমিন লগইন' : 'Router Admin Console'}
            </h1>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              {isBn
                ? 'নেটওয়ার্ক ও ফার্মওয়্যার নিয়ন্ত্রণ করতে পাসওয়ার্ড দিন'
                : 'Authenticate to manage your Tenda F6 gateway & Wi-Fi'}
            </p>
          </div>

          {/* Telemetry Mini Strip */}
          <div className="mt-4 grid grid-cols-2 gap-2.5">
            <div className="rounded-xl border border-slate-200/80 dark:border-white/[0.08] bg-slate-50/80 dark:bg-[#070C0F] px-3 py-2">
              <div className="text-[10px] uppercase tracking-wider text-slate-400 dark:text-slate-500 font-semibold">
                {isBn ? 'গেটওয়ে IP' : 'Gateway IP'}
              </div>
              <div className="mt-0.5 font-mono text-xs font-semibold tabular-nums text-slate-800 dark:text-slate-200">
                {lanIp}
              </div>
            </div>
            <div className="rounded-xl border border-slate-200/80 dark:border-white/[0.08] bg-slate-50/80 dark:bg-[#070C0F] px-3 py-2 min-w-0">
              <div className="text-[10px] uppercase tracking-wider text-slate-400 dark:text-slate-500 font-semibold flex items-center gap-1">
                <Wifi className="h-3 w-3 text-teal-500 shrink-0" />
                <span>SSID</span>
              </div>
              <div className="mt-0.5 font-mono text-xs font-semibold text-slate-800 dark:text-slate-200 truncate">
                {ssid}
              </div>
            </div>
          </div>

          {/* Login Form */}
          <form onSubmit={handleSubmit} className="mt-4 space-y-3.5">
            <div>
              <div className="flex items-center justify-between gap-2 mb-1.5">
                <label
                  htmlFor="router-admin-password"
                  className="text-xs font-medium text-slate-700 dark:text-slate-300"
                >
                  {isBn ? 'অ্যাডমিন পাসওয়ার্ড' : 'Admin Password'}
                </label>
                {isDefaultPassword && (
                  <button
                    type="button"
                    onClick={handleDemoFill}
                    className="inline-flex items-center gap-1 rounded-md border border-teal-500/30 bg-teal-50/80 dark:bg-teal-500/10 px-2 py-0.5 text-[11px] font-mono font-medium text-teal-700 dark:text-teal-300 hover:bg-teal-100/80 dark:hover:bg-teal-500/20 transition-colors"
                  >
                    <KeyRound className="h-3 w-3" />
                    <span>{isBn ? 'ডেমো: "admin" বসান' : 'Fill "admin"'}</span>
                  </button>
                )}
              </div>

              <div className="relative">
                <Lock className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="router-admin-password"
                  type={showPassword ? 'text' : 'password'}
                  autoFocus
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    if (error) setError(null);
                  }}
                  placeholder={isBn ? 'পাসওয়ার্ড লিখুন (ডিফল্ট: admin)' : 'Enter password (default: admin)'}
                  className="w-full rounded-xl border border-slate-200 dark:border-white/[0.1] bg-slate-50/80 dark:bg-[#070C0F] pl-9 pr-10 py-2.5 text-sm font-mono text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:border-teal-500 focus:outline-none transition-colors"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-lg p-1 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            {error && (
              <div
                role="alert"
                className="flex items-start gap-2 rounded-xl border border-rose-500/30 bg-rose-50/90 dark:bg-rose-500/10 px-3 py-2 text-xs text-rose-700 dark:text-rose-300"
              >
                <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={verifying}
              className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-teal-600 hover:bg-teal-500 dark:bg-teal-500 dark:hover:bg-teal-400 px-4 py-2.5 text-sm font-semibold text-white dark:text-slate-950 shadow-sm shadow-teal-600/20 disabled:opacity-70 transition-all"
            >
              <span>
                {verifying
                  ? isBn
                    ? 'যাচাই করা হচ্ছে...'
                    : 'Authenticating...'
                  : isBn
                    ? 'কনসোলে প্রবেশ করুন'
                    : 'Unlock Console'}
              </span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </form>

          {/* Forgot Password / Hardware Reset Helper */}
          <div className="mt-4 pt-3 border-t border-slate-200/80 dark:border-white/[0.08]">
            <button
              type="button"
              onClick={() => setShowHelp((v) => !v)}
              className="inline-flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400 hover:text-teal-600 dark:hover:text-teal-300 transition-colors"
            >
              <HelpCircle className="h-3.5 w-3.5" />
              <span>{isBn ? 'পাসওয়ার্ড ভুলে গেছেন?' : 'Forgot admin password?'}</span>
            </button>

            {showHelp && (
              <div className="mt-2.5 rounded-xl border border-slate-200/80 dark:border-white/[0.08] bg-slate-50/80 dark:bg-[#070C0F] p-3 text-xs text-slate-600 dark:text-slate-300 space-y-2 leading-relaxed">
                <p>
                  {isBn
                    ? 'আসল Tenda F6 রাউটারের পেছনের RST/WPS বাটনটি ৮ সেকেন্ড চেপে ধরলে সব LED ব্লিঙ্ক করে ফ্যাক্টরি সেটিংসে ফিরে আসবে।'
                    : 'On physical Tenda F6 hardware, hold the rear RST/WPS button for 8 seconds until all LEDs blink to restore defaults.'}
                </p>
                {!isDefaultPassword && (
                  <button
                    type="button"
                    onClick={() => {
                      onResetDemoPassword();
                      setPassword('admin');
                      setError(null);
                      setShowHelp(false);
                    }}
                    className="inline-flex items-center gap-1 rounded-lg border border-teal-500/35 bg-teal-500/10 px-2.5 py-1 font-medium text-teal-700 dark:text-teal-300 hover:bg-teal-500/20"
                  >
                    <KeyRound className="h-3 w-3" />
                    <span>
                      {isBn
                        ? 'প্রোটোটাইপ পাসওয়ার্ড "admin"-এ রিসেট করুন'
                        : 'Reset prototype password to "admin"'}
                    </span>
                  </button>
                )}
              </div>
            )}
          </div>
        </motion.div>
      </main>

      {/* Compact Footer */}
      <footer className="w-full max-w-5xl mx-auto flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono text-slate-400 dark:text-slate-500">
        <span>Tenda F6 WebUI · {firmwareVersion}</span>
        <span>{isBn ? 'লোকাল সেশন সুরক্ষিত' : 'Local GoAhead Auth Session'}</span>
      </footer>
    </div>
  );
}
