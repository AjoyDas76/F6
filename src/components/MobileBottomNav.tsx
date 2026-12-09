import React, { useState } from 'react';
import {
  Gauge,
  Globe,
  LayoutGrid,
  LogOut,
  MoreHorizontal,
  Radio,
  RotateCw,
  ShieldCheck,
  Sliders,
  Sparkles,
  Wand2,
  Wifi,
  X,
} from 'lucide-react';
import { Translations } from '../i18n/translations';
import { LanguageCode, NavSection } from '../types/router';

interface MobileBottomNavProps {
  activeSection: NavSection;
  onSelectSection: (section: NavSection) => void;
  uptimeSeconds: number;
  internetPaused: boolean;
  lang: LanguageCode;
  onChangeLang: (lang: LanguageCode) => void;
  onOpenWizard: () => void;
  onRequestReboot: () => void;
  onLogout: () => void;
  t: Translations;
  moreOpen?: boolean;
  onMoreOpenChange?: (open: boolean) => void;
}

function formatShortUptime(sec: number): string {
  const days = Math.floor(sec / 86400);
  const hours = Math.floor((sec % 86400) / 3600);
  const mins = Math.floor((sec % 3600) / 60);
  if (days > 0) return `${days}d ${hours}h`;
  if (hours > 0) return `${hours}h ${mins}m`;
  return `${mins}m`;
}

