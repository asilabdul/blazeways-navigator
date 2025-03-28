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

export type RouteOptions = {
  routeId: string;
  start: Coordinates;
  end: Coordinates;
  waypoints?: Coordinates[];
  profile?: 'driving' | 'walking' | 'cycling';
};

class MapboxService {
  private map: mapboxgl.Map | null = null;
  private markers: { [id: string]: mapboxgl.Marker } = {};
  private TOKEN_STORAGE_KEY = 'mapbox_token';
  private isInitialized = false;
  private context: CanvasRenderingContext2D | null = null;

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
   * Add map controls - modified to allow custom control configuration
   */
  addControls(): void {
    if (!this.map) return;

    // Add navigation controls (zoom, rotation) - we're not using this by default anymore
    // Controls are added manually in the MapView component
    console.log('Controls can be added manually');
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
    
    // Create SVG icon based on marker type
    const svgIcon = this.createMarkerSVG(marker.type, marker.color || this.getMarkerColor(marker.type));
    element.innerHTML = svgIcon;
    
    // Set marker style
    element.style.width = `${marker.size || 30}px`;
    element.style.height = `${marker.size || 30}px`;
    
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
   * Create SVG icon based on marker type
   */
  private createMarkerSVG(type: MapMarker['type'], color: string): string {
    const size = 24;
    
    switch (type) {
      case 'fire':
        return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 24 24" fill="${color}" stroke="white" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">
          <path d="M12 2c.46 0 .9.18 1.24.5 3.2 2.83 5.76 7.92 5.76 11.5 0 4.42-3.58 8-8 8s-8-3.58-8-8c0-3.58 2.56-8.67 5.76-11.5A1.74 1.74 0 0 1 12 2Z"/>
          <path d="M8 14c0 2.24 2 4 4 4s4-1.76 4-4c0-1.4-1-3.4-2.64-5.24C12.5 7.57 12 7 12 7s-.5.57-1.36 1.76C9 10.6 8 12.6 8 14Z"/>
        </svg>`;
      
      case 'hospital':
        return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 24 24" fill="${color}" stroke="white" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">
          <path d="M8 3H5a2 2 0 0 0-2 2v14c0 1.1.9 2 2 2h14a2 2 0 0 0 2-2V5a2 2 0 0 0-2-2h-3"/>
          <path d="M7 7h10v14H7z"/>
          <path d="M12 7v14"/>
          <path d="M7 12h10"/>
        </svg>`;
      
      case 'shelter':
        return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 24 24" fill="${color}" stroke="white" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">
          <path d="M2 20h8a4 4 0 0 1 4-4 4 4 0 0 1 4 4h4"></path>
          <circle cx="8" cy="9" r="2"></circle>
          <circle cx="16" cy="9" r="2"></circle>
          <path d="M12 3C7.58 3 4 5.13 4 7.5c0 1.4.56 2.64 1.67 3.6L12 17l6.33-5.9c1.11-.96 1.67-2.2 1.67-3.6C20 5.13 16.42 3 12 3z"></path>
        </svg>`;
      
      case 'user':
        return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 24 24" fill="${color}" stroke="white" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">
          <path d="M20 10c0 4.4-8 12-8 12s-8-7.6-8-12a8 8 0 0 1 16 0Z"/>
          <circle cx="12" cy="10" r="3"/>
        </svg>`;
      
      case 'custom':
        return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 24 24" fill="${color}" stroke="white" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">
          <rect width="18" height="18" x="3" y="3" rx="2" ry="2"></rect>
          <circle cx="12" cy="12" r="3"></circle>
        </svg>`;
      
      default:
        return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 24 24" fill="${color}" stroke="white" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">
          <circle cx="12" cy="12" r="10"></circle>
        </svg>`;
    }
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

  /**
   * Draw a route on the map
   */
  drawRoute(coordinates: Coordinates[], routeId: string): void {
    if (!this.map || !this.isInitialized) {
      console.error('Map not initialized');
      return;
    }

    // Remove existing route if it exists
    this.removeLayer(routeId);
    this.removeLayer(`${routeId}-outline`);

    // Create GeoJSON line string for the route
    const routeGeoJSON: GeoJSON.Feature = {
      type: 'Feature',
      properties: {},
      geometry: {
        type: 'LineString',
        coordinates: coordinates.map(coord => [coord.lng, coord.lat])
      }
    };

    // Add the route source
    this.map.addSource(routeId, {
      type: 'geojson',
      data: {
        type: 'FeatureCollection',
        features: [routeGeoJSON]
      }
    });

    // Add an outline for the route
    this.map.addLayer({
      id: `${routeId}-outline`,
      type: 'line',
      source: routeId,
      layout: {
        'line-join': 'round',
        'line-cap': 'round'
      },
      paint: {
        'line-color': '#ffffff',
        'line-width': 8
      }
    });

    // Add the route layer
    this.map.addLayer({
      id: routeId,
      type: 'line',
      source: routeId,
      layout: {
        'line-join': 'round',
        'line-cap': 'round'
      },
      paint: {
        'line-color': '#3b82f6', // blue
        'line-width': 4,
        'line-dasharray': [0, 2]
      }
    });

    // Add route animation
    this.animateRoute(routeId);

    // Fit bounds to the route
    this.fitBoundsToCoordinates(coordinates);
  }

  /**
   * Animate a route line
   */
  private animateRoute(routeId: string): void {
    if (!this.map) return;

    // Create animated dash pattern
    let step = 0;
    const animationSpeed = 0.4;

    const animate = () => {
      if (!this.map || !this.map.getLayer(routeId)) return;

      // Update the dash pattern
      step = (step + animationSpeed) % 4;
      this.map.setPaintProperty(routeId, 'line-dasharray', [0, 4 - step, step, 0]);

      // Request the next frame
      requestAnimationFrame(animate);
    };

    // Start the animation
    animate();
  }

  /**
   * Fit map bounds to include all coordinates
   */
  fitBoundsToCoordinates(coordinates: Coordinates[]): void {
    if (!this.map || coordinates.length === 0) return;

    const bounds = new mapboxgl.LngLatBounds();

    // Extend the bounds to include each coordinate
    coordinates.forEach(coord => {
      bounds.extend([coord.lng, coord.lat]);
    });

    // Add some padding to the bounds
    this.map.fitBounds(bounds, {
      padding: 50,
      maxZoom: 15,
      duration: 1000
    });
  }

  /**
   * Add a direction arrow on the map
   */
  addDirectionArrow(from: Coordinates, to: Coordinates, id: string = 'direction-arrow'): void {
    if (!this.map) return;
    
    // Remove existing arrow if it exists
    this.removeLayer(id);

    // Calculate the midpoint between from and to
    const midpoint = {
      lng: (from.lng + to.lng) / 2,
      lat: (from.lat + to.lat) / 2
    };

    // Calculate the angle between the points
    const angle = Math.atan2(to.lat - from.lat, to.lng - from.lng);

    // Create a point feature at the midpoint
    const point: GeoJSON.Feature = {
      type: 'Feature',
      properties: {
        angle: angle,
      },
      geometry: {
        type: 'Point',
        coordinates: [midpoint.lng, midpoint.lat]
      }
    };

    // Add a source for the arrow
    this.map.addSource(id, {
      type: 'geojson',
      data: {
        type: 'FeatureCollection',
        features: [point]
      }
    });

    // Add a symbol layer for the arrow
    this.map.addLayer({
      id,
      type: 'symbol',
      source: id,
      layout: {
        'icon-image': 'arrow', // Ensure you have an arrow icon in your style
        'icon-size': 1.5,
        'icon-rotate': ['get', 'angle'],
        'icon-rotation-alignment': 'map',
        'icon-allow-overlap': true,
        'icon-ignore-placement': true
      }
    });

    // If arrow icon doesn't exist, create a canvas arrow
    if (!this.map.hasImage('arrow')) {
      this.createArrowImage();
    }
  }

  /**
   * Create an arrow image for direction indication
   */
  private createArrowImage(): void {
    if (!this.map) return;

    const size = 64;
    
    // Create a simple canvas arrow as fallback
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    this.context = canvas.getContext('2d');
    
    if (this.context) {
      // Draw a simple triangle arrow
      this.context.beginPath();
      this.context.moveTo(size * 0.5, size * 0.2);
      this.context.lineTo(size * 0.8, size * 0.7);
      this.context.lineTo(size * 0.5, size * 0.6);
      this.context.lineTo(size * 0.2, size * 0.7);
      this.context.closePath();
      this.context.fillStyle = '#3b82f6';
      this.context.fill();
      this.context.strokeStyle = '#ffffff';
      this.context.lineWidth = 2;
      this.context.stroke();
      
      try {
        // Instead of using the complex pulsing dot logic, just add the image directly
        this.map.addImage('arrow', this.context.getImageData(0, 0, size, size));
      } catch (error) {
        console.error('Failed to add arrow image:', error);
      }
    }
  }

  /**
   * Get directions using the Mapbox Directions API
   */
  async getDirections(options: RouteOptions): Promise<{
    routeCoordinates: Coordinates[];
    distance: number;
    duration: number;
    steps: any[];
    success: boolean;
  }> {
    if (!mapboxgl.accessToken) {
      console.error('No Mapbox token available');
      toast.error('Mapbox token is required for directions');
      return {
        routeCoordinates: [],
        distance: 0,
        duration: 0,
        steps: [],
        success: false
      };
    }

    const { start, end, waypoints = [], profile = 'driving' } = options;

    try {
      // Format coordinates for the API request
      let coordinatesString = `${start.lng},${start.lat}`;
      
      // Add any waypoints
      waypoints.forEach(waypoint => {
        coordinatesString += `;${waypoint.lng},${waypoint.lat}`;
      });
      
      // Add destination
      coordinatesString += `;${end.lng},${end.lat}`;

      // Build the Directions API URL
      const url = `https://api.mapbox.com/directions/v5/mapbox/${profile}/${coordinatesString}?alternatives=false&geometries=geojson&steps=true&access_token=${mapboxgl.accessToken}`;
      
      console.log('Requesting directions from Mapbox API');
      const response = await fetch(url);
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'Failed to fetch directions');
      }

      if (!data.routes || data.routes.length === 0) {
        throw new Error('No route found');
      }

      const route = data.routes[0];
      const routeCoordinates = route.geometry.coordinates.map((coord: [number, number]) => ({
        lng: coord[0],
        lat: coord[1]
      }));

      console.log('Directions received', {
        distance: route.distance,
        duration: route.duration,
        steps: route.legs[0].steps.length
      });

      return {
        routeCoordinates,
        distance: route.distance,
        duration: route.duration,
        steps: route.legs.flatMap((leg: any) => leg.steps),
        success: true
      };
    } catch (error) {
      console.error('Error fetching directions:', error);
      toast.error('Failed to get directions');
      return {
        routeCoordinates: [],
        distance: 0,
        duration: 0,
        steps: [],
        success: false
      };
    }
  }

  /**
   * Draw a route on the map using real directions from the Mapbox API
   */
  async drawRouteWithDirections(options: RouteOptions): Promise<boolean> {
    if (!this.map || !this.isInitialized) {
      console.error('Map not initialized');
      return false;
    }

    try {
      // Get directions from Mapbox API
      const { routeCoordinates, success } = await this.getDirections(options);
      
      if (!success || routeCoordinates.length === 0) {
        console.error('No valid route data received');
        return false;
      }

      // Draw the route on the map
      this.drawRoute(routeCoordinates, options.routeId);
      return true;
    } catch (error) {
      console.error('Error drawing route with directions:', error);
      return false;
    }
  }
}

export const mapboxService = new MapboxService();
