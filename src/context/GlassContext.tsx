import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { GLASS_PRESETS, detectSVGFilterSupport } from '../lib/displacementUtils';
import type { GlassPreset, GlassSettings, ThemeMode } from '../types/maps';

const GLASS_STORAGE_KEY = 'liquid-maps-glass-settings-v1';
const THEME_STORAGE_KEY = 'liquid-maps-theme-mode-v1';

interface GlassContextValue {
  settings: GlassSettings;
  setPreset: (preset: GlassPreset) => void;
  updateSetting: <K extends keyof GlassSettings>(key: K, value: GlassSettings[K]) => void;
  resetSettings: () => void;
  themeMode: ThemeMode;
  setThemeMode: (mode: ThemeMode) => void;
  isDark: boolean;
  svgFilterSupported: boolean;
  glassLabOpen: boolean;
  setGlassLabOpen: (open: boolean) => void;
  toggleGlassLab: () => void;
}

const GlassContext = createContext<GlassContextValue | null>(null);

function loadStoredSettings(): GlassSettings {
  try {
    const raw = localStorage.getItem(GLASS_STORAGE_KEY);
    if (!raw) return GLASS_PRESETS.clear;
    const parsed = JSON.parse(raw) as Partial<GlassSettings>;
    const basePreset = parsed.preset && GLASS_PRESETS[parsed.preset] ? parsed.preset : 'clear';
    return { ...GLASS_PRESETS[basePreset], ...parsed, debugMap: false };
  } catch {
    return GLASS_PRESETS.clear;
  }
}

function loadStoredTheme(): ThemeMode {
  try {
    const raw = localStorage.getItem(THEME_STORAGE_KEY);
    if (raw === 'light' || raw === 'dark' || raw === 'auto') return raw;
  } catch {
    // ignore storage errors
  }
  return 'auto';
}

export const GlassProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [settings, setSettings] = useState<GlassSettings>(loadStoredSettings);
  const [themeMode, setThemeModeState] = useState<ThemeMode>(loadStoredTheme);
  const [systemPrefersDark, setSystemPrefersDark] = useState<boolean>(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return false;
    return window.matchMedia('(prefers-color-scheme: dark)').matches;
  });
  const [glassLabOpen, setGlassLabOpen] = useState(false);

  const svgFilterSupported = useMemo(() => detectSVGFilterSupport(), []);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const handler = (event: MediaQueryListEvent) => setSystemPrefersDark(event.matches);
    mq.addEventListener('change', handler);
    return () => mq.removeEventListener('change', handler);
  }, []);

  const isDark = themeMode === 'auto' ? systemPrefersDark : themeMode === 'dark';

  // Sync Tailwind .dark class on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (isDark) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [isDark]);

  // Persist glass tuning settings (excluding transient debugMap)
  useEffect(() => {
    try {
      const toStore = { ...settings, debugMap: false };
      localStorage.setItem(GLASS_STORAGE_KEY, JSON.stringify(toStore));
    } catch {
      // ignore storage errors
    }
  }, [settings]);

  // Persist theme mode
  useEffect(() => {
    try {
      localStorage.setItem(THEME_STORAGE_KEY, themeMode);
    } catch {
      // ignore storage errors
    }
  }, [themeMode]);

  const setPreset = useCallback((preset: GlassPreset) => {
    setSettings((prev) => ({ ...GLASS_PRESETS[preset], debugMap: prev.debugMap }));
  }, []);

  const updateSetting = useCallback(
    <K extends keyof GlassSettings>(key: K, value: GlassSettings[K]) => {
      setSettings((prev) => ({ ...prev, [key]: value }));
    },
    []
  );

  const resetSettings = useCallback(() => {
    setSettings({ ...GLASS_PRESETS.clear });
  }, []);

  const setThemeMode = useCallback((mode: ThemeMode) => {
    setThemeModeState(mode);
  }, []);

  const toggleGlassLab = useCallback(() => {
    setGlassLabOpen((v) => !v);
  }, []);

  const value = useMemo<GlassContextValue>(
    () => ({
      settings,
      setPreset,
      updateSetting,
      resetSettings,
      themeMode,
      setThemeMode,
      isDark,
      svgFilterSupported,
      glassLabOpen,
      setGlassLabOpen,
      toggleGlassLab,
    }),
    [
      settings,
      setPreset,
      updateSetting,
      resetSettings,
      themeMode,
      setThemeMode,
      isDark,
      svgFilterSupported,
      glassLabOpen,
      toggleGlassLab,
    ]
  );

  return <GlassContext.Provider value={value}>{children}</GlassContext.Provider>;
};

export function useGlass(): GlassContextValue {
  const ctx = useContext(GlassContext);
  if (!ctx) throw new Error('useGlass must be used within GlassProvider');
  return ctx;
}
