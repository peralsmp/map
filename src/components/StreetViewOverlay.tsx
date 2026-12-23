import React, { useEffect, useRef, useState } from 'react';
import { useMapsLibrary } from '@vis.gl/react-google-maps';
import { Compass, Loader2, MapPin, X } from 'lucide-react';
import { LiquidGlass } from './LiquidGlass';
import { notifyIfQuotaError } from '../lib/placeHelpers';
import type { StreetViewTarget } from '../types/maps';

interface StreetViewOverlayProps {
  target: StreetViewTarget;
  onClose: () => void;
}

export const StreetViewOverlay: React.FC<StreetViewOverlayProps> = ({ target, onClose }) => {
  const svLib = useMapsLibrary('streetView');
  const containerRef = useRef<HTMLDivElement>(null);
  const panoramaRef = useRef<google.maps.StreetViewPanorama | null>(null);
  const [status, setStatus] = useState<'loading' | 'ready' | 'unavailable'>('loading');
  const [heading, setHeading] = useState(0);

  useEffect(() => {
    if (!svLib || !containerRef.current) return;
    let cancelled = false;
    setStatus('loading');

    const service = new svLib.StreetViewService();
    service
      .getPanorama({
        location: target.location,
        radius: 150,
        source: google.maps.StreetViewSource.OUTDOOR,
      })
      .then((res) => {
        if (cancelled || !containerRef.current) return;
        const panoData = res.data;
        if (!panoData?.location?.pano) {
          setStatus('unavailable');
          return;
        }
        const pano = new svLib.StreetViewPanorama(containerRef.current, {
          pano: panoData.location.pano,
          pov: { heading: 0, pitch: 0 },
          zoom: 1,
          addressControl: false,
          fullscreenControl: false,
          enableCloseButton: false,
          linksControl: true,
          panControl: true,
          zoomControl: true,
        });
        pano.addListener('pov_changed', () => {
          const pov = pano.getPov();
          setHeading(Math.round(((pov.heading % 360) + 360) % 360));
        });
        panoramaRef.current = pano;
        setStatus('ready');
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        notifyIfQuotaError(err);
        setStatus('unavailable');
      });

    return () => {
      cancelled = true;
      panoramaRef.current = null;
    };
  }, [svLib, target.location.lat, target.location.lng]);

  return (
    <div className="fixed inset-0 z-50 bg-slate-950">
      <div ref={containerRef} className="h-full w-full" />

      {/* Liquid Glass Top Header */}
      <div className="pointer-events-none fixed inset-x-0 top-4 z-50 flex items-center justify-between gap-3 px-4">
        <LiquidGlass
          variant="capsule"
          radius={24}
          tintOverride={24}
          className="pointer-events-auto h-12 max-w-[75vw]"
        >
          <div className="flex h-full items-center gap-2.5 px-4 text-slate-900 dark:text-white">
            <MapPin className="h-4 w-4 shrink-0 text-[#0a84ff] dark:text-[#409cff]" />
            <span className="truncate text-sm font-semibold">
              {target.label || 'Street View'}
            </span>
            {status === 'ready' && (
              <>
                <span aria-hidden="true" className="opacity-40">
                  ·
                </span>
                <span className="font-mono-tabular inline-flex shrink-0 items-center gap-1 text-xs opacity-80">
                  <Compass className="h-3.5 w-3.5" />
                  {heading}°
                </span>
              </>
            )}
          </div>
        </LiquidGlass>

        <LiquidGlass variant="circle" radius={24} interactive className="pointer-events-auto h-12 w-12">
          <button
            type="button"
            onClick={onClose}
            aria-label="Exit Street View"
            className="flex h-full w-full items-center justify-center rounded-full text-slate-900 dark:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </LiquidGlass>
      </div>

      {/* Loading / Unavailable states */}
      {status === 'loading' && (
        <div className="pointer-events-none fixed inset-0 flex items-center justify-center bg-slate-950/60">
          <LiquidGlass variant="capsule" radius={24} className="px-5 py-3">
            <div className="flex items-center gap-2.5 text-sm font-semibold text-white">
              <Loader2 className="h-4 w-4 animate-spin text-[#409cff]" />
              <span>Opening Street View…</span>
            </div>
          </LiquidGlass>
        </div>
      )}

      {status === 'unavailable' && (
        <div className="fixed inset-0 flex items-center justify-center bg-slate-950/85 p-6">
          <LiquidGlass variant="panel" radius={28} className="max-w-sm p-6 text-center">
            <MapPin className="mx-auto h-8 w-8 text-slate-400" />
            <h3 className="mt-3 text-base font-bold text-slate-900 dark:text-white">
              Street View unavailable here
            </h3>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-600 dark:text-white/70">
              No outdoor 360° panorama was found within 150 m of this location. Try tapping a nearby road or landmark.
            </p>
            <button
              type="button"
              onClick={onClose}
              className="mt-4 rounded-2xl bg-[#0a84ff] px-5 py-2.5 text-xs font-semibold text-white hover:brightness-105"
            >
              Back to map
            </button>
          </LiquidGlass>
        </div>
      )}
    </div>
  );
};
