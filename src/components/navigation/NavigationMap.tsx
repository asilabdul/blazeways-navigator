
import { useEffect, useRef, useState } from 'react';
import { mapboxService } from '@/utils/mapboxService';
import { useNavigation } from '@/hooks/use-navigation';
import { toast } from "sonner";

type NavigationMapProps = {
  onExitNav: () => void;
};

export const NavigationMap = ({ onExitNav }: NavigationMapProps) => {
  const navigation = useNavigation();
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const [mapLoaded, setMapLoaded] = useState(false);
  const mapInstanceRef = useRef<any>(null);
  
  useEffect(() => {
    // Initialize map only once when component mounts
    if (mapContainerRef.current && navigation.currentLocation && !mapInstanceRef.current) {
      initializeNavigationMap();
    }
    
    return () => {
      mapboxService.cleanup();
    };
  }, []);

  // Separate effect for handling route updates without reinitializing the map
  useEffect(() => {
    if (mapLoaded && navigation.routeCoordinates.length > 0 && navigation.activeRouteId) {
      // Draw route without reinitializing the map
      mapboxService.drawRoute(navigation.routeCoordinates, navigation.activeRouteId);
    }
  }, [mapLoaded, navigation.routeCoordinates, navigation.activeRouteId]);

  // Effect to update map when user's location changes
  useEffect(() => {
    if (mapLoaded && navigation.currentLocation && mapInstanceRef.current) {
      updateMapWithCurrentLocation();
    }
  }, [mapLoaded, navigation.currentLocation]);

  const initializeNavigationMap = async () => {
    if (!mapContainerRef.current || !navigation.currentLocation) return;
    
    try {
      const success = await mapboxService.initializeMap(mapContainerRef.current, {
        center: [navigation.currentLocation.lng, navigation.currentLocation.lat],
        zoom: 16,
        pitch: 60, // Tilted view for better navigation perspective
        bearing: 0, // Will be updated to follow navigation direction
        attributionControl: false
      });
      
      if (success) {
        mapInstanceRef.current = mapboxService.getMap();
        setMapLoaded(true);
        
        // Add user marker with custom navigation-style marker
        mapboxService.addMarker({
          id: 'navigation-user-position',
          type: 'user',
          coordinates: navigation.currentLocation,
          size: 30,
          color: '#3b82f6' // Blue for user
        });
      }
    } catch (error) {
      console.error('Error initializing navigation map:', error);
      toast.error('Failed to load navigation map');
    }
  };
  
  const updateMapWithCurrentLocation = () => {
    if (!navigation.currentLocation || !mapLoaded) return;
    
    const currentPoint = navigation.currentLocation;
    
    // Find the next point in the route to calculate bearing
    const currentIndex = findClosestRoutePointIndex(currentPoint);
    const nextIndex = Math.min(currentIndex + 1, navigation.routeCoordinates.length - 1);
    
    if (currentIndex >= navigation.routeCoordinates.length - 1) {
      // User has reached destination
      toast.success('You have reached your destination!');
      setTimeout(() => navigation.endNavigation(), 2000);
      return;
    }
    
    const nextPoint = navigation.routeCoordinates[nextIndex];
    
    if (nextPoint) {
      // Calculate bearing between current and next point for map orientation
      const bearing = calculateBearing(currentPoint, nextPoint);
      
      // Update the map view to follow user without recreating the map
      const map = mapboxService.getMap();
      if (map) {
        // Use smoother transitions
        map.easeTo({
          center: [currentPoint.lng, currentPoint.lat],
          bearing: bearing,
          duration: 1000,
          easing: (t) => t
        });
        
        // Update user marker
        mapboxService.addMarker({
          id: 'navigation-user-position',
          type: 'user',
          coordinates: currentPoint,
          size: 30,
          color: '#3b82f6'
        });
        
        // Add direction arrow
        mapboxService.removeLayer('current-direction-arrow');
        mapboxService.addDirectionArrow(currentPoint, nextPoint, 'current-direction-arrow');
      }
      
      // Update the step if we've passed a step point
      if (currentIndex > 0 && currentIndex % 5 === 0) {
        navigation.updateNextStep(currentIndex);
      }
    }
  };
  
  const findClosestRoutePointIndex = (userLocation: { lat: number, lng: number }): number => {
    if (!navigation.routeCoordinates.length) return 0;
    
    let closestIndex = 0;
    let minDistance = Number.MAX_VALUE;
    
    navigation.routeCoordinates.forEach((point, index) => {
      const distance = calculateDistance(userLocation, point);
      if (distance < minDistance) {
        minDistance = distance;
        closestIndex = index;
      }
    });
    
    return closestIndex;
  };
  
  const calculateDistance = (point1: { lat: number, lng: number }, point2: { lat: number, lng: number }): number => {
    const R = 6371e3; // Earth's radius in meters
    const φ1 = point1.lat * Math.PI / 180;
    const φ2 = point2.lat * Math.PI / 180;
    const Δφ = (point2.lat - point1.lat) * Math.PI / 180;
    const Δλ = (point2.lng - point1.lng) * Math.PI / 180;
    
    const a = Math.sin(Δφ/2) * Math.sin(Δφ/2) +
              Math.cos(φ1) * Math.cos(φ2) *
              Math.sin(Δλ/2) * Math.sin(Δλ/2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
    
    return R * c; // in meters
  };
  
  const calculateBearing = (start: { lat: number, lng: number }, end: { lat: number, lng: number }): number => {
    const startLat = start.lat * Math.PI / 180;
    const startLng = start.lng * Math.PI / 180;
    const destLat = end.lat * Math.PI / 180;
    const destLng = end.lng * Math.PI / 180;
    
    const y = Math.sin(destLng - startLng) * Math.cos(destLat);
    const x = Math.cos(startLat) * Math.sin(destLat) - 
              Math.sin(startLat) * Math.cos(destLat) * Math.cos(destLng - startLng);
    
    let bearing = Math.atan2(y, x) * 180 / Math.PI;
    bearing = (bearing + 360) % 360;
    
    return bearing;
  };

  return (
    <div ref={mapContainerRef} id="map" className="w-full h-full" />
  );
};
