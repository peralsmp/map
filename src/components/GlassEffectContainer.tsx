import React, { useEffect, useRef, useState } from 'react';
import { useGlass } from '../context/GlassContext';

/**
 * Global hidden SVG filter registry for iOS 27 metaball proximity shape-blending.
 * Mounted once at the app root so buttons and dock pills share crisp GPU-composited
 * goo/surface-tension bridges without blurring foreground icons or labels.
 */
export const LiquidMetaballDefs: React.FC = () => (
  <svg
    aria-hidden="true"
    width="0"
    height="0"
    className="pointer-events-none fixed -left-[9999px] -top-[9999px]"
  >
    <defs>
      {/* Crisp metaball bridge for dock pill & tightly coupled buttons */}
      <filter id="ios27-liquid-goo" colorInterpolationFilters="sRGB">
        <feGaussianBlur in="SourceGraphic" stdDeviation="7.5" result="blur" />
        <feColorMatrix
          in="blur"
          type="matrix"
          values="1 0 0 0 0
                  0 1 0 0 0
                  0 0 1 0 0
                  0 0 0 22 -9"
          result="goo"
        />
        <feComposite in="SourceGraphic" in2="goo" operator="atop" />
      </filter>

      {/* Softer surface-tension bridge for neighboring floating control buttons */}
      <filter id="ios27-liquid-goo-soft" colorInterpolationFilters="sRGB">
        <feGaussianBlur in="SourceGraphic" stdDeviation="10" result="blur" />
        <feColorMatrix
          in="blur"
          type="matrix"
          values="1 0 0 0 0
                  0 1 0 0 0
                  0 0 1 0 0
                  0 0 0 20 -9.5"
          result="goo"
        />
        <feComposite in="SourceGraphic" in2="goo" operator="atop" />
      </filter>
    </defs>
  </svg>
);

interface DropletRect {
  x: number;
  y: number;
  w: number;
  h: number;
  r: number;
}

interface GlassEffectContainerProps {
  /** Axis direction along which neighboring buttons can pull together. */
  axis?: 'x' | 'y';
  /** Maximum gap (px) across which a subtle surface-tension bridge renders. */
  spacing?: number;
  className?: string;
  children: React.ReactNode;
}

/**
 * React equivalent of SwiftUI's GlassEffectContainer(spacing:).
 * Tracks child button bounds during hover/press/expand and paints an optical
 * metaball surface-tension meniscus bridge strictly behind neighboring buttons
 * (never affecting floating panels/windows or foreground icon sharpness).
 */
export const GlassEffectContainer: React.FC<GlassEffectContainerProps> = ({
  axis = 'x',
  spacing = 14,
  className = '',
  children,
}) => {
  const { isDark, settings } = useGlass();
  const containerRef = useRef<HTMLDivElement>(null);
  const [activeBridges, setActiveBridges] = useState<
    Array<{ x: number; y: number; w: number; h: number; r: number }>
  >([]);
  const [isEnergized, setIsEnergized] = useState(false);
  const [isHeld, setIsHeld] = useState(false);

  const stretchFactor = settings.stretchIntensity / 100;
  const active = isEnergized || isHeld;

  useEffect(() => {
    if (!isHeld) return;
    const onUp = () => {
      setIsHeld(false);
      setIsEnergized(false);
    };
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
    return () => {
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
    };
  }, [isHeld]);

  useEffect(() => {
    if (!active || stretchFactor <= 0.05) {
      setActiveBridges([]);
      return;
    }

    const container = containerRef.current;
    if (!container) return;

    const cRect = container.getBoundingClientRect();
    const els = Array.from(
      container.querySelectorAll<HTMLElement>('[data-glass-droplet="true"]')
    );
    if (els.length < 2) {
      setActiveBridges([]);
      return;
    }

    const rects: DropletRect[] = els.map((el) => {
      const r = el.getBoundingClientRect();
      return {
        x: r.left - cRect.left,
        y: r.top - cRect.top,
        w: r.width,
        h: r.height,
        r: Math.min(r.width, r.height) / 2,
      };
    });

    const bridges: DropletRect[] = [];
    for (let i = 0; i < rects.length - 1; i++) {
      const a = rects[i];
      const b = rects[i + 1];
      if (axis === 'x') {
        const gap = b.x - (a.x + a.w);
        if (gap >= -4 && gap <= spacing + 6) {
          const midH = Math.min(a.h, b.h) * (0.62 + 0.22 * stretchFactor);
          const midY = (a.y + a.h / 2 + (b.y + b.h / 2)) / 2 - midH / 2;
          bridges.push({
            x: a.x + a.w - 16,
            y: midY,
            w: Math.max(0, gap) + 32,
            h: midH,
            r: midH / 2,
          });
        }
      } else {
        const gap = b.y - (a.y + a.h);
        if (gap >= -4 && gap <= spacing + 6) {
          const midW = Math.min(a.w, b.w) * (0.62 + 0.22 * stretchFactor);
          const midX = (a.x + a.w / 2 + (b.x + b.w / 2)) / 2 - midW / 2;
          bridges.push({
            x: midX,
            y: a.y + a.h - 16,
            w: midW,
            h: Math.max(0, gap) + 32,
            r: midW / 2,
          });
        }
      }
    }

    setActiveBridges(bridges);
  }, [active, axis, spacing, stretchFactor]);

  const bridgeFill = isDark
    ? 'rgba(255, 255, 255, 0.30)'
    : 'rgba(255, 255, 255, 0.86)';

  return (
    <div
      ref={containerRef}
      onPointerDown={() => {
        setIsHeld(true);
        setIsEnergized(true);
      }}
      onPointerEnter={() => setIsEnergized(true)}
      onPointerLeave={() => {
        if (!isHeld) setIsEnergized(false);
      }}
      className={`relative ${className}`}
    >
      {/* Metaball proximity meniscus bridge layer (strictly behind crisp buttons) */}
      {stretchFactor > 0.05 && activeBridges.length > 0 && (
        <div
          aria-hidden="true"
          className="liquid-goo-layer-soft pointer-events-none absolute inset-0 z-0 transition-opacity duration-200"
          style={{
            opacity: active ? Math.min(0.88, 0.58 * stretchFactor + 0.26) : 0,
          }}
        >
          {activeBridges.map((bridge, idx) => (
            <div
              key={idx}
              style={{
                position: 'absolute',
                left: `${bridge.x}px`,
                top: `${bridge.y}px`,
                width: `${bridge.w}px`,
                height: `${bridge.h}px`,
                borderRadius: `${bridge.r}px`,
                background: bridgeFill,
                boxShadow: isDark
                  ? 'inset 0 1px 0 rgba(255,255,255,0.35), 0 4px 12px rgba(0,0,0,0.28)'
                  : 'inset 0 1px 0 rgba(255,255,255,0.92), 0 4px 12px rgba(15,23,42,0.08)',
              }}
            />
          ))}
        </div>
      )}

      <div className={`relative z-10 flex ${axis === 'y' ? 'flex-col items-center gap-2.5' : 'items-center gap-2.5'}`}>
        {children}
      </div>
    </div>
  );
};
