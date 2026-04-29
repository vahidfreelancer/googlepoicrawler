import * as turf from '@turf/turf';
import { SampledPoint } from '../types';
import polyline from '@mapbox/polyline';
import { Logger } from '../utils/logger';

export class GeometryService {
  /**
   * Decode Google's encoded polyline to coordinates
   */
  static decodePolyline (encoded: string): [number, number][] {
    const decoded = polyline.decode(encoded);
    return decoded.map(([lat, lng]) => [lng, lat]); // Turf uses [lng, lat]
  }

  /**
   * Sample points along a LineString at regular intervals
   * @param coordinates Array of [lng, lat] coordinates
   * @param searchRadius Search radius in meters (e.g., 200)
   * @param samplingRatio Sampling interval as ratio of search radius (e.g., 0.6 for 60% of radius)
   */
  static samplePointsAlongRoute (
    coordinates: [number, number][],
    searchRadius: number,
    samplingRatio: number
  ): SampledPoint[] {
    const line = turf.lineString(coordinates);
    const lengthKm = turf.length(line, { units: 'kilometers' });
    const intervalMeters = searchRadius * samplingRatio; // e.g., 200 * 0.8 = 160m
    const intervalKm = intervalMeters / 1000; // Convert to km

    Logger.info(`Total route length: ${lengthKm} Kilometers`);

    const sampledPoints: SampledPoint[] = [];
    let currentDistanceKm = 0;

    while (currentDistanceKm <= lengthKm) {
      const point = turf.along(line, currentDistanceKm, { units: 'kilometers' });
      sampledPoints.push({
        lat: point.geometry.coordinates[1],
        lng: point.geometry.coordinates[0],
        distance: currentDistanceKm * 1000, // Store in meters
      });
      currentDistanceKm += intervalKm;
    }

    return sampledPoints;
  }
}
