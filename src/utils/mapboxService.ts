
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

    // Add the source
    this.map.addSource(id, {
      type: 'geojson',
      data: {
        type: 'Feature',
        geometry: {
          type: 'Point',
          coordinates: [coordinates.lng, coordinates.lat]
        },
        properties: {}
      }
    });

    // Add the layer
    this.map.addLayer({
      id: id,
      type: 'circle',
      source: id,
      paint: {
        'circle-radius': radiusInMeters / 5, // Scale down for visual purposes
        'circle-color': color,
        'circle-stroke-width': borderWidth,
        'circle-stroke-color': borderColor,
        'circle-opacity': 0.6
      }
    });
  }

  /**
   * Remove a layer and its source from the map
   */
  removeLayer(id: string): void {
    if (!this.map) return;
    
    if (this.map.getLayer(id)) {
      this.map.removeLayer(id);
    }
    
    if (this.map.getSource(id)) {
      this.map.removeSource(id);
    }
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
