import React, { useMemo, useState } from 'react';
import {
  Bookmark,
  Compass,
  Hospital,
  MapPin,
  TrainFront,
  Trees,
  WifiOff,
  X,
} from 'lucide-react';
import { LiquidGlass } from './LiquidGlass';
import { useOfflineAreas } from '../context/OfflineAreasContext';
import { useSavedPlaces } from '../context/SavedPlacesContext';
import type { OfflineAreaPack, OfflineAreaPoint, OfflinePointCategory } from '../types/maps';

interface OfflineVectorMapProps {
  /** Force display even when online (e.g., user tapped "Preview offline"). */
  previewMode?: boolean;
  onExitPreview?: () => void;
  onJumpToPointOnline?: (point: OfflineAreaPoint) => void;
}

function haversineKm(a: { lat: number; lng: number }, b: { lat: number; lng: number }): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const s1 = Math.sin(dLat / 2);
  const s2 = Math.sin(dLng / 2);
  const h = s1 * s1 + Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * s2 * s2;
  return 2 * R * Math.asin(Math.min(1, Math.sqrt(h)));
}

const CATEGORY_META: Record<
  OfflinePointCategory,
  { color: string; bg: string; label: string; icon: React.ReactNode }
> = {
  landmark: {
    color: '#0a84ff',
    bg: 'rgba(10, 132, 255, 0.16)',
    label: 'Landmark',
    icon: <Compass className="h-3.5 w-3.5" />,
  },
  transit: {
    color: '#ff9f0a',
    bg: 'rgba(255, 159, 10, 0.18)',
    label: 'Transit',
    icon: <TrainFront className="h-3.5 w-3.5" />,
  },
  park: {
    color: '#30d158',
    bg: 'rgba(48, 209, 88, 0.18)',
    label: 'Park',
    icon: <Trees className="h-3.5 w-3.5" />,
  },
  essential: {
    color: '#ff453a',
    bg: 'rgba(255, 69, 58, 0.18)',
    label: 'Essential',
    icon: <Hospital className="h-3.5 w-3.5" />,
  },
  saved: {
    color: '#bf5af2',
    bg: 'rgba(191, 90, 242, 0.18)',
    label: 'Saved',
    icon: <Bookmark className="h-3.5 w-3.5" />,
  },
};

