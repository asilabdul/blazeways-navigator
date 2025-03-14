
import mapboxgl from 'mapbox-gl';
import { toast } from "sonner";

// Type definitions
export type Coordinates = {
  lat: number;
  lng: number;
};

export type MapMarker = {
  id: string;
  type: 'fire' | 'shelter' | 'hospital' | 'user' | 'custom';
  coordinates: Coordinates;
  color?: string;
  size?: number;
  popup?: {
    title: string;
    content: string;
  };
};

export type FireZoneOptions = {
  id: string;
  coordinates: Coordinates;
  radiusInMeters: number;
  color?: string;
  borderColor?: string;
  borderWidth?: number;
};

export type POI = {
  id: string;
  name: string;
  coordinates: Coordinates;
  category: string;
  properties?: Record<string, any>;
};

class MapboxService {
  private map: mapboxgl.Map | null = null;
  private markers: { [id: string]: mapboxgl.Marker } = {};
  private TOKEN_STORAGE_KEY = 'mapbox_token';
  private isInitialized = false;

  constructor() {
    // Try to load token from localStorage
    const token = this.getToken();
    if (token) {
      this.setToken(token);
    }
  }

  /**
   * Set or update the MapBox token
   */
  setToken(token: string): void {
    try {
      localStorage.setItem(this.TOKEN_STORAGE_KEY, token);
      mapboxgl.accessToken = token;
      console.log('MapBox token set successfully');
    } catch (error) {
      console.error('Failed to set MapBox token:', error);
      toast.error('Failed to set MapBox token');
    }
  }

  /**
   * Get the stored MapBox token
   */
  getToken(): string | null {
    return localStorage.getItem(this.TOKEN_STORAGE_KEY);
  }

  /**
   * Initialize the map
   */
  initializeMap(container: HTMLElement, options?: Partial<mapboxgl.MapOptions>): Promise<boolean> {
    return new Promise((resolve) => {
      try {
        const token = this.getToken();
        
        if (!token) {
          console.warn('No MapBox token found');
          resolve(false);
          return;
        }

        const defaultOptions: mapboxgl.MapOptions = {
          container,
          style: 'mapbox://styles/mapbox/streets-v12',
          center: [-118.243683, 34.052235], // Los Angeles
          zoom: 10,
          attributionControl: false,
        };
        
        this.map = new mapboxgl.Map({
          ...defaultOptions,
          ...options,
        });

        this.map.on('load', () => {
          this.isInitialized = true;
          this.addControls();
          console.log('MapBox initialized successfully');
          resolve(true);
        });

        this.map.on('error', (error) => {
          console.error('MapBox initialization error:', error);
          resolve(false);
        });
      } catch (error) {
        console.error('Failed to initialize MapBox:', error);
        resolve(false);
      }
    });
  }

  /**
   * Get map instance
   */
  getMap(): mapboxgl.Map | null {
    return this.map;
  }

  /**
   * Add map controls
   */
  private addControls(): void {
    if (!this.map) return;

    // Add navigation controls (zoom, rotation)
    this.map.addControl(
      new mapboxgl.NavigationControl(),
      'top-right'
    );

    // Add geolocate control
    this.map.addControl(
      new mapboxgl.GeolocateControl({
        positionOptions: {
          enableHighAccuracy: true
        },
        trackUserLocation: true,
        showUserHeading: true
      }),
      'top-right'
    );
  }

  /**
   * Set the center of the map
   */
  setCenter(coordinates: Coordinates): void {
    if (!this.map) return;
    this.map.setCenter([coordinates.lng, coordinates.lat]);
  }

  /**
   * Set the zoom level
   */
  setZoom(zoom: number): void {
    if (!this.map) return;
    this.map.setZoom(zoom);
  }

