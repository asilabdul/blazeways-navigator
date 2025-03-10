
// This is a mock service that would connect to a real-time fire data API
// In a real implementation, we would use actual fire data from government sources

export type FireData = {
  id: string;
  name: string;
  coordinates: { lat: number; lng: number };
  severity: 'low' | 'medium' | 'high' | 'extreme';
  size: number; // in square kilometers
  status: 'active' | 'contained' | 'extinguished';
  area: { lat: number; lng: number }[]; // Polygon coordinates defining the fire area
  updatedAt: string;
};

class FireDataService {
  private mockFires: FireData[] = [
    {
      id: 'fire-1',
      name: 'Canyon Fire',
      coordinates: { lat: 34.06, lng: -118.3 },
      severity: 'high',
      size: 15,
      status: 'active',
      area: [
        { lat: 34.06, lng: -118.3 },
        { lat: 34.08, lng: -118.28 },
        { lat: 34.09, lng: -118.26 },
        { lat: 34.07, lng: -118.24 },
        { lat: 34.05, lng: -118.25 },
        { lat: 34.06, lng: -118.3 },
      ],
      updatedAt: new Date().toISOString(),
    },
    {
      id: 'fire-2',
      name: 'Hillside Blaze',
      coordinates: { lat: 34.15, lng: -118.4 },
      severity: 'medium',
      size: 8,
      status: 'active',
      area: [
        { lat: 34.15, lng: -118.4 },
        { lat: 34.17, lng: -118.38 },
        { lat: 34.16, lng: -118.36 },
        { lat: 34.14, lng: -118.37 },
        { lat: 34.15, lng: -118.4 },
      ],
      updatedAt: new Date().toISOString(),
    },
  ];

  async getAllActiveFires(): Promise<FireData[]> {
    // In a real implementation, this would fetch data from an API
    console.log('Getting active fires');
    return Promise.resolve(this.mockFires);
  }

  isLocationInFireZone(location: { lat: number; lng: number }): boolean {
    // In a real implementation, this would use proper geospatial calculations
    // For demo purposes, we'll just do a simple bounding box check
    for (const fire of this.mockFires) {
      // Calculate if a point is inside the polygon (simplified)
      // This is a very basic implementation and not accurate for real use
      const inArea = this.isPointInPolygon(location, fire.area);
      if (inArea) return true;
    }
    return false;
  }

  private isPointInPolygon(
    point: { lat: number; lng: number },
    polygon: { lat: number; lng: number }[]
  ): boolean {
    // Simple ray casting algorithm for point in polygon test
    // This is a simplified version for demo purposes
    let inside = false;
    for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
      const xi = polygon[i].lng, yi = polygon[i].lat;
      const xj = polygon[j].lng, yj = polygon[j].lat;
      
      const intersect = ((yi > point.lat) !== (yj > point.lat))
          && (point.lng < (xj - xi) * (point.lat - yi) / (yj - yi) + xi);
      if (intersect) inside = !inside;
    }
    return inside;
  }

  getFiresNearLocation(
    location: { lat: number; lng: number },
    radius: number
  ): FireData[] {
    // In a real implementation, this would use proper geospatial calculations
    // For demo purposes, we'll just return all fires
    return this.mockFires;
  }
}

export const fireDataService = new FireDataService();
