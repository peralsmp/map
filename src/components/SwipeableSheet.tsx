import React, { useCallback, useEffect, useRef, useState } from 'react';
import { LiquidGlass } from './LiquidGlass';
import { useIsMobile } from '../hooks/useIsMobile';
import type { SheetSnapPoint } from '../types/maps';

interface SwipeableSheetProps {
  /** Initial snap point on mobile viewports (default: 'half'). */
  initialSnap?: SheetSnapPoint;
  /** Controlled override when parent wants to jump snap points. */
  snapOverride?: SheetSnapPoint | null;
  /** Allowed snap points in ascending height order. */
  snaps?: SheetSnapPoint[];
  /** Called whenever snap point changes on mobile. */
  onSnapChange?: (snap: SheetSnapPoint) => void;
  /** Called when the user swipes/flicks the sheet closed. */
  onClose: () => void;
  /** Accessible label for the sheet container. */
  ariaLabel?: string;
  /** Extra classes applied only on desktop static wrapper. */
  desktopClassName?: string;
  /** Custom z-index class for mobile sheet (default z-30). */
  mobileZClass?: string;
  /** Bottom clearance so content scrolls above home indicator / dock. */
  dockClearance?: boolean;
  /** Optional subtle title shown beside drag zone only when compact/peeked if desired. */
  children: React.ReactNode;
}

const SNAP_FRACTIONS: Record<SheetSnapPoint, number> = {
  peek: 0.28,
  half: 0.56,
  expanded: 0.88,
};

function getViewportHeight(): number {
  if (typeof window === 'undefined') return 720;
  return window.visualViewport?.height || window.innerHeight || 720;
}

/**
 * Reusable mobile-only iOS-style swipeable bottom sheet with:
 * - Centered grab handle inside a 44px touch target
 * - Smooth 1:1 pointer drag & velocity flick snapping (Peek / Half / Expanded)
 * - Swipe down to dismiss
 * - Clean scroll-vs-drag handoff when inner content is at scrollTop === 0
 * - Strict zero-stretch rigid Liquid Glass panel surface
 * - Transparent passthrough on tablet/desktop (>= 640px)
 */
