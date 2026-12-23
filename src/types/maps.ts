export type GlassPreset = 'clear' | 'default' | 'tinted';

export type ThemeMode = 'auto' | 'light' | 'dark';

export type MapTypeOption = 'roadmap' | 'satellite' | 'hybrid' | 'terrain';

export type TravelModeOption = 'DRIVING' | 'TRANSIT' | 'WALKING' | 'BICYCLING';

export type ActiveTab = 'explore' | 'directions' | 'saved' | null;

export interface GlassSettings {
  preset: GlassPreset;
  depth: number;
  strength: number;
  blur: number;
  chromaticAberration: number;
  specularIntensity: number;
  rimBrightness: number;
  tintOpacity: number;
  saturate: number;
  brightness: number;
  stretchIntensity: number;
  debugMap: boolean;
}

export interface MapOverlayLayers {
  traffic: boolean;
  transit: boolean;
  bicycling: boolean;
}

export interface LatLngPoint {
  lat: number;
  lng: number;
}

export interface PlacePhotoInfo {
  uri: string;
  attribution?: string;
}

export interface PlaceReviewSummary {
  author: string;
  rating?: number;
  relativeTime?: string;
  text: string;
}

export interface PlaceSummary {
  id: string;
  name: string;
  address: string;
  location: LatLngPoint;
  rating?: number;
  userRatingCount?: number;
  priceLevel?: string;
  primaryType?: string;
  primaryTypeDisplayName?: string;
  isOpenNow?: boolean;
  weekdayDescriptions?: string[];
  nationalPhoneNumber?: string;
  websiteURI?: string;
  googleMapsURI?: string;
  photos?: PlacePhotoInfo[];
  editorialSummary?: string;
  reviews?: PlaceReviewSummary[];
  iconMaskURI?: string;
  iconBackgroundColor?: string;
  isDroppedPin?: boolean;
}

export type SavedListName = 'Favorites' | 'Want to go' | 'Starred';

export interface SavedPlaceItem {
  id: string;
  placeId: string;
  name: string;
  address: string;
  category?: string;
  listName: SavedListName;
  note?: string;
  savedAt: string;
  location?: LatLngPoint;
  rating?: number;
}

export interface RecentSearchItem {
  id: string;
  query: string;
  subtitle?: string;
  placeId?: string;
  location?: LatLngPoint;
  timestamp: string;
}

export interface RouteStepSummary {
  instruction: string;
  distanceMeters: number;
  durationMillis: number;
  maneuver?: string;
}

export interface ComputedRouteSummary {
  index: number;
  distanceMeters: number;
  durationMillis: number;
  description: string;
  warnings: string[];
  steps: RouteStepSummary[];
}

export interface RouteEndpoint {
  label: string;
  location?: LatLngPoint;
  placeId?: string;
  query?: string;
}

export interface StreetViewTarget {
  location: LatLngPoint;
  label?: string;
}

export interface CategoryFilterDef {
  id: string;
  label: string;
  includedTypes: string[];
  textQuery: string;
}

export type OfflinePointCategory = 'landmark' | 'transit' | 'park' | 'essential' | 'saved';

export interface OfflineAreaPoint {
  id: string;
  name: string;
  category: OfflinePointCategory;
  location: LatLngPoint;
  description: string;
}

export interface OfflineAreaBounds {
  north: number;
  south: number;
  east: number;
  west: number;
}

export interface OfflineAreaPack {
  id: string;
  name: string;
  region: string;
  summary: string;
  center: LatLngPoint;
  bounds: OfflineAreaBounds;
  points: OfflineAreaPoint[];
  downloadedAt: string;
  sizeBytes: number;
  isCustom?: boolean;
}

export type SheetSnapPoint = 'peek' | 'half' | 'expanded';
