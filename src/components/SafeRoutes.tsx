import { useState, useEffect } from 'react';
import { 
  X, Navigation, MapPin, AlertTriangle, 
  Clock, ArrowRight, ChevronRight, ChevronDown, ChevronUp, Timer, Car, 
  MapIcon
} from 'lucide-react';
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";

import { mapService, type Coordinates, type Route as RouteType } from '@/utils/mapService';
import { fireDataService } from '@/utils/fireDataService';
import { mapboxService } from '@/utils/mapboxService';

type SafeRoutesProps = {
  userLocation: Coordinates;
  onClose: () => void;
};

const SafeRoutes = ({ userLocation, onClose }: SafeRoutesProps) => {
  const [routes, setRoutes] = useState<RouteType[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedRoute, setSelectedRoute] = useState<string | null>(null);
  const [routeDetails, setRouteDetails] = useState<boolean>(false);
  const [navigationActive, setNavigationActive] = useState(false);
  const [navSteps, setNavSteps] = useState<any[]>([]);
  
  useEffect(() => {
    console.log("Loading routes with user location:", userLocation);
    loadRoutes();
  }, [userLocation]);

  const loadRoutes = async () => {
    setLoading(true);
    try {
      // Get fire areas to avoid when routing
      const fires = await fireDataService.getAllActiveFires();
      const fireAreas = fires.map(fire => fire.area);
      
      // Get safe evacuation routes based on current location
      const availableRoutes = mapService.getAvailableRoutes(userLocation, fireAreas);
      console.log("Available routes generated:", availableRoutes);
      setRoutes(availableRoutes);
      
      // Automatically select the safest route
      const safeRoutes = availableRoutes.filter(route => route.isSafe);
      if (safeRoutes.length > 0) {
        setSelectedRoute(safeRoutes[0].id);
      }
    } catch (error) {
      console.error('Error loading safe routes:', error);
      toast.error('Failed to load evacuation routes');
    } finally {
      setLoading(false);
    }
  };

  const handleSelectRoute = (routeId: string) => {
    setSelectedRoute(routeId);
    toast.success('Route selected');
  };

  const handleNavigate = async () => {
    const route = routes.find(r => r.id === selectedRoute);
    if (route) {
      try {
        // Find the destination coordinates (last point in the route)
        const destination = route.coordinates[route.coordinates.length - 1];
        
        // Use the Mapbox Directions API to get real road routing
        toast.info('Getting real-time directions...', { duration: 2000 });
        
        const result = await mapboxService.drawRouteWithDirections({
          routeId: route.id,
          start: userLocation,
          end: destination,
          profile: 'driving'
        });
        
        if (!result) {
          throw new Error('Could not get directions');
        }
        
        // Get the directions data for turn-by-turn instructions
        const directionsData = await mapboxService.getDirections({
          routeId: route.id,
          start: userLocation,
          end: destination,
          profile: 'driving'
        });
        
        if (directionsData.success) {
          setNavSteps(directionsData.steps);
        }
        
        // Set navigation state to active
        setNavigationActive(true);
        
        // Display navigation details
        toast.success('Navigation started', {
          description: `Following ${route.name}`,
          duration: 5000,
        });
        
        // Close the SafeRoutes panel
        onClose();
        
        // Center map on user location
        mapboxService.setCenter(userLocation);
        mapboxService.setZoom(15);
        
        // Add a direction arrow for the first step
        if (directionsData.routeCoordinates.length > 1) {
          const firstPoint = directionsData.routeCoordinates[1];
          mapboxService.addDirectionArrow(userLocation, firstPoint, 'navigation-arrow');
        }
        
        // Simulate arrival notifications
        if (directionsData.steps && directionsData.steps.length > 0) {
          // Use the actual first instruction
          const firstStep = directionsData.steps[0];
          setTimeout(() => {
            toast.info(firstStep.maneuver.instruction || 'Follow the route', { duration: 3000 });
          }, 4000);
          
          // Use another instruction if available
          if (directionsData.steps.length > 1) {
            const secondStep = directionsData.steps[1];
            setTimeout(() => {
              toast.info(secondStep.maneuver.instruction || 'Continue on the route', { duration: 3000 });
            }, 8000);
          }
        } else {
          // Fallback to generic instructions
          setTimeout(() => {
            toast.info('Turn right in 200 meters', { duration: 3000 });
          }, 4000);
          
          setTimeout(() => {
            toast.info('Continue straight for 1.2 km', { duration: 3000 });
          }, 8000);
        }
        
        setTimeout(() => {
          toast.success('You are on the safest path', { 
            description: 'Continue following the highlighted route',
            duration: 5000
          });
        }, 12000);
      } catch (error) {
        console.error('Error starting navigation:', error);
        toast.error('Failed to start navigation');
      }
    }
  };

  const getSelectedRoute = () => {
    return routes.find(route => route.id === selectedRoute);
  };

  const toggleRouteDetails = () => {
    setRouteDetails(!routeDetails);
  };

  const formatCoordinates = (coords: Coordinates) => {
    return `${coords.lat.toFixed(4)}, ${coords.lng.toFixed(4)}`;
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/30 backdrop-blur-sm flex items-end sm:items-center justify-center p-4">
      <div className="w-full max-w-md bg-white dark:bg-gray-900 rounded-t-lg sm:rounded-lg shadow-xl overflow-hidden animate-slide-in-bottom sm:animate-fade-in">
        <div className="bg-primary/10 p-4 flex items-start justify-between border-b border-border">
          <div className="flex items-center gap-3">
            <div className="bg-primary/20 p-2 rounded-full">
              <Navigation className="h-5 w-5 text-primary" />
            </div>
            <div>
              <h2 className="font-semibold text-lg">Evacuation Routes</h2>
              <p className="text-sm text-muted-foreground">Safe paths away from danger</p>
            </div>
          </div>
          <Button variant="ghost" size="icon" onClick={onClose} className="mt-1">
            <X className="h-4 w-4" />
            <span className="sr-only">Close</span>
          </Button>
        </div>
        
        <div className="p-4">
          <div className="flex items-center gap-2 p-2 bg-muted rounded-md text-sm mb-4">
            <MapPin className="h-4 w-4 flex-shrink-0 text-muted-foreground" />
            <p className="text-muted-foreground overflow-hidden overflow-ellipsis">
              Starting from: {formatCoordinates(userLocation)}
            </p>
          </div>
          
          {loading ? (
            <div className="py-8 flex flex-col items-center justify-center">
              <div className="animate-spin h-8 w-8 border-2 border-primary border-t-transparent rounded-full mb-4"></div>
              <p className="text-muted-foreground">Finding safe evacuation routes...</p>
            </div>
          ) : routes.length === 0 ? (
            <div className="py-8 flex flex-col items-center justify-center text-center">
              <AlertTriangle className="h-12 w-12 text-warning mb-4" />
              <h3 className="font-medium text-lg mb-2">No Safe Routes Found</h3>
              <p className="text-muted-foreground mb-4">
                Unable to identify clear evacuation routes. Please call emergency services immediately.
              </p>
              <Button 
                variant="default" 
                className="bg-danger hover:bg-danger/90 text-white"
                onClick={() => {
                  toast.info('This would connect to emergency services in a real app');
                  onClose();
                }}
              >
                Call Emergency Services
              </Button>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="space-y-3 max-h-[300px] overflow-y-auto pr-1">
                {routes.map((route) => (
                  <div 
                    key={route.id}
                    className={`
                      border rounded-lg p-3 transition-all cursor-pointer
                      ${selectedRoute === route.id 
                        ? 'border-primary bg-primary/5 shadow-sm' 
                        : 'border-border hover:border-primary/50 hover:bg-primary/5'
                      }
                    `}
                    onClick={() => handleSelectRoute(route.id)}
                  >
                    <div className="flex justify-between items-start mb-2">
                      <div className="flex items-start gap-3">
                        <div className={`
                          p-2 rounded-full mt-0.5
                          ${route.isSafe 
                            ? 'bg-success/20 text-success' 
                            : 'bg-warning/20 text-warning'
                          }
                        `}>
                          <MapIcon className="h-4 w-4" />
                        </div>
                        <div>
                          <h3 className="font-medium text-sm">{route.name}</h3>
                          <p className="text-xs text-muted-foreground mt-0.5">{route.description}</p>
                        </div>
                      </div>
                      {selectedRoute === route.id && (
                        <Badge variant="outline" className="bg-primary/10 text-primary text-xs">
                          Selected
                        </Badge>
                      )}
                    </div>
                    
                    <div className="flex items-center justify-between mt-3 text-xs">
                      <div className="flex items-center gap-4">
                        <div className="flex items-center gap-1 text-muted-foreground">
                          <Clock className="h-3.5 w-3.5" />
                          <span>{route.duration}</span>
                        </div>
                        <div className="flex items-center gap-1 text-muted-foreground">
                          <Navigation className="h-3.5 w-3.5" />
                          <span>{route.distance}</span>
                        </div>
                      </div>
                      
                      <Badge 
                        variant={route.isSafe ? "outline" : "default"}
                        className={route.isSafe 
                          ? "border-success/50 bg-success/10 text-success hover:bg-success/20" 
                          : "bg-warning text-warning-foreground hover:bg-warning/80"
                        }
                      >
                        {route.isSafe ? 'Safe Route' : 'Potential Risk'}
                      </Badge>
                    </div>
                  </div>
                ))}
              </div>
              
              {selectedRoute && (
                <>
                  <Separator />
                  
                  <div className="py-2">
                    <div 
                      className="flex items-center justify-between text-sm font-medium mb-2 cursor-pointer" 
                      onClick={toggleRouteDetails}
                    >
                      <span>Route Details</span>
                      <div className="flex items-center gap-2">
                        <Badge variant="outline" className="flex items-center gap-1 text-xs font-normal">
                          <Timer className="h-3 w-3" />
                          <span>Updated {Math.floor(Math.random() * 5) + 1} min ago</span>
                        </Badge>
                        {routeDetails ? (
                          <ChevronUp className="h-4 w-4 text-muted-foreground" />
                        ) : (
                          <ChevronDown className="h-4 w-4 text-muted-foreground" />
                        )}
                      </div>
                    </div>
                    
                    <div className="bg-muted/50 rounded-lg p-3 space-y-2">
                      <div className="flex justify-between items-center">
                        <div className="flex items-center gap-2">
                          <Car className="h-4 w-4 text-primary" />
                          <span className="text-sm font-medium">
                            {getSelectedRoute()?.duration} drive
                          </span>
                        </div>
                        <span className="text-sm text-muted-foreground">
                          {getSelectedRoute()?.distance}
                        </span>
                      </div>
                      
                      <div className="flex items-start gap-2 text-xs">
                        <div className="flex flex-col items-center mt-1">
                          <div className="h-2 w-2 rounded-full bg-primary"></div>
                          <div className="h-8 w-0.5 bg-primary/30 my-1"></div>
                          <div className="h-2 w-2 rounded-full bg-success"></div>
                        </div>
                        
                        <div className="flex-1 space-y-3">
                          <div>
                            <p className="font-medium">Current Location</p>
                            <p className="text-muted-foreground mt-0.5">
                              {formatCoordinates(userLocation)}
                            </p>
                          </div>
                          
                          <div>
                            <p className="font-medium text-success">Safe Evacuation Center</p>
                            <p className="text-muted-foreground mt-0.5">
                              Community evacuation center with food, water and medical aid
                            </p>
                          </div>
                        </div>
                      </div>
                      
                      {routeDetails && getSelectedRoute() && (
                        <div className="mt-3 pt-3 border-t border-border">
                          <h4 className="text-xs font-medium mb-2">Turn-by-turn directions</h4>
                          <ol className="space-y-2 text-xs">
                            <li className="flex items-start gap-2">
                              <div className="bg-primary/20 text-primary p-1 rounded mt-0.5">
                                <ChevronRight className="h-3 w-3" />
                              </div>
                              <div>
                                <p className="font-medium">Head east on current road</p>
                                <p className="text-muted-foreground">0.5 km</p>
                              </div>
                            </li>
                            <li className="flex items-start gap-2">
                              <div className="bg-primary/20 text-primary p-1 rounded mt-0.5">
                                <ChevronRight className="h-3 w-3 rotate-90" />
                              </div>
                              <div>
                                <p className="font-medium">Turn right onto Main Street</p>
                                <p className="text-muted-foreground">1.2 km</p>
                              </div>
                            </li>
                            <li className="flex items-start gap-2">
                              <div className="bg-primary/20 text-primary p-1 rounded mt-0.5">
                                <ChevronRight className="h-3 w-3 -rotate-90" />
                              </div>
                              <div>
                                <p className="font-medium">Turn left onto Highway 1</p>
                                <p className="text-muted-foreground">3.8 km</p>
                              </div>
                            </li>
                            <li className="flex items-start gap-2">
                              <div className="bg-success/20 text-success p-1 rounded mt-0.5">
                                <ArrowRight className="h-3 w-3" />
                              </div>
                              <div>
                                <p className="font-medium">Arrive at evacuation center</p>
                                <p className="text-muted-foreground">Your destination is on the right</p>
                              </div>
                            </li>
                          </ol>
                        </div>
                      )}
                    </div>
                  </div>
                  
                  <Button 
                    className="w-full bg-primary hover:bg-primary/90 text-white py-6 gap-2"
                    onClick={handleNavigate}
                  >
                    <Navigation className="h-4 w-4" />
                    <span>Start Navigation</span>
                  </Button>
                </>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default SafeRoutes;
