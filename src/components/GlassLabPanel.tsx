import React from 'react';
import { Eye, Moon, RotateCcw, SlidersHorizontal, Sun, X } from 'lucide-react';
import { LiquidGlass } from './LiquidGlass';
import { useGlass } from '../context/GlassContext';
import { useIsMobile } from '../hooks/useIsMobile';
import type { GlassPreset } from '../types/maps';

interface GlassLabPanelProps {
  onClose: () => void;
}

const PRESETS: Array<{ id: GlassPreset; label: string; note: string }> = [
  { id: 'clear', label: 'More Clear', note: '0px blur' },
  { id: 'default', label: 'Default', note: 'Balanced' },
  { id: 'tinted', label: 'More Tinted', note: 'Readable' },
];

const SliderRow: React.FC<{
  label: string;
  value: number;
  displayValue: string;
  min: number;
  max: number;
  step?: number;
  onChange: (value: number) => void;
}> = ({ label, value, displayValue, min, max, step = 1, onChange }) => (
  <div className="space-y-2">
    <div className="flex items-center justify-between text-xs">
      <span className="font-medium text-slate-700 dark:text-white/80">{label}</span>
      <span className="font-mono-tabular text-[11px] font-semibold text-slate-900 dark:text-white">
        {displayValue}
      </span>
    </div>
    <input
      type="range"
      min={min}
      max={max}
      step={step}
      value={value}
      onChange={(e) => onChange(parseFloat(e.target.value))}
      className="glass-slider"
    />
  </div>
);

export const GlassLabPanel: React.FC<GlassLabPanelProps> = ({ onClose }) => {
  const {
    settings,
    setPreset,
    updateSetting,
    resetSettings,
    isDark,
    setThemeMode,
    svgFilterSupported,
  } = useGlass();
  const isMobile = useIsMobile();

  const inner = (
    <div className="px-4 pb-4 pt-1 sm:p-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-white">
          <SlidersHorizontal className="h-4 w-4 text-[#0a84ff] dark:text-[#409cff]" />
          <span>Liquid Glass Lab</span>
        </div>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => setThemeMode(isDark ? 'light' : 'dark')}
            aria-label="Toggle Light or Dark preview"
            title="Toggle Light / Dark"
            className="flex h-10 w-10 items-center justify-center rounded-full text-slate-600 hover:bg-black/6 dark:text-white/75 dark:hover:bg-white/10 sm:h-7 sm:w-7"
          >
            {isDark ? <Sun className="h-4 w-4 sm:h-3.5 sm:w-3.5" /> : <Moon className="h-4 w-4 sm:h-3.5 sm:w-3.5" />}
          </button>
          <button
            type="button"
            onClick={resetSettings}
            aria-label="Reset optical settings"
            title="Reset"
            className="flex h-10 w-10 items-center justify-center rounded-full text-slate-600 hover:bg-black/6 dark:text-white/75 dark:hover:bg-white/10 sm:h-7 sm:w-7"
          >
            <RotateCcw className="h-4 w-4 sm:h-3.5 sm:w-3.5" />
          </button>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Glass Lab"
            className="flex h-10 w-10 items-center justify-center rounded-full text-slate-600 hover:bg-black/6 dark:text-white/75 dark:hover:bg-white/10 sm:h-7 sm:w-7"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Presets matching reference sheet */}
      <div className="mt-3 grid grid-cols-3 gap-1.5 rounded-2xl bg-slate-900/6 p-1 dark:bg-white/8">
        {PRESETS.map((p) => {
          const active = settings.preset === p.id;
          return (
            <button
              key={p.id}
              type="button"
              onClick={() => setPreset(p.id)}
              className={`min-h-[44px] rounded-xl px-1.5 py-2 text-center transition-all ${
                active
                  ? 'bg-white text-slate-900 shadow-sm dark:bg-white/22 dark:text-white'
                  : 'text-slate-600 hover:text-slate-900 dark:text-white/65 dark:hover:text-white'
              }`}
            >
              <div className="text-[11px] font-semibold leading-tight">{p.label}</div>
              <div className="mt-0.5 text-[10px] opacity-65">{p.note}</div>
            </button>
          );
        })}
      </div>

      {/* Real-time optical sliders */}
      <div className="mt-4 space-y-3.5">
        <SliderRow
          label="Refraction strength"
          value={settings.strength}
          displayValue={`${Math.round(settings.strength)}`}
          min={0}
          max={120}
          onChange={(v) => updateSetting('strength', v)}
        />
        <SliderRow
          label="Meniscus depth"
          value={settings.depth}
          displayValue={`${settings.depth.toFixed(0)} px`}
          min={2}
          max={24}
          onChange={(v) => updateSetting('depth', v)}
        />
        <SliderRow
          label="Optical blur"
          value={settings.blur}
          displayValue={`${settings.blur.toFixed(1)} px`}
          min={0}
          max={8}
          step={0.2}
          onChange={(v) => updateSetting('blur', v)}
        />
        <SliderRow
          label="Chromatic aberration"
          value={settings.chromaticAberration}
          displayValue={settings.chromaticAberration.toFixed(1)}
          min={0}
          max={6}
          step={0.2}
          onChange={(v) => updateSetting('chromaticAberration', v)}
        />
        <SliderRow
          label="Specular reflection"
          value={settings.specularIntensity}
          displayValue={`${Math.round(settings.specularIntensity)}%`}
          min={0}
          max={100}
          onChange={(v) => updateSetting('specularIntensity', v)}
        />
        <SliderRow
          label="Rim brightness"
          value={settings.rimBrightness}
          displayValue={`${Math.round(settings.rimBrightness)}%`}
          min={10}
          max={100}
          onChange={(v) => updateSetting('rimBrightness', v)}
        />
        <SliderRow
          label="Surface tint"
          value={settings.tintOpacity}
          displayValue={`${Math.round(settings.tintOpacity)}%`}
          min={2}
          max={80}
          onChange={(v) => updateSetting('tintOpacity', v)}
        />
        <SliderRow
          label="Button stretch"
          value={settings.stretchIntensity}
          displayValue={`${Math.round(settings.stretchIntensity)}%`}
          min={0}
          max={100}
          onChange={(v) => updateSetting('stretchIntensity', v)}
        />
      </div>

      {/* Debug displacement map toggle + renderer capability */}
      <div className="mt-4 flex items-center justify-between border-t border-slate-900/8 pt-3 dark:border-white/10">
        <button
          type="button"
          onClick={() => updateSetting('debugMap', !settings.debugMap)}
          className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-xl px-3 py-1.5 text-[11px] font-semibold transition-colors ${
            settings.debugMap
              ? 'bg-[#0a84ff] text-white'
              : 'bg-slate-900/6 text-slate-700 hover:bg-slate-900/12 dark:bg-white/10 dark:text-white/80'
          }`}
        >
          <Eye className="h-3.5 w-3.5" />
          <span>{settings.debugMap ? 'Hide lens map' : 'Inspect lens map'}</span>
        </button>

        <span className="text-[10px] font-medium text-slate-500 dark:text-white/50">
          {svgFilterSupported ? 'SVG refraction' : 'CSS rim fallback'}
        </span>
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
      tintOverride={32}
      className="animate-glass-in pointer-events-auto w-[304px] overflow-hidden"
    >
      {inner}
    </LiquidGlass>
  );
};
