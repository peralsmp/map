import React, { useCallback, useEffect, useRef, useState } from 'react';
import { APIProvider, useMapsLibrary } from '@vis.gl/react-google-maps';
import { Loader2, MapPin, Star, X } from 'lucide-react';
import { GlassProvider, useGlass } from './context/GlassContext';
import { SavedPlacesProvider, useSavedPlaces } from './context/SavedPlacesContext';
import { OfflineAreasProvider, useOfflineAreas } from './context/OfflineAreasContext';
import { MapCanvas } from './components/MapCanvas';
import { SearchBar } from './components/SearchBar';
import { PlaceDetailsSheet } from './components/PlaceDetailsSheet';
import { DirectionsSheet } from './components/DirectionsSheet';
import { SavedPlacesSheet } from './components/SavedPlacesSheet';
import { LayersPopover } from './components/LayersPopover';
import { GlassLabPanel } from './components/GlassLabPanel';
import { FloatingControls } from './components/FloatingControls';
import { FloatingTabDock } from './components/FloatingTabDock';
import { StreetViewOverlay } from './components/StreetViewOverlay';
import { QuotaBanner } from './components/QuotaBanner';
import { LiquidGlass } from './components/LiquidGlass';
import { LiquidMetaballDefs } from './components/GlassEffectContainer';
import { SwipeableSheet } from './components/SwipeableSheet';
import { OfflineVectorMap } from './components/OfflineVectorMap';
import { OfflineIndicator } from './components/OfflineIndicator';
import { useOnlineStatus } from './hooks/useOnlineStatus';
import { useIsMobile } from './hooks/useIsMobile';
import {
  PLACE_DETAIL_FIELDS,
  PLACE_SEARCH_FIELDS,
  mapGooglePlaceToSummary,
  notifyIfQuotaError,
} from './lib/placeHelpers';
import type {
  ActiveTab,
  CategoryFilterDef,
  ComputedRouteSummary,
  LatLngPoint,
  MapOverlayLayers,
  MapTypeOption,
  OfflineAreaPack,
  OfflineAreaPoint,
  PlaceSummary,
  RecentSearchItem,
  RouteEndpoint,
  SavedPlaceItem,
  SheetSnapPoint,
  StreetViewTarget,
  TravelModeOption,
} from './types/maps';

