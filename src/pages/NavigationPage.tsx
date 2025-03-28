
import { useEffect, useState } from 'react';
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
    
    // Update map to show the route
    if (navigation.currentLocation && navigation.routeCoordinates.length > 0) {
      mapboxService.setCenter(navigation.currentLocation);
      mapboxService.setZoom(15);
      
      if (navigation.activeRouteId) {
        mapboxService.drawRoute(navigation.routeCoordinates, navigation.activeRouteId);
      }
    }
    
    // Simulate location updates for the demo (in a real app this would use geolocation)
    const interval = setInterval(() => {
      if (navigation.routeCoordinates.length > 2) {
        // Get the next point in the route to simulate movement
        const currentIndex = 1; // Start from the second point (after the starting point)
        const nextPoint = navigation.routeCoordinates[currentIndex];
        
        if (nextPoint) {
          navigation.updateLocation(nextPoint);
          mapboxService.setCenter(nextPoint);
          
          // Update the direction arrow
          if (navigation.routeCoordinates.length > currentIndex + 1) {
            const followingPoint = navigation.routeCoordinates[currentIndex + 1];
            mapboxService.addDirectionArrow(nextPoint, followingPoint, 'navigation-arrow');
          }
        }
      }
    }, 5000);
    
    return () => {
      clearInterval(interval);
    };
  }, [navigation, navigate]);
  
  const handleExitNavigation = () => {
    if (confirm('Are you sure you want to exit navigation?')) {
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
        <div id="map" className="w-full h-full" />
        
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
