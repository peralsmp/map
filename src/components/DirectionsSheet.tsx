import React, { useState } from 'react';
import {
  ArrowUpDown,
  Bike,
  Car,
  ChevronDown,
  ChevronUp,
  CornerUpRight,
  Footprints,
  Loader2,
  LocateFixed,
  MapPin,
  Plus,
  TrainFront,
  X,
} from 'lucide-react';
import { LiquidGlass } from './LiquidGlass';
import { useAutocompleteSuggestions } from '../hooks/useAutocompleteSuggestions';
import { useIsMobile } from '../hooks/useIsMobile';
import { formatDistance, formatDuration } from '../lib/placeHelpers';
import type {
  ComputedRouteSummary,
  LatLngPoint,
  RouteEndpoint,
  TravelModeOption,
} from '../types/maps';

interface DirectionsSheetProps {
  origin: RouteEndpoint | null;
  destination: RouteEndpoint | null;
  waypoints: RouteEndpoint[];
  travelMode: TravelModeOption;
  routes: ComputedRouteSummary[];
  selectedRouteIndex: number;
  isLoading: boolean;
  error: string | null;
  userLocation: LatLngPoint | null;
  onOriginChange: (ep: RouteEndpoint | null) => void;
  onDestinationChange: (ep: RouteEndpoint | null) => void;
  onWaypointsChange: (wps: RouteEndpoint[]) => void;
  onTravelModeChange: (mode: TravelModeOption) => void;
  onSelectRoute: (index: number) => void;
  onSwap: () => void;
  onRetry: () => void;
  onClose: () => void;
  onRequestUserLocation: () => void;
}

const MODE_OPTIONS: Array<{ id: TravelModeOption; label: string; icon: React.ReactNode }> = [
  { id: 'DRIVING', label: 'Drive', icon: <Car className="h-4 w-4" /> },
  { id: 'TRANSIT', label: 'Transit', icon: <TrainFront className="h-4 w-4" /> },
  { id: 'WALKING', label: 'Walk', icon: <Footprints className="h-4 w-4" /> },
  { id: 'BICYCLING', label: 'Bike', icon: <Bike className="h-4 w-4" /> },
];

