import type { OfflineAreaBounds, OfflineAreaPoint, LatLngPoint } from '../types/maps';

export interface OfflineAreaPresetTemplate {
  id: string;
  name: string;
  region: string;
  summary: string;
  center: LatLngPoint;
  bounds: OfflineAreaBounds;
  points: OfflineAreaPoint[];
}

export const OFFLINE_AREA_PRESETS: OfflineAreaPresetTemplate[] = [
  {
    id: 'preset-sf-bay',
    name: 'San Francisco Bay',
    region: 'California, US',
    summary: 'Downtown corridors, ferry & BART hubs, waterfront parks, and hospitals.',
    center: { lat: 37.7858, lng: -122.4064 },
    bounds: { north: 37.829, south: 37.738, east: -122.368, west: -122.515 },
    points: [
      { id: 'sf-ferry', name: 'Ferry Building', category: 'transit', location: { lat: 37.7955, lng: -122.3937 }, description: 'Embarcadero ferry terminal and market hall.' },
      { id: 'sf-salesforce', name: 'Salesforce Transit Center', category: 'transit', location: { lat: 37.7897, lng: -122.3961 }, description: 'Regional bus hub and elevated rooftop park.' },
      { id: 'sf-union', name: 'Union Square', category: 'landmark', location: { lat: 37.7879, lng: -122.4075 }, description: 'Central plaza with Powell St BART access.' },
      { id: 'sf-ggb', name: 'Golden Gate Bridge South', category: 'landmark', location: { lat: 37.8078, lng: -122.475 }, description: 'Iconic overlook and trailhead access.' },
      { id: 'sf-ggp', name: 'Golden Gate Park', category: 'park', location: { lat: 37.7694, lng: -122.4862 }, description: 'Large urban park with gardens and museums.' },
      { id: 'sf-dolores', name: 'Mission Dolores Park', category: 'park', location: { lat: 37.7596, lng: -122.4269 }, description: 'Hillside lawn overlooking downtown skyline.' },
      { id: 'sf-caltrain', name: '4th & King Caltrain', category: 'transit', location: { lat: 37.7764, lng: -122.3943 }, description: 'Peninsula commuter rail northern terminus.' },
      { id: 'sf-ucsf', name: 'Zuckerberg SF General', category: 'essential', location: { lat: 37.7556, lng: -122.4044 }, description: '24-hour emergency trauma center.' },
      { id: 'sf-coit', name: 'Coit Tower', category: 'landmark', location: { lat: 37.8024, lng: -122.4058 }, description: 'Telegraph Hill panoramic bay viewpoint.' },
      { id: 'sf-pier39', name: 'Fisherman’s Wharf', category: 'landmark', location: { lat: 37.8087, lng: -122.4098 }, description: 'Waterfront piers, dining, and bay cruises.' },
      { id: 'sf-civic', name: 'Civic Center Plaza', category: 'essential', location: { lat: 37.7793, lng: -122.4193 }, description: 'City Hall, main library, and Muni/BART hub.' },
      { id: 'sf-alamo', name: 'Alamo Square Park', category: 'park', location: { lat: 37.7762, lng: -122.4328 }, description: 'Overlook facing the Painted Ladies.' },
    ],
  },
  {
    id: 'preset-nyc-manhattan',
    name: 'Manhattan Core',
    region: 'New York, US',
    summary: 'Midtown transit anchors, major landmarks, parks, and medical centers.',
    center: { lat: 40.7549, lng: -73.984 },
    bounds: { north: 40.805, south: 40.701, east: -73.932, west: -74.022 },
    points: [
      { id: 'nyc-gct', name: 'Grand Central Terminal', category: 'transit', location: { lat: 40.7527, lng: -73.9772 }, description: 'Metro-North and subway interchange.' },
      { id: 'nyc-penn', name: 'Penn Station / Moynihan', category: 'transit', location: { lat: 40.7506, lng: -73.9935 }, description: 'Amtrak, LIRR, NJ Transit rail hub.' },
      { id: 'nyc-cp', name: 'Central Park South', category: 'park', location: { lat: 40.7678, lng: -73.9718 }, description: 'Main southern pedestrian entrance.' },
      { id: 'nyc-esb', name: 'Empire State Building', category: 'landmark', location: { lat: 40.7484, lng: -73.9857 }, description: 'Midtown observatory and landmark tower.' },
      { id: 'nyc-ts', name: 'Times Square', category: 'landmark', location: { lat: 40.758, lng: -73.9855 }, description: 'Major subway hub and theater district.' },
      { id: 'nyc-wsp', name: 'Washington Square Park', category: 'park', location: { lat: 40.7308, lng: -73.9973 }, description: 'Greenwich Village arch and plaza.' },
      { id: 'nyc-wtc', name: 'World Trade Center Hub', category: 'transit', location: { lat: 40.7116, lng: -74.0119 }, description: 'PATH, Oculus, and Lower Manhattan lines.' },
      { id: 'nyc-hl', name: 'The High Line', category: 'park', location: { lat: 40.748, lng: -74.0048 }, description: 'Elevated linear park along Chelsea.' },
      { id: 'nyc-bryant', name: 'Bryant Park & Library', category: 'landmark', location: { lat: 40.7536, lng: -73.9832 }, description: 'Reading rooms, lawn, and 42nd St transit.' },
      { id: 'nyc-bellevue', name: 'Bellevue Hospital', category: 'essential', location: { lat: 40.7392, lng: -73.9756 }, description: 'Public emergency medical center.' },
      { id: 'nyc-battery', name: 'Battery Park', category: 'park', location: { lat: 40.7033, lng: -74.017 }, description: 'Harbor promenade and ferry departures.' },
    ],
  },
  {
    id: 'preset-tokyo-central',
    name: 'Central Tokyo',
    region: 'Tokyo, JP',
    summary: 'Yamanote ring stations, imperial parks, cultural districts, and hospitals.',
    center: { lat: 35.6762, lng: 139.7403 },
    bounds: { north: 35.724, south: 35.635, east: 139.805, west: 139.685 },
    points: [
      { id: 'tyo-station', name: 'Tokyo Station', category: 'transit', location: { lat: 35.6812, lng: 139.7671 }, description: 'Shinkansen and Marunouchi rail gateway.' },
      { id: 'tyo-shinjuku', name: 'Shinjuku Station', category: 'transit', location: { lat: 35.6896, lng: 139.7006 }, description: 'Major western commuter and express hub.' },
      { id: 'tyo-shibuya', name: 'Shibuya Crossing', category: 'landmark', location: { lat: 35.6595, lng: 139.7004 }, description: 'Iconic scramble intersection and station.' },
      { id: 'tyo-imperial', name: 'Imperial Palace Gardens', category: 'park', location: { lat: 35.6852, lng: 139.7528 }, description: 'Historic moat and public east gardens.' },
      { id: 'tyo-sensoji', name: 'Senso-ji Temple', category: 'landmark', location: { lat: 35.7148, lng: 139.7967 }, description: 'Asakusa historic temple and Nakamise.' },
      { id: 'tyo-ueno', name: 'Ueno Park & Station', category: 'park', location: { lat: 35.7141, lng: 139.7741 }, description: 'Museums, cherry trees, and rail hub.' },
      { id: 'tyo-tower', name: 'Tokyo Tower', category: 'landmark', location: { lat: 35.6586, lng: 139.7454 }, description: 'Observation decks in Shiba Park.' },
      { id: 'tyo-ginza', name: 'Ginza Six / Crossing', category: 'landmark', location: { lat: 35.6717, lng: 139.765 }, description: 'Central shopping boulevard and metro hub.' },
      { id: 'tyo-yoyogi', name: 'Yoyogi Park & Meiji', category: 'park', location: { lat: 35.6717, lng: 139.6949 }, description: 'Forested shrine grounds and wide lawns.' },
      { id: 'tyo-stluke', name: "St. Luke's Hospital", category: 'essential', location: { lat: 35.6673, lng: 139.7777 }, description: 'International emergency medical center.' },
    ],
  },
  {
    id: 'preset-london-central',
    name: 'Central London',
    region: 'London, UK',
    summary: 'Zone 1 rail hubs, Thames crossings, Royal Parks, and emergency care.',
    center: { lat: 51.5074, lng: -0.1278 },
    bounds: { north: 51.536, south: 51.484, east: -0.068, west: -0.188 },
    points: [
      { id: 'ldn-waterloo', name: 'Waterloo Station', category: 'transit', location: { lat: 51.5032, lng: -0.1123 }, description: 'South Bank rail and Underground interchange.' },
      { id: 'ldn-kings', name: "King's Cross St Pancras", category: 'transit', location: { lat: 51.5319, lng: -0.1263 }, description: 'Eurostar and northern rail terminal.' },
      { id: 'ldn-trafalgar', name: 'Trafalgar Square', category: 'landmark', location: { lat: 51.508, lng: -0.1281 }, description: 'Central plaza and National Gallery.' },
      { id: 'ldn-bigben', name: 'Westminster / Big Ben', category: 'landmark', location: { lat: 51.5007, lng: -0.1246 }, description: 'Parliament, river crossing, and Tube.' },
      { id: 'ldn-hyde', name: 'Hyde Park Corner', category: 'park', location: { lat: 51.5027, lng: -0.1527 }, description: 'Royal Park entrance and lakeside paths.' },
      { id: 'ldn-tower', name: 'Tower Bridge', category: 'landmark', location: { lat: 51.5055, lng: -0.0754 }, description: 'Thames bascule bridge and Tower Wharf.' },
      { id: 'ldn-museum', name: 'British Museum', category: 'landmark', location: { lat: 51.5194, lng: -0.127 }, description: 'Bloomsbury galleries and Great Court.' },
      { id: 'ldn-victoria', name: 'Victoria Station', category: 'transit', location: { lat: 51.4952, lng: -0.1439 }, description: 'Gatwick Express, rail, and coach hub.' },
      { id: 'ldn-stthomas', name: "St Thomas' Hospital", category: 'essential', location: { lat: 51.4989, lng: -0.1194 }, description: 'Thames-side A&E emergency hospital.' },
      { id: 'ldn-regents', name: "Regent's Park", category: 'park', location: { lat: 51.5313, lng: -0.157 }, description: 'Gardens, boating lake, and outer circle.' },
    ],
  },
];

export function formatBytesCompact(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function measureSerializedBytes(value: unknown): number {
  try {
    const json = JSON.stringify(value);
    if (typeof TextEncoder !== 'undefined') {
      return new TextEncoder().encode(json).length;
    }
    return json.length;
  } catch {
    return 0;
  }
}