export const SwipeableSheet: React.FC<SwipeableSheetProps> = ({
  initialSnap = 'half',
  snapOverride,
  snaps = ['peek', 'half', 'expanded'],
  onSnapChange,
  onClose,
  ariaLabel = 'Bottom sheet',
  desktopClassName = '',
  mobileZClass = 'z-30',
  dockClearance = true,
  children,
}) => {
  const isMobile = useIsMobile();
  const [vh, setVh] = useState<number>(getViewportHeight);
  const [snap, setSnap] = useState<SheetSnapPoint>(initialSnap);
  const [dragOffsetY, setDragOffsetY] = useState<number>(0);
  const [isDragging, setIsDragging] = useState(false);
  const [entered, setEntered] = useState(false);

  const scrollRef = useRef<HTMLDivElement>(null);
  const dragStateRef = useRef<{
    active: boolean;
    pointerId: number;
    startY: number;
    lastY: number;
    lastTime: number;
    velocityY: number;
    fromHandle: boolean;
    decided: boolean;
  } | null>(null);

  // Sync visual viewport height (handles mobile URL bar & software keyboard cleanly)
  useEffect(() => {
    if (!isMobile) return;
    const onResize = () => setVh(getViewportHeight());
    onResize();
    window.addEventListener('resize', onResize);
    window.visualViewport?.addEventListener('resize', onResize);
    return () => {
      window.removeEventListener('resize', onResize);
      window.visualViewport?.removeEventListener('resize', onResize);
    };
  }, [isMobile]);

  // Smooth slide-up entry
  useEffect(() => {
    if (!isMobile) return;
    const raf = window.requestAnimationFrame(() => setEntered(true));
    return () => window.cancelAnimationFrame(raf);
  }, [isMobile]);

  useEffect(() => {
    if (snapOverride && snaps.includes(snapOverride)) {
      setSnap(snapOverride);
    }
  }, [snapOverride, snaps]);

  useEffect(() => {
    if (isMobile) {
      onSnapChange?.(snap);
    }
  }, [isMobile, snap, onSnapChange]);

  const maxSnapFraction = Math.max(...snaps.map((s) => SNAP_FRACTIONS[s]));
  const sheetHeightPx = Math.round(vh * maxSnapFraction);

  const snapToTranslateY = useCallback(
    (s: SheetSnapPoint) => {
      const visiblePx = Math.round(vh * SNAP_FRACTIONS[s]);
      return Math.max(0, sheetHeightPx - visiblePx);
    },
    [vh, sheetHeightPx]
  );

  const finishDrag = useCallback(
    (deltaY: number, velocityY: number) => {
      setIsDragging(false);
      setDragOffsetY(0);

      const baseTranslate = snapToTranslateY(snap);
      const currentTranslate = baseTranslate + deltaY;
      const currentVisibleFraction = (sheetHeightPx - currentTranslate) / Math.max(1, vh);

      // Strong downward flick or pulled below peek threshold -> dismiss
      const lowestFraction = Math.min(...snaps.map((s) => SNAP_FRACTIONS[s]));
      if (
        (velocityY > 0.65 && (snap === snaps[0] || currentVisibleFraction < lowestFraction + 0.14)) ||
        currentVisibleFraction < 0.15
      ) {
        onClose();
        return;
      }

      // Fast upward flick -> step up one snap
      const currentIdx = snaps.indexOf(snap);
      if (velocityY < -0.55 && currentIdx < snaps.length - 1) {
        setSnap(snaps[currentIdx + 1]);
        return;
      }
      // Fast downward flick -> step down one snap
      if (velocityY > 0.5 && currentIdx > 0) {
        setSnap(snaps[currentIdx - 1]);
        return;
      }

      // Otherwise settle to nearest snap point
      let best: SheetSnapPoint = snap;
      let bestDist = Infinity;
      for (const s of snaps) {
        const dist = Math.abs(SNAP_FRACTIONS[s] - currentVisibleFraction);
        if (dist < bestDist) {
          bestDist = dist;
          best = s;
        }
      }
      setSnap(best);
    },
    [onClose, sheetHeightPx, snap, snapToTranslateY, snaps, vh]
  );

  useEffect(() => {
    if (!isMobile) return;

    const handleMove = (e: PointerEvent) => {
      const st = dragStateRef.current;
      if (!st || !st.active || st.pointerId !== e.pointerId) return;

      const dy = e.clientY - st.startY;
      const now = performance.now();
      const dt = Math.max(1, now - st.lastTime);
      const instantVel = (e.clientY - st.lastY) / dt;
      st.velocityY = st.velocityY * 0.5 + instantVel * 0.5;
      st.lastY = e.clientY;
      st.lastTime = now;

      if (!st.decided) {
        if (Math.abs(dy) < 5) return;
        const scrollTop = scrollRef.current?.scrollTop ?? 0;
        if (!st.fromHandle) {
          // Only hijack vertical body drag when pulling down at scroll top, or pulling up from peek/half
          const pullingDownAtTop = dy > 0 && scrollTop <= 1;
          const pullingUpCollapsed = dy < 0 && snap !== 'expanded' && scrollTop <= 1;
          if (!pullingDownAtTop && !pullingUpCollapsed) {
            st.active = false;
            return;
          }
        }
        st.decided = true;
        setIsDragging(true);
      }

      // Gentle rubber-band resistance above max snap height
      const baseTranslate = snapToTranslateY(snap);
      const raw = baseTranslate + dy;
      const dampedOffset = raw < 0 ? -baseTranslate + raw * 0.22 : dy;
      setDragOffsetY(dampedOffset);
    };

    const handleUp = (e: PointerEvent) => {
      const st = dragStateRef.current;
      if (!st || st.pointerId !== e.pointerId) return;
      const wasDragging = st.decided;
      const finalDy = e.clientY - st.startY;
      const finalVel = st.velocityY;
      dragStateRef.current = null;
      if (wasDragging) {
        finishDrag(finalDy, finalVel);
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
  }, [isMobile, finishDrag, snap, snapToTranslateY]);

  const startPointerDrag = (e: React.PointerEvent<HTMLElement>, fromHandle: boolean) => {
    if (!isMobile) return;
    const target = e.target as HTMLElement | null;
    // Let native inputs, sliders, and buttons inside header remain clickable
    if (
      !fromHandle &&
      target?.closest('button, input, textarea, select, a, [data-no-sheet-drag]')
    ) {
      return;
    }
    const now = performance.now();
    dragStateRef.current = {
      active: true,
      pointerId: e.pointerId,
      startY: e.clientY,
      lastY: e.clientY,
      lastTime: now,
      velocityY: 0,
      fromHandle,
      decided: fromHandle,
    };
    if (fromHandle) {
      setIsDragging(true);
    }
  };

  const handleCycleSnap = () => {
    const idx = snaps.indexOf(snap);
    const next = snaps[(idx + 1) % snaps.length];
    setSnap(next);
  };

  if (!isMobile) {
    return <div className={desktopClassName}>{children}</div>;
  }

  const translateY = entered ? Math.max(-44, snapToTranslateY(snap) + dragOffsetY) : sheetHeightPx + 40;

  return (
    <div
      role="dialog"
      aria-modal="false"
      aria-label={ariaLabel}
      className={`pointer-events-none fixed inset-x-0 bottom-0 ${mobileZClass} flex justify-center`}
      style={{
        height: `${sheetHeightPx}px`,
        transform: `translate3d(0, ${translateY.toFixed(1)}px, 0)`,
        transition: isDragging
          ? 'none'
          : 'transform 320ms cubic-bezier(0.22, 1, 0.36, 1)',
      }}
    >
      <LiquidGlass
        variant="panel"
        radius={28}
        className="pointer-events-auto flex h-full w-full flex-col overflow-hidden rounded-b-none"
      >
        {/* Dedicated centered drag handle grab zone (>= 44px effective target) */}
        <div
          onPointerDown={(e) => startPointerDrag(e, true)}
          onDoubleClick={handleCycleSnap}
          className="relative flex w-full shrink-0 cursor-grab touch-none items-center justify-center py-3 active:cursor-grabbing"
          aria-label="Drag to resize sheet"
        >
          <div className="h-[5px] w-11 rounded-full bg-slate-900/22 transition-colors dark:bg-white/30" />
          {/* Subtle quick-tap snap toggle for accessibility / one-tap expand */}
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              handleCycleSnap();
            }}
            aria-label={`Resize sheet (${snap})`}
            className="absolute inset-x-1/3 inset-y-0"
          />
        </div>

        {/* Scrollable body with seamless pull-down handoff at scrollTop === 0 */}
        <div
          ref={scrollRef}
          onPointerDown={(e) => startPointerDrag(e, false)}
          className={`glass-scroll min-h-0 flex-1 overflow-y-auto overscroll-contain ${
            dockClearance ? 'pb-[calc(92px+env(safe-area-inset-bottom))]' : 'pb-safe'
          }`}
        >
          {children}
        </div>
      </LiquidGlass>
    </div>
  );
};