const LiquidMapsWorkspace: React.FC = () => {
  const placesLib = useMapsLibrary('places');
  const { glassLabOpen, setGlassLabOpen, toggleGlassLab } = useGlass();
  const { savedPlaces, recentSearches, addRecentSearch } = useSavedPlaces();
  const { saveCustomAreaPack, setActiveOfflinePackId } = useOfflineAreas();
  const isOnline = useOnlineStatus();
  const isMobile = useIsMobile();

  const mapRef = useRef<google.maps.Map | null>(null);
  const [heading, setHeading] = useState(0);

  // Map view & layers state
  const [mapTypeId, setMapTypeId] = useState<MapTypeOption>('roadmap');
  const [overlays, setOverlays] = useState<MapOverlayLayers>({
    traffic: false,
    transit: false,
    bicycling: false,
  });
  const [layersOpen, setLayersOpen] = useState(false);

  // Navigation & panels
  const [activeTab, setActiveTab] = useState<ActiveTab>('explore');
  const [query, setQuery] = useState('');
  const [activeCategoryId, setActiveCategoryId] = useState<string | null>(null);
  const [searchResults, setSearchResults] = useState<PlaceSummary[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [selectedPlace, setSelectedPlace] = useState<PlaceSummary | null>(null);
  const [isLoadingDetails, setIsLoadingDetails] = useState(false);

  // User geolocation
  const [userLocation, setUserLocation] = useState<LatLngPoint | null>(null);

  // Directions state
  const [routeOrigin, setRouteOrigin] = useState<RouteEndpoint | null>(null);
  const [routeDestination, setRouteDestination] = useState<RouteEndpoint | null>(null);
  const [routeWaypoints, setRouteWaypoints] = useState<RouteEndpoint[]>([]);
  const [travelMode, setTravelMode] = useState<TravelModeOption>('DRIVING');
  const [routes, setRoutes] = useState<ComputedRouteSummary[]>([]);
  const [selectedRouteIndex, setSelectedRouteIndex] = useState(0);
  const [isRouting, setIsRouting] = useState(false);
  const [routeError, setRouteError] = useState<string | null>(null);
  const [routeTriggerKey, setRouteTriggerKey] = useState(0);

  // Street View state
  const [streetViewTarget, setStreetViewTarget] = useState<StreetViewTarget | null>(null);

  // Offline preview & mobile sheet coordination
  const [offlinePreviewMode, setOfflinePreviewMode] = useState(false);
  const [savedInitialSection, setSavedInitialSection] = useState<'places' | 'offline'>('places');
  const [mobileSheetSnap, setMobileSheetSnap] = useState<SheetSnapPoint>('half');

  // Subtle floating toast notification
  const [toast, setToast] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const notify = useCallback((message: string) => {
    setToast(message);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(null), 2800);
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    };
  }, []);

  const focusLocation = useCallback((loc: LatLngPoint, zoom = 15) => {
    const map = mapRef.current;
    if (!map) return;
    map.panTo(loc);
    if ((map.getZoom() ?? 0) < zoom) {
      map.setZoom(zoom);
    }
  }, []);

  const fetchAndShowPlaceById = useCallback(
    async (placeId: string, fallbackSummary?: PlaceSummary) => {
      if (fallbackSummary) {
        setSelectedPlace(fallbackSummary);
        setActiveTab('explore');
        focusLocation(fallbackSummary.location, 15);
      }
      if (!placesLib) return;

      setIsLoadingDetails(true);
      try {
        const place = new placesLib.Place({ id: placeId });
        await place.fetchFields({ fields: PLACE_DETAIL_FIELDS });
        const summary = mapGooglePlaceToSummary(place);
        if (summary) {
          setSelectedPlace(summary);
          setActiveTab('explore');
          if (place.viewport && mapRef.current) {
            mapRef.current.fitBounds(place.viewport, {
              top: 100,
              right: 80,
              bottom: 110,
              left: window.innerWidth >= 1024 ? 420 : 28,
            });
          } else {
            focusLocation(summary.location, 16);
          }
          addRecentSearch({
            query: summary.name,
            subtitle: summary.address,
            placeId: summary.id,
            location: summary.location,
          });
        }
      } catch (err) {
        notifyIfQuotaError(err);
        if (!fallbackSummary) {
          notify('Unable to load place details.');
        }
        console.error('Place detail fetch failed:', err);
      } finally {
        setIsLoadingDetails(false);
      }
    },
    [placesLib, focusLocation, addRecentSearch, notify]
  );

  const handleSelectPredictionPlace = useCallback(
    async (place: google.maps.places.Place) => {
      setIsLoadingDetails(true);
      setActiveTab('explore');
      setActiveCategoryId(null);
      try {
        await place.fetchFields({ fields: PLACE_DETAIL_FIELDS });
        const summary = mapGooglePlaceToSummary(place);
        if (summary) {
          setSelectedPlace(summary);
          setSearchResults([summary]);
          if (place.viewport && mapRef.current) {
            mapRef.current.fitBounds(place.viewport, {
              top: 100,
              right: 80,
              bottom: 110,
              left: window.innerWidth >= 1024 ? 420 : 28,
            });
          } else {
            focusLocation(summary.location, 16);
          }
          addRecentSearch({
            query: summary.name,
            subtitle: summary.address,
            placeId: summary.id,
            location: summary.location,
          });
        }
      } catch (err) {
        notifyIfQuotaError(err);
        notify('Unable to load selected place.');
        console.error('Selected prediction fetchFields failed:', err);
      } finally {
        setIsLoadingDetails(false);
      }
    },
    [focusLocation, addRecentSearch, notify]
  );

  const runTextSearch = useCallback(
    async (textQuery: string, fitBounds = true) => {
      if (!placesLib || !textQuery.trim()) return;
      setIsSearching(true);
      setActiveTab('explore');
      setSelectedPlace(null);

      try {
        const bounds = mapRef.current?.getBounds();
        const request: google.maps.places.SearchByTextRequest = {
          textQuery: textQuery.trim(),
          fields: PLACE_SEARCH_FIELDS,
          maxResultCount: 12,
          ...(bounds ? { locationBias: bounds } : {}),
        };
        const { places } = await placesLib.Place.searchByText(request);
        const mapped = (places ?? [])
          .map(mapGooglePlaceToSummary)
          .filter((p): p is PlaceSummary => p !== null);

        setSearchResults(mapped);
        addRecentSearch({ query: textQuery.trim() });

        if (mapped.length === 0) {
          notify(`No places found for "${textQuery}"`);
        } else if (mapped.length === 1) {
          void fetchAndShowPlaceById(mapped[0].id, mapped[0]);
        } else if (fitBounds && mapRef.current) {
          const nextBounds = new google.maps.LatLngBounds();
          mapped.forEach((m) => nextBounds.extend(m.location));
          mapRef.current.fitBounds(nextBounds, {
            top: 120,
            right: 84,
            bottom: 120,
            left: window.innerWidth >= 1024 ? 420 : 32,
          });
        }
      } catch (err) {
        notifyIfQuotaError(err);
        notify('Search request failed. Please try again.');
        console.error('searchByText failed:', err);
      } finally {
        setIsSearching(false);
      }
    },
    [placesLib, addRecentSearch, notify, fetchAndShowPlaceById]
  );

  const handleSelectCategory = useCallback(
    async (category: CategoryFilterDef | null) => {
      if (!category) {
        setActiveCategoryId(null);
        setSearchResults([]);
        setSelectedPlace(null);
        return;
      }

      setActiveCategoryId(category.id);
      setQuery(category.label);
      setActiveTab('explore');
      setSelectedPlace(null);

      if (!placesLib || !mapRef.current) return;
      const center = mapRef.current.getCenter();
      if (!center) return;

      setIsSearching(true);
      try {
        const { places } = await placesLib.Place.searchNearby({
          fields: PLACE_SEARCH_FIELDS,
          locationRestriction: {
            center: { lat: center.lat(), lng: center.lng() },
            radius: 4000,
          },
          includedPrimaryTypes: category.includedTypes,
          maxResultCount: 12,
        });
        const mapped = (places ?? [])
          .map(mapGooglePlaceToSummary)
          .filter((p): p is PlaceSummary => p !== null);

        if (mapped.length > 0) {
          setSearchResults(mapped);
          const nextBounds = new google.maps.LatLngBounds();
          mapped.forEach((m) => nextBounds.extend(m.location));
          mapRef.current.fitBounds(nextBounds, {
            top: 120,
            right: 84,
            bottom: 120,
            left: window.innerWidth >= 1024 ? 420 : 32,
          });
        } else {
          await runTextSearch(category.textQuery, true);
        }
      } catch (err) {
        notifyIfQuotaError(err);
        console.error('searchNearby failed:', err);
        notify(`Could not load nearby ${category.label.toLowerCase()}.`);
      } finally {
        setIsSearching(false);
      }
    },
    [placesLib, runTextSearch, notify]
  );

  const handleMapClick = useCallback(
    (latLng: LatLngPoint, placeId?: string) => {
      setLayersOpen(false);
      if (activeTab === 'directions') return;

      if (placeId) {
        void fetchAndShowPlaceById(placeId);
      } else {
        const dropped: PlaceSummary = {
          id: `pin-${latLng.lat.toFixed(5)}-${latLng.lng.toFixed(5)}`,
          name: 'Dropped Pin',
          address: `${latLng.lat.toFixed(5)}, ${latLng.lng.toFixed(5)}`,
          location: latLng,
          primaryTypeDisplayName: 'Coordinates',
          isDroppedPin: true,
        };
        setSelectedPlace(dropped);
        setActiveTab('explore');
      }
    },
    [activeTab, fetchAndShowPlaceById]
  );

  const handleGetDirectionsToPlace = useCallback(
    (place: PlaceSummary) => {
      setActiveTab('directions');
      setDestinationSafe(place);
      if (!routeOrigin && userLocation) {
        setRouteOrigin({ label: 'Your location', location: userLocation });
      }
      setLayersOpen(false);
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [routeOrigin, userLocation]
  );

  const setDestinationSafe = (place: PlaceSummary) => {
    setRouteDestination({
      label: place.name,
      location: place.location,
      placeId: place.id,
      query: place.address,
    });
    setSelectedRouteIndex(0);
  };

  const handleLocateMe = useCallback(() => {
    if (!navigator.geolocation) {
      notify('Geolocation is not supported in this browser.');
      return;
    }
    notify('Locating you…');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const loc = { lat: pos.coords.latitude, lng: pos.coords.longitude };
        setUserLocation(loc);
        focusLocation(loc, 15);
        if (activeTab === 'directions' && !routeOrigin) {
          setRouteOrigin({ label: 'Your location', location: loc });
        }
      },
      (err) => {
        if (err.code === err.PERMISSION_DENIED) {
          notify('Location access denied. Please allow location permission.');
        } else {
          notify('Unable to determine your location.');
        }
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  }, [focusLocation, notify, activeTab, routeOrigin]);

  const handleOpenStreetViewFromCurrent = useCallback(() => {
    const center = mapRef.current?.getCenter();
    const loc = selectedPlace?.location ?? (center ? { lat: center.lat(), lng: center.lng() } : null);
    if (!loc) return;
    setStreetViewTarget({
      location: loc,
      label: selectedPlace?.name || 'Street View',
    });
  }, [selectedPlace]);

  const handleSelectSavedPin = useCallback(
    (item: SavedPlaceItem) => {
      if (item.placeId && !item.placeId.startsWith('pin-')) {
        const fallback: PlaceSummary | undefined = item.location
          ? {
              id: item.placeId,
              name: item.name,
              address: item.address,
              location: item.location,
              rating: item.rating,
              primaryTypeDisplayName: item.category,
            }
          : undefined;
        void fetchAndShowPlaceById(item.placeId, fallback);
      } else if (item.location) {
        setSelectedPlace({
          id: item.placeId,
          name: item.name,
          address: item.address,
          location: item.location,
          primaryTypeDisplayName: item.category,
          isDroppedPin: true,
        });
        setActiveTab('explore');
        focusLocation(item.location, 15);
      }
    },
    [fetchAndShowPlaceById, focusLocation]
  );

  const handleSelectRecent = useCallback(
    (item: RecentSearchItem) => {
      setQuery(item.query);
      if (item.placeId && !item.placeId.startsWith('pin-')) {
        void fetchAndShowPlaceById(item.placeId);
      } else {
        void runTextSearch(item.query, true);
      }
    },
    [fetchAndShowPlaceById, runTextSearch]
  );

  const handleRoutesComputed = useCallback(
    (nextRoutes: ComputedRouteSummary[], err: string | null, loading: boolean) => {
      setRoutes(nextRoutes);
      setRouteError(err);
      setIsRouting(loading);
      if (!loading && nextRoutes.length > 0) {
        setSelectedRouteIndex((prev) => (prev < nextRoutes.length ? prev : 0));
      }
    },
    []
  );

  const handleSwapEndpoints = useCallback(() => {
    setRouteOrigin(routeDestination);
    setRouteDestination(routeOrigin);
    setSelectedRouteIndex(0);
  }, [routeOrigin, routeDestination]);

  const showResultsList =
    activeTab === 'explore' && !selectedPlace && searchResults.length > 1;

  const anyMobileSheetOpen =
    isMobile &&
    (Boolean(selectedPlace && activeTab === 'explore') ||
      showResultsList ||
      activeTab === 'directions' ||
      activeTab === 'saved' ||
      layersOpen ||
      glassLabOpen);

  const hideRightUtilityCluster =
    anyMobileSheetOpen && (mobileSheetSnap === 'half' || mobileSheetSnap === 'expanded');

  const handleOpenOfflineAreas = useCallback(() => {
    setSavedInitialSection('offline');
    setLayersOpen(false);
    setGlassLabOpen(false);
    setActiveTab('saved');
  }, [setGlassLabOpen]);

  const handleSaveCurrentArea = useCallback(
    (name: string) => {
      const m = mapRef.current;
      const centerObj = m?.getCenter();
      const center: LatLngPoint = centerObj
        ? { lat: centerObj.lat(), lng: centerObj.lng() }
        : { lat: 37.7749, lng: -122.4194 };
      const b = m?.getBounds();
      const ne = b?.getNorthEast();
      const sw = b?.getSouthWest();
      const bounds =
        ne && sw
          ? { north: ne.lat(), south: sw.lat(), east: ne.lng(), west: sw.lng() }
          : {
              north: center.lat + 0.04,
              south: center.lat - 0.04,
              east: center.lng + 0.05,
              west: center.lng - 0.05,
            };
      const pack = saveCustomAreaPack({ name, center, bounds, savedPlaces });
      notify(`Saved "${pack.name}" for offline use`);
    },
    [saveCustomAreaPack, savedPlaces, notify]
  );

  const handleOpenPackOnMap = useCallback(
    (pack: OfflineAreaPack) => {
      setOfflinePreviewMode(false);
      setActiveTab('explore');
      if (mapRef.current) {
        const bounds = new google.maps.LatLngBounds(
          { lat: pack.bounds.south, lng: pack.bounds.west },
          { lat: pack.bounds.north, lng: pack.bounds.east }
        );
        mapRef.current.fitBounds(bounds, {
          top: 90,
          right: 40,
          bottom: 110,
          left: window.innerWidth >= 1024 ? 420 : 28,
        });
      }
      notify(`Showing ${pack.name}`);
    },
    [notify]
  );

  const handlePreviewPackOffline = useCallback(
    (pack: OfflineAreaPack) => {
      setActiveOfflinePackId(pack.id);
      setOfflinePreviewMode(true);
      setLayersOpen(false);
      setGlassLabOpen(false);
      setActiveTab('explore');
    },
    [setActiveOfflinePackId, setGlassLabOpen]
  );

  const handleJumpToOfflinePointOnline = useCallback(
    (point: OfflineAreaPoint) => {
      setOfflinePreviewMode(false);
      setSelectedPlace({
        id: `offline-${point.id}`,
        name: point.name,
        address: point.description,
        location: point.location,
        primaryTypeDisplayName: point.category,
        isDroppedPin: true,
      });
      focusLocation(point.location, 15);
    },
    [focusLocation]
  );

  const showOfflineOverlay = !isOnline || offlinePreviewMode;

  return (
    <div className="relative h-full w-full overflow-hidden">
      {/* Full-Viewport Live Google Map */}
      <MapCanvas
        mapTypeId={mapTypeId}
        overlays={overlays}
        searchResults={searchResults}
        selectedPlace={selectedPlace}
        savedPlaces={savedPlaces}
        userLocation={userLocation}
        activeTab={activeTab}
        routeOrigin={routeOrigin}
        routeDestination={routeDestination}
        routeWaypoints={routeWaypoints}
        travelMode={travelMode}
        selectedRouteIndex={selectedRouteIndex}
        routeTriggerKey={routeTriggerKey}
        onMapReady={(m) => {
          mapRef.current = m;
        }}
        onMapClick={handleMapClick}
        onSelectSearchResult={(place) => {
          void fetchAndShowPlaceById(place.id, place);
        }}
        onSelectSavedPin={handleSelectSavedPin}
        onRoutesComputed={handleRoutesComputed}
        onHeadingChange={setHeading}
      />

      {/* Terms-Safe Offline Vector Map Overlay when disconnected or previewing a downloaded area */}
      {showOfflineOverlay && (
        <div className="fixed inset-0 z-10">
          <OfflineVectorMap
            previewMode={offlinePreviewMode}
            onExitPreview={() => setOfflinePreviewMode(false)}
            onJumpToPointOnline={handleJumpToOfflinePointOnline}
          />
        </div>
      )}

      {/* Offline Status Pill */}
      <OfflineIndicator onOpenOfflineAreas={handleOpenOfflineAreas} />

      {/* Left Floating Optical Column: Search Bar + Desktop/Mobile Active Drawer */}
      <div className="pointer-events-none fixed left-3 right-16 top-[max(1rem,env(safe-area-inset-top))] z-20 flex flex-col gap-3 sm:left-4 sm:right-auto sm:top-4 sm:w-[392px]">
        {!showOfflineOverlay && activeTab !== 'directions' && activeTab !== 'saved' && (
          <SearchBar
            query={query}
            onQueryChange={setQuery}
            onSubmitSearch={(txt) => {
              setActiveCategoryId(null);
              void runTextSearch(txt, true);
            }}
            onSelectPredictionPlace={(place) => {
              void handleSelectPredictionPlace(place);
            }}
            onSelectRecent={handleSelectRecent}
            onOpenDirections={() => {
              setActiveTab('directions');
              if (selectedPlace) {
                setDestinationSafe(selectedPlace);
              }
            }}
            onToggleMenu={() => {
              setSavedInitialSection('places');
              setActiveTab((prev) => (prev === 'saved' ? 'explore' : 'saved'));
            }}
            activeCategoryId={activeCategoryId}
            onSelectCategory={(cat) => {
              void handleSelectCategory(cat);
            }}
            isSearching={isSearching}
            recentSearches={recentSearches}
            searchResults={searchResults}
            onSelectResult={(p) => void fetchAndShowPlaceById(p.id, p)}
          />
        )}

        {/* Place Details Glass Sheet (Swipeable bottom sheet on mobile) */}
        {activeTab === 'explore' && selectedPlace && (
          <SwipeableSheet
            key={`place-${selectedPlace.id}`}
            initialSnap="half"
            onSnapChange={setMobileSheetSnap}
            onClose={() => setSelectedPlace(null)}
            ariaLabel={selectedPlace.name}
          >
            <PlaceDetailsSheet
              place={selectedPlace}
              isLoadingDetails={isLoadingDetails}
              onClose={() => setSelectedPlace(null)}
              onGetDirections={handleGetDirectionsToPlace}
              onOpenStreetView={(place) =>
                setStreetViewTarget({ location: place.location, label: place.name })
              }
              onNotify={notify}
            />
          </SwipeableSheet>
        )}

        {/* Multi-Result Category / Search List Sheet (Now swipeable on mobile too!) */}
        {showResultsList && (
          <SwipeableSheet
            key="search-results"
            initialSnap="half"
            onSnapChange={setMobileSheetSnap}
            onClose={() => {
              setSearchResults([]);
              setActiveCategoryId(null);
              setQuery('');
            }}
            ariaLabel="Search results"
          >
            {isMobile ? (
              <div className="flex flex-col">
                <div className="flex items-center justify-between border-b border-slate-900/8 px-4 pb-2.5 pt-1 dark:border-white/10">
                  <span className="text-sm font-bold text-slate-900 dark:text-white">
                    {searchResults.length} results
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setSearchResults([]);
                      setActiveCategoryId(null);
                      setQuery('');
                    }}
                    aria-label="Clear results"
                    className="flex h-10 w-10 items-center justify-center rounded-full text-slate-600 hover:bg-black/6 dark:text-white/75"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
                <div className="divide-y divide-slate-900/8 dark:divide-white/10">
                  {searchResults.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => void fetchAndShowPlaceById(item.id, item)}
                      className="flex min-h-[68px] w-full items-center gap-3 px-4 py-3 text-left transition-colors active:bg-black/5 dark:active:bg-white/10"
                    >
                      <div className="h-12 w-12 shrink-0 overflow-hidden rounded-xl bg-slate-200 dark:bg-slate-800">
                        {item.photos?.[0]?.uri ? (
                          <img
                            src={item.photos[0].uri}
                            alt={item.name}
                            referrerPolicy="no-referrer"
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <div className="flex h-full w-full items-center justify-center">
                            <MapPin className="h-4 w-4 text-[#0a84ff]" />
                          </div>
                        )}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="truncate text-sm font-semibold text-slate-900 dark:text-white">
                          {item.name}
                        </div>
                        <div className="mt-0.5 flex items-center gap-1.5 text-xs text-slate-600 dark:text-white/65">
                          {typeof item.rating === 'number' && (
                            <>
                              <span className="font-mono-tabular inline-flex items-center gap-0.5 font-semibold text-slate-900 dark:text-white">
                                <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
                                {item.rating.toFixed(1)}
                              </span>
                              <span aria-hidden="true">·</span>
                            </>
                          )}
                          <span className="truncate">
                            {item.primaryTypeDisplayName || item.address}
                          </span>
                        </div>
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              <LiquidGlass
                variant="panel"
                radius={26}
                className="animate-glass-in pointer-events-auto flex max-h-[calc(100dvh-215px)] flex-col overflow-hidden"
              >
                <div className="flex items-center justify-between border-b border-slate-900/8 px-4 py-3 dark:border-white/10">
                  <span className="text-xs font-semibold text-slate-700 dark:text-white/80">
                    {searchResults.length} results
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setSearchResults([]);
                      setActiveCategoryId(null);
                      setQuery('');
                    }}
                    aria-label="Clear results"
                    className="flex h-7 w-7 items-center justify-center rounded-full text-slate-500 hover:bg-black/6 dark:text-white/65"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
                <div className="glass-scroll divide-y divide-slate-900/8 overflow-y-auto dark:divide-white/10">
                  {searchResults.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => void fetchAndShowPlaceById(item.id, item)}
                      className="flex w-full items-center gap-3 px-4 py-3 text-left transition-colors hover:bg-black/5 dark:hover:bg-white/10"
                    >
                      <div className="h-12 w-12 shrink-0 overflow-hidden rounded-xl bg-slate-200 dark:bg-slate-800">
                        {item.photos?.[0]?.uri ? (
                          <img
                            src={item.photos[0].uri}
                            alt={item.name}
                            referrerPolicy="no-referrer"
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <div className="flex h-full w-full items-center justify-center">
                            <MapPin className="h-4 w-4 text-[#0a84ff]" />
                          </div>
                        )}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="truncate text-sm font-semibold text-slate-900 dark:text-white">
                          {item.name}
                        </div>
                        <div className="mt-0.5 flex items-center gap-1.5 text-xs text-slate-600 dark:text-white/65">
                          {typeof item.rating === 'number' && (
                            <>
                              <span className="font-mono-tabular inline-flex items-center gap-0.5 font-semibold text-slate-900 dark:text-white">
                                <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
                                {item.rating.toFixed(1)}
                              </span>
                              <span aria-hidden="true">·</span>
                            </>
                          )}
                          <span className="truncate">
                            {item.primaryTypeDisplayName || item.address}
                          </span>
                        </div>
                      </div>
                    </button>
                  ))}
                </div>
              </LiquidGlass>
            )}
          </SwipeableSheet>
        )}

        {/* Directions Sheet */}
        {activeTab === 'directions' && (
          <SwipeableSheet
            key="directions-sheet"
            initialSnap="half"
            onSnapChange={setMobileSheetSnap}
            onClose={() => setActiveTab('explore')}
            ariaLabel="Directions"
            desktopClassName="pointer-events-auto w-full"
          >
            <DirectionsSheet
              origin={routeOrigin}
              destination={routeDestination}
              waypoints={routeWaypoints}
              travelMode={travelMode}
              routes={routes}
              selectedRouteIndex={selectedRouteIndex}
              isLoading={isRouting}
              error={routeError}
              userLocation={userLocation}
              onOriginChange={setRouteOrigin}
              onDestinationChange={setRouteDestination}
              onWaypointsChange={setRouteWaypoints}
              onTravelModeChange={(mode) => {
                setTravelMode(mode);
                setSelectedRouteIndex(0);
              }}
              onSelectRoute={setSelectedRouteIndex}
              onSwap={handleSwapEndpoints}
              onRetry={() => setRouteTriggerKey((k) => k + 1)}
              onClose={() => setActiveTab('explore')}
              onRequestUserLocation={handleLocateMe}
            />
          </SwipeableSheet>
        )}

        {/* Saved Places & Offline Areas Sheet */}
        {activeTab === 'saved' && (
          <SwipeableSheet
            key={`saved-sheet-${savedInitialSection}`}
            initialSnap="half"
            onSnapChange={setMobileSheetSnap}
            onClose={() => setActiveTab('explore')}
            ariaLabel="Saved places and offline areas"
            desktopClassName="pointer-events-auto w-full"
          >
            <SavedPlacesSheet
              initialSection={savedInitialSection}
              onSelectSaved={handleSelectSavedPin}
              onDirectionsToSaved={(item) => {
                setActiveTab('directions');
                setRouteDestination({
                  label: item.name,
                  location: item.location,
                  placeId: item.placeId,
                  query: item.address,
                });
                if (!routeOrigin && userLocation) {
                  setRouteOrigin({ label: 'Your location', location: userLocation });
                }
              }}
              onSelectRecent={handleSelectRecent}
              onSaveCurrentArea={handleSaveCurrentArea}
              onOpenPackOnMap={handleOpenPackOnMap}
              onPreviewPackOffline={handlePreviewPackOffline}
              onNotify={notify}
              onClose={() => setActiveTab('explore')}
            />
          </SwipeableSheet>
        )}
      </div>

      {/* Right-Side Popovers / Mobile Swipeable Drawers: Glass Lab & Layers */}
      {glassLabOpen && (
        <SwipeableSheet
          key="glass-lab-sheet"
          initialSnap="half"
          onSnapChange={setMobileSheetSnap}
          onClose={() => setGlassLabOpen(false)}
          ariaLabel="Liquid Glass Lab"
          mobileZClass="z-40"
          dockClearance={false}
          desktopClassName="fixed right-4 top-16 z-30"
        >
          <GlassLabPanel onClose={() => setGlassLabOpen(false)} />
        </SwipeableSheet>
      )}

      {layersOpen && (
        <SwipeableSheet
          key="layers-sheet"
          initialSnap="half"
          onSnapChange={setMobileSheetSnap}
          onClose={() => setLayersOpen(false)}
          ariaLabel="Map layers and style"
          mobileZClass="z-40"
          dockClearance={false}
          desktopClassName="fixed bottom-10 right-[72px] z-30"
        >
          <LayersPopover
            mapTypeId={mapTypeId}
            overlays={overlays}
            onMapTypeChange={setMapTypeId}
            onToggleOverlay={(key) =>
              setOverlays((prev) => ({ ...prev, [key]: !prev[key] }))
            }
            onOpenOfflineAreas={handleOpenOfflineAreas}
            onClose={() => setLayersOpen(false)}
          />
        </SwipeableSheet>
      )}

      {/* Floating Right Controls (smoothly recede when a mobile sheet is raised) */}
      <FloatingControls
        heading={heading}
        layersOpen={layersOpen}
        hideRightCluster={hideRightUtilityCluster || showOfflineOverlay}
        onToggleLayers={() => {
          setGlassLabOpen(false);
          setLayersOpen((v) => !v);
        }}
        onOpenStreetView={handleOpenStreetViewFromCurrent}
        onLocateMe={handleLocateMe}
        onResetNorth={() => mapRef.current?.setHeading(0)}
        onZoomIn={() => {
          const m = mapRef.current;
          if (m) m.setZoom((m.getZoom() ?? 13) + 1);
        }}
        onZoomOut={() => {
          const m = mapRef.current;
          if (m) m.setZoom((m.getZoom() ?? 13) - 1);
        }}
      />

      {/* Bottom Floating Liquid Glass Tab Dock */}
      <FloatingTabDock
        activeTab={activeTab}
        layersOpen={layersOpen}
        onSelectTab={(tab) => {
          if (tab === 'saved') setSavedInitialSection('places');
          setActiveTab(tab);
          setLayersOpen(false);
          setGlassLabOpen(false);
        }}
        onToggleLayers={() => {
          setGlassLabOpen(false);
          setLayersOpen((v) => !v);
        }}
        onToggleGlassLab={() => {
          setLayersOpen(false);
          toggleGlassLab();
        }}
      />

      {/* Toast Notice */}
      {toast && (
        <div className="pointer-events-none fixed inset-x-0 bottom-[calc(88px+env(safe-area-inset-bottom))] z-50 flex justify-center px-4 sm:bottom-[96px]">
          <LiquidGlass variant="capsule" radius={20} tintOverride={46} className="px-4 py-2">
            <span className="text-xs font-semibold text-slate-900 dark:text-white">{toast}</span>
          </LiquidGlass>
        </div>
      )}

      {/* Street View 360° Interactive Overlay */}
      {streetViewTarget && (
        <StreetViewOverlay
          target={streetViewTarget}
          onClose={() => setStreetViewTarget(null)}
        />
      )}
    </div>
  );
};

