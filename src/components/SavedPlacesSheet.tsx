import React, { useState } from 'react';
import {
  Bookmark,
  Check,
  Clock,
  Download,
  HardDrive,
  MapPin,
  Navigation,
  Plus,
  Star,
  Trash2,
  WifiOff,
  X,
} from 'lucide-react';
import { LiquidGlass } from './LiquidGlass';
import { PWAInstallButton } from './PWAInstallButton';
import { useSavedPlaces } from '../context/SavedPlacesContext';
import { useOfflineAreas } from '../context/OfflineAreasContext';
import { OFFLINE_AREA_PRESETS, formatBytesCompact } from '../data/offlineAreaPresets';
import { useIsMobile } from '../hooks/useIsMobile';
import type {
  OfflineAreaPack,
  RecentSearchItem,
  SavedListName,
  SavedPlaceItem,
} from '../types/maps';

interface SavedPlacesSheetProps {
  initialSection?: 'places' | 'offline';
  onSelectSaved: (item: SavedPlaceItem) => void;
  onDirectionsToSaved: (item: SavedPlaceItem) => void;
  onSelectRecent: (item: RecentSearchItem) => void;
  onSaveCurrentArea: (name: string) => void;
  onOpenPackOnMap: (pack: OfflineAreaPack) => void;
  onPreviewPackOffline: (pack: OfflineAreaPack) => void;
  onNotify: (message: string) => void;
  onClose: () => void;
}

const FILTER_TABS: Array<'All' | SavedListName> = ['All', 'Favorites', 'Want to go', 'Starred'];

