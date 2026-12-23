import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Bookmark, Compass, Layers, Navigation, SlidersHorizontal } from 'lucide-react';
import { LiquidGlass } from './LiquidGlass';
import { useGlass } from '../context/GlassContext';
import { getDisplacementFilter } from '../lib/displacementUtils';
import type { ActiveTab } from '../types/maps';

interface FloatingTabDockProps {
  activeTab: ActiveTab;
  layersOpen: boolean;
  onSelectTab: (tab: ActiveTab) => void;
  onToggleLayers: () => void;
  onToggleGlassLab: () => void;
}

const TAB_COUNT = 5;

/**
 * Floating iOS 27 Liquid Glass bottom tab dock featuring:
 * - Compact single-tab droplet pill with restrained viscous stretch (never swallows neighboring tabs)
 * - Real optical Liquid Glass lens layer floating ABOVE the icons so icons refract & shimmer
 *   beneath the pill's curved meniscus edges as it glides or scrubs across the dock
 * - Interactive thumb/pointer drag-to-scrub with finger-tracking internal illumination
 */
export const FloatingTabDock: React.FC<FloatingTabDockProps> = ({
  activeTab,
  layersOpen,
  onSelectTab,
  onToggleLayers,
  onToggleGlassLab,
}) => {
  const { glassLabOpen, isDark, settings, svgFilterSupported } = useGlass();
  const trackRef = useRef<HTMLDivElement>(null);
  const stretchTimerRef = useRef<number | null>(null);
  const prevIndexRef = useRef<number>(0);
  const [trackSize, setTrackSize] = useState<{ w: number; h: number }>({ w: 378, h: 50 });

  useEffect(() => {
    const el = trackRef.current;
    if (!el) return;
    const measure = () => {
      const r = el.getBoundingClientRect();
      if (r.width > 0 && r.height > 0) {
        setTrackSize({ w: Math.round(r.width), h: Math.round(r.height) });
      }
    };
    measure();
    if (typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const items: Array<{
    id: string;
    label: string;
    active: boolean;
    icon: React.ReactNode;
    onClick: () => void;
  }> = [
    {
      id: 'explore',
      label: 'Explore',
      active: activeTab === 'explore' || activeTab === null,
      icon: <Compass className="h-[19px] w-[19px]" strokeWidth={2.1} />,
      onClick: () => onSelectTab('explore'),
    },
    {
      id: 'directions',
      label: 'Routes',
      active: activeTab === 'directions',
      icon: <Navigation className="h-[19px] w-[19px]" strokeWidth={2.1} />,
      onClick: () => onSelectTab('directions'),
    },
    {
      id: 'saved',
      label: 'Saved',
      active: activeTab === 'saved',
      icon: <Bookmark className="h-[19px] w-[19px]" strokeWidth={2.1} />,
      onClick: () => onSelectTab('saved'),
    },
    {
      id: 'layers',
      label: 'Layers',
      active: layersOpen,
      icon: <Layers className="h-[19px] w-[19px]" strokeWidth={2.1} />,
      onClick: onToggleLayers,
    },
    {
      id: 'lab',
      label: 'Glass',
      active: glassLabOpen,
      icon: <SlidersHorizontal className="h-[19px] w-[19px]" strokeWidth={2.1} />,
      onClick: onToggleGlassLab,
    },
  ];

  const activeIndex = Math.max(
    0,
    items.findIndex((i) => i.active)
  );

  // Percentage coordinates inside the 5-tab track (each tab is 20% wide)
  const [pillLeft, setPillLeft] = useState(activeIndex * 20);
  const [pillRight, setPillRight] = useState((TAB_COUNT - activeIndex - 1) * 20);
  const [movingDir, setMovingDir] = useState<'left' | 'right' | 'none'>('none');
  const [isStretching, setIsStretching] = useState(false);
  const [isScrubbing, setIsScrubbing] = useState(false);
  const [dragCenterPct, setDragCenterPct] = useState<number | null>(null);
  const [touchGlowX, setTouchGlowX] = useState(50);

  const elasticity = settings.stretchIntensity / 100;

  // Compact restrained stretch when switching tabs
  useEffect(() => {
    const prev = prevIndexRef.current;
    if (prev !== activeIndex) {
      const dir = activeIndex > prev ? 'right' : 'left';
      setMovingDir(dir);
      setIsStretching(true);

      const targetLeft = activeIndex * 20;
      const targetRight = (TAB_COUNT - 1 - activeIndex) * 20;

      if (stretchTimerRef.current) window.clearTimeout(stretchTimerRef.current);
      setPillLeft(targetLeft);
      setPillRight(targetRight);
      if (elasticity > 0.08) {
        stretchTimerRef.current = window.setTimeout(() => setIsStretching(false), 300);
      } else {
        setIsStretching(false);
      }

      prevIndexRef.current = activeIndex;
    }
  }, [activeIndex, elasticity]);

  useEffect(() => {
    return () => {
      if (stretchTimerRef.current) window.clearTimeout(stretchTimerRef.current);
    };
  }, []);

  const dragStartRef = useRef<{ x: number; active: boolean } | null>(null);
  const scrubbingRef = useRef(false);
  const activeIndexRef = useRef(activeIndex);
  const itemsRef = useRef(items);
  activeIndexRef.current = activeIndex;
  itemsRef.current = items;

  useEffect(() => {
    const handleMove = (e: PointerEvent) => {
      const track = trackRef.current;
      const start = dragStartRef.current;
      if (!track || !start) return;
      const dx = Math.abs(e.clientX - start.x);
      if (!scrubbingRef.current && dx > 6) {
        scrubbingRef.current = true;
        setIsScrubbing(true);
      }
      if (scrubbingRef.current) {
        const rect = track.getBoundingClientRect();
        const rawPct = ((e.clientX - rect.left) / rect.width) * 100;
        const pct = Math.max(0, Math.min(100, rawPct));
        setTouchGlowX(Math.max(8, Math.min(92, pct)));
        setDragCenterPct(pct);
      }
    };

    const handleUp = (e: PointerEvent) => {
      const start = dragStartRef.current;
      if (!start) return;
      const wasScrubbing = scrubbingRef.current;
      dragStartRef.current = null;
      scrubbingRef.current = false;
      setIsScrubbing(false);
      setDragCenterPct(null);

      if (wasScrubbing && trackRef.current) {
        const rect = trackRef.current.getBoundingClientRect();
        const pct = Math.max(0, Math.min(99.9, ((e.clientX - rect.left) / rect.width) * 100));
        const idx = Math.floor((pct / 100) * TAB_COUNT);
        const target = itemsRef.current[idx];
        if (target && idx !== activeIndexRef.current) {
          target.onClick();
        } else {
          setPillLeft(activeIndexRef.current * 20);
          setPillRight((TAB_COUNT - 1 - activeIndexRef.current) * 20);
        }
      }
    };

    window.addEventListener('pointermove', handleMove, { passive: true });
    window.addEventListener('pointerup', handleUp);
    window.addEventListener('pointercancel', handleUp);
    return () => {
      window.removeEventListener('pointermove', handleMove);
      window.removeEventListener('pointerup', handleUp);
      window.removeEventListener('pointercancel', handleUp);
    };
  }, []);

  const handleTrackPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    const track = trackRef.current;
    if (!track) return;
    const rect = track.getBoundingClientRect();
    const pct = Math.max(0, Math.min(100, ((e.clientX - rect.left) / rect.width) * 100));
    setTouchGlowX(pct);
    dragStartRef.current = { x: e.clientX, active: true };
  };

  // Keep pill length strictly locked to 1 tab slot (20% wide) while dragging/scrubbing
  let renderLeft = pillLeft;
  let renderRight = pillRight;
  if (isScrubbing && dragCenterPct !== null) {
    const halfWidth = 10;
    const clampedCenter = Math.max(halfWidth, Math.min(100 - halfWidth, dragCenterPct));
    renderLeft = clampedCenter - halfWidth;
    renderRight = 100 - (clampedCenter + halfWidth);
  }

  const widthPct = Math.max(20, 100 - renderLeft - renderRight);
  const dropletActive = (isStretching || isScrubbing) && elasticity > 0.05;

  // Subtle chromatic-free crystal lens overlay: razor-sharp icon/label at rest,
  // gentle Liquid Glass edge refraction as the pill glides/scrubs across tabs.
  const lensBackdropStyle = useMemo<React.CSSProperties>(() => {
    const pillPxW = Math.max(54, Math.round((trackSize.w * widthPct) / 100));
    const pillPxH = Math.max(42, Math.round(trackSize.h));
    if (svgFilterSupported && dropletActive) {
      const strength = Math.round(Math.max(8, Math.min(14, settings.strength * 0.2)));
      const filterUrl = getDisplacementFilter({
        width: pillPxW,
        height: pillPxH,
        radius: Math.floor(pillPxH / 2),
        depth: 3,
        strength,
        chromaticAberration: 0,
      });
      const filter = `url('${filterUrl}') brightness(1.1) saturate(1.18)`;
      return { backdropFilter: filter, WebkitBackdropFilter: filter };
    }
    const filter = dropletActive
      ? 'brightness(1.1) saturate(1.18)'
      : 'brightness(1.06) saturate(1.12)';
    return { backdropFilter: filter, WebkitBackdropFilter: filter };
  }, [
    trackSize.w,
    trackSize.h,
    widthPct,
    svgFilterSupported,
    settings.strength,
    dropletActive,
  ]);

  // Subtle crystal base backing behind icons (clearer, never milky opaque white)
  const pillBaseBg = isDark
    ? dropletActive
      ? 'linear-gradient(180deg, rgba(255,255,255,0.16) 0%, rgba(255,255,255,0.06) 100%)'
      : 'linear-gradient(180deg, rgba(255,255,255,0.12) 0%, rgba(255,255,255,0.04) 100%)'
    : dropletActive
      ? 'linear-gradient(180deg, rgba(255,255,255,0.58) 0%, rgba(255,255,255,0.34) 100%)'
      : 'linear-gradient(180deg, rgba(255,255,255,0.68) 0%, rgba(255,255,255,0.42) 100%)';

  const leftCurve =
    movingDir === 'left'
      ? 'cubic-bezier(0.22, 1.42, 0.36, 1)'
      : 'cubic-bezier(0.42, 0, 0.22, 1.32)';
  const rightCurve =
    movingDir === 'right'
      ? 'cubic-bezier(0.22, 1.42, 0.36, 1)'
      : 'cubic-bezier(0.42, 0, 0.22, 1.32)';

  const pillTransition = isScrubbing
    ? 'transform 140ms ease, box-shadow 140ms ease'
    : `left ${movingDir === 'left' ? 220 : 300}ms ${leftCurve}, right ${
        movingDir === 'right' ? 220 : 300
      }ms ${rightCurve}, transform 280ms cubic-bezier(0.34, 1.48, 0.64, 1), box-shadow 200ms ease`;

  const pillTransform = dropletActive
    ? `scaleY(${(1 + 0.05 * elasticity).toFixed(3)})`
    : 'scaleY(1)';

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-[max(0.75rem,env(safe-area-inset-bottom))] z-30 flex justify-center px-3 sm:bottom-5 sm:px-4">
      <LiquidGlass
        variant="dock"
        radius={34}
        className="pointer-events-auto h-[62px] w-full max-w-[390px] p-1.5"
      >
        <div
          ref={trackRef}
          onPointerDown={handleTrackPointerDown}
          className="relative grid h-full grid-cols-5 items-center touch-none select-none"
        >
          {/* Layer 0: Subtle translucent backing tint under the active tab */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute bottom-[1px] top-[1px] rounded-[26px]"
            style={{
              left: `${renderLeft}%`,
              right: `${renderRight}%`,
              background: pillBaseBg,
              transform: pillTransform,
              transition: pillTransition,
            }}
          />

          {/* Layer 1: Crisp Icons & Labels */}
          {items.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={item.onClick}
              aria-current={item.active ? 'page' : undefined}
              className={`relative z-10 flex h-full min-h-[44px] flex-col items-center justify-center gap-0.5 rounded-[24px] transition-all duration-150 ${
                item.active
                  ? 'scale-[1.03] text-[#0a84ff] dark:text-[#ff453a]'
                  : 'text-slate-700 hover:text-slate-950 dark:text-white/82 dark:hover:text-white'
              }`}
            >
              {item.icon}
              <span className="text-[10px] font-semibold tracking-tight">{item.label}</span>
            </button>
          ))}

          {/* Layer 2: Clean Crystal Liquid Glass Lens OVER the icons — pure white Fresnel reflection, zero chromatic aberration */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute bottom-[1px] top-[1px] z-20 overflow-hidden rounded-[26px]"
            style={{
              left: `${renderLeft}%`,
              right: `${renderRight}%`,
              transform: pillTransform,
              transition: pillTransition,
              ...lensBackdropStyle,
              boxShadow: isDark
                ? dropletActive
                  ? '0 0 0 0.5px rgba(255,255,255,0.28), inset 0 1px 1px rgba(255,255,255,0.58), inset 0 -1px 1px rgba(255,255,255,0.20), 0 6px 16px rgba(0,0,0,0.32)'
                  : '0 0 0 0.5px rgba(255,255,255,0.20), inset 0 1px 0.5px rgba(255,255,255,0.42), inset 0 -1px 0.5px rgba(255,255,255,0.14), 0 2px 8px rgba(0,0,0,0.22)'
                : dropletActive
                  ? '0 0 0 0.5px rgba(15,23,42,0.08), inset 0 1.25px 1px rgba(255,255,255,0.96), inset 0 -1px 1px rgba(15,23,42,0.09), 0 6px 16px rgba(15,23,42,0.13)'
                  : '0 0 0 0.5px rgba(15,23,42,0.06), inset 0 1px 0.5px rgba(255,255,255,0.90), inset 0 -1px 0.5px rgba(15,23,42,0.06), 0 2px 8px rgba(15,23,42,0.07)',
            }}
          >
            {/* Delicate curved top crystal reflection arc */}
            <div
              className="absolute inset-x-2 top-[1px] h-[38%] rounded-t-[24px]"
              style={{
                background: isDark
                  ? 'linear-gradient(180deg, rgba(255,255,255,0.20) 0%, rgba(255,255,255,0.03) 58%, rgba(255,255,255,0) 100%)'
                  : 'linear-gradient(180deg, rgba(255,255,255,0.48) 0%, rgba(255,255,255,0.09) 55%, rgba(255,255,255,0) 100%)',
              }}
            />
            {/* Soft finger-tracking internal light shimmer when scrubbing or switching */}
            <div
              className="absolute inset-0 transition-opacity duration-200"
              style={{
                opacity: dropletActive ? 0.65 : 0,
                background: isDark
                  ? `radial-gradient(circle at ${touchGlowX}% 45%, rgba(255,255,255,0.26), rgba(255,255,255,0) 68%)`
                  : `radial-gradient(circle at ${touchGlowX}% 45%, rgba(255,255,255,0.58), rgba(255,255,255,0) 72%)`,
              }}
            />
          </div>
        </div>
      </LiquidGlass>
    </div>
  );
};
