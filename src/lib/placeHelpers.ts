import type { CategoryFilterDef, PlacePhotoInfo, PlaceReviewSummary, PlaceSummary } from '../types/maps';

export const PLACE_DETAIL_FIELDS: string[] = [
  'id',
  'displayName',
  'formattedAddress',
  'location',
  'viewport',
  'rating',
  'userRatingCount',
  'priceLevel',
  'primaryType',
  'primaryTypeDisplayName',
  'regularOpeningHours',
  'nationalPhoneNumber',
  'websiteURI',
  'googleMapsURI',
  'photos',
  'editorialSummary',
  'reviews',
  'svgIconMaskURI',
  'iconBackgroundColor',
];

export const PLACE_SEARCH_FIELDS: string[] = [
  'id',
  'displayName',
  'formattedAddress',
  'location',
  'rating',
  'userRatingCount',
  'priceLevel',
  'primaryType',
  'primaryTypeDisplayName',
  'regularOpeningHours',
  'photos',
  'svgIconMaskURI',
  'iconBackgroundColor',
];

export const NEARBY_CATEGORIES: CategoryFilterDef[] = [
  { id: 'restaurants', label: 'Restaurants', includedTypes: ['restaurant'], textQuery: 'restaurants' },
  { id: 'coffee', label: 'Coffee', includedTypes: ['cafe', 'coffee_shop'], textQuery: 'coffee shops' },
  { id: 'hotels', label: 'Hotels', includedTypes: ['hotel', 'lodging'], textQuery: 'hotels' },
  { id: 'transit', label: 'Transit', includedTypes: ['transit_station', 'subway_station'], textQuery: 'transit stations' },
  { id: 'gas', label: 'Gas', includedTypes: ['gas_station'], textQuery: 'gas stations' },
  { id: 'parks', label: 'Parks', includedTypes: ['park'], textQuery: 'parks' },
  { id: 'pharmacies', label: 'Pharmacies', includedTypes: ['pharmacy'], textQuery: 'pharmacies' },
  { id: 'attractions', label: 'Things to do', includedTypes: ['tourist_attraction'], textQuery: 'attractions' },
];

export function formatPriceLevel(level?: unknown): string | undefined {
  if (!level) return undefined;
  const s = String(level);
  switch (s) {
    case 'FREE':
      return 'Free';
    case 'INEXPENSIVE':
      return '$';
    case 'MODERATE':
      return '$$';
    case 'EXPENSIVE':
      return '$$$';
    case 'VERY_EXPENSIVE':
      return '$$$$';
    default:
      return undefined;
  }
}

export function formatDistance(meters: number): string {
  if (!Number.isFinite(meters) || meters <= 0) return '0 m';
  if (meters < 1000) return `${Math.round(meters)} m`;
  return `${(meters / 1000).toFixed(meters >= 10000 ? 0 : 1)} km`;
}

export function formatDuration(millis: number): string {
  if (!Number.isFinite(millis) || millis <= 0) return '0 min';
  const totalMins = Math.max(1, Math.round(millis / 60000));
  if (totalMins < 60) return `${totalMins} min`;
  const hrs = Math.floor(totalMins / 60);
  const mins = totalMins % 60;
  return mins === 0 ? `${hrs} hr` : `${hrs} hr ${mins} min`;
}

export function isQuotaError(err: unknown): boolean {
  const msg =
    err instanceof Error
      ? `${err.name} ${err.message}`
      : typeof err === 'object' && err !== null
        ? JSON.stringify(err)
        : String(err ?? '');
  return /OVER_QUERY_LIMIT|RESOURCE_EXHAUSTED|OverQuotaMapError|QuotaExceededError|\b429\b/i.test(
    msg
  );
}

export function notifyIfQuotaError(err: unknown): void {
  if (typeof window !== 'undefined' && isQuotaError(err)) {
    window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
  }
}

export function mapGooglePlaceToSummary(place: google.maps.places.Place): PlaceSummary | null {
  const loc = place.location;
  if (!loc) return null;

  const lat = typeof loc.lat === 'function' ? loc.lat() : (loc as unknown as google.maps.LatLngLiteral).lat;
  const lng = typeof loc.lng === 'function' ? loc.lng() : (loc as unknown as google.maps.LatLngLiteral).lng;
  if (typeof lat !== 'number' || typeof lng !== 'number') return null;

  const photos: PlacePhotoInfo[] = [];
  if (Array.isArray(place.photos)) {
    for (const p of place.photos.slice(0, 6)) {
      try {
        const uri = p.getURI({ maxWidth: 800, maxHeight: 540 });
        if (uri) {
          const attribution = p.authorAttributions?.[0]?.displayName ?? undefined;
          photos.push({ uri, attribution });
        }
      } catch {
        // skip photo if URI cannot be constructed
      }
    }
  }

  const reviews: PlaceReviewSummary[] = [];
  if (Array.isArray(place.reviews)) {
    for (const r of place.reviews.slice(0, 4)) {
      const text = r.text ?? '';
      if (!text) continue;
      reviews.push({
        author: r.authorAttribution?.displayName || 'Google user',
        rating: typeof r.rating === 'number' ? r.rating : undefined,
        relativeTime: r.relativePublishTimeDescription ?? undefined,
        text,
      });
    }
  }

  const anyPlace = place as unknown as Record<string, unknown>;
  let isOpenNow: boolean | undefined;
  try {
    const roh = place.regularOpeningHours as
      | (google.maps.places.OpeningHours & { periods?: unknown[]; weekdayDescriptions?: string[] })
      | null
      | undefined;
    if (roh && typeof (anyPlace as { isOpen?: () => boolean | undefined }).isOpen === 'function') {
      isOpenNow = (anyPlace as { isOpen: () => boolean | undefined }).isOpen();
    }
  } catch {
    isOpenNow = undefined;
  }

  const weekdayDescriptions = place.regularOpeningHours?.weekdayDescriptions ?? undefined;

  return {
    id: place.id || `place-${lat.toFixed(5)}-${lng.toFixed(5)}`,
    name: place.displayName || 'Unnamed place',
    address: place.formattedAddress || `${lat.toFixed(5)}, ${lng.toFixed(5)}`,
    location: { lat, lng },
    rating: typeof place.rating === 'number' ? place.rating : undefined,
    userRatingCount: typeof place.userRatingCount === 'number' ? place.userRatingCount : undefined,
    priceLevel: formatPriceLevel(place.priceLevel),
    primaryType: place.primaryType ?? undefined,
    primaryTypeDisplayName: place.primaryTypeDisplayName ?? undefined,
    isOpenNow,
    weekdayDescriptions,
    nationalPhoneNumber: place.nationalPhoneNumber ?? undefined,
    websiteURI: place.websiteURI ?? undefined,
    googleMapsURI: place.googleMapsURI ?? undefined,
    photos: photos.length > 0 ? photos : undefined,
    editorialSummary: place.editorialSummary ?? undefined,
    reviews: reviews.length > 0 ? reviews : undefined,
    iconMaskURI: place.svgIconMaskURI ?? undefined,
    iconBackgroundColor: place.iconBackgroundColor ?? undefined,
  };
}
