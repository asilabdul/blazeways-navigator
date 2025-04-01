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
  const locationUpdateIntervalRef = useRef<number | null>(null);
  const routeProgressRef = useRef<number>(0);
  const mapInstanceRef = useRef<any>(null);
  
  useEffect(() => {
    // Initialize map only once when component mounts
    if (mapContainerRef.current && navigation.currentLocation && !mapInstanceRef.current) {
      initializeNavigationMap();
    }
    
    return () => {
      if (locationUpdateIntervalRef.current) {
        clearInterval(locationUpdateIntervalRef.current);
      }
      mapboxService.cleanup();
    };
  }, []);

  // Separate effect for handling route updates without reinitializing the map
  useEffect(() => {
    if (mapLoaded && navigation.routeCoordinates.length > 0 && navigation.activeRouteId) {
      // Draw route without reinitializing the map
      mapboxService.drawRoute(navigation.routeCoordinates, navigation.activeRouteId);
      
      // Start location updates only if they aren't already running
      if (!locationUpdateIntervalRef.current) {
        startLocationUpdates();
      }
    }
  }, [mapLoaded, navigation.routeCoordinates, navigation.activeRouteId]);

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
  
  const startLocationUpdates = () => {
    if (locationUpdateIntervalRef.current) {
      clearInterval(locationUpdateIntervalRef.current);
    }
    
    if (!navigation.routeCoordinates.length) return;
    
    // Reset progress counter when starting a new navigation
    routeProgressRef.current = 0;
    
    // Simulate user movement along the route
    locationUpdateIntervalRef.current = window.setInterval(() => {
      if (routeProgressRef.current >= navigation.routeCoordinates.length - 1) {
        // End of route
        if (locationUpdateIntervalRef.current) {
          clearInterval(locationUpdateIntervalRef.current);
          locationUpdateIntervalRef.current = null;
          toast.success('You have reached your destination!');
          setTimeout(() => navigation.endNavigation(), 2000);
        }
        return;
      }
      
      const currentIndex = Math.min(
        Math.floor(routeProgressRef.current), 
        navigation.routeCoordinates.length - 1
      );
      const nextIndex = Math.min(
        currentIndex + 1, 
        navigation.routeCoordinates.length - 1
      );
      
      const currentPoint = navigation.routeCoordinates[currentIndex];
      const nextPoint = navigation.routeCoordinates[nextIndex];
      
      if (currentPoint && nextPoint) {
        // Calculate bearing between current and next point for map orientation
        const bearing = calculateBearing(currentPoint, nextPoint);
        
        // Update user's position
        navigation.updateLocation(currentPoint);
        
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
          
          // Add direction arrow with a different ID to prevent conflicts
          const arrowId = `direction-arrow-${currentIndex}`;
          mapboxService.removeLayer('current-direction-arrow');
          mapboxService.addDirectionArrow(currentPoint, nextPoint, 'current-direction-arrow');
        }
        
        // Update the step if we've passed a step point
        if (currentIndex > 0 && currentIndex % 5 === 0) {
          navigation.updateNextStep(currentIndex);
        }
      }
      
      // Increment progress counter (slower than real-time for demo purposes)
      routeProgressRef.current += 0.2;
    }, 1000);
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
