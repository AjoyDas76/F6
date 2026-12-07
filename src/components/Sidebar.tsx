import React from 'react';
import {
  LayoutGrid,
  Globe,
  Wifi,
  Gauge,
  Radio,
  ShieldCheck,
  Sliders,
  Sparkles,
  RotateCw,
  Wand2,
  LogOut,
} from 'lucide-react';
import { Translations } from '../i18n/translations';
import { LanguageCode, NavSection } from '../types/router';

interface SidebarProps {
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
}

function formatShortUptime(sec: number): string {
  const days = Math.floor(sec / 86400);
  const hours = Math.floor((sec % 86400) / 3600);
  const mins = Math.floor((sec % 3600) / 60);
  if (days > 0) return `${days}d ${hours}h`;
  if (hours > 0) return `${hours}h ${mins}m`;
  return `${mins}m`;
}

export function Sidebar({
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
}: SidebarProps) {
  const groups: {
    label: string;
    items: { id: NavSection; icon: React.ComponentType<{ className?: string }> }[];
  }[] = [
    {
      label: t.navGroups.overview,
      items: [{ id: 'status', icon: LayoutGrid }],
    },
    {
      label: t.navGroups.network,
      items: [
        { id: 'internet', icon: Globe },
        { id: 'wireless', icon: Wifi },
        { id: 'bandwidth', icon: Gauge },
        { id: 'repeating', icon: Radio },
        { id: 'parental', icon: ShieldCheck },
        { id: 'advanced', icon: Sliders },
      ],
    },
    {
      label: t.navGroups.system,
      items: [{ id: 'administration', icon: Sparkles }],
    },
  ];

  const navContent = (
    <div className="flex h-full flex-col justify-between bg-white dark:bg-[#070C0F] border-r border-slate-200/80 dark:border-teal-500/15 px-3.5 py-4 transition-colors duration-150">
      <div className="overflow-y-auto pr-0.5">
        {/* Brand Header */}
        <div className="flex items-center justify-between px-2 pb-3.5 border-b border-slate-200/80 dark:border-teal-500/10">
          <span className="font-display text-xl font-bold tracking-tight text-teal-700 dark:text-teal-400 whitespace-nowrap">
            Tenda F6
          </span>
        </div>

        {/* Grouped Navigation */}
        <nav className="mt-4 space-y-3.5" aria-label="Router administration">
          {groups.map((group) => (
            <div key={group.label}>
              <div className="px-3 mb-1.5 text-[10px] font-semibold tracking-wider text-slate-400 dark:text-slate-500">
                {group.label}
              </div>
              <div className="space-y-0.5">
                {group.items.map((item) => {
                  const Icon = item.icon;
                  const isActive = activeSection === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => onSelectSection(item.id)}
                      className={`relative w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-[13px] font-medium transition-all duration-150 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-teal-500 ${
                        isActive
                          ? 'bg-gradient-to-r from-teal-500/15 to-teal-500/5 text-teal-800 dark:text-teal-300 border border-teal-500/25 shadow-xs'
                          : 'text-slate-600 hover:bg-slate-100/80 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-white/[0.04] dark:hover:text-slate-100 border border-transparent'
                      }`}
                    >
                      <Icon
                        className={`h-4 w-4 shrink-0 ${
                          isActive
                            ? 'text-teal-600 dark:text-teal-400'
                            : 'text-slate-400 dark:text-slate-500'
                        }`}
                      />
                      <span className="truncate">{t.nav[item.id]}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>
      </div>

      {/* Bottom Controls: Quick Setup, Language Switcher, & Router Online Card */}
      <div className="pt-4 space-y-3">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onOpenWizard}
            className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl border border-teal-500/25 bg-teal-50/70 dark:bg-teal-500/10 px-3 py-2 text-xs font-semibold text-teal-700 dark:text-teal-300 hover:bg-teal-100/70 dark:hover:bg-teal-500/20 transition-colors whitespace-nowrap"
          >
            <Wand2 className="h-3.5 w-3.5" />
            <span>{t.actions.quickSetup}</span>
          </button>

          <div className="grid grid-cols-2 p-0.5 rounded-xl border border-slate-200 dark:border-white/[0.08] bg-slate-100 dark:bg-[#0B1317]">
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
                className={`px-2 py-1.5 rounded-lg text-[11px] font-semibold transition-colors ${
                  lang === opt.id
                    ? 'bg-white dark:bg-teal-500 text-teal-700 dark:text-slate-950 shadow-xs'
                    : 'text-slate-500 dark:text-slate-400'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        {/* Router Online Card matching screenshot bottom-left */}
        <div className="rounded-xl border border-slate-200 dark:border-teal-500/15 bg-slate-50/80 dark:bg-[#0B1317] p-3 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <span
              className={`h-2 w-2 rounded-full shrink-0 ${
                internetPaused ? 'bg-amber-500' : 'bg-emerald-500'
              }`}
            />
            <div className="min-w-0">
              <div className="text-xs font-semibold text-slate-800 dark:text-slate-100 truncate">
                {t.sidebar.routerOnline}
              </div>
              <div className="text-[11px] font-mono tabular-nums text-slate-500 dark:text-slate-400">
                {t.sidebar.uptimeLabel} {formatShortUptime(uptimeSeconds)}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={onRequestReboot}
              title={t.actions.rebootRouter}
              aria-label={t.actions.rebootRouter}
              className="rounded-lg border border-slate-200 dark:border-white/[0.1] bg-white dark:bg-[#080E11] p-2 text-slate-500 hover:text-teal-600 dark:text-slate-400 dark:hover:text-teal-300 transition-colors shrink-0"
            >
              <RotateCw className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={onLogout}
              title={t.actions.logout}
              aria-label={t.actions.logout}
              className="rounded-lg border border-slate-200 dark:border-white/[0.1] bg-white dark:bg-[#080E11] p-2 text-slate-500 hover:text-rose-600 dark:text-slate-400 dark:hover:text-rose-400 transition-colors shrink-0"
            >
              <LogOut className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <aside className="hidden lg:block w-64 shrink-0 h-screen sticky top-0">
      {navContent}
    </aside>
  );
}
