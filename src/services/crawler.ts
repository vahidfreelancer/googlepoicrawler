import { DirectionsService } from '../services/directions';
import { GeometryService } from '../services/geometry';
import { PlacesService } from '../services/places';
import { DatabaseService } from '../database/db';
import { SampledPoint } from '../types';
import { Logger } from '../utils/logger';

export class POICrawler {
  constructor(
    private directions: typeof DirectionsService,
    private geometry: typeof GeometryService,
    private places: typeof PlacesService,
    private db: DatabaseService
  ) { }

  async run (
    origin: string,
    destination: string,
    radius: number,
    samplingRatio: number,
    waypoints: string[] = []
  ): Promise<void> {
    Logger.info(`Fetching route from ${origin} → ${destination}`);
    const polyline = await this.directions.getRoutePolyline(origin, destination, waypoints);
    if (!polyline) {
      Logger.warn('No route polyline returned by directions service');
      return;
    }

    Logger.info('Decoding route polyline');
    const coordinates = this.geometry.decodePolyline(polyline);
    if (coordinates.length < 2) {
      Logger.warn('Route has insufficient coordinates for sampling');
      return;
    }

    Logger.info(`Sampling route points by "${radius * samplingRatio}" interval (${samplingRatio} sampling ratio)`);
    const points: SampledPoint[] = this.geometry.samplePointsAlongRoute(
      coordinates,
      radius,
      samplingRatio
    );
    Logger.info(`Generated ${points.length} sampling points`);

    const visitedPlaceIds = new Set<string>();

    for (const point of points) {
      Logger.info(`Searching POIs near (${point.lat}, ${point.lng})`);
      const places = await this.places.getNearbyPlaces(point.lat, point.lng, radius);

      for (const place of places) {
        if (!place.id || visitedPlaceIds.has(place.id)) continue;
        visitedPlaceIds.add(place.id);

        await this.db.insertPOI({
          place_id: place.id,
          name: place.displayName?.text || '',
          address: place.formattedAddress || '',
          type: place.primaryType || '',
          latitude: place.location?.latitude || 0,
          longitude: place.location?.longitude || 0,
          telephone: place.internationalPhoneNumber || '',
          business_hours: JSON.stringify(place.regularOpeningHours),
          extra_data: JSON.stringify(place),
        });
      }
    }

    Logger.success(`Completed POI crawling. Found ${visitedPlaceIds.size} unique POIs`);
  }
}