export const SavedPlacesSheet: React.FC<SavedPlacesSheetProps> = ({
  initialSection = 'places',
  onSelectSaved,
  onDirectionsToSaved,
  onSelectRecent,
  onSaveCurrentArea,
  onOpenPackOnMap,
  onPreviewPackOffline,
  onNotify,
  onClose,
}) => {
  const isMobile = useIsMobile();
  const { savedPlaces, recentSearches, removeSavedPlace, updateSavedNote, clearRecentSearches } =
    useSavedPlaces();
  const {
    downloadedPacks,
    downloadingProgress,
    totalBytesUsed,
    isPackDownloaded,
    downloadPresetPack,
    removePack,
  } = useOfflineAreas();

  const [section, setSection] = useState<'places' | 'offline'>(initialSection);
  const [filter, setFilter] = useState<'All' | SavedListName>('All');
  const [editingNoteId, setEditingNoteId] = useState<string | null>(null);
  const [noteDraft, setNoteDraft] = useState('');
  const [customName, setCustomName] = useState('');
  const [showCustomForm, setShowCustomForm] = useState(false);

  const filtered =
    filter === 'All' ? savedPlaces : savedPlaces.filter((item) => item.listName === filter);

  const customPacks = downloadedPacks.filter((p) => p.isCustom);

  const content = (
    <>
      <div className="px-4 pb-3 pt-1 sm:px-5 sm:pt-4">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-base font-bold text-slate-900 dark:text-white">
            {section === 'places' ? 'Saved Places' : 'Offline Areas'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close saved places"
            className="flex h-10 w-10 items-center justify-center rounded-full text-slate-600 hover:bg-black/6 dark:text-white/75 dark:hover:bg-white/10 sm:h-8 sm:w-8"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Primary Section Switch: Places | Offline Areas */}
        <div className="mt-3 grid grid-cols-2 gap-1 rounded-2xl bg-slate-900/6 p-1 dark:bg-white/8">
          <button
            type="button"
            onClick={() => setSection('places')}
            className={`flex min-h-[38px] items-center justify-center gap-1.5 rounded-xl text-xs font-semibold transition-all ${
              section === 'places'
                ? 'bg-white text-slate-900 shadow-sm dark:bg-white/18 dark:text-white'
                : 'text-slate-600 hover:text-slate-900 dark:text-white/65 dark:hover:text-white'
            }`}
          >
            <Bookmark className="h-3.5 w-3.5" />
            <span>Places ({savedPlaces.length})</span>
          </button>
          <button
            type="button"
            onClick={() => setSection('offline')}
            className={`flex min-h-[38px] items-center justify-center gap-1.5 rounded-xl text-xs font-semibold transition-all ${
              section === 'offline'
                ? 'bg-white text-slate-900 shadow-sm dark:bg-white/18 dark:text-white'
                : 'text-slate-600 hover:text-slate-900 dark:text-white/65 dark:hover:text-white'
            }`}
          >
            <WifiOff className="h-3.5 w-3.5" />
            <span>Offline ({downloadedPacks.length})</span>
          </button>
        </div>

        {section === 'places' && (
          <div className="no-scrollbar mt-3 flex gap-1 overflow-x-auto rounded-2xl bg-slate-900/6 p-1 dark:bg-white/8">
            {FILTER_TABS.map((tab) => {
              const active = filter === tab;
              return (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setFilter(tab)}
                  className={`min-h-[34px] whitespace-nowrap rounded-xl px-3 py-1.5 text-xs font-semibold transition-all ${
                    active
                      ? 'bg-white text-slate-900 shadow-sm dark:bg-white/18 dark:text-white'
                      : 'text-slate-600 hover:text-slate-900 dark:text-white/65 dark:hover:text-white'
                  }`}
                >
                  {tab}
                </button>
              );
            })}
          </div>
        )}
      </div>

      <div
        className={`border-t border-slate-900/8 px-4 py-3 dark:border-white/10 sm:px-5 ${
          isMobile ? '' : 'glass-scroll flex-1 overflow-y-auto'
        }`}
      >
        {section === 'places' ? (
          <>
            {filtered.length === 0 ? (
              <div className="py-8 text-center">
                <Bookmark className="mx-auto h-7 w-7 text-slate-400 dark:text-white/30" />
                <p className="mt-2 text-sm font-medium text-slate-700 dark:text-white/75">
                  No saved places yet
                </p>
                <p className="mt-1 text-xs text-slate-500 dark:text-white/50">
                  Search any place or tap the map to pin it here.
                </p>
              </div>
            ) : (
              <div className="divide-y divide-slate-900/8 dark:divide-white/10">
                {filtered.map((item) => (
                  <div key={item.id} className="py-3">
                    <div className="flex items-start justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => onSelectSaved(item)}
                        className="flex min-h-[44px] min-w-0 flex-1 items-start gap-3 text-left"
                      >
                        <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-rose-500/15 text-rose-600 dark:bg-rose-500/25 dark:text-rose-300">
                          <MapPin className="h-4 w-4" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="truncate text-sm font-semibold text-slate-900 dark:text-white">
                            {item.name}
                          </div>
                          <div className="truncate text-xs text-slate-600 dark:text-white/65">
                            {item.address}
                          </div>
                          <div className="mt-0.5 flex items-center gap-1.5 text-[11px] text-slate-500 dark:text-white/50">
                            <span>{item.listName}</span>
                            {typeof item.rating === 'number' && (
                              <>
                                <span aria-hidden="true">·</span>
                                <span className="font-mono-tabular inline-flex items-center gap-0.5">
                                  <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
                                  {item.rating.toFixed(1)}
                                </span>
                              </>
                            )}
                          </div>
                        </div>
                      </button>

                      <div className="flex shrink-0 items-center gap-1">
                        <button
                          type="button"
                          onClick={() => onDirectionsToSaved(item)}
                          aria-label={`Directions to ${item.name}`}
                          className="flex h-10 w-10 items-center justify-center rounded-full text-[#0a84ff] hover:bg-[#0a84ff]/10 dark:text-[#409cff] sm:h-8 sm:w-8"
                        >
                          <Navigation className="h-4 w-4 sm:h-3.5 sm:w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => removeSavedPlace(item.placeId)}
                          aria-label={`Remove ${item.name}`}
                          className="flex h-10 w-10 items-center justify-center rounded-full text-slate-500 hover:bg-rose-500/10 hover:text-rose-600 dark:text-white/55 sm:h-8 sm:w-8"
                        >
                          <Trash2 className="h-4 w-4 sm:h-3.5 sm:w-3.5" />
                        </button>
                      </div>
                    </div>

                    {editingNoteId === item.placeId ? (
                      <form
                        onSubmit={(e) => {
                          e.preventDefault();
                          updateSavedNote(item.placeId, noteDraft.trim());
                          setEditingNoteId(null);
                        }}
                        className="mt-2 flex gap-1.5 pl-12"
                      >
                        <input
                          autoFocus
                          value={noteDraft}
                          onChange={(e) => setNoteDraft(e.target.value)}
                          placeholder="Add personal note…"
                          className="min-h-[40px] min-w-0 flex-1 rounded-xl border border-slate-900/12 bg-white/70 px-3 text-xs text-slate-900 focus:outline-none dark:border-white/15 dark:bg-white/10 dark:text-white"
                        />
                        <button
                          type="submit"
                          className="min-h-[40px] rounded-xl bg-[#0a84ff] px-3 text-xs font-semibold text-white"
                        >
                          Save
                        </button>
                      </form>
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          setEditingNoteId(item.placeId);
                          setNoteDraft(item.note ?? '');
                        }}
                        className="mt-1 pl-12 text-xs font-medium text-slate-500 hover:text-[#0a84ff] dark:text-white/50 dark:hover:text-[#409cff]"
                      >
                        {item.note ? item.note : 'Add note'}
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}

            {/* Recent Searches */}
            {recentSearches.length > 0 && (
              <div className="mt-4 border-t border-slate-900/8 pt-3 dark:border-white/10">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-slate-500 dark:text-white/55">
                    Recent searches
                  </span>
                  <button
                    type="button"
                    onClick={clearRecentSearches}
                    className="min-h-[32px] px-2 text-xs font-medium text-slate-500 hover:text-rose-600 dark:text-white/50"
                  >
                    Clear
                  </button>
                </div>
                <div className="mt-1 space-y-1">
                  {recentSearches.slice(0, 6).map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => onSelectRecent(item)}
                      className="flex min-h-[42px] w-full items-center gap-2.5 rounded-xl px-2 py-2 text-left text-xs text-slate-800 hover:bg-black/5 dark:text-white/85 dark:hover:bg-white/10"
                    >
                      <Clock className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                      <span className="truncate">{item.query}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </>
        ) : (
          /* Offline Areas Manager */
          <div className="space-y-4">
            {/* Compact install CTA */}
            <PWAInstallButton />

            {/* Storage summary & Save current map view */}
            <div className="flex items-center justify-between rounded-2xl bg-slate-900/5 px-3.5 py-2.5 dark:bg-white/6">
              <div className="flex items-center gap-2 text-xs">
                <HardDrive className="h-4 w-4 text-[#0a84ff] dark:text-[#409cff]" />
                <span className="font-semibold text-slate-800 dark:text-white">
                  {downloadedPacks.length} area{downloadedPacks.length === 1 ? '' : 's'} saved
                </span>
              </div>
              <span className="font-mono-tabular text-[11px] font-medium text-slate-500 dark:text-white/55">
                {formatBytesCompact(totalBytesUsed)}
              </span>
            </div>

            <p className="text-[11px] leading-relaxed text-slate-500 dark:text-white/55">
              Offline area packs store curated landmarks, transit hubs, essentials, and your saved pins for instant viewing without internet.
            </p>

            {/* Capture custom current map view */}
            {showCustomForm ? (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  onSaveCurrentArea(customName);
                  setCustomName('');
                  setShowCustomForm(false);
                }}
                className="flex gap-2"
              >
                <input
                  autoFocus
                  value={customName}
                  onChange={(e) => setCustomName(e.target.value)}
                  placeholder="Area name (e.g. Home Trip)"
                  className="min-h-[42px] min-w-0 flex-1 rounded-2xl border border-slate-900/12 bg-white/75 px-3 text-xs text-slate-900 focus:outline-none dark:border-white/15 dark:bg-white/10 dark:text-white"
                />
                <button
                  type="submit"
                  className="min-h-[42px] shrink-0 rounded-2xl bg-[#0a84ff] px-3.5 text-xs font-semibold text-white"
                >
                  Save
                </button>
                <button
                  type="button"
                  onClick={() => setShowCustomForm(false)}
                  aria-label="Cancel save current view"
                  className="flex h-[42px] w-[42px] shrink-0 items-center justify-center rounded-2xl bg-slate-900/8 text-slate-600 dark:bg-white/10 dark:text-white/70"
                >
                  <X className="h-4 w-4" />
                </button>
              </form>
            ) : (
              <button
                type="button"
                onClick={() => setShowCustomForm(true)}
                className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-2xl border border-dashed border-[#0a84ff]/45 bg-[#0a84ff]/8 px-4 text-xs font-semibold text-[#0a84ff] transition-colors hover:bg-[#0a84ff]/14 dark:border-[#409cff]/45 dark:bg-[#409cff]/14 dark:text-white"
              >
                <Plus className="h-4 w-4" />
                <span>Save current map view offline</span>
              </button>
            )}

            {/* Custom downloaded packs */}
            {customPacks.length > 0 && (
              <div>
                <div className="mb-2 text-[11px] font-semibold text-slate-500 dark:text-white/55">
                  Your saved views
                </div>
                <div className="divide-y divide-slate-900/8 dark:divide-white/10">
                  {customPacks.map((pack) => (
                    <div key={pack.id} className="py-2.5">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="truncate text-sm font-semibold text-slate-900 dark:text-white">
                            {pack.name}
                          </div>
                          <div className="mt-0.5 flex items-center gap-1.5 text-[11px] text-slate-500 dark:text-white/55">
                            <span>{pack.points.length} pins</span>
                            <span aria-hidden="true">·</span>
                            <span className="font-mono-tabular">{formatBytesCompact(pack.sizeBytes)}</span>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            removePack(pack.id);
                            onNotify(`Removed ${pack.name}`);
                          }}
                          aria-label={`Remove ${pack.name}`}
                          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-slate-500 hover:bg-rose-500/10 hover:text-rose-600 dark:text-white/55 sm:h-8 sm:w-8"
                        >
                          <Trash2 className="h-4 w-4 sm:h-3.5 sm:w-3.5" />
                        </button>
                      </div>
                      <div className="mt-2 flex gap-2">
                        <button
                          type="button"
                          onClick={() => onOpenPackOnMap(pack)}
                          className="min-h-[36px] flex-1 rounded-xl bg-slate-900/6 text-xs font-semibold text-slate-800 hover:bg-slate-900/12 dark:bg-white/10 dark:text-white"
                        >
                          Show on map
                        </button>
                        <button
                          type="button"
                          onClick={() => onPreviewPackOffline(pack)}
                          className="min-h-[36px] flex-1 rounded-xl bg-[#0a84ff]/12 text-xs font-semibold text-[#0a84ff] hover:bg-[#0a84ff]/20 dark:bg-[#409cff]/22 dark:text-white"
                        >
                          Preview offline
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Curated downloadable city presets */}
            <div>
              <div className="mb-2 text-[11px] font-semibold text-slate-500 dark:text-white/55">
                Starter city guides
              </div>
              <div className="divide-y divide-slate-900/8 dark:divide-white/10">
                {OFFLINE_AREA_PRESETS.map((preset) => {
                  const downloaded = isPackDownloaded(preset.id);
                  const progress = downloadingProgress[preset.id];
                  const savedPack = downloadedPacks.find((p) => p.id === preset.id);
                  return (
                    <div key={preset.id} className="py-3">
                      <div className="flex items-start justify-between gap-2.5">
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1.5">
                            <span className="truncate text-sm font-semibold text-slate-900 dark:text-white">
                              {preset.name}
                            </span>
                            {downloaded && (
                              <Check className="h-3.5 w-3.5 shrink-0 text-emerald-500" />
                            )}
                          </div>
                          <div className="mt-0.5 text-[11px] text-slate-500 dark:text-white/55">
                            {preset.region} · {preset.points.length} key points
                          </div>
                          <p className="mt-1 text-xs leading-snug text-slate-600 dark:text-white/65">
                            {preset.summary}
                          </p>
                        </div>

                        {downloaded && savedPack ? (
                          <button
                            type="button"
                            onClick={() => {
                              removePack(preset.id);
                              onNotify(`Removed ${preset.name}`);
                            }}
                            aria-label={`Remove ${preset.name}`}
                            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-slate-500 hover:bg-rose-500/10 hover:text-rose-600 dark:text-white/55 sm:h-8 sm:w-8"
                          >
                            <Trash2 className="h-4 w-4 sm:h-3.5 sm:w-3.5" />
                          </button>
                        ) : (
                          <button
                            type="button"
                            disabled={typeof progress === 'number'}
                            onClick={async () => {
                              const saved = await downloadPresetPack(preset.id);
                              if (saved) onNotify(`${saved.name} saved offline`);
                            }}
                            className="flex min-h-[38px] shrink-0 items-center gap-1.5 rounded-xl bg-[#0a84ff] px-3 text-xs font-semibold text-white transition-colors hover:bg-[#0071e3] disabled:opacity-65"
                          >
                            <Download className="h-3.5 w-3.5" />
                            <span>{typeof progress === 'number' ? `${progress}%` : 'Save'}</span>
                          </button>
                        )}
                      </div>

                      {typeof progress === 'number' && (
                        <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-900/10 dark:bg-white/12">
                          <div
                            className="h-full rounded-full bg-[#0a84ff] transition-all duration-150"
                            style={{ width: `${progress}%` }}
                          />
                        </div>
                      )}

                      {downloaded && savedPack && (
                        <div className="mt-2 flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => onOpenPackOnMap(savedPack)}
                            className="min-h-[36px] flex-1 rounded-xl bg-slate-900/6 text-xs font-semibold text-slate-800 hover:bg-slate-900/12 dark:bg-white/10 dark:text-white"
                          >
                            Show on map
                          </button>
                          <button
                            type="button"
                            onClick={() => onPreviewPackOffline(savedPack)}
                            className="min-h-[36px] flex-1 rounded-xl bg-[#0a84ff]/12 text-xs font-semibold text-[#0a84ff] hover:bg-[#0a84ff]/20 dark:bg-[#409cff]/22 dark:text-white"
                          >
                            Preview offline
                          </button>
                          <span className="font-mono-tabular shrink-0 text-[10px] text-slate-500 dark:text-white/45">
                            {formatBytesCompact(savedPack.sizeBytes)}
                          </span>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}
      </div>
    </>
  );

  if (isMobile) {
    return <div className="flex flex-col">{content}</div>;
  }

  return (
    <LiquidGlass
      variant="panel"
      radius={28}
      className="animate-glass-in pointer-events-auto flex max-h-[calc(100dvh-140px)] w-full flex-col overflow-hidden"
    >
      {content}
    </LiquidGlass>
  );
};
