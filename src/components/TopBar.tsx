import React from 'react';
import { LogOut, Monitor, Moon, Save, Sun } from 'lucide-react';
import { Translations } from '../i18n/translations';
import { LanguageCode, NavSection, ThemePreference } from '../types/router';

interface TopBarProps {
  activeSection: NavSection;
  hasUnsavedChanges: boolean;
  internetPaused: boolean;
  theme: ThemePreference;
  lang: LanguageCode;
  onChangeTheme: (theme: ThemePreference) => void;
  onSave: () => void;
  onLogout: () => void;
  t: Translations;
}

export function TopBar({
  activeSection,
  hasUnsavedChanges,
  internetPaused,
  theme,
  lang,
  onChangeTheme,
  onSave,
  onLogout,
  t,
}: TopBarProps) {
  return (
    <header className="sticky top-3 z-30 mx-4 sm:mx-6 mt-3">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200/90 dark:border-teal-500/20 bg-white/95 dark:bg-[#0B1317]/95 backdrop-blur-md px-4 py-2.5 shadow-sm shadow-teal-950/[0.04] dark:shadow-black/30 transition-colors">
        <div className="flex items-center gap-3 min-w-0">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span className="lg:hidden rounded-md bg-teal-500/15 border border-teal-500/25 px-1.5 py-0.5 font-display text-[10px] font-bold text-teal-700 dark:text-teal-300 shrink-0">
                Tenda F6
              </span>
              <h1 className="font-display text-base sm:text-lg font-bold text-slate-900 dark:text-slate-50 truncate">
                {t.nav[activeSection]}
              </h1>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
              {t.subtitles[activeSection]}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">

          {/* 3-icon Theme Switcher (Sun / Moon / Auto) */}
          <div
            className="flex items-center gap-0.5 rounded-xl border border-slate-200 dark:border-white/[0.08] bg-slate-50 dark:bg-[#070C0F] p-1"
            role="group"
            aria-label="Theme mode"
          >
            {(
              [
                { id: 'light', icon: Sun, title: lang === 'bn' ? 'লাইট থিম' : 'Light theme' },
                { id: 'dark', icon: Moon, title: lang === 'bn' ? 'ডার্ক থিম' : 'Dark theme' },
                { id: 'auto', icon: Monitor, title: lang === 'bn' ? 'অটো (ফোন অনুযায়ী)' : 'Auto (System)' },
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
                    ? 'bg-white dark:bg-teal-500/20 text-teal-700 dark:text-teal-300 shadow-xs border border-teal-500/30'
                    : 'text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 border border-transparent'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
              </button>
            ))}
          </div>

          {/* Save & Apply CTA when unsaved */}
          {hasUnsavedChanges && (
            <button
              type="button"
              onClick={onSave}
              className="inline-flex items-center gap-1.5 rounded-xl bg-teal-600 hover:bg-teal-500 dark:bg-teal-500 dark:hover:bg-teal-400 px-3.5 py-1.5 text-xs font-semibold text-white dark:text-slate-950 transition-colors whitespace-nowrap"
            >
              <Save className="h-3.5 w-3.5" />
              <span>{t.actions.saveChanges}</span>
            </button>
          )}

          {/* WAN Connected Indicator */}
          <div
            className={`inline-flex items-center gap-2 rounded-xl border px-3 py-1.5 text-xs font-medium whitespace-nowrap ${
              internetPaused
                ? 'border-amber-500/30 bg-amber-50 dark:bg-amber-500/10 text-amber-700 dark:text-amber-300'
                : 'border-emerald-500/30 bg-emerald-50 dark:bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
            }`}
          >
            <span
              className={`h-2 w-2 rounded-full ${
                internetPaused ? 'bg-amber-500' : 'bg-emerald-500'
              }`}
            />
            <span>{internetPaused ? t.header.wanPaused : t.header.wanConnected}</span>
          </div>

          {/* Lock / Logout Button */}
          <button
            type="button"
            onClick={onLogout}
            title={t.actions.logout}
            aria-label={t.actions.logout}
            className="rounded-xl border border-slate-200 dark:border-white/[0.08] bg-slate-50 dark:bg-[#070C0F] p-2 text-slate-500 hover:text-rose-600 dark:text-slate-400 dark:hover:text-rose-400 transition-colors"
          >
            <LogOut className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </header>
  );
}
