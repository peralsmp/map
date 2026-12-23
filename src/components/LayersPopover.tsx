import React from 'react';
import {
  Bike,
  Car,
  Layers,
  Monitor,
  Moon,
  Mountain,
  Satellite,
  Sun,
  TrainFront,
  WifiOff,
  X,
  Map as MapIcon,
  Globe,
} from 'lucide-react';
import { LiquidGlass } from './LiquidGlass';
import { PWAInstallButton } from './PWAInstallButton';
import { useGlass } from '../context/GlassContext';
import { useIsMobile } from '../hooks/useIsMobile';
import type { GlassPreset, MapOverlayLayers, MapTypeOption, ThemeMode } from '../types/maps';

interface LayersPopoverProps {
  mapTypeId: MapTypeOption;
  overlays: MapOverlayLayers;
  onMapTypeChange: (type: MapTypeOption) => void;
  onToggleOverlay: (key: keyof MapOverlayLayers) => void;
  onOpenOfflineAreas: () => void;
  onClose: () => void;
}

const MAP_TYPES: Array<{ id: MapTypeOption; label: string; icon: React.ReactNode }> = [
  { id: 'roadmap', label: 'Default', icon: <MapIcon className="h-4 w-4" /> },
  { id: 'satellite', label: 'Satellite', icon: <Satellite className="h-4 w-4" /> },
  { id: 'hybrid', label: 'Hybrid', icon: <Globe className="h-4 w-4" /> },
  { id: 'terrain', label: 'Terrain', icon: <Mountain className="h-4 w-4" /> },
];

const GLASS_MODES: Array<{ id: GlassPreset; label: string }> = [
  { id: 'clear', label: 'More Clear' },
  { id: 'default', label: 'Default' },
  { id: 'tinted', label: 'More Tinted' },
];

const THEME_MODES: Array<{ id: ThemeMode; label: string; icon: React.ReactNode }> = [
  { id: 'auto', label: 'Auto', icon: <Monitor className="h-3.5 w-3.5" /> },
  { id: 'light', label: 'Light', icon: <Sun className="h-3.5 w-3.5" /> },
  { id: 'dark', label: 'Dark', icon: <Moon className="h-3.5 w-3.5" /> },
];