export default function App() {
  const apiKey = import.meta.env.VITE_GOOGLE_MAPS_API_KEY as string | undefined;
  const [quotaExceeded, setQuotaExceeded] = useState(false);

  useEffect(() => {
    const onQuota = () => setQuotaExceeded(true);
    window.addEventListener('gmp-quota-exceeded', onQuota);
    return () => window.removeEventListener('gmp-quota-exceeded', onQuota);
  }, []);

  if (!apiKey) {
    return (
      <GlassProvider>
        <div className="flex h-full w-full items-center justify-center bg-slate-100 p-6 dark:bg-[#090d14]">
          <LiquidGlass variant="panel" radius={28} className="max-w-md p-6 text-center">
            <Loader2 className="mx-auto h-7 w-7 text-[#0a84ff]" />
            <h1 className="mt-3 text-lg font-bold text-slate-900 dark:text-white">
              Google Maps key needed
            </h1>
            <p className="mt-1.5 text-sm text-slate-600 dark:text-white/70">
              Enable Google Maps Platform in your environment secrets as{' '}
              <code className="font-mono-tabular rounded bg-black/8 px-1.5 py-0.5 text-xs dark:bg-white/12">
                VITE_GOOGLE_MAPS_API_KEY
              </code>{' '}
              to render the live map.
            </p>
          </LiquidGlass>
        </div>
      </GlassProvider>
    );
  }

  return (
    <GlassProvider>
      <SavedPlacesProvider>
        <OfflineAreasProvider>
          <LiquidMetaballDefs />
          <div className="flex h-full w-full flex-col overflow-hidden">
            {quotaExceeded && <QuotaBanner onDismiss={() => setQuotaExceeded(false)} />}
            <div className="relative min-h-0 flex-1">
              <APIProvider
                apiKey={apiKey}
                libraries={['places', 'routes', 'streetView', 'marker']}
              >
                <LiquidMapsWorkspace />
              </APIProvider>
            </div>
          </div>
        </OfflineAreasProvider>
      </SavedPlacesProvider>
    </GlassProvider>
  );
}
