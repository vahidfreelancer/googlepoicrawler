import { Client } from '@googlemaps/google-maps-services-js';

const client = new Client({});

export class DirectionsService {
  static async getRoutePolyline (origin: string, destination: string, waypoints: string[] = []): Promise<string> {
    const response = await client.directions({
      params: {
        origin,
        destination,
        waypoints: waypoints,
        optimize: false, //prevent optimizing waypoint
        key: process.env.GOOGLE_API_KEY!,
      },
    });

    return response.data.routes[0].overview_polyline.points;
  }
}
