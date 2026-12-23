import React, { useState } from 'react';
import {
  Bookmark,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Clock,
  ExternalLink,
  Eye,
  Globe,
  Loader2,
  MapPin,
  Navigation,
  Phone,
  Share2,
  Star,
  X,
} from 'lucide-react';
import { LiquidGlass } from './LiquidGlass';
import { useSavedPlaces } from '../context/SavedPlacesContext';
import { useIsMobile } from '../hooks/useIsMobile';
import type { PlaceSummary, SavedListName } from '../types/maps';

interface PlaceDetailsSheetProps {
  place: PlaceSummary;
  isLoadingDetails: boolean;
  onClose: () => void;
  onGetDirections: (place: PlaceSummary) => void;
  onOpenStreetView: (place: PlaceSummary) => void;
  onNotify: (message: string) => void;
}

const LIST_OPTIONS: SavedListName[] = ['Favorites', 'Want to go', 'Starred'];

export const PlaceDetailsSheet: React.FC<PlaceDetailsSheetProps> = ({
  place,
  isLoadingDetails,
  onClose,
  onGetDirections,
  onOpenStreetView,
  onNotify,
}) => {
  const isMobile = useIsMobile();
  const { isPlaceSaved, getSavedEntry, savePlace, removeSavedPlace } = useSavedPlaces();
  const [photoIdx, setPhotoIdx] = useState(0);
  const [hoursOpen, setHoursOpen] = useState(false);
  const [listPickerOpen, setListPickerOpen] = useState(false);

  const saved = isPlaceSaved(place.id);
  const savedEntry = getSavedEntry(place.id);
  const photos = place.photos ?? [];
  const currentPhoto = photos[photoIdx % Math.max(1, photos.length)];

  const handleSave = (listName: SavedListName) => {
    savePlace(place, listName);
    setListPickerOpen(false);
    onNotify(`Saved to ${listName}`);
  };

  const handleCopyShare = async () => {
    const url =
      place.googleMapsURI ||
      `https://www.google.com/maps/search/?api=1&query=${place.location.lat},${place.location.lng}`;
    try {
      await navigator.clipboard.writeText(`${place.name} — ${url}`);
      onNotify('Location link copied');
    } catch {
      onNotify('Unable to copy link');
    }
  };

  const innerContent = (
    <>
      {/* Hero Photo or Clean Gradient Fallback */}
      <div className={`relative w-full shrink-0 overflow-hidden bg-slate-200 dark:bg-slate-800 ${isMobile ? 'h-40 rounded-t-2xl' : 'h-44'}`}>
        {currentPhoto ? (
          <img
            src={currentPhoto.uri}
            alt={place.name}
            referrerPolicy="no-referrer"
            className="h-full w-full object-cover"
          />
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center bg-gradient-to-br from-sky-100 via-blue-50 to-indigo-100 dark:from-slate-800 dark:via-slate-900 dark:to-sky-950">
            <MapPin className="h-10 w-10 text-[#0a84ff]/70 dark:text-[#409cff]/70" />
            <span className="mt-1.5 text-xs font-medium text-slate-600 dark:text-slate-400">
              {place.primaryTypeDisplayName || 'Location'}
            </span>
          </div>
        )}

        {/* Scrim for control legibility */}
        <div className="pointer-events-none absolute inset-x-0 top-0 h-16 bg-gradient-to-b from-black/45 to-transparent" />

        {/* Close Button */}
        <button
          type="button"
          onClick={onClose}
          aria-label="Close place details"
          className="absolute right-3 top-3 flex h-10 w-10 items-center justify-center rounded-full bg-black/45 text-white backdrop-blur-sm transition-colors hover:bg-black/65 sm:h-9 sm:w-9"
        >
          <X className="h-4 w-4" />
        </button>

        {/* Photo Navigation */}
        {photos.length > 1 && (
          <>
            <button
              type="button"
              onClick={() => setPhotoIdx((i) => (i - 1 + photos.length) % photos.length)}
              aria-label="Previous photo"
              className="absolute left-2.5 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full bg-black/40 text-white backdrop-blur-sm hover:bg-black/60"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => setPhotoIdx((i) => (i + 1) % photos.length)}
              aria-label="Next photo"
              className="absolute right-2.5 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full bg-black/40 text-white backdrop-blur-sm hover:bg-black/60"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
            <div className="font-mono-tabular absolute bottom-2.5 right-3 rounded-full bg-black/50 px-2.5 py-0.5 text-[11px] font-medium text-white backdrop-blur-sm">
              {photoIdx + 1} / {photos.length}
            </div>
          </>
        )}
      </div>

      {/* Scrollable Content */}
      <div className={`px-4 pb-5 pt-4 sm:px-5 ${isMobile ? '' : 'glass-scroll flex-1 overflow-y-auto'}`}>
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h2 className="text-lg font-bold leading-snug text-slate-900 dark:text-white">
              {place.name}
            </h2>
            <div className="mt-1 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-xs text-slate-600 dark:text-white/70">
              {typeof place.rating === 'number' && (
                <>
                  <span className="inline-flex items-center gap-0.5 font-semibold text-slate-900 dark:text-white">
                    <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                    <span className="font-mono-tabular">{place.rating.toFixed(1)}</span>
                  </span>
                  {typeof place.userRatingCount === 'number' && (
                    <span className="font-mono-tabular">
                      ({place.userRatingCount.toLocaleString()})
                    </span>
                  )}
                  <span aria-hidden="true">·</span>
                </>
              )}
              {place.primaryTypeDisplayName && <span>{place.primaryTypeDisplayName}</span>}
              {place.priceLevel && (
                <>
                  <span aria-hidden="true">·</span>
                  <span>{place.priceLevel}</span>
                </>
              )}
              {place.isOpenNow !== undefined && (
                <>
                  <span aria-hidden="true">·</span>
                  <span
                    className={
                      place.isOpenNow
                        ? 'font-semibold text-emerald-700 dark:text-emerald-400'
                        : 'font-semibold text-rose-700 dark:text-rose-400'
                    }
                  >
                    {place.isOpenNow ? 'Open' : 'Closed'}
                  </span>
                </>
              )}
            </div>
          </div>
          {isLoadingDetails && (
            <Loader2 className="mt-1 h-4 w-4 shrink-0 animate-spin text-[#0a84ff]" />
          )}
        </div>

        {/* Action Buttons Row */}
        <div className="mt-4 grid grid-cols-4 gap-2">
          <button
            type="button"
            onClick={() => onGetDirections(place)}
            className="flex flex-col items-center gap-1.5 rounded-2xl bg-[#0a84ff] px-2 py-2.5 text-white shadow-sm transition-transform hover:brightness-105 active:scale-95 dark:bg-[#409cff]"
          >
            <Navigation className="h-4 w-4" />
            <span className="text-[11px] font-semibold">Route</span>
          </button>

          <div className="relative">
            <button
              type="button"
              onClick={() => setListPickerOpen((v) => !v)}
              className={`flex h-full w-full flex-col items-center justify-center gap-1.5 rounded-2xl px-2 py-2.5 transition-colors active:scale-95 ${
                saved
                  ? 'bg-rose-500/15 text-rose-600 dark:bg-rose-500/25 dark:text-rose-300'
                  : 'bg-slate-900/6 text-slate-800 hover:bg-slate-900/10 dark:bg-white/10 dark:text-white dark:hover:bg-white/15'
              }`}
            >
              <Bookmark className={`h-4 w-4 ${saved ? 'fill-current' : ''}`} />
              <span className="text-[11px] font-semibold">{saved ? 'Saved' : 'Save'}</span>
            </button>

            {listPickerOpen && (
              <div className="animate-glass-in absolute left-0 top-[calc(100%+6px)] z-30 w-40 rounded-2xl border border-black/10 bg-white/95 p-1.5 shadow-xl backdrop-blur-md dark:border-white/15 dark:bg-slate-900/95">
                {LIST_OPTIONS.map((listName) => {
                  const active = savedEntry?.listName === listName;
                  return (
                    <button
                      key={listName}
                      type="button"
                      onClick={() => handleSave(listName)}
                      className="flex w-full items-center justify-between rounded-xl px-2.5 py-2 text-xs font-medium text-slate-800 hover:bg-black/5 dark:text-white dark:hover:bg-white/10"
                    >
                      <span>{listName}</span>
                      {active && <Check className="h-3.5 w-3.5 text-[#0a84ff]" />}
                    </button>
                  );
                })}
                {saved && (
                  <button
                    type="button"
                    onClick={() => {
                      removeSavedPlace(place.id);
                      setListPickerOpen(false);
                      onNotify('Removed from saved');
                    }}
                    className="mt-1 flex w-full items-center rounded-xl border-t border-black/8 px-2.5 py-2 text-xs font-medium text-rose-600 hover:bg-rose-500/10 dark:border-white/10 dark:text-rose-400"
                  >
                    Remove
                  </button>
                )}
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={() => onOpenStreetView(place)}
            className="flex flex-col items-center gap-1.5 rounded-2xl bg-slate-900/6 px-2 py-2.5 text-slate-800 transition-colors hover:bg-slate-900/10 active:scale-95 dark:bg-white/10 dark:text-white dark:hover:bg-white/15"
          >
            <Eye className="h-4 w-4" />
            <span className="text-[11px] font-semibold">Street</span>
          </button>

          <button
            type="button"
            onClick={() => void handleCopyShare()}
            className="flex flex-col items-center gap-1.5 rounded-2xl bg-slate-900/6 px-2 py-2.5 text-slate-800 transition-colors hover:bg-slate-900/10 active:scale-95 dark:bg-white/10 dark:text-white dark:hover:bg-white/15"
          >
            <Share2 className="h-4 w-4" />
            <span className="text-[11px] font-semibold">Share</span>
          </button>
        </div>

        {/* Editorial Summary */}
        {place.editorialSummary && (
          <p className="mt-4 text-sm leading-relaxed text-slate-700 dark:text-white/80">
            {place.editorialSummary}
          </p>
        )}

        {/* Details List */}
        <div className="mt-4 divide-y divide-slate-900/8 border-t border-slate-900/8 dark:divide-white/10 dark:border-white/10">
          <div className="flex items-start gap-3 py-3">
            <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#0a84ff] dark:text-[#409cff]" />
            <div className="min-w-0 text-sm text-slate-800 dark:text-white/90">
              <div>{place.address}</div>
              <div className="font-mono-tabular mt-0.5 text-[11px] text-slate-500 dark:text-white/50">
                {place.location.lat.toFixed(5)}, {place.location.lng.toFixed(5)}
              </div>
            </div>
          </div>

          {place.weekdayDescriptions && place.weekdayDescriptions.length > 0 && (
            <div className="py-3">
              <button
                type="button"
                onClick={() => setHoursOpen((v) => !v)}
                className="flex w-full items-center justify-between gap-3 text-left"
              >
                <div className="flex items-center gap-3 text-sm text-slate-800 dark:text-white/90">
                  <Clock className="h-4 w-4 shrink-0 text-[#0a84ff] dark:text-[#409cff]" />
                  <span>{place.isOpenNow ? 'Open now · View hours' : 'Opening hours'}</span>
                </div>
                {hoursOpen ? (
                  <ChevronUp className="h-4 w-4 text-slate-500" />
                ) : (
                  <ChevronDown className="h-4 w-4 text-slate-500" />
                )}
              </button>
              {hoursOpen && (
                <ul className="mt-2 space-y-1 pl-7 text-xs text-slate-600 dark:text-white/70">
                  {place.weekdayDescriptions.map((line) => (
                    <li key={line}>{line}</li>
                  ))}
                </ul>
              )}
            </div>
          )}

          {place.nationalPhoneNumber && (
            <div className="flex items-center gap-3 py-3">
              <Phone className="h-4 w-4 shrink-0 text-[#0a84ff] dark:text-[#409cff]" />
              <a
                href={`tel:${place.nationalPhoneNumber}`}
                className="font-mono-tabular text-sm text-slate-800 hover:text-[#0a84ff] dark:text-white/90 dark:hover:text-[#409cff]"
              >
                {place.nationalPhoneNumber}
              </a>
            </div>
          )}

          {place.websiteURI && (
            <div className="flex items-center gap-3 py-3">
              <Globe className="h-4 w-4 shrink-0 text-[#0a84ff] dark:text-[#409cff]" />
              <a
                href={place.websiteURI}
                target="_blank"
                rel="noopener noreferrer"
                className="flex min-w-0 items-center gap-1.5 text-sm text-[#0a84ff] hover:underline dark:text-[#409cff]"
              >
                <span className="truncate">{place.websiteURI.replace(/^https?:\/\//, '')}</span>
                <ExternalLink className="h-3.5 w-3.5 shrink-0" />
              </a>
            </div>
          )}
        </div>

        {/* Reviews */}
        {place.reviews && place.reviews.length > 0 && (
          <div className="mt-4 border-t border-slate-900/8 pt-4 dark:border-white/10">
            <h3 className="text-xs font-semibold text-slate-500 dark:text-white/60">
              Reviews
            </h3>
            <div className="mt-3 space-y-3">
              {place.reviews.map((rev, idx) => (
                <div
                  key={`${rev.author}-${idx}`}
                  className="rounded-2xl bg-slate-900/4 p-3 dark:bg-white/6"
                >
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-semibold text-slate-900 dark:text-white">
                      {rev.author}
                    </span>
                    <span className="font-mono-tabular text-slate-500 dark:text-white/55">
                      {rev.rating ? `${rev.rating} ★` : ''}
                      {rev.relativeTime ? ` · ${rev.relativeTime}` : ''}
                    </span>
                  </div>
                  <p className="mt-1.5 line-clamp-3 text-xs leading-relaxed text-slate-700 dark:text-white/75">
                    {rev.text}
                  </p>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </>
  );

  if (isMobile) {
    return <div className="flex flex-col px-0">{innerContent}</div>;
  }

  return (
    <LiquidGlass
      variant="panel"
      radius={28}
      className="animate-glass-in pointer-events-auto flex max-h-[calc(100dvh-220px)] w-full flex-col overflow-hidden md:max-h-[calc(100dvh-195px)]"
    >
      {innerContent}
    </LiquidGlass>
  );
};
