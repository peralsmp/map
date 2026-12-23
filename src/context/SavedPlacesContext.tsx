import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import type { PlaceSummary, RecentSearchItem, SavedListName, SavedPlaceItem } from '../types/maps';

const SAVED_STORAGE_KEY = 'liquid-maps-saved-places-v1';
const RECENT_STORAGE_KEY = 'liquid-maps-recent-searches-v1';
const MAX_RECENT_SEARCHES = 12;

interface SavedPlacesContextValue {
  savedPlaces: SavedPlaceItem[];
  recentSearches: RecentSearchItem[];
  isPlaceSaved: (placeId: string) => boolean;
  getSavedEntry: (placeId: string) => SavedPlaceItem | undefined;
  savePlace: (place: PlaceSummary, listName?: SavedListName, note?: string) => void;
  updateSavedNote: (placeId: string, note: string) => void;
  updateSavedList: (placeId: string, listName: SavedListName) => void;
  removeSavedPlace: (placeId: string) => void;
  addRecentSearch: (item: Omit<RecentSearchItem, 'id' | 'timestamp'>) => void;
  clearRecentSearches: () => void;
}

const SavedPlacesContext = createContext<SavedPlacesContextValue | null>(null);

function loadSaved(): SavedPlaceItem[] {
  try {
    const raw = localStorage.getItem(SAVED_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function loadRecent(): RecentSearchItem[] {
  try {
    const raw = localStorage.getItem(RECENT_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export const SavedPlacesProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [savedPlaces, setSavedPlaces] = useState<SavedPlaceItem[]>(loadSaved);
  const [recentSearches, setRecentSearches] = useState<RecentSearchItem[]>(loadRecent);

  useEffect(() => {
    try {
      localStorage.setItem(SAVED_STORAGE_KEY, JSON.stringify(savedPlaces));
    } catch {
      // ignore storage errors
    }
  }, [savedPlaces]);

  useEffect(() => {
    try {
      localStorage.setItem(RECENT_STORAGE_KEY, JSON.stringify(recentSearches));
    } catch {
      // ignore storage errors
    }
  }, [recentSearches]);

  const isPlaceSaved = useCallback(
    (placeId: string) => savedPlaces.some((item) => item.placeId === placeId),
    [savedPlaces]
  );

  const getSavedEntry = useCallback(
    (placeId: string) => savedPlaces.find((item) => item.placeId === placeId),
    [savedPlaces]
  );

  const savePlace = useCallback(
    (place: PlaceSummary, listName: SavedListName = 'Favorites', note?: string) => {
      setSavedPlaces((prev) => {
        const existingIndex = prev.findIndex((item) => item.placeId === place.id);
        const entry: SavedPlaceItem = {
          id: existingIndex >= 0 ? prev[existingIndex].id : `saved-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          placeId: place.id,
          name: place.name,
          address: place.address,
          category: place.primaryTypeDisplayName || place.primaryType,
          listName,
          note: note ?? (existingIndex >= 0 ? prev[existingIndex].note : undefined),
          savedAt: new Date().toISOString(),
          location: place.location,
          rating: place.rating,
        };
        if (existingIndex >= 0) {
          const next = [...prev];
          next[existingIndex] = entry;
          return next;
        }
        return [entry, ...prev];
      });
    },
    []
  );

  const updateSavedNote = useCallback((placeId: string, note: string) => {
    setSavedPlaces((prev) =>
      prev.map((item) => (item.placeId === placeId ? { ...item, note } : item))
    );
  }, []);

  const updateSavedList = useCallback((placeId: string, listName: SavedListName) => {
    setSavedPlaces((prev) =>
      prev.map((item) => (item.placeId === placeId ? { ...item, listName } : item))
    );
  }, []);

  const removeSavedPlace = useCallback((placeId: string) => {
    setSavedPlaces((prev) => prev.filter((item) => item.placeId !== placeId));
  }, []);

  const addRecentSearch = useCallback((item: Omit<RecentSearchItem, 'id' | 'timestamp'>) => {
    const trimmed = item.query.trim();
    if (!trimmed) return;
    setRecentSearches((prev) => {
      const filtered = prev.filter(
        (existing) =>
          existing.query.toLowerCase() !== trimmed.toLowerCase() &&
          (!item.placeId || existing.placeId !== item.placeId)
      );
      const next: RecentSearchItem = {
        ...item,
        query: trimmed,
        id: `rec-${Date.now()}`,
        timestamp: new Date().toISOString(),
      };
      return [next, ...filtered].slice(0, MAX_RECENT_SEARCHES);
    });
  }, []);

  const clearRecentSearches = useCallback(() => {
    setRecentSearches([]);
  }, []);

  const value = useMemo<SavedPlacesContextValue>(
    () => ({
      savedPlaces,
      recentSearches,
      isPlaceSaved,
      getSavedEntry,
      savePlace,
      updateSavedNote,
      updateSavedList,
      removeSavedPlace,
      addRecentSearch,
      clearRecentSearches,
    }),
    [
      savedPlaces,
      recentSearches,
      isPlaceSaved,
      getSavedEntry,
      savePlace,
      updateSavedNote,
      updateSavedList,
      removeSavedPlace,
      addRecentSearch,
      clearRecentSearches,
    ]
  );

  return <SavedPlacesContext.Provider value={value}>{children}</SavedPlacesContext.Provider>;
};

export function useSavedPlaces(): SavedPlacesContextValue {
  const ctx = useContext(SavedPlacesContext);
  if (!ctx) throw new Error('useSavedPlaces must be used within SavedPlacesProvider');
  return ctx;
}
