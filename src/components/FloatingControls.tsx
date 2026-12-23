import React from 'react';
import {
  Compass,
  Eye,
  Layers,
  LocateFixed,
  Minus,
  Moon,
  Plus,
  SlidersHorizontal,
  Sun,
} from 'lucide-react';
import { LiquidGlass } from './LiquidGlass';
import { GlassEffectContainer } from './GlassEffectContainer';
import { useGlass } from '../context/GlassContext';

interface FloatingControlsProps {
  heading: number;
  layersOpen: boolean;
  hideRightCluster?: boolean;
  onToggleLayers: () => void;
  onOpenStreetView: () => void;
  onLocateMe: () => void;
  onResetNorth: () => void;
  onZoomIn: () => void;
  onZoomOut: () => void;
}

export const FloatingControls: React.FC<FloatingControlsProps> = ({
  heading,
  layersOpen,
  hideRightCluster = false,
  onToggleLayers,
  onOpenStreetView,
  onLocateMe,
  onResetNorth,
  onZoomIn,
  onZoomOut,
}) => {
  const { isDark, setThemeMode, glassLabOpen, toggleGlassLab } = useGlass();

  return (
    <>
      {/* Top-right compact circular droplet pair with proximity merging bridge */}
      <div className="pointer-events-auto fixed right-3 top-[max(1rem,env(safe-area-inset-top))] z-30 sm:right-4 sm:top-4">
        <GlassEffectContainer axis="x" spacing={12}>
          <LiquidGlass
            variant="circle"
            radius={22}
            interactive
            accent={glassLabOpen ? 'blue' : 'none'}
            className="hidden h-11 w-11 sm:block"
          >
            <button
              type="button"
              onClick={toggleGlassLab}
              aria-label="Open Liquid Glass Lab"
              title="Glass Lab"
              className={`flex h-full w-full items-center justify-center rounded-full transition-colors ${
                glassLabOpen ? 'text-[#0a84ff] dark:text-white' : 'text-slate-800 dark:text-white/90'
              }`}
            >
              <SlidersHorizontal className="h-[18px] w-[18px]" strokeWidth={2.1} />
            </button>
          </LiquidGlass>

          <LiquidGlass variant="circle" radius={22} interactive className="h-11 w-11">
            <button
              type="button"
              onClick={() => setThemeMode(isDark ? 'light' : 'dark')}
              aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
              title={isDark ? 'Light mode' : 'Dark mode'}
              className="flex h-full w-full items-center justify-center rounded-full text-slate-800 dark:text-white/90"
            >
              {isDark ? (
                <Sun className="h-[18px] w-[18px]" strokeWidth={2.1} />
              ) : (
                <Moon className="h-[18px] w-[18px]" strokeWidth={2.1} />
              )}
            </button>
          </LiquidGlass>
        </GlassEffectContainer>
      </div>

      {/* Right-side vertical map utility droplet cluster — recedes smoothly when mobile sheet is raised */}
      <div
        className={`fixed bottom-[calc(94px+env(safe-area-inset-bottom))] right-3 z-20 transition-all duration-200 sm:pointer-events-auto sm:bottom-10 sm:right-4 sm:translate-x-0 sm:opacity-100 ${
          hideRightCluster
            ? 'pointer-events-none translate-x-12 opacity-0'
            : 'pointer-events-auto translate-x-0 opacity-100'
        }`}
      >
        <GlassEffectContainer axis="y" spacing={12}>
          <LiquidGlass
            variant="circle"
            radius={22}
            interactive
            accent={layersOpen ? 'blue' : 'none'}
            className="h-11 w-11"
          >
            <button
              type="button"
              onClick={onToggleLayers}
              aria-label="Map layers"
              title="Layers"
              className={`flex h-full w-full items-center justify-center rounded-full ${
                layersOpen ? 'text-[#0a84ff] dark:text-white' : 'text-slate-800 dark:text-white/90'
              }`}
            >
              <Layers className="h-[18px] w-[18px]" strokeWidth={2.1} />
            </button>
          </LiquidGlass>

          <LiquidGlass variant="circle" radius={22} interactive className="h-11 w-11">
            <button
              type="button"
              onClick={onOpenStreetView}
              aria-label="Open Street View"
              title="Street View"
              className="flex h-full w-full items-center justify-center rounded-full text-slate-800 dark:text-white/90"
            >
              <Eye className="h-[18px] w-[18px]" strokeWidth={2.1} />
            </button>
          </LiquidGlass>

          <LiquidGlass variant="circle" radius={22} interactive className="h-11 w-11">
            <button
              type="button"
              onClick={onLocateMe}
              aria-label="Center on my location"
              title="My location"
              className="flex h-full w-full items-center justify-center rounded-full text-[#0a84ff] dark:text-[#409cff]"
            >
              <LocateFixed className="h-[18px] w-[18px]" strokeWidth={2.1} />
            </button>
          </LiquidGlass>

        {Math.abs(heading) > 1 && (
          <LiquidGlass variant="circle" radius={22} interactive className="h-11 w-11">
            <button
              type="button"
              onClick={onResetNorth}
              aria-label="Reset map north"
              title="Reset north"
              className="flex h-full w-full items-center justify-center rounded-full text-rose-500"
            >
              <Compass
                className="h-5 w-5 transition-transform"
                style={{ transform: `rotate(${-heading}deg)` }}
              />
            </button>
          </LiquidGlass>
        )}

          {/* Stacked Zoom Capsule */}
          <LiquidGlass
            variant="capsule"
            radius={22}
            interactive
            className="hidden w-11 flex-col overflow-hidden sm:flex"
          >
            <div className="flex flex-col items-center">
              <button
                type="button"
                onClick={onZoomIn}
                aria-label="Zoom in"
                title="Zoom in"
                className="flex h-10 w-full items-center justify-center text-slate-800 transition-colors hover:bg-black/5 active:bg-black/10 dark:text-white dark:hover:bg-white/10"
              >
                <Plus className="h-[18px] w-[18px]" strokeWidth={2.2} />
              </button>
              <div className="h-px w-6 bg-slate-900/12 dark:bg-white/15" />
              <button
                type="button"
                onClick={onZoomOut}
                aria-label="Zoom out"
                title="Zoom out"
                className="flex h-10 w-full items-center justify-center text-slate-800 transition-colors hover:bg-black/5 active:bg-black/10 dark:text-white dark:hover:bg-white/10"
              >
                <Minus className="h-[18px] w-[18px]" strokeWidth={2.2} />
              </button>
            </div>
          </LiquidGlass>
        </GlassEffectContainer>
      </div>
    </>
  );
};
