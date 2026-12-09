/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useState } from 'react';
import { LanguageCode, ThemePreference } from './types/router';
import { RouterConsoleApp } from './components/RouterConsoleApp';
import { ShowcaseLanding } from './components/ShowcaseLanding';

const SITE_THEME_KEY = 'tenda_f6_site_theme_pref';
const SITE_LANG_KEY = 'tenda_f6_site_lang_pref';

export default function App() {
  const params =
    typeof window !== 'undefined' ? new URLSearchParams(window.location.search) : null;
  const isSimMode = params?.get('sim') === '1';

  const [lang, setLang] = useState<LanguageCode>(() => {
    try {
      const saved = localStorage.getItem(SITE_LANG_KEY);
      if (saved === 'en' || saved === 'bn') return saved;
    } catch {
      // ignore
    }
    return 'bn';
  });

  const [theme, setTheme] = useState<ThemePreference>(() => {
    try {
      const saved = localStorage.getItem(SITE_THEME_KEY);
      if (saved === 'light' || saved === 'dark' || saved === 'auto') return saved;
    } catch {
      // ignore
    }
    return 'dark';
  });

  useEffect(() => {
    if (isSimMode) return;
    try {
      localStorage.setItem(SITE_THEME_KEY, theme);
    } catch {
      // ignore
    }
    const media = window.matchMedia('(prefers-color-scheme: dark)');
    const apply = () => {
      const dark = theme === 'dark' || (theme === 'auto' && media.matches);
      document.documentElement.classList.toggle('dark', dark);
    };
    apply();
    media.addEventListener('change', apply);
    return () => media.removeEventListener('change', apply);
  }, [theme, isSimMode]);

  useEffect(() => {
    if (isSimMode) return;
    try {
      localStorage.setItem(SITE_LANG_KEY, lang);
    } catch {
      // ignore
    }
    document.documentElement.lang = lang;
  }, [lang, isSimMode]);

  if (isSimMode) {
    const simLangParam = params?.get('lang');
    const simThemeParam = params?.get('theme');
    const autoLogin = params?.get('autologin') === '1';
    const ownerMode = params?.get('owner') === '1';

    return (
      <RouterConsoleApp
        embedded={true}
        demoProtected={!ownerMode}
        initialLang={simLangParam === 'bn' || simLangParam === 'en' ? simLangParam : 'bn'}
        initialTheme={
          simThemeParam === 'light' || simThemeParam === 'dark' || simThemeParam === 'auto'
            ? simThemeParam
            : 'dark'
        }
        initialAuthenticated={autoLogin}
      />
    );
  }

  return (
    <ShowcaseLanding
      lang={lang}
      theme={theme}
      onChangeLang={setLang}
      onChangeTheme={setTheme}
    />
  );
}
