import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useGlass } from '../context/GlassContext';
import { getDisplacementFilter, getDisplacementMap } from '../lib/displacementUtils';

interface LiquidGlassProps extends React.HTMLAttributes<HTMLDivElement> {
  /** Corner border radius in pixels (default 28). */
  radius?: number;
  /** Optional local override for optical depth. */
  depthOverride?: number;
  /** Optional local override for displacement strength. */
  strengthOverride?: number;
  /** Optional local override for surface tint opacity (0..100). */
  tintOverride?: number;
  /** Visual role adjusts shadow elevation and edge clarity subtly. */
  variant?: 'capsule' | 'panel' | 'circle' | 'dock' | 'activePill';
  /** Adds elastic iOS 27 droplet press-and-stretch, finger glow & thickness physics (never applied to floating panel windows). */
  interactive?: boolean;
  /** Optional tinted accent glow for selected/active pills. */
  accent?: 'none' | 'blue' | 'red';
  children: React.ReactNode;
}

interface StretchState {
  originX: number;
  originY: number;
  sx: number;
  sy: number;
  touchX: number;
  touchY: number;
  pullMag: number;
}

const ZERO_STRETCH: StretchState = {
  originX: 50,
  originY: 50,
  sx: 1,
  sy: 1,
  touchX: 50,
  touchY: 50,
  pullMag: 0,
};

/**
 * Multi-layered iOS 27 Liquid Glass surface component.
 * - Real-time SVG feDisplacementMap backdrop refraction with RGB chromatic aberration (zero default blur)
 * - Adaptive Light / Dark surface tint calibrated to Clear, Default, or Tinted presets
 * - Curved top-left Fresnel specular sheen tracking live pointer angle
 * - Razor-sharp double inset glass rim & subtle concave meniscus shadow
 * - For buttons/capsules/circles (`variant !== 'panel' && interactive`): genuine iOS 27
 *   anchored droplet stretch (opposite edge stays pinned while the pulled edge elongates),
 *   volume-preserving squash-and-stretch, finger-tracking internal illumination, and thickness boost.
 */
