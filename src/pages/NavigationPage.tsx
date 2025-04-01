
import { useEffect, useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  ArrowLeft, Navigation, MapPin, Clock, ChevronRight, 
  Compass, ChevronDown, CornerDownLeft, CornerUpRight, 
  ArrowUpRight, AlertTriangle
} from 'lucide-react';
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { useNavigation } from '@/hooks/use-navigation';
import { toast } from "sonner";
import { mapboxService } from '@/utils/mapboxService';
import { formatDistanceToNow } from 'date-fns';

const NavigationPage = () => {
  const navigate = useNavigate();
  const navigation = useNavigation();
  const [arrivalTime, setArrivalTime] = useState<Date | null>(null);
  const [showDirections, setShowDirections] = useState(false);
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const [mapLoaded, setMapLoaded] = useState(false);
  const locationUpdateIntervalRef = useRef<number | null>(null);
  const routeProgressRef = useRef<number>(0);
  
  // If navigation is not active, redirect to home page
  useEffect(() => {
    if (!navigation.isActive) {
      navigate('/');
      return;
    }
    
    // Calculate estimated arrival time
    if (navigation.totalDuration) {
      const durationMatch = navigation.totalDuration.match(/(\d+)/);
      if (durationMatch) {
        const minutes = parseInt(durationMatch[1], 10);
        const arrival = new Date();
        arrival.setMinutes(arrival.getMinutes() + minutes);
        setArrivalTime(arrival);
      }
    }
    
    // Initialize map
    if (mapContainerRef.current && navigation.currentLocation) {
      initializeNavigationMap();
    }
    
    return () => {
      if (locationUpdateIntervalRef.current) {
        clearInterval(locationUpdateIntervalRef.current);
      }
      mapboxService.cleanup();
    };
  }, [navigation, navigate]);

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
        setMapLoaded(true);
        
        // Add user marker with custom navigation-style marker
        mapboxService.addMarker({
          id: 'navigation-user-position',
          type: 'user',
          coordinates: navigation.currentLocation,
          size: 30,
          color: '#3b82f6' // Blue for user
        });
        
        // Draw initial route
        if (navigation.routeCoordinates.length > 0 && navigation.activeRouteId) {
          mapboxService.drawRoute(navigation.routeCoordinates, navigation.activeRouteId);
        }
        
        // Start location update simulation
        startLocationUpdates();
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
    
    // Simulate user movement along the route
    locationUpdateIntervalRef.current = window.setInterval(() => {
      if (routeProgressRef.current >= navigation.routeCoordinates.length - 1) {
        // End of route
        if (locationUpdateIntervalRef.current) {
          clearInterval(locationUpdateIntervalRef.current);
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
        
        // Update the map view to follow user
        const map = mapboxService.getMap();
        if (map) {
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

  const handleExitNavigation = () => {
    if (confirm('Are you sure you want to exit navigation?')) {
      if (locationUpdateIntervalRef.current) {
        clearInterval(locationUpdateIntervalRef.current);
      }
      navigation.endNavigation();
      navigate('/');
      toast.info('Navigation ended');
    }
  };
  
  const getManeuverIcon = (type?: string) => {
    switch (type) {
      case 'turn':
        return <CornerDownLeft className="h-6 w-6" />;
      case 'continue':
        return <ChevronRight className="h-6 w-6" />;
      case 'arrive':
        return <MapPin className="h-6 w-6" />;
      case 'depart':
        return <ArrowUpRight className="h-6 w-6" />;
      default:
        return <ChevronRight className="h-6 w-6" />;
    }
  };
  
  if (!navigation.isActive || !navigation.currentLocation) {
    return null;
  }
  
  return (
    <div className="flex flex-col h-screen bg-background">
      {/* Map Container */}
      <div className="flex-1 relative">
        <div ref={mapContainerRef} id="map" className="w-full h-full" />
        
        {/* Navigation Header */}
        <div className="absolute top-0 left-0 right-0 bg-background/80 backdrop-blur-sm p-4 z-10">
          <div className="flex items-center justify-between">
            <Button 
              variant="ghost" 
              size="icon"
              onClick={handleExitNavigation}
              className="h-9 w-9 rounded-full bg-background/90"
            >
              <ArrowLeft className="h-5 w-5" />
              <span className="sr-only">Exit Navigation</span>
            </Button>
            
            <div className="text-center">
              <h1 className="font-semibold text-lg">Active Navigation</h1>
              <p className="text-xs text-muted-foreground">{navigation.routeName}</p>
            </div>
            
            <div className="h-9 w-9" /> {/* Empty div for balance */}
          </div>
        </div>
      </div>
      
      {/* Navigation Instructions Panel */}
      <div className="bg-card shadow-lg border-t border-border">
        {/* Next Turn Instructions */}
        <div className="p-4">
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
              <Clock className="h-3.5 w-3.5" />
              {arrivalTime ? (
                <span>Arrival in {formatDistanceToNow(arrivalTime)}</span>
              ) : (
                <span>{navigation.totalDuration} remaining</span>
              )}
            </div>
            
            <div className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
              <Navigation className="h-3.5 w-3.5" />
              <span>{navigation.totalDistance}</span>
            </div>
          </div>
          
          <div className="bg-muted rounded-lg p-4">
            <div className="flex items-start gap-3">
              <div className="bg-primary/20 text-primary p-2 rounded-full mt-1">
                {navigation.nextTurn?.maneuver ? (
                  getManeuverIcon(navigation.nextTurn.maneuver.type)
                ) : (
                  <Compass className="h-6 w-6" />
                )}
              </div>
              
              <div className="flex-1">
                <h2 className="font-semibold text-lg">
                  {navigation.nextTurn?.maneuver?.instruction || 'Follow the route'}
                </h2>
                
                <div className="flex items-center gap-3 mt-1.5">
                  {navigation.nextTurn?.distance && (
                    <div className="flex items-center gap-1 text-muted-foreground text-sm">
                      <Navigation className="h-4 w-4" />
                      <span>{navigation.nextTurn.distance}</span>
                    </div>
                  )}
                  
                  {navigation.nextTurn?.duration && (
                    <div className="flex items-center gap-1 text-muted-foreground text-sm">
                      <Clock className="h-4 w-4" />
                      <span>{navigation.nextTurn.duration}</span>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
        
        <Separator />
        
        {/* Upcoming Instructions (collapsed by default) */}
        <div className="px-4 py-2">
          <button 
            className="w-full flex items-center justify-between text-sm font-medium"
            onClick={() => setShowDirections(!showDirections)}
          >
            <span>All Directions</span>
            {showDirections ? (
              <ChevronDown className="h-4 w-4 text-muted-foreground" />
            ) : (
              <ChevronRight className="h-4 w-4 text-muted-foreground" />
            )}
          </button>
          
          {showDirections && (
            <div className="mt-2 space-y-3 max-h-48 overflow-y-auto pb-2">
              {[...(navigation.nextTurn ? [navigation.nextTurn] : []), ...navigation.remainingSteps].map((step, index) => (
                <div key={index} className="flex items-start gap-2 py-1">
                  <div className={`
                    p-1.5 rounded-full mt-0.5
                    ${index === 0 ? 'bg-primary/20 text-primary' : 'bg-muted text-muted-foreground'}
                  `}>
                    {getManeuverIcon(step.maneuver?.type)}
                  </div>
                  <div>
                    <p className={`font-medium text-sm ${index === 0 ? 'text-primary' : ''}`}>
                      {step.maneuver?.instruction || 'Continue on the route'}
                    </p>
                    <div className="flex items-center gap-2 mt-0.5 text-xs text-muted-foreground">
                      {step.distance && (
                        <span className="flex items-center gap-0.5">
                          <Navigation className="h-3 w-3" />
                          {step.distance}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              ))}
              
              <div className="flex items-start gap-2 py-1">
                <div className="bg-success/20 text-success p-1.5 rounded-full mt-0.5">
                  <MapPin className="h-4 w-4" />
                </div>
                <div>
                  <p className="font-medium text-sm text-success">
                    Arrive at destination
                  </p>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    Safe evacuation center
                  </p>
                </div>
              </div>
            </div>
          )}
        </div>
        
        {/* Emergency Button */}
        <div className="p-4 border-t border-border mt-1">
          <Button 
            variant="outline"
            className="w-full py-6 border-danger text-danger hover:text-danger gap-2"
            onClick={() => {
              toast.warning('Emergency services contacted', {
                description: 'Help is on the way. Stay on this line.',
                duration: 5000,
              });
            }}
          >
            <AlertTriangle className="h-4 w-4" />
            <span>Emergency Assistance</span>
          </Button>
        </div>
      </div>
    </div>
  );
};

export default NavigationPage;