  /**
   * Add a marker to the map
   */
  addMarker(marker: MapMarker): void {
    if (!this.map) return;

    // Remove existing marker with the same ID if it exists
    if (this.markers[marker.id]) {
      this.markers[marker.id].remove();
    }

    const element = document.createElement('div');
    element.className = `marker marker-${marker.type}`;
    
    // Set marker style
    element.style.width = `${marker.size || 20}px`;
    element.style.height = `${marker.size || 20}px`;
    element.style.borderRadius = '50%';
    element.style.backgroundColor = marker.color || this.getMarkerColor(marker.type);
    element.style.border = '2px solid white';
    element.style.boxShadow = '0 0 5px rgba(0, 0, 0, 0.3)';

    // Create and add the marker
    const mapboxMarker = new mapboxgl.Marker(element)
      .setLngLat([marker.coordinates.lng, marker.coordinates.lat]);
    
    // Add popup if provided
    if (marker.popup) {
      const popup = new mapboxgl.Popup({ offset: 25 })
        .setHTML(`<h3>${marker.popup.title}</h3><p>${marker.popup.content}</p>`);
      
      mapboxMarker.setPopup(popup);
    }
    
    mapboxMarker.addTo(this.map);
    this.markers[marker.id] = mapboxMarker;
  }

  /**
   * Remove a marker from the map
   */
  removeMarker(markerId: string): void {
    if (this.markers[markerId]) {
      this.markers[markerId].remove();
      delete this.markers[markerId];
    }
  }

  /**
   * Get marker color based on type
   */
  private getMarkerColor(type: MapMarker['type']): string {
    switch (type) {
      case 'fire': return '#ff4136'; // red
      case 'shelter': return '#2ecc40'; // green
      case 'hospital': return '#0074d9'; // blue
      case 'user': return '#b10dc9'; // purple
      case 'custom': return '#ff851b'; // orange
      default: return '#aaaaaa'; // grey
    }
  }

  /**
   * Add a fire zone to the map
   */
  addFireZone(options: FireZoneOptions): void {
    if (!this.map || !this.isInitialized) return;

    const {
      id,
      coordinates,
      radiusInMeters,
      color = 'rgba(255, 65, 54, 0.4)',
      borderColor = 'rgba(255, 65, 54, 0.8)',
      borderWidth = 2
    } = options;

    // Check if the source already exists and remove it
    this.removeLayer(id);

    // Add a source for the fire zone using a GeoJSON circle
    const center: [number, number] = [coordinates.lng, coordinates.lat];
    const circleGeoJSON = this.createGeoJSONCircle(center, radiusInMeters);

    // Add the source
    this.map.addSource(id, {
      type: 'geojson',
      data: circleGeoJSON
    });

    // Add the layer
    this.map.addLayer({
      id: id,
      type: 'fill',
      source: id,
      paint: {
        'fill-color': color,
        'fill-opacity': 0.6,
        'fill-outline-color': borderColor
      }
    });

    // Add border layer if border width is specified
    if (borderWidth > 0) {
      this.map.addLayer({
        id: `${id}-border`,
        type: 'line',
        source: id,
        paint: {
          'line-color': borderColor,
          'line-width': borderWidth
        }
      });
    }
  }

  /**
   * Create a GeoJSON circle with given center and radius
   * This ensures the circle has a fixed size regardless of zoom level
   */
  private createGeoJSONCircle(
    center: [number, number], 
    radiusInMeters: number, 
    points: number = 64
  ): GeoJSON.FeatureCollection {
    const coords = {
      latitude: center[1],
      longitude: center[0]
    };

    const km = radiusInMeters / 1000;
    const ret: GeoJSON.Feature[] = [];
    const distanceX = km / (111.320 * Math.cos(coords.latitude * Math.PI / 180));
    const distanceY = km / 110.574;

    const points_array: number[][] = [];

    for (let i = 0; i < points; i++) {
      const theta = (i / points) * (2 * Math.PI);
      const x = distanceX * Math.cos(theta);
      const y = distanceY * Math.sin(theta);
      
      points_array.push([
        coords.longitude + x,
        coords.latitude + y
      ]);
    }
    
    // Add the first point at the end to close the circle
    points_array.push(points_array[0]);

    ret.push({
      type: 'Feature',
      geometry: {
        type: 'Polygon',
        coordinates: [points_array]
      },
      properties: {}
    });

    return {
      type: 'FeatureCollection',
      features: ret
    };
  }

