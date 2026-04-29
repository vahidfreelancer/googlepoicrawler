import Bottleneck from 'bottleneck';
import { Logger } from '../utils/logger';
import type { PlaceResult, SearchNearbyResponse } from '../types';

const placesLimiter = new Bottleneck({
  maxConcurrent: 2, // 2 concurrent requests
  reservoir: 100, // 100 requests
  reservoirRefreshAmount: 100, // 100 requests per minute
  reservoirRefreshInterval: 60 * 1000, // 1 minute
});

// Handle rate limit errors with exponential backoff, up to 3 attempts
placesLimiter.on('failed', (error: any, jobInfo) => {
  const isRateLimit = error?.status === 429;

  if (isRateLimit && jobInfo.retryCount < 3) {
    const delay = Math.min(1000 * Math.pow(2, jobInfo.retryCount), 10000);
    Logger.warn(`Rate limited, retrying in ${delay}ms (attempt ${jobInfo.retryCount + 1}/3)`);
    return delay;
  }
});

export class PlacesService {
  static async getNearbyPlaces (
    lat: number,
    lng: number,
    radius: number
  ): Promise<PlaceResult[]> {
    return placesLimiter.schedule(async () => {
      const url = 'https://places.googleapis.com/v1/places:searchNearby';
      const apiKey = process.env.GOOGLE_API_KEY;
      if (!apiKey) throw new Error('GOOGLE_API_KEY is not defined in environment variables');

      // Request exact fields needed for the DB to save bandwidth and API costs
      const fieldMask = [
        'places.id',
        'places.displayName',
        'places.formattedAddress',
        'places.primaryType',
        'places.location',
        'places.internationalPhoneNumber',
        'places.regularOpeningHours'
      ].join(',');

      const body = {
        locationRestriction: {
          circle: {
            center: { latitude: lat, longitude: lng },
            radius: radius,
          },
        },
      };

      const response = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Goog-Api-Key': apiKey,
          'X-Goog-FieldMask': fieldMask,
        },
        body: JSON.stringify(body),
      });

      if (!response.ok) {
        // Read the raw text first so we don't lose it if JSON parsing fails
        const rawErrorText = await response.text();

        let errorData: Record<any, any>;
        try {
          errorData = JSON.parse(rawErrorText);
        } catch (e) {
          // If it's not JSON, keep the raw text
          errorData = { rawText: rawErrorText };
        }

        const err: any = new Error(`Places API error: ${response.status} ${response.statusText}`);
        err.status = response.status;
        err.data = errorData;
        throw err;
      }


      const data = await response.json() as SearchNearbyResponse;
      return data.places || [];
    });
  }
}