export const OfflineVectorMap: React.FC<OfflineVectorMapProps> = ({
  previewMode = false,
  onExitPreview,
  onJumpToPointOnline,
}) => {
  const { downloadedPacks, activeOfflinePackId, setActiveOfflinePackId } = useOfflineAreas();
  const { savedPlaces } = useSavedPlaces();
  const [selectedPoint, setSelectedPoint] = useState<OfflineAreaPoint | null>(null);

  // Fallback synthetic pack displaying user's saved places if no area pack is downloaded yet
  const fallbackSavedPack = useMemo<OfflineAreaPack | null>(() => {
    const withLoc = savedPlaces.filter((p) => p.location);
    if (withLoc.length === 0) return null;
    const lats = withLoc.map((p) => p.location!.lat);
    const lngs = withLoc.map((p) => p.location!.lng);
    const minLat = Math.min(...lats);
    const maxLat = Math.max(...lats);
    const minLng = Math.min(...lngs);
    const maxLng = Math.max(...lngs);
    const padLat = Math.max(0.02, (maxLat - minLat) * 0.28);
    const padLng = Math.max(0.02, (maxLng - minLng) * 0.28);
    return {
      id: 'saved-only',
      name: 'Your Saved Pins',
      region: 'Stored on device',
      summary: 'Offline coordinate view of your saved places.',
      center: { lat: (minLat + maxLat) / 2, lng: (minLng + maxLng) / 2 },
      bounds: {
        north: maxLat + padLat,
        south: minLat - padLat,
        east: maxLng + padLng,
        west: minLng - padLng,
      },
      points: withLoc.map((p) => ({
        id: p.id,
        name: p.name,
        category: 'saved',
        location: p.location!,
        description: p.note || p.address || 'Saved location',
      })),
      downloadedAt: new Date().toISOString(),
      sizeBytes: 0,
      isCustom: true,
    };
  }, [savedPlaces]);

  const packs = downloadedPacks.length > 0 ? downloadedPacks : fallbackSavedPack ? [fallbackSavedPack] : [];
  const activePack =
    packs.find((p) => p.id === activeOfflinePackId) ?? packs[0] ?? null;

  const projectPoint = (pt: { lat: number; lng: number }, pack: OfflineAreaPack) => {
    const lonSpan = Math.max(0.004, pack.bounds.east - pack.bounds.west);
    const latSpan = Math.max(0.004, pack.bounds.north - pack.bounds.south);
    const x = ((pt.lng - pack.bounds.west) / lonSpan) * 100;
    const y = ((pack.bounds.north - pt.lat) / latSpan) * 100;
    return {
      x: Math.max(8, Math.min(92, x)),
      y: Math.max(16, Math.min(82, y)),
    };
  };

  return (
    <div className="relative h-full w-full overflow-hidden bg-slate-100 text-slate-900 dark:bg-[#090d14] dark:text-slate-100">
      {/* Subtle topographic coordinate grid background */}
      <svg
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 h-full w-full opacity-60 dark:opacity-45"
      >
        <defs>
          <pattern id="offline-grid-sm" width="44" height="44" patternUnits="userSpaceOnUse">
            <path
              d="M 44 0 L 0 0 0 44"
              fill="none"
              stroke="currentColor"
              strokeOpacity="0.06"
              strokeWidth="1"
            />
          </pattern>
          <pattern id="offline-grid-lg" width="176" height="176" patternUnits="userSpaceOnUse">
            <rect width="176" height="176" fill="url(#offline-grid-sm)" />
            <path
              d="M 176 0 L 0 0 0 176"
              fill="none"
              stroke="currentColor"
              strokeOpacity="0.12"
              strokeWidth="1.2"
            />
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill="url(#offline-grid-lg)" />
      </svg>

      {/* Ambient cartographic radial depth */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_45%,rgba(10,132,255,0.12),transparent_62%)] dark:bg-[radial-gradient(circle_at_50%_45%,rgba(64,156,255,0.16),transparent_62%)]"
      />

      {/* Preview / Offline Top Header */}
      <div className="pt-safe pointer-events-none fixed inset-x-0 top-0 z-20 flex items-center justify-between px-4">
        <LiquidGlass variant="capsule" radius={22} tintOverride={44} className="pointer-events-auto flex items-center gap-2 px-3.5 py-2">
          <WifiOff className="h-3.5 w-3.5 text-amber-500" />
          <span className="text-xs font-semibold">
            {previewMode ? 'Offline Map Preview' : 'Offline Overview'}
          </span>
          {activePack && (
            <>
              <span aria-hidden="true" className="text-slate-400">·</span>
              <span className="truncate text-xs text-slate-600 dark:text-white/70">
                {activePack.name}
              </span>
            </>
          )}
        </LiquidGlass>

        {previewMode && onExitPreview && (
          <LiquidGlass variant="circle" radius={22} interactive className="pointer-events-auto h-11 w-11">
            <button
              type="button"
              onClick={onExitPreview}
              aria-label="Exit offline preview"
              className="flex h-full w-full items-center justify-center rounded-full text-slate-800 dark:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          </LiquidGlass>
        )}
      </div>

      {/* Empty state if no packs downloaded and no saved pins */}
      {!activePack ? (
        <div className="relative z-10 flex h-full w-full items-center justify-center px-6">
          <LiquidGlass variant="panel" radius={28} className="max-w-sm p-6 text-center">
            <WifiOff className="mx-auto h-8 w-8 text-amber-500" />
            <h2 className="mt-3 text-base font-bold">No offline areas saved</h2>
            <p className="mt-1.5 text-sm text-slate-600 dark:text-white/70">
              Open Saved → Offline to download area guides or save your current view for offline use.
            </p>
          </LiquidGlass>
        </div>
      ) : (
        <>
          {/* Pack switcher strip when multiple packs exist */}
          {packs.length > 1 && (
            <div className="no-scrollbar fixed inset-x-0 top-[calc(env(safe-area-inset-top)+66px)] z-20 flex gap-2 overflow-x-auto px-4">
              {packs.map((pack) => {
                const active = pack.id === activePack.id;
                return (
                  <button
                    key={pack.id}
                    type="button"
                    onClick={() => {
                      setActiveOfflinePackId(pack.id);
                      setSelectedPoint(null);
                    }}
                    className={`min-h-[38px] shrink-0 whitespace-nowrap rounded-full px-3.5 text-xs font-semibold transition-all ${
                      active
                        ? 'bg-[#0a84ff] text-white shadow-sm'
                        : 'bg-white/75 text-slate-700 backdrop-blur-md dark:bg-slate-800/80 dark:text-white/80'
                    }`}
                  >
                    {pack.name}
                  </button>
                );
              })}
            </div>
          )}

          {/* Vector coordinate plot of downloaded area points */}
          <div className="relative h-full w-full">
            {/* Bounding frame */}
            <div className="pointer-events-none absolute inset-x-[6%] bottom-[16%] top-[14%] rounded-3xl border border-dashed border-[#0a84ff]/30 bg-[#0a84ff]/[0.03] dark:border-[#409cff]/30">
              <span className="font-mono-tabular absolute left-3 top-2 text-[10px] text-slate-500 dark:text-white/45">
                {activePack.bounds.north.toFixed(3)}°N, {activePack.bounds.west.toFixed(3)}°
              </span>
              <span className="font-mono-tabular absolute bottom-2 right-3 text-[10px] text-slate-500 dark:text-white/45">
                {activePack.bounds.south.toFixed(3)}°S, {activePack.bounds.east.toFixed(3)}°
              </span>
            </div>

            {/* Center crosshair */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute left-1/2 top-1/2 h-6 w-6 -translate-x-1/2 -translate-y-1/2 rounded-full border border-[#0a84ff]/40 bg-[#0a84ff]/10"
            />

            {/* Plotted pins */}
            {activePack.points.map((pt) => {
              const pos = projectPoint(pt.location, activePack);
              const meta = CATEGORY_META[pt.category];
              const isSelected = selectedPoint?.id === pt.id;
              return (
                <button
                  key={pt.id}
                  type="button"
                  onClick={() => setSelectedPoint(pt)}
                  style={{ left: `${pos.x}%`, top: `${pos.y}%` }}
                  className="group absolute -translate-x-1/2 -translate-y-1/2 focus:outline-none"
                >
                  <span
                    className={`flex h-9 w-9 items-center justify-center rounded-full border-2 border-white shadow-md transition-transform dark:border-slate-900 ${
                      isSelected ? 'scale-125' : 'group-hover:scale-110'
                    }`}
                    style={{ backgroundColor: meta.color, color: '#fff' }}
                  >
                    {meta.icon}
                  </span>
                  <span className="pointer-events-none mt-1 block max-w-[116px] truncate rounded-md bg-white/88 px-1.5 py-0.5 text-[10px] font-semibold text-slate-900 shadow-sm dark:bg-slate-900/88 dark:text-white">
                    {pt.name}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Selected offline point detail card */}
          {selectedPoint && (
            <div className="fixed inset-x-3 bottom-[calc(92px+env(safe-area-inset-bottom))] z-30 flex justify-center sm:inset-x-auto sm:bottom-24 sm:left-4 sm:w-[360px]">
              <LiquidGlass variant="panel" radius={24} className="pointer-events-auto w-full p-4">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 text-[11px] font-medium text-slate-500 dark:text-white/60">
                      <span style={{ color: CATEGORY_META[selectedPoint.category].color }}>
                        {CATEGORY_META[selectedPoint.category].label}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono-tabular">
                        {haversineKm(activePack.center, selectedPoint.location).toFixed(1)} km from center
                      </span>
                    </div>
                    <h3 className="mt-0.5 truncate text-base font-bold text-slate-900 dark:text-white">
                      {selectedPoint.name}
                    </h3>
                    <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-white/70">
                      {selectedPoint.description}
                    </p>
                    <p className="font-mono-tabular mt-1.5 text-[11px] text-slate-500 dark:text-white/50">
                      {selectedPoint.location.lat.toFixed(5)}, {selectedPoint.location.lng.toFixed(5)}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSelectedPoint(null)}
                    aria-label="Close point details"
                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-slate-600 hover:bg-black/6 dark:text-white/70 dark:hover:bg-white/10"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>

                {previewMode && onJumpToPointOnline && (
                  <button
                    type="button"
                    onClick={() => onJumpToPointOnline(selectedPoint)}
                    className="mt-3 flex min-h-[42px] w-full items-center justify-center gap-2 rounded-2xl bg-[#0a84ff] px-4 text-xs font-semibold text-white transition-colors hover:bg-[#0071e3]"
                  >
                    <MapPin className="h-3.5 w-3.5" />
                    <span>Open on live Google Map</span>
                  </button>
                )}
              </LiquidGlass>
            </div>
          )}
        </>
      )}
    </div>
  );
};
