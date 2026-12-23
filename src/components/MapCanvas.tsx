import React, { useEffect, useMemo, useRef } from 'react';
import {
  AdvancedMarker,
  Map as GoogleMap,
  useMap,
  useMapsLibrary,
} from '@vis.gl/react-google-maps';
import { Bookmark, MapPin, Navigation } from 'lucide-react';
import { useGlass } from '../context/GlassContext';
import { notifyIfQuotaError } from '../lib/placeHelpers';
import type {
  ComputedRouteSummary,
  LatLngPoint,
  MapOverlayLayers,
  MapTypeOption,
  PlaceSummary,
  RouteEndpoint,
  SavedPlaceItem,
  TravelModeOption,
} from '../types/maps';

interface MapCanvasProps {
  mapTypeId: MapTypeOption;
  overlays: MapOverlayLayers;
  searchResults: PlaceSummary[];
  selectedPlace: PlaceSummary | null;
  savedPlaces: SavedPlaceItem[];
  userLocation: LatLngPoint | null;
  activeTab: string | null;
  routeOrigin: RouteEndpoint | null;
  routeDestination: RouteEndpoint | null;
  routeWaypoints: RouteEndpoint[];
  travelMode: TravelModeOption;
  selectedRouteIndex: number;
  routeTriggerKey: number;
  onMapReady: (map: google.maps.Map) => void;
  onMapClick: (latLng: LatLngPoint, placeId?: string) => void;
  onSelectSearchResult: (place: PlaceSummary) => void;
  onSelectSavedPin: (item: SavedPlaceItem) => void;
  onRoutesComputed: (routes: ComputedRouteSummary[], error: string | null, loading: boolean) => void;
  onHeadingChange?: (heading: number) => void;
}

const DEFAULT_CENTER: LatLngPoint = { lat: 37.7749, lng: -122.4194 }; // San Francisco

/** Manages native Google Maps Traffic, Transit, and Bicycling overlay layers imperatively. */
const NativeOverlayController: React.FC<{
  overlays: MapOverlayLayers;
  onMapReady: (map: google.maps.Map) => void;
  onHeadingChange?: (heading: number) => void;
}> = ({ overlays, onMapReady, onHeadingChange }) => {
  const map = useMap();
  const trafficRef = useRef<google.maps.TrafficLayer | null>(null);
  const transitRef = useRef<google.maps.TransitLayer | null>(null);
  const bikeRef = useRef<google.maps.BicyclingLayer | null>(null);
  const onHeadingRef = useRef(onHeadingChange);
  const onReadyRef = useRef(onMapReady);

  useEffect(() => {
    onHeadingRef.current = onHeadingChange;
    onReadyRef.current = onMapReady;
  });

  useEffect(() => {
    if (!map) return;
    onReadyRef.current(map);
    const headingListener = map.addListener('heading_changed', () => {
      onHeadingRef.current?.(map.getHeading() ?? 0);
    });
    return () => {
      google.maps.event.removeListener(headingListener);
    };
  }, [map]);

  useEffect(() => {
    if (!map) return;
    if (overlays.traffic) {
      if (!trafficRef.current) trafficRef.current = new google.maps.TrafficLayer();
      trafficRef.current.setMap(map);
    } else if (trafficRef.current) {
      trafficRef.current.setMap(null);
    }
  }, [map, overlays.traffic]);

  useEffect(() => {
    if (!map) return;
    if (overlays.transit) {
      if (!transitRef.current) transitRef.current = new google.maps.TransitLayer();
      transitRef.current.setMap(map);
    } else if (transitRef.current) {
      transitRef.current.setMap(null);
    }
  }, [map, overlays.transit]);

  useEffect(() => {
    if (!map) return;
    if (overlays.bicycling) {
      if (!bikeRef.current) bikeRef.current = new google.maps.BicyclingLayer();
      bikeRef.current.setMap(map);
    } else if (bikeRef.current) {
      bikeRef.current.setMap(null);
    }
  }, [map, overlays.bicycling]);

  useEffect(() => {
    return () => {
      trafficRef.current?.setMap(null);
      transitRef.current?.setMap(null);
      bikeRef.current?.setMap(null);
    };
  }, []);

  return null;
};

