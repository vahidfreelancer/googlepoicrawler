export interface RouteInput {
  source: string;
  destination: string;
  waypoints?: string[];
}

export interface POI {
  place_id: string;
  name: string;
  address: string;
  type: string;
  latitude: number;
  longitude: number;
  telephone: string | null;
  business_hours: string | null;
  extra_data: string;
}

export interface SampledPoint {
  lat: number;
  lng: number;
  distance: number;
}

export interface PlaceResult {
  id: string;
  displayName?: {
    text: string;
    languageCode?: string;
  };
  formattedAddress?: string;
  primaryType?: string;
  location?: {
    latitude: number;
    longitude: number;
  };
  internationalPhoneNumber?: string;
  regularOpeningHours?: Record<string, any>; // regularOpeningHours contains nested data (openNow, periods, weekdayDescriptions)
}

export interface SearchNearbyResponse {
  places?: PlaceResult[];
}
