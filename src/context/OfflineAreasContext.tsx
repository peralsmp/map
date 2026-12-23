import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import {
  OFFLINE_AREA_PRESETS,
  measureSerializedBytes,
} from '../data/offlineAreaPresets';
import type {
  LatLngPoint,
  OfflineAreaBounds,
  OfflineAreaPack,
  OfflineAreaPoint,
  SavedPlaceItem,
} from '../types/maps';

const STORAGE_KEY = 'liquid-maps-offline-packs-v1';

interface OfflineAreasContextValue {
  downloadedPacks: OfflineAreaPack[];
  downloadingProgress: Record<string, number>;
  activeOfflinePackId: string | null;
  totalBytesUsed: number;
  isPackDownloaded: (id: string) => boolean;
  downloadPresetPack: (presetId: string) => Promise<OfflineAreaPack | null>;
  saveCustomAreaPack: (params: {
    name: string;
    center: LatLngPoint;
    bounds: OfflineAreaBounds;
    savedPlaces: SavedPlaceItem[];
  }) => OfflineAreaPack;
  removePack: (packId: string) => void;
  setActiveOfflinePackId: (id: string | null) => void;
}

const OfflineAreasContext = createContext<OfflineAreasContextValue | null>(null);

function loadInitialPacks(): OfflineAreaPack[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    return Array.isArray(parsed) ? (parsed as OfflineAreaPack[]) : [];
  } catch {
    return [];
  }
}

export const OfflineAreasProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [downloadedPacks, setDownloadedPacks] = useState<OfflineAreaPack[]>(loadInitialPacks);
  const [downloadingProgress, setDownloadingProgress] = useState<Record<string, number>>({});
  const [activeOfflinePackId, setActiveOfflinePackId] = useState<string | null>(null);
  const timersRef = useRef<number[]>([]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(downloadedPacks));
    } catch {
      // Ignore quota write failures gracefully
    }
  }, [downloadedPacks]);

  useEffect(() => {
    return () => {
      timersRef.current.forEach((id) => window.clearTimeout(id));
      timersRef.current = [];
    };
  }, []);

  const isPackDownloaded = useCallback(
    (id: string) => downloadedPacks.some((p) => p.id === id),
    [downloadedPacks]
  );

  const downloadPresetPack = useCallback(async (presetId: string): Promise<OfflineAreaPack | null> => {
    const preset = OFFLINE_AREA_PRESETS.find((item) => item.id === presetId);
    if (!preset) return null;

    setDownloadingProgress((prev) => ({ ...prev, [presetId]: 18 }));

    await new Promise<void>((resolve) => {
      const t1 = window.setTimeout(() => {
        setDownloadingProgress((prev) => ({ ...prev, [presetId]: 62 }));
      }, 180);
      const t2 = window.setTimeout(() => {
        setDownloadingProgress((prev) => ({ ...prev, [presetId]: 92 }));
      }, 360);
      const t3 = window.setTimeout(resolve, 520);
      timersRef.current.push(t1, t2, t3);
    });

    const basePack: OfflineAreaPack = {
      id: preset.id,
      name: preset.name,
      region: preset.region,
      summary: preset.summary,
      center: preset.center,
      bounds: preset.bounds,
      points: preset.points,
      downloadedAt: new Date().toISOString(),
      sizeBytes: 0,
      isCustom: false,
    };
    const pack: OfflineAreaPack = {
      ...basePack,
      sizeBytes: measureSerializedBytes(basePack),
    };

    setDownloadedPacks((prev) => {
      const without = prev.filter((p) => p.id !== pack.id);
      return [pack, ...without];
    });
    setDownloadingProgress((prev) => {
      const next = { ...prev };
      delete next[presetId];
      return next;
    });
    return pack;
  }, []);

  const saveCustomAreaPack = useCallback(
    ({
      name,
      center,
      bounds,
      savedPlaces,
    }: {
      name: string;
      center: LatLngPoint;
      bounds: OfflineAreaBounds;
      savedPlaces: SavedPlaceItem[];
    }): OfflineAreaPack => {
      const inBounds = savedPlaces.filter(
        (sp) =>
          sp.location &&
          sp.location.lat <= bounds.north &&
          sp.location.lat >= bounds.south &&
          sp.location.lng <= bounds.east &&
          sp.location.lng >= bounds.west
      );

      const points: OfflineAreaPoint[] = (inBounds.length > 0 ? inBounds : savedPlaces.slice(0, 20))
        .filter((sp): sp is SavedPlaceItem & { location: LatLngPoint } => Boolean(sp.location))
        .map((sp) => ({
          id: `saved-${sp.id}`,
          name: sp.name,
          category: 'saved',
          location: sp.location,
          description: sp.note || sp.address || 'Saved location',
        }));

      // Include current center pin if no saved places exist in the frame
      if (points.length === 0) {
        points.push({
          id: `center-${Date.now()}`,
          name: 'Saved Center Point',
          category: 'landmark',
          location: center,
          description: `${center.lat.toFixed(4)}, ${center.lng.toFixed(4)}`,
        });
      }

      const cleanName = name.trim() || 'Saved Map View';
      const basePack: OfflineAreaPack = {
        id: `custom-${Date.now()}`,
        name: cleanName,
        region: `${center.lat.toFixed(2)}°, ${center.lng.toFixed(2)}°`,
        summary: `${points.length} offline point${points.length === 1 ? '' : 's'} captured from map view.`,
        center,
        bounds,
        points,
        downloadedAt: new Date().toISOString(),
        sizeBytes: 0,
        isCustom: true,
      };
      const pack: OfflineAreaPack = {
        ...basePack,
        sizeBytes: measureSerializedBytes(basePack),
      };

      setDownloadedPacks((prev) => [pack, ...prev]);
      setActiveOfflinePackId(pack.id);
      return pack;
    },
    []
  );

  const removePack = useCallback((packId: string) => {
    setDownloadedPacks((prev) => prev.filter((p) => p.id !== packId));
    setActiveOfflinePackId((prev) => (prev === packId ? null : prev));
  }, []);

  const totalBytesUsed = useMemo(
    () => downloadedPacks.reduce((sum, p) => sum + p.sizeBytes, 0),
    [downloadedPacks]
  );

  return (
    <OfflineAreasContext.Provider
      value={{
        downloadedPacks,
        downloadingProgress,
        activeOfflinePackId,
        totalBytesUsed,
        isPackDownloaded,
        downloadPresetPack,
        saveCustomAreaPack,
        removePack,
        setActiveOfflinePackId,
      }}
    >
      {children}
    </OfflineAreasContext.Provider>
  );
};

export function useOfflineAreas(): OfflineAreasContextValue {
  const ctx = useContext(OfflineAreasContext);
  if (!ctx) throw new Error('useOfflineAreas must be used inside OfflineAreasProvider');
  return ctx;
}