type ComputeRoutesPromise = ReturnType<typeof google.maps.routes.Route.computeRoutes>;

function endpointToSdkInput(ep: RouteEndpoint): string | google.maps.LatLngLiteral | null {
  if (ep.location) return { lat: ep.location.lat, lng: ep.location.lng };
  if (ep.query && ep.query.trim()) return ep.query.trim();
  if (ep.label && ep.label.trim()) return ep.label.trim();
  return null;
}

function serializeEndpoint(ep: RouteEndpoint | null): string {
  if (!ep) return '';
  if (ep.location) return `${ep.location.lat.toFixed(5)},${ep.location.lng.toFixed(5)}`;
  return (ep.query || ep.label || '').trim();
}

/**
 * Modern Routes API renderer using Route.computeRoutes() + createPolylines().
 * Stores imperative polylines in useRef, deduplicates requests via primitive keys,
 * and never auto-retries failed requests.
 */
const RouteLayerRenderer: React.FC<{
  origin: RouteEndpoint | null;
  destination: RouteEndpoint | null;
  waypoints: RouteEndpoint[];
  travelMode: TravelModeOption;
  selectedRouteIndex: number;
  triggerKey: number;
  isDark: boolean;
  onRoutesComputed: (routes: ComputedRouteSummary[], error: string | null, loading: boolean) => void;
}> = ({
  origin,
  destination,
  waypoints,
  travelMode,
  selectedRouteIndex,
  triggerKey,
  isDark,
  onRoutesComputed,
}) => {
  const map = useMap();
  const routesLib = useMapsLibrary('routes');
  const polylinesRef = useRef<google.maps.Polyline[]>([]);
  const rawRoutesRef = useRef<google.maps.routes.Route[]>([]);
  const lastFetchedKeyRef = useRef<string | null>(null);
  const inFlightRef = useRef<{ key: string; promise: ComputeRoutesPromise } | null>(null);
  const originRef = useRef(origin);
  const destinationRef = useRef(destination);
  const waypointsRef = useRef(waypoints);
  const callbackRef = useRef(onRoutesComputed);

  useEffect(() => {
    originRef.current = origin;
    destinationRef.current = destination;
    waypointsRef.current = waypoints;
    callbackRef.current = onRoutesComputed;
  });

  const originKey = serializeEndpoint(origin);
  const destKey = serializeEndpoint(destination);
  const waypointsKey = waypoints.map((w) => serializeEndpoint(w)).filter(Boolean).join('|');

  const clearPolylines = () => {
    polylinesRef.current.forEach((p) => p.setMap(null));
    polylinesRef.current = [];
  };

  // Re-style polylines when selected route index or theme changes
  useEffect(() => {
    if (!map || rawRoutesRef.current.length === 0) return;
    clearPolylines();
    const nextPolylines: google.maps.Polyline[] = [];

    // Draw inactive alternatives first, active route on top
    rawRoutesRef.current.forEach((route, idx) => {
      if (idx === selectedRouteIndex) return;
      const lines = route.createPolylines();
      lines.forEach((line) => {
        line.setOptions({
          strokeColor: isDark ? '#64748b' : '#94a3b8',
          strokeOpacity: 0.72,
          strokeWeight: 5,
          zIndex: 10,
        });
        line.setMap(map);
        nextPolylines.push(line);
      });
    });

    const activeRoute = rawRoutesRef.current[selectedRouteIndex] ?? rawRoutesRef.current[0];
    if (activeRoute) {
      const outlineLines = activeRoute.createPolylines();
      outlineLines.forEach((line) => {
        line.setOptions({
          strokeColor: isDark ? '#0f172a' : '#1e3a8a',
          strokeOpacity: 0.45,
          strokeWeight: 10,
          zIndex: 20,
        });
        line.setMap(map);
        nextPolylines.push(line);
      });
      const mainLines = activeRoute.createPolylines();
      mainLines.forEach((line) => {
        line.setOptions({
          strokeColor: isDark ? '#409cff' : '#0a84ff',
          strokeOpacity: 0.98,
          strokeWeight: 6,
          zIndex: 25,
        });
        line.setMap(map);
        nextPolylines.push(line);
      });
    }

    polylinesRef.current = nextPolylines;
  }, [map, selectedRouteIndex, isDark]);

  useEffect(() => {
    if (!originKey || !destKey) {
      clearPolylines();
      rawRoutesRef.current = [];
      lastFetchedKeyRef.current = null;
      inFlightRef.current = null;
      callbackRef.current([], null, false);
      return;
    }

    if (!map || !routesLib) return;

    const requestKey = `${originKey}->${waypointsKey}->${destKey}:${travelMode}:${triggerKey}`;
    if (lastFetchedKeyRef.current === requestKey) return;

    const originInput = originRef.current ? endpointToSdkInput(originRef.current) : null;
    const destInput = destinationRef.current ? endpointToSdkInput(destinationRef.current) : null;
    if (!originInput || !destInput) return;

    let cancelled = false;
    let activePromise: ComputeRoutesPromise;

    if (inFlightRef.current?.key === requestKey) {
      activePromise = inFlightRef.current.promise;
    } else {
      clearPolylines();
      rawRoutesRef.current = [];
      const interList = waypointsRef.current
        .map(endpointToSdkInput)
        .filter((v): v is string | google.maps.LatLngLiteral => v !== null);

      const request: google.maps.routes.ComputeRoutesRequest = {
        origin: originInput,
        destination: destInput,
        ...(interList.length > 0 && travelMode !== 'TRANSIT'
          ? { intermediates: interList.map((location) => ({ location })) }
          : {}),
        travelMode,
        computeAlternativeRoutes: interList.length === 0,
        fields: ['path', 'distanceMeters', 'durationMillis', 'viewport', 'legs', 'description', 'warnings'],
      };

      activePromise = routesLib.Route.computeRoutes(request);
      inFlightRef.current = { key: requestKey, promise: activePromise };
    }

    callbackRef.current([], null, true);

    activePromise
      .then((res) => {
        if (cancelled) return;
        if (inFlightRef.current?.key === requestKey) inFlightRef.current = null;
        lastFetchedKeyRef.current = requestKey;

        const computed = res.routes ?? [];
        if (computed.length === 0) {
          rawRoutesRef.current = [];
          clearPolylines();
          callbackRef.current([], 'No route found between these locations.', false);
          return;
        }

        rawRoutesRef.current = computed;
        const primary = computed[0];

        // Fit map cleanly accounting for left drawer padding
        if (primary.viewport) {
          map.fitBounds(primary.viewport, {
            top: 90,
            right: 84,
            bottom: 110,
            left: window.innerWidth >= 1024 ? 430 : 40,
          });
        }

        // Paint polylines immediately
        clearPolylines();
        const nextPolylines: google.maps.Polyline[] = [];
        computed.forEach((route, idx) => {
          if (idx === 0) return;
          const lines = route.createPolylines();
          lines.forEach((line) => {
            line.setOptions({
              strokeColor: isDark ? '#64748b' : '#94a3b8',
              strokeOpacity: 0.72,
              strokeWeight: 5,
              zIndex: 10,
            });
            line.setMap(map);
            nextPolylines.push(line);
          });
        });
        const outlineLines = primary.createPolylines();
        outlineLines.forEach((line) => {
          line.setOptions({
            strokeColor: isDark ? '#0f172a' : '#1e3a8a',
            strokeOpacity: 0.45,
            strokeWeight: 10,
            zIndex: 20,
          });
          line.setMap(map);
          nextPolylines.push(line);
        });
        const mainLines = primary.createPolylines();
        mainLines.forEach((line) => {
          line.setOptions({
            strokeColor: isDark ? '#409cff' : '#0a84ff',
            strokeOpacity: 0.98,
            strokeWeight: 6,
            zIndex: 25,
          });
          line.setMap(map);
          nextPolylines.push(line);
        });
        polylinesRef.current = nextPolylines;

        const summaries: ComputedRouteSummary[] = computed.map((route, index) => {
          const steps = (route.legs ?? []).flatMap((leg) =>
            (leg.steps ?? []).map((step) => ({
              instruction:
                step.instructions?.replace(/<[^>]+>/g, '') ||
                (step as unknown as { navigationInstruction?: { instructions?: string } })
                  .navigationInstruction?.instructions ||
                'Continue',
              distanceMeters: step.distanceMeters ?? 0,
              durationMillis: (step as unknown as { durationMillis?: number }).durationMillis ?? 0,
              maneuver: (step as unknown as { maneuver?: string }).maneuver ?? undefined,
            }))
          );
          return {
            index,
            distanceMeters: route.distanceMeters ?? 0,
            durationMillis: route.durationMillis ?? 0,
            description:
              (route as unknown as { description?: string }).description ||
              (index === 0 ? 'Fastest route' : `Alternative route ${index + 1}`),
            warnings: Array.isArray((route as unknown as { warnings?: string[] }).warnings)
              ? (route as unknown as { warnings: string[] }).warnings
              : [],
            steps,
          };
        });

        callbackRef.current(summaries, null, false);
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        if (inFlightRef.current?.key === requestKey) inFlightRef.current = null;
        lastFetchedKeyRef.current = requestKey;
        notifyIfQuotaError(err);
        rawRoutesRef.current = [];
        clearPolylines();
        const message =
          err instanceof Error ? err.message : 'Unable to calculate route for this selection.';
        callbackRef.current([], message, false);
      });

    return () => {
      cancelled = true;
    };
  }, [map, routesLib, originKey, destKey, waypointsKey, travelMode, triggerKey, isDark]);

  useEffect(() => {
    return () => clearPolylines();
  }, []);

  return null;
};

