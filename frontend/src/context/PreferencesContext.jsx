import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';

const PreferencesContext = createContext(null);

const KEYS = {
  theme: 'theme',
  compact: 'ecoreward_compact_layout',
  reduceMotion: 'ecoreward_reduce_motion',
  haptics: 'ecoreward_haptics',
  textScale: 'ecoreward_text_scale'
};

const read = (key, fallback) => {
  try {
    const value = localStorage.getItem(key);
    return value === null ? fallback : value;
  } catch {
    return fallback;
  }
};

const write = (key, value) => {
  try {
    localStorage.setItem(key, String(value));
  } catch {
    // Private browsing / disabled storage: keep the preference in memory only.
  }
};

/**
 * Centralises device/theme preferences so the desktop navbar, mobile header
 * and any future control stay in sync across iOS, Android and laptop views.
 */
export const PreferencesProvider = ({ children }) => {
  const [theme, setTheme] = useState(() => read(KEYS.theme, 'light') === 'dark' ? 'dark' : 'light');
  const [compact, setCompact] = useState(() => read(KEYS.compact, 'false') === 'true');
  const [reduceMotion, setReduceMotion] = useState(() => read(KEYS.reduceMotion, 'false') === 'true');
  const [haptics, setHaptics] = useState(() => read(KEYS.haptics, 'on') !== 'off');
  const [textScale, setTextScale] = useState(() => read(KEYS.textScale, 'normal') === 'large' ? 'large' : 'normal');

  useEffect(() => {
    write(KEYS.theme, theme);
    document.documentElement.classList.toggle('dark', theme === 'dark');
  }, [theme]);

  useEffect(() => {
    write(KEYS.compact, compact);
    document.documentElement.classList.toggle('compact-mode', compact);
  }, [compact]);

  useEffect(() => {
    write(KEYS.reduceMotion, reduceMotion);
    document.documentElement.classList.toggle('reduce-motion', reduceMotion);
  }, [reduceMotion]);

  useEffect(() => {
    write(KEYS.haptics, haptics ? 'on' : 'off');
  }, [haptics]);

  useEffect(() => {
    write(KEYS.textScale, textScale);
    document.documentElement.classList.toggle('large-text', textScale === 'large');
  }, [textScale]);

  const value = useMemo(() => ({
    theme,
    isDark: theme === 'dark',
    setTheme,
    toggleTheme: () => setTheme((current) => current === 'dark' ? 'light' : 'dark'),
    compact,
    setCompact,
    reduceMotion,
    setReduceMotion,
    haptics,
    setHaptics,
    textScale,
    setTextScale
  }), [theme, compact, reduceMotion, haptics, textScale]);

  return (
    <PreferencesContext.Provider value={value}>
      {children}
    </PreferencesContext.Provider>
  );
};

const FALLBACK_PREFERENCES = {
  theme: 'light',
  isDark: false,
  setTheme: () => {},
  toggleTheme: () => {},
  compact: false,
  setCompact: () => {},
  reduceMotion: false,
  setReduceMotion: () => {},
  haptics: true,
  setHaptics: () => {},
  textScale: 'normal',
  setTextScale: () => {}
};

export const usePreferences = () => useContext(PreferencesContext) || FALLBACK_PREFERENCES;
