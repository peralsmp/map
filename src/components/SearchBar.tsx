import React, { useMemo, useRef, useState } from 'react';
import {
  Coffee,
  Compass,
  Fuel,
  Hotel,
  Loader2,
  MapPin,
  Menu,
  Navigation,
  Pill,
  Search,
  TrainFront,
  Trees,
  Utensils,
  X,
} from 'lucide-react';
import { useMap, useMapsLibrary } from '@vis.gl/react-google-maps';
import { LiquidGlass } from './LiquidGlass';
import { GlassEffectContainer } from './GlassEffectContainer';
import { useAutocompleteSuggestions } from '../hooks/useAutocompleteSuggestions';
import { NEARBY_CATEGORIES, notifyIfQuotaError } from '../lib/placeHelpers';
import type { CategoryFilterDef, PlaceSummary, RecentSearchItem } from '../types/maps';

interface SearchBarProps {
  query: string;
  onQueryChange: (val: string) => void;
  onSubmitSearch: (text: string) => void;
  onSelectPredictionPlace: (place: google.maps.places.Place) => void;
  onSelectRecent: (item: RecentSearchItem) => void;
  onOpenDirections: () => void;
  onToggleMenu: () => void;
  activeCategoryId: string | null;
  onSelectCategory: (category: CategoryFilterDef | null) => void;
  isSearching: boolean;
  recentSearches: RecentSearchItem[];
  searchResults: PlaceSummary[];
  onSelectResult: (place: PlaceSummary) => void;
}

const CATEGORY_ICONS: Record<string, React.ReactNode> = {
  restaurants: <Utensils className="h-3.5 w-3.5" />,
  coffee: <Coffee className="h-3.5 w-3.5" />,
  hotels: <Hotel className="h-3.5 w-3.5" />,
  transit: <TrainFront className="h-3.5 w-3.5" />,
  gas: <Fuel className="h-3.5 w-3.5" />,
  parks: <Trees className="h-3.5 w-3.5" />,
  pharmacies: <Pill className="h-3.5 w-3.5" />,
  attractions: <Compass className="h-3.5 w-3.5" />,
};