export function MobileBottomNav({
  activeSection,
  onSelectSection,
  uptimeSeconds,
  internetPaused,
  lang,
  onChangeLang,
  onOpenWizard,
  onRequestReboot,
  onLogout,
  t,
  moreOpen: controlledMoreOpen,
  onMoreOpenChange,
}: MobileBottomNavProps) {
  const [internalMoreOpen, setInternalMoreOpen] = useState(false);
  const moreOpen = controlledMoreOpen ?? internalMoreOpen;
  const setMoreOpen = (next: boolean | ((prev: boolean) => boolean)) => {
    const resolved = typeof next === 'function' ? next(moreOpen) : next;
    if (onMoreOpenChange) {
      onMoreOpenChange(resolved);
    } else {
      setInternalMoreOpen(resolved);
    }
  };
  const isBn = lang === 'bn';

  const primaryTabs: {
    id: NavSection;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
  }[] = [
    { id: 'status', label: isBn ? 'ড্যাশবোর্ড' : 'Home', icon: LayoutGrid },
    { id: 'internet', label: isBn ? 'ইন্টারনেট' : 'Internet', icon: Globe },
    { id: 'wireless', label: 'Wi-Fi', icon: Wifi },
    { id: 'bandwidth', label: isBn ? 'QoS গতি' : 'QoS', icon: Gauge },
  ];

  const secondarySections: {
    id: NavSection;
    icon: React.ComponentType<{ className?: string }>;
  }[] = [
    { id: 'repeating', icon: Radio },
    { id: 'parental', icon: ShieldCheck },
    { id: 'advanced', icon: Sliders },
    { id: 'administration', icon: Sparkles },
  ];

  const isSecondaryActive = secondarySections.some((s) => s.id === activeSection);

  return (
    <div className="lg:hidden">
      {/* Backdrop & Expandable Sheet for Secondary Sections + Quick Tools */}
      {moreOpen && (
        <>
          <div
            className="fixed inset-0 z-40 bg-slate-950/35 dark:bg-black/60 backdrop-blur-[1px]"
            onClick={() => setMoreOpen(false)}
            aria-hidden="true"
          />
          <div
            role="dialog"
            aria-label={isBn ? 'আরও নেটওয়ার্ক সেটিংস' : 'More router settings'}
            className="fixed bottom-[4.5rem] inset-x-3 z-50 rounded-2xl border border-slate-200/90 dark:border-teal-500/25 bg-white/98 dark:bg-[#0B1317]/98 backdrop-blur-md p-4 shadow-2xl space-y-3.5"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-xs font-medium text-slate-600 dark:text-slate-300">
                <span
                  className={`h-2 w-2 rounded-full ${
                    internetPaused ? 'bg-amber-500' : 'bg-emerald-500'
                  }`}
                />
                <span>{t.sidebar.routerOnline}</span>
                <span className="font-mono text-[11px] text-slate-400">
                  · {formatShortUptime(uptimeSeconds)}
                </span>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    setMoreOpen(false);
                    onLogout();
                  }}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 dark:border-white/[0.1] px-2 py-1 text-[11px] font-medium text-slate-600 dark:text-slate-300 hover:text-rose-600 dark:hover:text-rose-400"
                >
                  <LogOut className="h-3 w-3" />
                  <span>{t.actions.logout}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setMoreOpen(false)}
                  aria-label="Close menu"
                  className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 dark:hover:bg-white/[0.06]"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              {secondarySections.map((item) => {
                const Icon = item.icon;
                const active = activeSection === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      onSelectSection(item.id);
                      setMoreOpen(false);
                    }}
                    className={`flex items-center gap-2.5 rounded-xl border px-3 py-2.5 text-left text-xs font-medium transition-colors ${
                      active
                        ? 'border-teal-500/50 bg-teal-50 dark:bg-teal-500/15 text-teal-700 dark:text-teal-300 font-semibold'
                        : 'border-slate-200/80 dark:border-white/[0.08] bg-slate-50/70 dark:bg-[#070C0F] text-slate-700 dark:text-slate-200'
                    }`}
                  >
                    <Icon
                      className={`h-4 w-4 shrink-0 ${
                        active ? 'text-teal-600 dark:text-teal-400' : 'text-slate-400'
                      }`}
                    />
                    <span className="truncate">{t.nav[item.id]}</span>
                  </button>
                );
              })}
            </div>

            <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-200/80 dark:border-white/[0.08]">
              <button
                type="button"
                onClick={() => {
                  setMoreOpen(false);
                  onOpenWizard();
                }}
                className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl border border-teal-500/25 bg-teal-50/70 dark:bg-teal-500/10 px-3 py-2 text-xs font-semibold text-teal-700 dark:text-teal-300 whitespace-nowrap"
              >
                <Wand2 className="h-3.5 w-3.5" />
                <span>{t.actions.quickSetup}</span>
              </button>

              <div className="grid grid-cols-2 p-0.5 rounded-xl border border-slate-200 dark:border-white/[0.08] bg-slate-100 dark:bg-[#070C0F]">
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
                    className={`px-2.5 py-1.5 rounded-lg text-[11px] font-semibold transition-colors ${
                      lang === opt.id
                        ? 'bg-white dark:bg-teal-500 text-teal-700 dark:text-slate-950 shadow-xs'
                        : 'text-slate-500 dark:text-slate-400'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={() => {
                  setMoreOpen(false);
                  onRequestReboot();
                }}
                aria-label={t.actions.rebootRouter}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-white/[0.1] bg-slate-50 dark:bg-[#070C0F] px-3 py-2 text-xs font-medium text-slate-700 dark:text-slate-200"
              >
                <RotateCw className="h-3.5 w-3.5 text-amber-500" />
                <span>{t.actions.rebootRouter}</span>
              </button>
            </div>
          </div>
        </>
      )}

      {/* Fixed Bottom Tab Bar */}
      <nav
        aria-label="Mobile router navigation"
        className="fixed bottom-0 inset-x-0 z-40 border-t border-slate-200/90 dark:border-teal-500/20 bg-white/95 dark:bg-[#070C0F]/95 backdrop-blur-md pb-[env(safe-area-inset-bottom)] shadow-[0_-4px_20px_rgba(15,23,42,0.06)] dark:shadow-[0_-4px_24px_rgba(0,0,0,0.45)]"
      >
        <div className="grid grid-cols-5 h-16 px-1">
          {primaryTabs.map((tab) => {
            const Icon = tab.icon;
            const active = activeSection === tab.id && !moreOpen;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  onSelectSection(tab.id);
                  setMoreOpen(false);
                }}
                className={`relative flex flex-col items-center justify-center gap-1 rounded-xl mx-0.5 my-1.5 transition-colors ${
                  active
                    ? 'text-teal-700 dark:text-teal-300 bg-teal-500/10'
                    : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                {active && (
                  <span className="absolute top-0.5 h-0.5 w-6 rounded-full bg-teal-500" />
                )}
                <Icon className="h-4 w-4 shrink-0" />
                <span className="text-[10px] font-semibold leading-none truncate max-w-full px-1">
                  {tab.label}
                </span>
              </button>
            );
          })}

          <button
            type="button"
            onClick={() => setMoreOpen((v) => !v)}
            aria-expanded={moreOpen}
            className={`relative flex flex-col items-center justify-center gap-1 rounded-xl mx-0.5 my-1.5 transition-colors ${
              moreOpen || isSecondaryActive
                ? 'text-teal-700 dark:text-teal-300 bg-teal-500/10'
                : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
            }`}
          >
            {(moreOpen || isSecondaryActive) && (
              <span className="absolute top-0.5 h-0.5 w-6 rounded-full bg-teal-500" />
            )}
            <MoreHorizontal className="h-4 w-4 shrink-0" />
            <span className="text-[10px] font-semibold leading-none truncate max-w-full px-1">
              {isBn ? 'আরও' : 'More'}
            </span>
          </button>
        </div>
      </nav>
    </div>
  );
}