export const LayersPopover: React.FC<LayersPopoverProps> = ({
  mapTypeId,
  overlays,
  onMapTypeChange,
  onToggleOverlay,
  onOpenOfflineAreas,
  onClose,
}) => {
  const { settings, setPreset, themeMode, setThemeMode } = useGlass();
  const isMobile = useIsMobile();

  const inner = (
    <div className="px-4 pb-4 pt-1 sm:p-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-white">
          <Layers className="h-4 w-4 text-[#0a84ff] dark:text-[#409cff]" />
          <span>Map Layers & Style</span>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close layers"
          className="flex h-10 w-10 items-center justify-center rounded-full text-slate-600 hover:bg-black/6 dark:text-white/75 dark:hover:bg-white/10 sm:h-7 sm:w-7"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Map Base Type */}
      <div className="mt-3.5">
        <div className="text-[11px] font-semibold text-slate-500 dark:text-white/55">
          Map type
        </div>
        <div className="mt-2 grid grid-cols-4 gap-1.5">
          {MAP_TYPES.map((t) => {
            const active = mapTypeId === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => onMapTypeChange(t.id)}
                className={`flex min-h-[54px] flex-col items-center justify-center gap-1 rounded-2xl py-2.5 text-[11px] font-semibold transition-all ${
                  active
                    ? 'bg-[#0a84ff] text-white shadow-sm dark:bg-[#409cff]'
                    : 'bg-slate-900/6 text-slate-700 hover:bg-slate-900/12 dark:bg-white/8 dark:text-white/80 dark:hover:bg-white/14'
                }`}
              >
                {t.icon}
                <span>{t.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Live Map Overlays */}
      <div className="mt-4">
        <div className="text-[11px] font-semibold text-slate-500 dark:text-white/55">
          Live overlays
        </div>
        <div className="mt-2 grid grid-cols-3 gap-1.5">
          {[
            { key: 'traffic' as const, label: 'Traffic', icon: <Car className="h-3.5 w-3.5" /> },
            { key: 'transit' as const, label: 'Transit', icon: <TrainFront className="h-3.5 w-3.5" /> },
            { key: 'bicycling' as const, label: 'Cycling', icon: <Bike className="h-3.5 w-3.5" /> },
          ].map((item) => {
            const active = overlays[item.key];
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => onToggleOverlay(item.key)}
                className={`flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-semibold transition-all ${
                  active
                    ? 'bg-[#0a84ff]/15 text-[#0a84ff] ring-1 ring-[#0a84ff]/35 dark:bg-[#409cff]/25 dark:text-white'
                    : 'bg-slate-900/6 text-slate-700 hover:bg-slate-900/12 dark:bg-white/8 dark:text-white/80 dark:hover:bg-white/14'
                }`}
              >
                {item.icon}
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Appearance Theme */}
      <div className="mt-4">
        <div className="text-[11px] font-semibold text-slate-500 dark:text-white/55">
          Appearance
        </div>
        <div className="mt-2 grid grid-cols-3 gap-1 rounded-2xl bg-slate-900/6 p-1 dark:bg-white/8">
          {THEME_MODES.map((m) => {
            const active = themeMode === m.id;
            return (
              <button
                key={m.id}
                type="button"
                onClick={() => setThemeMode(m.id)}
                className={`flex min-h-[38px] items-center justify-center gap-1.5 rounded-xl py-1.5 text-xs font-semibold transition-all ${
                  active
                    ? 'bg-white text-slate-900 shadow-sm dark:bg-white/20 dark:text-white'
                    : 'text-slate-600 hover:text-slate-900 dark:text-white/65 dark:hover:text-white'
                }`}
              >
                {m.icon}
                <span>{m.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Quick Liquid Glass Preset */}
      <div className="mt-4">
        <div className="text-[11px] font-semibold text-slate-500 dark:text-white/55">
          Liquid glass preset
        </div>
        <div className="mt-2 grid grid-cols-3 gap-1 rounded-2xl bg-slate-900/6 p-1 dark:bg-white/8">
          {GLASS_MODES.map((g) => {
            const active = settings.preset === g.id;
            return (
              <button
                key={g.id}
                type="button"
                onClick={() => setPreset(g.id)}
                className={`min-h-[38px] rounded-xl py-1.5 text-[11px] font-semibold transition-all ${
                  active
                    ? 'bg-white text-slate-900 shadow-sm dark:bg-white/20 dark:text-white'
                    : 'text-slate-600 hover:text-slate-900 dark:text-white/65 dark:hover:text-white'
                }`}
              >
                {g.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Offline Areas shortcut & Install App */}
      <div className="mt-4 space-y-2 border-t border-slate-900/8 pt-3 dark:border-white/10">
        <button
          type="button"
          onClick={onOpenOfflineAreas}
          className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-2xl bg-slate-900/6 text-xs font-semibold text-slate-800 transition-colors hover:bg-slate-900/12 dark:bg-white/10 dark:text-white dark:hover:bg-white/16"
        >
          <WifiOff className="h-3.5 w-3.5 text-[#0a84ff] dark:text-[#409cff]" />
          <span>Offline areas & guides</span>
        </button>
        <PWAInstallButton />
      </div>
    </div>
  );

  if (isMobile) {
    return inner;
  }

  return (
    <LiquidGlass
      variant="panel"
      radius={26}
      tintOverride={38}
      className="animate-glass-in pointer-events-auto w-[310px] overflow-hidden"
    >
      {inner}
    </LiquidGlass>
  );
};