const EndpointInput: React.FC<{
  placeholder: string;
  value: string;
  onTextChange: (val: string) => void;
  onPickEndpoint: (ep: RouteEndpoint) => void;
  showUseLocation?: boolean;
  onUseLocation?: () => void;
  leadingIcon: React.ReactNode;
}> = ({
  placeholder,
  value,
  onTextChange,
  onPickEndpoint,
  showUseLocation,
  onUseLocation,
  leadingIcon,
}) => {
  const [focused, setFocused] = useState(false);
  const { suggestions, resetSession } = useAutocompleteSuggestions(focused ? value : '');

  const handleSelectSuggestion = async (suggestion: google.maps.places.AutocompleteSuggestion) => {
    const pred = suggestion.placePrediction;
    if (!pred) return;
    const label = pred.mainText?.text || pred.text.text;
    setFocused(false);
    try {
      const place = pred.toPlace();
      await place.fetchFields({ fields: ['location', 'displayName', 'formattedAddress'] });
      const loc = place.location;
      onPickEndpoint({
        label: place.displayName || label,
        placeId: place.id,
        location: loc ? { lat: loc.lat(), lng: loc.lng() } : undefined,
        query: place.formattedAddress || pred.text.text,
      });
      resetSession();
    } catch {
      onPickEndpoint({ label, query: pred.text.text });
      resetSession();
    }
  };

  return (
    <div className="relative">
      <div className="flex h-11 items-center gap-2.5 rounded-2xl border border-slate-900/10 bg-white/55 px-3 dark:border-white/12 dark:bg-white/8">
        <span className="shrink-0">{leadingIcon}</span>
        <input
          type="text"
          value={value}
          onFocus={() => setFocused(true)}
          onBlur={() => window.setTimeout(() => setFocused(false), 180)}
          onChange={(e) => onTextChange(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && value.trim()) {
              setFocused(false);
              onPickEndpoint({ label: value.trim(), query: value.trim() });
            }
          }}
          placeholder={placeholder}
          className="min-w-0 flex-1 bg-transparent text-sm text-slate-900 placeholder:text-slate-500 focus:outline-none dark:text-white dark:placeholder:text-white/50"
        />
        {value && (
          <button
            type="button"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => {
              onTextChange('');
              resetSession();
            }}
            aria-label="Clear field"
            className="flex h-6 w-6 items-center justify-center rounded-full text-slate-500 hover:bg-black/5 dark:text-white/60 dark:hover:bg-white/10"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        )}
      </div>

      {focused && (showUseLocation || suggestions.length > 0) && (
        <div className="animate-glass-in absolute left-0 right-0 top-[48px] z-40 max-h-52 overflow-y-auto rounded-2xl border border-black/10 bg-white/95 py-1 shadow-xl backdrop-blur-md dark:border-white/15 dark:bg-slate-900/95">
          {showUseLocation && onUseLocation && (
            <button
              type="button"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => {
                setFocused(false);
                onUseLocation();
              }}
              className="flex w-full items-center gap-2.5 px-3.5 py-2 text-left text-xs font-semibold text-[#0a84ff] hover:bg-black/5 dark:text-[#409cff] dark:hover:bg-white/10"
            >
              <LocateFixed className="h-3.5 w-3.5" />
              <span>Your location</span>
            </button>
          )}
          {suggestions.map((suggestion) => {
            const pred = suggestion.placePrediction;
            if (!pred) return null;
            return (
              <button
                key={pred.placeId || pred.text.text}
                type="button"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => void handleSelectSuggestion(suggestion)}
                className="flex w-full items-center gap-2.5 px-3.5 py-2 text-left hover:bg-black/5 dark:hover:bg-white/10"
              >
                <MapPin className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                <div className="min-w-0">
                  <div className="truncate text-xs font-medium text-slate-900 dark:text-white">
                    {pred.mainText?.text || pred.text.text}
                  </div>
                  {pred.secondaryText?.text && (
                    <div className="truncate text-[11px] text-slate-500 dark:text-white/55">
                      {pred.secondaryText.text}
                    </div>
                  )}
                </div>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};

export const DirectionsSheet: React.FC<DirectionsSheetProps> = ({
  origin,
  destination,
  waypoints,
  travelMode,
  routes,
  selectedRouteIndex,
  isLoading,
  error,
  userLocation,
  onOriginChange,
  onDestinationChange,
  onWaypointsChange,
  onTravelModeChange,
  onSelectRoute,
  onSwap,
  onRetry,
  onClose,
  onRequestUserLocation,
}) => {
  const [originDraft, setOriginDraft] = useState(origin?.label ?? '');
  const isMobile = useIsMobile();
  const [destDraft, setDestDraft] = useState(destination?.label ?? '');
  const [expandedStepsRoute, setExpandedStepsRoute] = useState<number | null>(0);

  // Keep draft inputs aligned when parent swaps or pre-fills endpoints
  React.useEffect(() => {
    setOriginDraft(origin?.label ?? '');
  }, [origin?.label]);

  React.useEffect(() => {
    setDestDraft(destination?.label ?? '');
  }, [destination?.label]);

  const innerContent = (
    <>
      <div className="px-4 pb-3 pt-1 sm:px-5 sm:pt-4">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-bold text-slate-900 dark:text-white">Directions</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close directions"
            className="flex h-10 w-10 items-center justify-center rounded-full text-slate-600 hover:bg-black/6 dark:text-white/75 dark:hover:bg-white/10 sm:h-8 sm:w-8"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Mode Segmented Control */}
        <div className="mt-3 grid grid-cols-4 gap-1 rounded-2xl bg-slate-900/6 p-1 dark:bg-white/8">
          {MODE_OPTIONS.map((m) => {
            const active = travelMode === m.id;
            return (
              <button
                key={m.id}
                type="button"
                onClick={() => onTravelModeChange(m.id)}
                className={`flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-semibold transition-all ${
                  active
                    ? 'bg-white text-[#0a84ff] shadow-sm dark:bg-[#409cff]/25 dark:text-white'
                    : 'text-slate-600 hover:text-slate-900 dark:text-white/65 dark:hover:text-white'
                }`}
              >
                {m.icon}
                <span className="hidden sm:inline">{m.label}</span>
              </button>
            );
          })}
        </div>

        {/* Origin / Waypoints / Destination inputs */}
        <div className="mt-3 flex items-start gap-2">
          <div className="flex-1 space-y-2">
            <EndpointInput
              placeholder="Choose starting point"
              value={originDraft}
              onTextChange={(v) => {
                setOriginDraft(v);
                if (!v.trim()) onOriginChange(null);
              }}
              onPickEndpoint={(ep) => {
                setOriginDraft(ep.label);
                onOriginChange(ep);
              }}
              showUseLocation
              onUseLocation={() => {
                if (userLocation) {
                  onOriginChange({ label: 'Your location', location: userLocation });
                } else {
                  onRequestUserLocation();
                }
              }}
              leadingIcon={
                <span className="block h-3 w-3 rounded-full border-2 border-slate-700 dark:border-white" />
              }
            />

            {waypoints.map((wp, idx) => (
              <div key={idx} className="flex items-center gap-1.5">
                <div className="flex-1">
                  <EndpointInput
                    placeholder="Add stop"
                    value={wp.label}
                    onTextChange={(v) => {
                      const next = [...waypoints];
                      next[idx] = { label: v, query: v };
                      onWaypointsChange(next);
                    }}
                    onPickEndpoint={(ep) => {
                      const next = [...waypoints];
                      next[idx] = ep;
                      onWaypointsChange(next);
                    }}
                    leadingIcon={
                      <span className="block h-2.5 w-2.5 rounded-full bg-amber-500" />
                    }
                  />
                </div>
                <button
                  type="button"
                  onClick={() => onWaypointsChange(waypoints.filter((_, i) => i !== idx))}
                  aria-label="Remove stop"
                  className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-slate-500 hover:bg-black/6 dark:text-white/60"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}

            <EndpointInput
              placeholder="Choose destination"
              value={destDraft}
              onTextChange={(v) => {
                setDestDraft(v);
                if (!v.trim()) onDestinationChange(null);
              }}
              onPickEndpoint={(ep) => {
                setDestDraft(ep.label);
                onDestinationChange(ep);
              }}
              leadingIcon={<MapPin className="h-4 w-4 text-[#ea4335]" />}
            />
          </div>

          <button
            type="button"
            onClick={onSwap}
            aria-label="Swap starting point and destination"
            title="Swap endpoints"
            className="mt-7 flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-slate-900/6 text-slate-700 transition-colors hover:bg-slate-900/12 dark:bg-white/10 dark:text-white/85 dark:hover:bg-white/18"
          >
            <ArrowUpDown className="h-4 w-4" />
          </button>
        </div>

        {travelMode !== 'TRANSIT' && waypoints.length < 3 && (
          <button
            type="button"
            onClick={() => onWaypointsChange([...waypoints, { label: '' }])}
            className="mt-2.5 inline-flex items-center gap-1.5 text-xs font-semibold text-[#0a84ff] hover:underline dark:text-[#409cff]"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Add stop</span>
          </button>
        )}
      </div>

      {/* Results area */}
      <div
        className={`border-t border-slate-900/8 px-4 py-4 dark:border-white/10 sm:px-5 ${
          isMobile ? '' : 'glass-scroll flex-1 overflow-y-auto'
        }`}
      >
        {isLoading && (
          <div className="flex items-center justify-center gap-2.5 py-8 text-sm text-slate-600 dark:text-white/70">
            <Loader2 className="h-4 w-4 animate-spin text-[#0a84ff]" />
            <span>Finding best routes…</span>
          </div>
        )}

        {!isLoading && error && (
          <div className="rounded-2xl bg-rose-500/10 p-4 text-xs text-rose-700 dark:text-rose-300">
            <p className="font-medium">{error}</p>
            <button
              type="button"
              onClick={onRetry}
              className="mt-2.5 rounded-xl bg-rose-600 px-3 py-1.5 font-semibold text-white hover:bg-rose-700"
            >
              Try again
            </button>
          </div>
        )}

        {!isLoading && !error && routes.length === 0 && (
          <p className="py-6 text-center text-xs text-slate-500 dark:text-white/55">
            Enter a starting point and destination to compare routes and turn-by-turn steps.
          </p>
        )}

        {!isLoading && !error && routes.length > 0 && (
          <div className="space-y-2.5">
            {routes.map((route) => {
              const selected = route.index === selectedRouteIndex;
              const stepsOpen = expandedStepsRoute === route.index && selected;
              return (
                <div
                  key={route.index}
                  className={`overflow-hidden rounded-2xl border transition-all ${
                    selected
                      ? 'border-[#0a84ff]/45 bg-[#0a84ff]/8 dark:border-[#409cff]/45 dark:bg-[#409cff]/14'
                      : 'border-slate-900/8 bg-white/35 hover:bg-white/55 dark:border-white/10 dark:bg-white/5 dark:hover:bg-white/8'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => {
                      onSelectRoute(route.index);
                      setExpandedStepsRoute((prev) =>
                        prev === route.index && selected ? null : route.index
                      );
                    }}
                    className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left"
                  >
                    <div className="min-w-0">
                      <div className="flex items-baseline gap-2">
                        <span className="font-mono-tabular text-base font-bold text-slate-900 dark:text-white">
                          {formatDuration(route.durationMillis)}
                        </span>
                        <span className="font-mono-tabular text-xs font-medium text-slate-600 dark:text-white/65">
                          {formatDistance(route.distanceMeters)}
                        </span>
                      </div>
                      <div className="mt-0.5 truncate text-xs text-slate-600 dark:text-white/70">
                        {route.description}
                      </div>
                    </div>
                    {route.steps.length > 0 &&
                      (stepsOpen ? (
                        <ChevronUp className="h-4 w-4 shrink-0 text-slate-500" />
                      ) : (
                        <ChevronDown className="h-4 w-4 shrink-0 text-slate-500" />
                      ))}
                  </button>

                  {stepsOpen && route.steps.length > 0 && (
                    <ol className="divide-y divide-slate-900/6 border-t border-slate-900/8 px-4 pb-3 pt-1 dark:divide-white/8 dark:border-white/10">
                      {route.steps.slice(0, 18).map((step, i) => (
                        <li key={i} className="flex items-start gap-2.5 py-2 text-xs">
                          <CornerUpRight className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#0a84ff] dark:text-[#409cff]" />
                          <div className="min-w-0 flex-1 text-slate-800 dark:text-white/85">
                            {step.instruction}
                          </div>
                          {step.distanceMeters > 0 && (
                            <span className="font-mono-tabular shrink-0 text-[11px] text-slate-500 dark:text-white/50">
                              {formatDistance(step.distanceMeters)}
                            </span>
                          )}
                        </li>
                      ))}
                    </ol>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </>
  );

  if (isMobile) {
    return <div className="flex flex-col">{innerContent}</div>;
  }

  return (
    <LiquidGlass
      variant="panel"
      radius={28}
      className="animate-glass-in pointer-events-auto flex max-h-[calc(100dvh-140px)] w-full flex-col overflow-hidden"
    >
      {innerContent}
    </LiquidGlass>
  );
};