export const MapCanvas: React.FC<MapCanvasProps> = ({
  mapTypeId,
  overlays,
  searchResults,
  selectedPlace,
  savedPlaces,
  userLocation,
  activeTab,
  routeOrigin,
  routeDestination,
  routeWaypoints,
  travelMode,
  selectedRouteIndex,
  routeTriggerKey,
  onMapReady,
  onMapClick,
  onSelectSearchResult,
  onSelectSavedPin,
  onRoutesComputed,
  onHeadingChange,
}) => {
  const { isDark } = useGlass();

  const savedPinPoints = useMemo(
    () =>
      savedPlaces.filter(
        (s) => s.location && (!selectedPlace || s.placeId !== selectedPlace.id)
      ),
    [savedPlaces, selectedPlace]
  );

  return (
    <div className="absolute inset-0 h-full w-full">
      <GoogleMap
        defaultCenter={DEFAULT_CENTER}
        defaultZoom={13}
        mapId="DEMO_MAP_ID"
        mapTypeId={mapTypeId}
        colorScheme={isDark ? 'DARK' : 'LIGHT'}
        gestureHandling="greedy"
        disableDefaultUI
        clickableIcons
        internalUsageAttributionIds={['gmp_mcp_codeassist_v1_aistudio']}
        className="h-full w-full"
        onClick={(ev) => {
          const latLng = ev.detail.latLng;
          if (!latLng) return;
          onMapClick({ lat: latLng.lat, lng: latLng.lng }, ev.detail.placeId ?? undefined);
        }}
      >
        <NativeOverlayController
          overlays={overlays}
          onMapReady={onMapReady}
          onHeadingChange={onHeadingChange}
        />

        <RouteLayerRenderer
          origin={activeTab === 'directions' ? routeOrigin : null}
          destination={activeTab === 'directions' ? routeDestination : null}
          waypoints={activeTab === 'directions' ? routeWaypoints : []}
          travelMode={travelMode}
          selectedRouteIndex={selectedRouteIndex}
          triggerKey={routeTriggerKey}
          isDark={isDark}
          onRoutesComputed={onRoutesComputed}
        />

        {/* User current geolocation marker */}
        {userLocation && (
          <AdvancedMarker position={userLocation} title="Your location" zIndex={60}>
            <div className="relative flex h-6 w-6 items-center justify-center">
              <span className="absolute h-6 w-6 rounded-full bg-[#0a84ff]/25" />
              <span className="relative h-3.5 w-3.5 rounded-full border-2 border-white bg-[#0a84ff] shadow-md" />
            </div>
          </AdvancedMarker>
        )}

        {/* Saved places markers */}
        {activeTab !== 'directions' &&
          savedPinPoints.map((item) =>
            item.location ? (
              <AdvancedMarker
                key={item.id}
                position={item.location}
                title={item.name}
                zIndex={20}
                onClick={() => onSelectSavedPin(item)}
              >
                <div className="flex h-8 w-8 items-center justify-center rounded-full border border-white/80 bg-rose-500 text-white shadow-lg transition-transform hover:scale-110">
                  <Bookmark className="h-3.5 w-3.5 fill-current" />
                </div>
              </AdvancedMarker>
            ) : null
          )}

        {/* Search / Nearby category markers */}
        {activeTab !== 'directions' &&
          searchResults.map((place, idx) => {
            const isSelected = selectedPlace?.id === place.id;
            if (isSelected) return null;
            return (
              <AdvancedMarker
                key={place.id}
                position={place.location}
                title={place.name}
                zIndex={30 + idx}
                onClick={() => onSelectSearchResult(place)}
              >
                <div className="group flex flex-col items-center">
                  <div className="flex h-8 min-w-8 items-center justify-center rounded-full border border-white/90 bg-white/95 px-2 text-xs font-semibold text-slate-900 shadow-md transition-transform group-hover:scale-110 dark:border-white/25 dark:bg-slate-900/95 dark:text-white">
                    {place.rating ? (
                      <span className="font-mono-tabular">{place.rating.toFixed(1)}</span>
                    ) : (
                      <MapPin className="h-3.5 w-3.5 text-[#0a84ff]" />
                    )}
                  </div>
                  <div className="-mt-1 h-2 w-2 rotate-45 bg-white/95 dark:bg-slate-900/95" />
                </div>
              </AdvancedMarker>
            );
          })}

        {/* Selected Place prominent marker */}
        {selectedPlace && activeTab !== 'directions' && (
          <AdvancedMarker
            position={selectedPlace.location}
            title={selectedPlace.name}
            zIndex={80}
          >
            <div className="flex flex-col items-center">
              <div className="flex h-11 w-11 items-center justify-center rounded-full border-2 border-white bg-[#ea4335] text-white shadow-xl">
                <MapPin className="h-5 w-5 fill-white/20" />
              </div>
              <div className="-mt-1.5 h-3 w-3 rotate-45 border-r-2 border-b-2 border-white bg-[#ea4335]" />
            </div>
          </AdvancedMarker>
        )}

        {/* Route Origin & Destination pins when Directions tab is open */}
        {activeTab === 'directions' && routeOrigin?.location && (
          <AdvancedMarker position={routeOrigin.location} title={routeOrigin.label} zIndex={75}>
            <div className="flex h-7 w-7 items-center justify-center rounded-full border-2 border-white bg-slate-900 text-white shadow-lg dark:bg-white dark:text-slate-900">
              <span className="text-[11px] font-bold">A</span>
            </div>
          </AdvancedMarker>
        )}
        {activeTab === 'directions' && routeDestination?.location && (
          <AdvancedMarker
            position={routeDestination.location}
            title={routeDestination.label}
            zIndex={80}
          >
            <div className="flex h-9 w-9 items-center justify-center rounded-full border-2 border-white bg-[#0a84ff] text-white shadow-xl">
              <Navigation className="h-4 w-4" />
            </div>
          </AdvancedMarker>
        )}
      </GoogleMap>
    </div>
  );
};