export const LiquidGlass: React.FC<LiquidGlassProps> = ({
  radius = 28,
  depthOverride,
  strengthOverride,
  tintOverride,
  variant = 'panel',
  interactive = false,
  accent = 'none',
  className = '',
  style,
  children,
  onPointerDown,
  onPointerEnter,
  onPointerMove,
  onPointerUp,
  onPointerLeave,
  onPointerCancel,
  ...rest
}) => {
  const { settings, isDark, svgFilterSupported } = useGlass();
  const ref = useRef<HTMLDivElement>(null);
  const originRef = useRef<{ x: number; y: number; rect: DOMRect } | null>(null);
  const reducedMotionRef = useRef(false);
  const [size, setSize] = useState<{ w: number; h: number }>({ w: 0, h: 0 });
  const [pressed, setPressed] = useState(false);
  const [hovered, setHovered] = useState(false);
  const [hoverPos, setHoverPos] = useState<{ x: number; y: number }>({ x: 50, y: 50 });
  const [isDragging, setIsDragging] = useState(false);
  const [stretch, setStretch] = useState<StretchState>(ZERO_STRETCH);

  // Strictly forbid stretch physics on floating windows/panels or outer dock container
  const stretchEnabled = interactive && variant !== 'panel' && variant !== 'dock';
  const elasticity = settings.stretchIntensity / 100;

  useEffect(() => {
    if (typeof window !== 'undefined' && window.matchMedia) {
      reducedMotionRef.current = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    }
  }, []);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    const update = () => {
      const rect = el.getBoundingClientRect();
      const nextW = Math.ceil(rect.width);
      const nextH = Math.ceil(rect.height);
      setSize((prev) =>
        Math.abs(prev.w - nextW) >= 4 || Math.abs(prev.h - nextH) >= 4
          ? { w: nextW, h: nextH }
          : prev
      );
    };

    update();
    if (typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const stretchMagnitude = stretch.pullMag;

  const effectiveDepth = useMemo(() => {
    const base = depthOverride ?? settings.depth;
    if (pressed && stretchEnabled && elasticity > 0) {
      return base * (1 + 0.34 * elasticity) + Math.min(5, stretchMagnitude * 0.12);
    }
    return base;
  }, [depthOverride, settings.depth, pressed, stretchEnabled, elasticity, stretchMagnitude]);

  const effectiveStrength = useMemo(() => {
    const base =
      strengthOverride !== undefined
        ? strengthOverride
        : variant === 'panel'
          ? Math.round(settings.strength * 0.78)
          : variant === 'circle'
            ? Math.round(settings.strength * 1.05)
            : settings.strength;
    if (pressed && stretchEnabled && elasticity > 0) {
      return Math.round(base * (1 + 0.22 * elasticity) + stretchMagnitude * 0.45);
    }
    return base;
  }, [
    strengthOverride,
    settings.strength,
    variant,
    pressed,
    stretchEnabled,
    elasticity,
    stretchMagnitude,
  ]);

  const effectiveRadius = useMemo(() => {
    if (variant === 'circle' || variant === 'capsule' || variant === 'activePill') {
      return size.h > 0 ? Math.min(radius, Math.ceil(size.h / 2)) : radius;
    }
    return radius;
  }, [radius, variant, size.h]);

  const filterBackdropStyle = useMemo<React.CSSProperties>(() => {
    const tint = (tintOverride ?? settings.tintOpacity) / 100;

    if (settings.debugMap && size.w > 0 && size.h > 0) {
      const mapUrl = getDisplacementMap({
        width: size.w,
        height: size.h,
        radius: effectiveRadius,
        depth: effectiveDepth,
      });
      return {
        backgroundImage: `url("${mapUrl}")`,
        backgroundSize: '100% 100%',
        backdropFilter: 'none',
        WebkitBackdropFilter: 'none',
      };
    }

    let baseBg: string;
    if (accent === 'blue') {
      baseBg = isDark ? 'rgba(10, 132, 255, 0.28)' : 'rgba(10, 132, 255, 0.16)';
    } else if (accent === 'red') {
      baseBg = isDark ? 'rgba(255, 69, 58, 0.28)' : 'rgba(255, 59, 48, 0.16)';
    } else if (isDark) {
      baseBg = `rgba(18, 22, 30, ${Math.min(0.84, tint * 0.92 + 0.16).toFixed(3)})`;
    } else {
      baseBg = `rgba(255, 255, 255, ${Math.min(0.82, tint).toFixed(3)})`;
    }

    const blurPx = settings.blur;
    const blurSegment = blurPx > 0.05 ? `blur(${blurPx.toFixed(1)}px) ` : '';

    const pressBrightBoost = pressed && stretchEnabled ? 0.05 * elasticity : 0;
    let backdropFilter: string;
    if (svgFilterSupported && size.w >= 24 && size.h >= 24 && effectiveStrength > 0) {
      const filterUrl = getDisplacementFilter({
        width: size.w,
        height: size.h,
        radius: effectiveRadius,
        depth: effectiveDepth,
        strength: effectiveStrength,
        chromaticAberration:
          settings.chromaticAberration + (pressed && stretchEnabled ? 0.9 * elasticity : 0),
      });
      backdropFilter = `${blurSegment}url('${filterUrl}') brightness(${(settings.brightness + pressBrightBoost).toFixed(2)}) saturate(${settings.saturate.toFixed(2)})`;
    } else {
      const fallbackBlur = Math.max(blurPx * 2.5, variant === 'panel' ? 12 : 6);
      backdropFilter = `blur(${fallbackBlur.toFixed(1)}px) brightness(${(settings.brightness + pressBrightBoost).toFixed(2)}) saturate(${(settings.saturate + 0.15).toFixed(2)})`;
    }

    const thicken = pressed && stretchEnabled ? elasticity : 0;
    const rim = Math.min(1.25, (settings.rimBrightness / 100) * (1 + 0.24 * thicken));

    const outerShadow =
      variant === 'dock'
        ? isDark
          ? '0 18px 46px rgba(0, 0, 0, 0.52), 0 3px 12px rgba(0, 0, 0, 0.34)'
          : '0 16px 40px rgba(15, 23, 42, 0.16), 0 3px 10px rgba(15, 23, 42, 0.07)'
        : variant === 'panel'
          ? isDark
            ? '0 22px 54px rgba(0, 0, 0, 0.56), 0 4px 14px rgba(0, 0, 0, 0.32)'
            : '0 20px 50px rgba(15, 23, 42, 0.15), 0 4px 14px rgba(15, 23, 42, 0.06)'
          : variant === 'activePill'
            ? isDark
              ? '0 2px 10px rgba(0, 0, 0, 0.32)'
              : '0 3px 12px rgba(15, 23, 42, 0.10)'
            : isDark
              ? `0 ${10 + Math.round(10 * thicken)}px ${28 + Math.round(16 * thicken)}px rgba(0, 0, 0, ${(0.44 + 0.18 * thicken).toFixed(2)}), 0 ${2 + Math.round(3 * thicken)}px 10px rgba(0, 0, 0, 0.30)`
              : `0 ${10 + Math.round(10 * thicken)}px ${26 + Math.round(16 * thicken)}px rgba(15, 23, 42, ${(0.12 + 0.1 * thicken).toFixed(2)}), 0 ${2 + Math.round(3 * thicken)}px 10px rgba(15, 23, 42, 0.06)`;

    const topRimAlpha = Math.min(1, (isDark ? 0.42 : 0.92) * rim);
    const bottomRimAlpha = Math.min(1, (isDark ? 0.24 : 0.62) * rim);
    const innerEdgeShadow = isDark
      ? 'rgba(0, 0, 0, 0.42)'
      : `rgba(15, 23, 42, ${(0.09 + 0.06 * thicken).toFixed(3)})`;
    const outerHairline = isDark
      ? `rgba(255, 255, 255, ${Math.min(0.65, 0.22 * rim).toFixed(3)})`
      : `rgba(255, 255, 255, ${Math.min(1, 0.78 * rim).toFixed(3)})`;
    const outerDarkRim = isDark
      ? 'rgba(0, 0, 0, 0.55)'
      : 'rgba(15, 23, 42, 0.11)';

    const boxShadow = [
      `0 0 0 0.5px ${outerDarkRim}`,
      `inset 0 0 0 0.5px ${outerHairline}`,
      `inset 1px 1.25px 0.5px rgba(255, 255, 255, ${topRimAlpha.toFixed(3)})`,
      `inset -1px -1px 0.5px rgba(255, 255, 255, ${bottomRimAlpha.toFixed(3)})`,
      `inset 0 0 ${12 + Math.round(6 * thicken)}px ${innerEdgeShadow}`,
      outerShadow,
    ].join(', ');

    return {
      backgroundColor: baseBg,
      backdropFilter,
      WebkitBackdropFilter: backdropFilter,
      boxShadow,
    };
  }, [
    settings,
    size.w,
    size.h,
    effectiveRadius,
    effectiveDepth,
    effectiveStrength,
    tintOverride,
    isDark,
    svgFilterSupported,
    variant,
    accent,
    pressed,
    stretchEnabled,
    elasticity,
  ]);

  // Track pointer globally while pressed so stretching stays anchored on the
  // opposite edge and continues elongating smoothly toward your cursor/finger
  // WITHOUT moving the whole button away from its resting position.
  useEffect(() => {
    if (!pressed || !stretchEnabled) return;

    const handleWindowMove = (e: PointerEvent) => {
      if (!originRef.current || reducedMotionRef.current || elasticity <= 0) return;
      const { x, y, rect } = originRef.current;
      const dx = e.clientX - x;
      const dy = e.clientY - y;
      const dist = Math.hypot(dx, dy);
      if (dist > 2) setIsDragging(true);

      // Anchor opposite edge smoothly based on drag direction so only the pulled side elongates
      const dirX = Math.max(-1, Math.min(1, dx / 22));
      const dirY = Math.max(-1, Math.min(1, dy / 22));
      const originX = 50 - dirX * 50; // drag right -> anchor left edge (0%)
      const originY = 50 - dirY * 50; // drag down  -> anchor top edge (0%)

      // Smooth continuous asymptotic elongation (never snaps off, never slides button away)
      const pullX = Math.abs(dx) / (46 + Math.abs(dx) * 0.65);
      const pullY = Math.abs(dy) / (46 + Math.abs(dy) * 0.65);
      const basePlump = 1 + 0.08 * elasticity;
      const stretchGain = (variant === 'circle' ? 0.56 : 0.42) * elasticity;

      // Volume-preserving squash & stretch strictly anchored on the opposite edge
      const sx = Math.max(0.84, basePlump + pullX * stretchGain - pullY * (stretchGain * 0.34));
      const sy = Math.max(0.84, basePlump + pullY * stretchGain - pullX * (stretchGain * 0.34));

      const touchX = Math.max(0, Math.min(100, ((e.clientX - rect.left) / rect.width) * 100));
      const touchY = Math.max(0, Math.min(100, ((e.clientY - rect.top) / rect.height) * 100));
      setStretch({
        originX,
        originY,
        sx,
        sy,
        touchX,
        touchY,
        pullMag: Math.min(60, dist),
      });
    };

    const handleWindowUp = () => {
      originRef.current = null;
      setPressed(false);
      setIsDragging(false);
      setStretch((prev) => ({
        ...ZERO_STRETCH,
        originX: prev.originX,
        originY: prev.originY,
        touchX: prev.touchX,
        touchY: prev.touchY,
      }));
    };

    window.addEventListener('pointermove', handleWindowMove, { passive: true });
    window.addEventListener('pointerup', handleWindowUp);
    window.addEventListener('pointercancel', handleWindowUp);
    return () => {
      window.removeEventListener('pointermove', handleWindowMove);
      window.removeEventListener('pointerup', handleWindowUp);
      window.removeEventListener('pointercancel', handleWindowUp);
    };
  }, [pressed, stretchEnabled, elasticity, variant]);

  const stretchTransform =
    stretchEnabled && !reducedMotionRef.current && elasticity > 0
      ? `scale(${stretch.sx.toFixed(3)}, ${stretch.sy.toFixed(3)})`
      : undefined;

  const specAlpha = settings.specularIntensity / 100;

  return (
    <div
      ref={ref}
      data-glass-droplet={stretchEnabled ? 'true' : undefined}
      style={{
        borderRadius: `${effectiveRadius}px`,
        transform: stretchTransform,
        transformOrigin: stretchEnabled
          ? `${stretch.originX.toFixed(1)}% ${stretch.originY.toFixed(1)}%`
          : undefined,
        ...filterBackdropStyle,
        ...style,
      }}
      onPointerDown={(e) => {
        if (stretchEnabled && ref.current) {
          const rect = ref.current.getBoundingClientRect();
          const localX = Math.max(0, Math.min(100, ((e.clientX - rect.left) / rect.width) * 100));
          const localY = Math.max(0, Math.min(100, ((e.clientY - rect.top) / rect.height) * 100));
          originRef.current = { x: e.clientX, y: e.clientY, rect };
          setPressed(true);
          const plump = reducedMotionRef.current ? 1 : 1 + 0.1 * elasticity;
          setStretch({
            originX: 50,
            originY: 50,
            sx: plump,
            sy: plump,
            touchX: localX,
            touchY: localY,
            pullMag: 0,
          });
        }
        onPointerDown?.(e);
      }}
      onPointerEnter={(e) => {
        if (e.pointerType !== 'touch') {
          if (ref.current) {
            const rect = ref.current.getBoundingClientRect();
            setHoverPos({
              x: e.clientX - rect.left,
              y: e.clientY - rect.top,
            });
          }
          setHovered(true);
        }
        onPointerEnter?.(e);
      }}
      onPointerMove={(e) => {
        if (e.pointerType !== 'touch' && ref.current) {
          const rect = ref.current.getBoundingClientRect();
          setHoverPos({
            x: e.clientX - rect.left,
            y: e.clientY - rect.top,
          });
        }
        onPointerMove?.(e);
      }}
      onPointerUp={onPointerUp}
      onPointerLeave={(e) => {
        setHovered(false);
        onPointerLeave?.(e);
      }}
      onPointerCancel={(e) => {
        setHovered(false);
        onPointerCancel?.(e);
      }}
      className={`liquid-glass-surface ${stretchEnabled ? 'liquid-glass-interactive' : ''} ${
        isDragging ? 'liquid-glass-dragging' : ''
      } ${className}`}
      {...rest}
    >
      {/* Layer 2: Real-time pointer-tracked Fresnel specular highlight, curved sheen & internal finger glow */}
      {!settings.debugMap && specAlpha > 0.01 && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 overflow-hidden"
          style={{ borderRadius: `${effectiveRadius}px`, zIndex: 1 }}
        >
          {/* Top-edge curved reflection strip (subtle crystal sheen) */}
          <div
            className="absolute inset-x-0 top-0"
            style={{
              height: variant === 'panel' ? '22%' : '46%',
              background: isDark
                ? `linear-gradient(180deg, rgba(255,255,255,${(0.11 * specAlpha).toFixed(3)}) 0%, rgba(255,255,255,${(0.02 * specAlpha).toFixed(3)}) 58%, rgba(255,255,255,0) 100%)`
                : `linear-gradient(180deg, rgba(255,255,255,${(0.32 * specAlpha).toFixed(3)}) 0%, rgba(255,255,255,${(0.08 * specAlpha).toFixed(3)}) 50%, rgba(255,255,255,0) 100%)`,
            }}
          />

          {/* Per-element specular bloom — only illuminates the specific glass surface under your pointer */}
          <div
            className="absolute inset-0 transition-opacity duration-200 ease-out"
            style={{
              opacity: hovered || pressed ? 1 : 0,
              background: isDark
                ? `radial-gradient(160px circle at ${hoverPos.x.toFixed(0)}px ${hoverPos.y.toFixed(0)}px, rgba(255,255,255,${(0.18 * specAlpha).toFixed(3)}), rgba(255,255,255,0) 70%)`
                : `radial-gradient(160px circle at ${hoverPos.x.toFixed(0)}px ${hoverPos.y.toFixed(0)}px, rgba(255,255,255,${(0.42 * specAlpha).toFixed(3)}), rgba(255,255,255,0) 70%)`,
            }}
          />

          {/* iOS 27 internal touch illumination radiating directly under the finger/cursor */}
          {stretchEnabled && (
            <div
              className="liquid-glass-stretch-glow absolute inset-0"
              style={{
                opacity: pressed ? Math.min(1, 0.85 * Math.max(0.35, elasticity)) : 0,
                background: isDark
                  ? `radial-gradient(circle at ${stretch.touchX}% ${stretch.touchY}%, rgba(255,255,255,0.52) 0%, rgba(160,210,255,0.22) 38%, rgba(255,255,255,0) 76%)`
                  : `radial-gradient(circle at ${stretch.touchX}% ${stretch.touchY}%, rgba(255,255,255,0.92) 0%, rgba(10,132,255,0.16) 42%, rgba(255,255,255,0) 78%)`,
                transform: pressed ? 'scale(1.08)' : 'scale(0.85)',
              }}
            />
          )}

          {/* Subtle iridescent rainbow edge dispersion tint echoing the iOS 27 Clear preset */}
          {settings.chromaticAberration > 0.5 && (
            <div
              className="absolute inset-0"
              style={{
                borderRadius: `${effectiveRadius}px`,
                boxShadow: isDark
                  ? `inset 1px 0 3px rgba(64, 156, 255, ${(0.12 * Math.min(1, settings.chromaticAberration / 4)).toFixed(3)}), inset -1px 0 3px rgba(255, 118, 92, ${(0.09 * Math.min(1, settings.chromaticAberration / 4)).toFixed(3)})`
                  : `inset 1px 0 3px rgba(10, 132, 255, ${(0.16 * Math.min(1, settings.chromaticAberration / 4)).toFixed(3)}), inset -1px 0 3px rgba(255, 130, 80, ${(0.11 * Math.min(1, settings.chromaticAberration / 4)).toFixed(3)})`,
              }}
            />
          )}
        </div>
      )}

      {/* Layer 3: Foreground content cleanly isolated above optical reflections */}
      <div className="relative z-10 h-full w-full">{children}</div>
    </div>
  );
};