  /**
   * Remove a layer and its source from the map
   */
  removeLayer(id: string): void {
    if (!this.map) return;
    
    // Remove the border layer if it exists
    if (this.map.getLayer(`${id}-border`)) {
      this.map.removeLayer(`${id}-border`);
    }
    
    if (this.map.getLayer(id)) {
      this.map.removeLayer(id);
    }
    
    if (this.map.getSource(id)) {
      this.map.removeSource(id);
    }
  }

  /**
   * Fetch POIs (Points of Interest) from Mapbox
   * @param category The category of POIs to fetch (e.g., 'hospital', 'school')
   * @param center The center coordinates to search around
   * @param radius The radius in kilometers to search within
   */
  async fetchPOIs(category: string, center: Coordinates, radius: number = 10): Promise<POI[]> {
    if (!this.map || !mapboxgl.accessToken) {
      console.error('Map not initialized or no access token');
      return [];
    }

    try {
      // Use Mapbox Geocoding API to search for places
      const query = encodeURIComponent(category);
      const proximity = `${center.lng},${center.lat}`;
      const limit = 10; // Limit results to 10 POIs
      
      const url = `https://api.mapbox.com/geocoding/v5/mapbox.places/${query}.json?proximity=${proximity}&limit=${limit}&types=poi&access_token=${mapboxgl.accessToken}`;
      
      const response = await fetch(url);
      const data = await response.json();
      
      if (!data.features || !Array.isArray(data.features)) {
        console.error('Invalid response from Mapbox API', data);
        return [];
      }
      
      // Map the features to our POI type
      const pois: POI[] = data.features.map((feature: any, index: number) => {
        const coordinates = {
          lng: feature.center[0],
          lat: feature.center[1]
        };
        
        // Calculate distance to filter out results too far away
        const distanceKm = this.calculateDistance(center, coordinates);
        
        return {
          id: `${category}-${index}-${feature.id || Date.now()}`,
          name: feature.text || `${category} ${index + 1}`,
          coordinates,
          category,
          properties: {
            fullName: feature.place_name,
            distanceKm,
            address: feature.properties?.address,
            ...feature.properties
          }
        };
      });
      
      // Filter POIs by distance if radius is provided
      return pois.filter(poi => {
        if (!radius) return true;
        return poi.properties?.distanceKm <= radius;
      });
    } catch (error) {
      console.error('Error fetching POIs from Mapbox:', error);
      return [];
    }
  }

  /**
   * Calculate distance between two coordinates in kilometers
   */
  calculateDistance(point1: Coordinates, point2: Coordinates): number {
    const R = 6371; // Earth's radius in km
    const dLat = (point2.lat - point1.lat) * Math.PI / 180;
    const dLon = (point2.lng - point1.lng) * Math.PI / 180;
    const a = 
      Math.sin(dLat/2) * Math.sin(dLat/2) +
      Math.cos(point1.lat * Math.PI / 180) * Math.cos(point2.lat * Math.PI / 180) * 
      Math.sin(dLon/2) * Math.sin(dLon/2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a)); 
    return R * c;
  }

  /**
   * Clean up resources
   */
  cleanup(): void {
    if (this.map) {
      // Remove all markers
      Object.values(this.markers).forEach(marker => marker.remove());
      this.markers = {};
      
      // Remove the map
      this.map.remove();
      this.map = null;
      this.isInitialized = false;
    }
  }
}

export const mapboxService = new MapboxService();
