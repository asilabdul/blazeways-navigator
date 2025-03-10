
import { Coordinates } from './mapService';

type FireData = {
  id: string;
  name: string;
  status: 'active' | 'contained' | 'out';
  severity: 1 | 2 | 3 | 4 | 5; // 1 is lowest, 5 is highest
  startedAt: Date;
  updatedAt: Date;
  containment: number; // percentage
  area: Coordinates[]; // polygon of the current fire area
  spreadPrediction: {
    timeframe: '1h' | '3h' | '6h' | '12h' | '24h';
    area: Coordinates[]; // polygon of predicted spread
    confidence: number; // confidence level of the prediction
    factors: string[]; // factors affecting the prediction (wind, humidity, etc.)
  }[];
};

type FireAlert = {
  id: string;
  type: 'evacuation' | 'warning' | 'update';
  area: string;
  message: string;
  timestamp: Date;
  severity: 'low' | 'medium' | 'high' | 'extreme';
  coordinates?: Coordinates;
};

// Mock data for demonstration
const mockFires: FireData[] = [
  {
    id: 'fire-1',
    name: 'Angeles Ridge Fire',
    status: 'active',
    severity: 4,
    startedAt: new Date(Date.now() - 48 * 60 * 60 * 1000), // 48 hours ago
    updatedAt: new Date(),
    containment: 35,
    area: [
      { lat: 34.06, lng: -118.30 },
      { lat: 34.08, lng: -118.28 },
      { lat: 34.09, lng: -118.26 },
      { lat: 34.07, lng: -118.24 },
      { lat: 34.05, lng: -118.25 },
      { lat: 34.06, lng: -118.30 },
    ],
    spreadPrediction: [
      {
        timeframe: '3h',
        area: [
          { lat: 34.05, lng: -118.31 },
          { lat: 34.09, lng: -118.29 },
          { lat: 34.10, lng: -118.25 },
          { lat: 34.08, lng: -118.23 },
          { lat: 34.04, lng: -118.24 },
          { lat: 34.05, lng: -118.31 },
        ],
        confidence: 0.85,
        factors: ['wind', 'dry vegetation', 'terrain'],
      },
      {
        timeframe: '12h',
        area: [
          { lat: 34.04, lng: -118.32 },
          { lat: 34.10, lng: -118.30 },
          { lat: 34.12, lng: -118.24 },
          { lat: 34.09, lng: -118.21 },
          { lat: 34.03, lng: -118.23 },
          { lat: 34.04, lng: -118.32 },
        ],
        confidence: 0.75,
        factors: ['wind', 'dry vegetation', 'terrain', 'expected humidity drop'],
      },
    ],
  },
  {
    id: 'fire-2',
    name: 'Woodland Canyon Fire',
    status: 'active',
    severity: 3,
    startedAt: new Date(Date.now() - 24 * 60 * 60 * 1000), // 24 hours ago
    updatedAt: new Date(),
    containment: 20,
    area: [
      { lat: 34.15, lng: -118.40 },
      { lat: 34.17, lng: -118.38 },
      { lat: 34.16, lng: -118.36 },
      { lat: 34.14, lng: -118.37 },
      { lat: 34.15, lng: -118.40 },
    ],
    spreadPrediction: [
      {
        timeframe: '6h',
        area: [
          { lat: 34.14, lng: -118.41 },
          { lat: 34.18, lng: -118.39 },
          { lat: 34.17, lng: -118.35 },
          { lat: 34.13, lng: -118.36 },
          { lat: 34.14, lng: -118.41 },
        ],
        confidence: 0.80,
        factors: ['wind', 'dry vegetation'],
      },
    ],
  },
];

const mockAlerts: FireAlert[] = [
  {
    id: 'alert-1',
    type: 'evacuation',
    area: 'San Gabriel Mountains North Ridge',
    message: 'Mandatory evacuation for all residents north of Angeles Crest Highway. Proceed to evacuation centers immediately.',
    timestamp: new Date(),
    severity: 'extreme',
    coordinates: { lat: 34.08, lng: -118.28 },
  },
  {
    id: 'alert-2',
    type: 'warning',
    area: 'Woodland Hills East',
    message: 'Prepare to evacuate. Fire approaching from the north, estimated 6 hours until area impact.',
    timestamp: new Date(Date.now() - 30 * 60 * 1000), // 30 minutes ago
    severity: 'high',
    coordinates: { lat: 34.15, lng: -118.38 },
  },
  {
    id: 'alert-3',
    type: 'update',
    area: 'Angeles National Forest',
    message: 'Fire containment at 35%. Crews establishing control lines on the eastern flank.',
    timestamp: new Date(Date.now() - 2 * 60 * 60 * 1000), // 2 hours ago
    severity: 'medium',
    coordinates: { lat: 34.07, lng: -118.24 },
  },
];

class FireDataService {
  // In a real implementation, this would fetch data from a fire information API
  async getAllActiveFires(): Promise<FireData[]> {
    // Simulate API call
    return new Promise((resolve) => {
      setTimeout(() => {
        resolve(mockFires);
      }, 500);
    });
  }

  async getFireDetails(fireId: string): Promise<FireData | null> {
    // Simulate API call
    return new Promise((resolve) => {
      setTimeout(() => {
        const fire = mockFires.find(f => f.id === fireId);
        resolve(fire || null);
      }, 300);
    });
  }

  async getActiveAlerts(area?: string): Promise<FireAlert[]> {
    // Simulate API call
    return new Promise((resolve) => {
      setTimeout(() => {
        if (area) {
          resolve(mockAlerts.filter(alert => alert.area.includes(area)));
        } else {
          resolve(mockAlerts);
        }
      }, 400);
    });
  }

  async submitEvacuationRequest(
    coordinates: Coordinates,
    details: {
      name: string;
      phone: string;
      people: number;
      needsAssistance: boolean;
      message?: string;
    }
  ): Promise<{ success: boolean; requestId?: string; message: string }> {
    // Simulate API call
    return new Promise((resolve) => {
      setTimeout(() => {
        console.log('Evacuation request submitted:', { coordinates, details });
        resolve({
          success: true,
          requestId: 'req-' + Math.random().toString(36).substr(2, 9),
          message: 'Your evacuation request has been received. Emergency services have been notified.',
        });
      }, 700);
    });
  }

  isLocationInFireZone(coordinates: Coordinates): boolean {
    // In a real implementation, this would check if the coordinates are within any active fire polygon
    // For now, just check if it's within any of our mock fire areas using a simple point-in-polygon algorithm
    
    for (const fire of mockFires) {
      if (this.isPointInPolygon(coordinates, fire.area)) {
        return true;
      }
    }
    
    return false;
  }

  isLocationInPredictedFireZone(coordinates: Coordinates, timeframe: string): boolean {
    // Check if the coordinates are within any predicted fire spread areas
    for (const fire of mockFires) {
      const prediction = fire.spreadPrediction.find(p => p.timeframe === timeframe);
      if (prediction && this.isPointInPolygon(coordinates, prediction.area)) {
        return true;
      }
    }
    
    return false;
  }

  private isPointInPolygon(point: Coordinates, polygon: Coordinates[]): boolean {
    // Ray casting algorithm for point in polygon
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
}

export const fireDataService = new FireDataService();
export type { FireData, FireAlert };