export const SearchBar: React.FC<SearchBarProps> = ({
  query,
  onQueryChange,
  onSubmitSearch,
  onSelectPredictionPlace,
  onSelectRecent,
  onOpenDirections,
  onToggleMenu,
  activeCategoryId,
  onSelectCategory,
  isSearching,
  recentSearches,
}) => {
  const map = useMap();
  const placesLib = useMapsLibrary('places');
  const [focused, setFocused] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const locationBias = useMemo(() => {
    const center = map?.getCenter();
    if (!center) return undefined;
    return {
      center: { lat: center.lat(), lng: center.lng() },
      radius: 15000,
    };
    // Deliberately keyed once when focused so pan won't spam autocomplete
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [focused, map]);

  const { suggestions, isLoading, error, retry, resetSession } = useAutocompleteSuggestions(
    focused ? query : '',
    locationBias ? { locationBias } : {}
  );

  const showDropdown =
    focused &&
    (suggestions.length > 0 ||
      isLoading ||
      error !== null ||
      (query.trim().length < 2 && recentSearches.length > 0));

  const handleSuggestionPick = async (suggestion: google.maps.places.AutocompleteSuggestion) => {
    if (!placesLib || !suggestion.placePrediction) return;
    const pred = suggestion.placePrediction;
    onQueryChange(pred.text.text);
    setFocused(false);
    inputRef.current?.blur();
    try {
      const place = pred.toPlace();
      onSelectPredictionPlace(place);
      resetSession();
    } catch (err) {
      notifyIfQuotaError(err);
      console.error('Failed to select autocomplete prediction:', err);
    }
  };

  return (
    <div className="pointer-events-auto flex w-full flex-col gap-2.5">
      {/* Iconic iOS 27 Liquid Glass row: Circular Menu button + Capsule Search Bar in shared GlassEffectContainer */}
      <GlassEffectContainer axis="x" spacing={14} className="z-20 w-full">
        <LiquidGlass
          variant="circle"
          radius={26}
          interactive
          className="h-[52px] w-[52px] shrink-0"
        >
          <button
            type="button"
            onClick={onToggleMenu}
            aria-label="Open saved places and menu"
            className="flex h-full w-full items-center justify-center rounded-full text-slate-900 transition-opacity hover:opacity-80 focus-visible:outline-2 focus-visible:outline-[#0a84ff] dark:text-white"
          >
            <Menu className="h-5 w-5" strokeWidth={2.2} />
          </button>
        </LiquidGlass>

        <div className="relative flex-1 min-w-0">
          <LiquidGlass
            variant="capsule"
            radius={26}
            data-glass-droplet="true"
            className="h-[52px] w-full"
          >
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!query.trim()) return;
                setFocused(false);
                inputRef.current?.blur();
                onSubmitSearch(query.trim());
              }}
              className="flex h-full w-full items-center gap-2 px-4"
            >
              <Search
                className="h-[18px] w-[18px] shrink-0 text-slate-700 dark:text-white/80"
                strokeWidth={2.2}
              />
              <input
                ref={inputRef}
                type="text"
                value={query}
                onFocus={() => setFocused(true)}
                onBlur={() => window.setTimeout(() => setFocused(false), 180)}
                onChange={(e) => onQueryChange(e.target.value)}
                placeholder="Search Maps"
                aria-label="Search Google Maps"
                className="min-w-0 flex-1 bg-transparent text-[15px] font-medium text-slate-900 placeholder:text-slate-600 focus:outline-none dark:text-white dark:placeholder:text-white/60"
              />
              {(isLoading || isSearching) && (
                <Loader2 className="h-4 w-4 shrink-0 animate-spin text-[#0a84ff] dark:text-[#409cff]" />
              )}
              {query.length > 0 && !isSearching && (
                <button
                  type="button"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => {
                    onQueryChange('');
                    resetSession();
                    inputRef.current?.focus();
                  }}
                  aria-label="Clear search"
                  className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-slate-600 hover:bg-black/5 dark:text-white/70 dark:hover:bg-white/10"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
              <span
                aria-hidden="true"
                className="h-5 w-px shrink-0 bg-slate-900/12 dark:bg-white/15"
              />
              <button
                type="button"
                onClick={onOpenDirections}
                aria-label="Get directions"
                title="Directions"
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[#0a84ff] transition-transform hover:scale-105 active:scale-95 dark:text-[#409cff]"
              >
                <Navigation className="h-[18px] w-[18px]" strokeWidth={2.2} />
              </button>
            </form>
          </LiquidGlass>

          {/* Autocomplete / Recent searches dropdown */}
          {showDropdown && (
            <LiquidGlass
              variant="panel"
              radius={24}
              tintOverride={46}
              className="animate-glass-in absolute left-0 right-0 top-[60px] z-40 overflow-hidden"
            >
              <div className="glass-scroll max-h-[320px] overflow-y-auto py-1.5">
                {error && (
                  <div className="flex items-center justify-between gap-3 px-4 py-3 text-xs text-rose-600 dark:text-rose-400">
                    <span>Unable to load suggestions.</span>
                    <button
                      type="button"
                      onMouseDown={(e) => e.preventDefault()}
                      onClick={retry}
                      className="rounded-lg bg-rose-500/10 px-2.5 py-1 font-semibold hover:bg-rose-500/20"
                    >
                      Retry
                    </button>
                  </div>
                )}

                {query.trim().length < 2 && recentSearches.length > 0 && (
                  <>
                    <div className="px-4 pb-1 pt-2 text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                      Recent
                    </div>
                    {recentSearches.slice(0, 6).map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        onMouseDown={(e) => e.preventDefault()}
                        onClick={() => {
                          setFocused(false);
                          onSelectRecent(item);
                        }}
                        className="flex w-full items-center gap-3 px-4 py-2.5 text-left transition-colors hover:bg-black/5 dark:hover:bg-white/10"
                      >
                        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-slate-900/6 text-slate-600 dark:bg-white/10 dark:text-white/75">
                          <Search className="h-3.5 w-3.5" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="truncate text-sm font-medium text-slate-900 dark:text-white">
                            {item.query}
                          </div>
                          {item.subtitle && (
                            <div className="truncate text-xs text-slate-500 dark:text-white/60">
                              {item.subtitle}
                            </div>
                          )}
                        </div>
                      </button>
                    ))}
                  </>
                )}

                {suggestions.map((suggestion) => {
                  const pred = suggestion.placePrediction;
                  if (!pred) return null;
                  const main = pred.mainText?.text || pred.text.text;
                  const secondary = pred.secondaryText?.text;
                  return (
                    <button
                      key={pred.placeId || pred.text.text}
                      type="button"
                      onMouseDown={(e) => e.preventDefault()}
                      onClick={() => void handleSuggestionPick(suggestion)}
                      className="flex w-full items-center gap-3 px-4 py-2.5 text-left transition-colors hover:bg-black/5 dark:hover:bg-white/10"
                    >
                      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#0a84ff]/12 text-[#0a84ff] dark:bg-[#409cff]/20 dark:text-[#409cff]">
                        <MapPin className="h-4 w-4" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="truncate text-sm font-medium text-slate-900 dark:text-white">
                          {main}
                        </div>
                        {secondary && (
                          <div className="truncate text-xs text-slate-600 dark:text-white/65">
                            {secondary}
                          </div>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            </LiquidGlass>
          )}
        </div>
      </GlassEffectContainer>

      {/* Horizontal nearby category filter capsules */}
      <div className="no-scrollbar flex items-center gap-2 overflow-x-auto pb-1">
        {NEARBY_CATEGORIES.map((cat) => {
          const isActive = activeCategoryId === cat.id;
          return (
            <LiquidGlass
              key={cat.id}
              variant="capsule"
              radius={20}
              interactive
              accent={isActive ? 'blue' : 'none'}
              className="h-[36px] shrink-0"
            >
              <button
                type="button"
                onClick={() => onSelectCategory(isActive ? null : cat)}
                className={`flex h-full items-center gap-1.5 whitespace-nowrap px-3.5 text-[13px] font-semibold transition-colors ${
                  isActive
                    ? 'text-[#0a84ff] dark:text-white'
                    : 'text-slate-800 hover:text-slate-950 dark:text-white/90 dark:hover:text-white'
                }`}
              >
                {CATEGORY_ICONS[cat.id]}
                <span>{cat.label}</span>
              </button>
            </LiquidGlass>
          );
        })}
      </div>
    </div>
  );
};
