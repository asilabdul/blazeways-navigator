
import { useState, useEffect, useRef } from 'react';
import { 
  Layers, Compass, AlertTriangle, 
  Navigation, LocateFixed, Flame, Shield 
} from 'lucide-react';
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { toast } from "sonner";
import 'mapbox-gl/dist/mapbox-gl.css';

import { mapboxService, type Coordinates } from '@/utils/mapboxService';
import { fireDataService, type FireData } from '@/utils/fireDataService';
import EmergencyPanel from './EmergencyPanel';
import SafeRoutes from './SafeRoutes';
import MapboxTokenInput from './MapboxTokenInput';

const timeframeOptions = [
  { value: 'current', label: 'Current' },
  { value: '3h', label: '3 Hours' },
  { value: '6h', label: '6 Hours' },
  { value: '12h', label: '12 Hours' },
  { value: '24h', label: '24 Hours' },
];

const MapView = () => {
  const mapRef = useRef<HTMLDivElement>(null);
  const [mapLoaded, setMapLoaded] = useState(false);
  const [userLocation, setUserLocation] = useState<Coordinates | null>(null);
  const [selectedTimeframe, setSelectedTimeframe] = useState('current');
  const [activeFires, setActiveFires] = useState<FireData[]>([]);
  const [isEmergencyMode, setIsEmergencyMode] = useState(false);
  const [showSafeRoutes, setShowSafeRoutes] = useState(false);
  const [hasMapboxToken, setHasMapboxToken] = useState(!!mapboxService.getToken());
  
  // Mock initial coordinates for demo
  const defaultLocation: Coordinates = {
    lat: 34.052235,
    lng: -118.243683
  };

  // Initialize map when component mounts or token changes
  useEffect(() => {
    if (mapRef.current && hasMapboxToken) {
      initializeMap();
      loadFireData();
    }
    
    // Get user location
    navigator.geolocation.getCurrentPosition(
      (position) => {
        const userCoords = {
          lat: position.coords.latitude,
          lng: position.coords.longitude
        };
        setUserLocation(userCoords);
        toast.success('Location detected');
      },
      (error) => {
        console.error('Error getting user location:', error);
        toast.error('Could not detect your location');
        setUserLocation(defaultLocation);
      }
    );

    // Cleanup
    return () => {
      mapboxService.cleanup();
    };
  }, [hasMapboxToken]);

  useEffect(() => {
    // Update fire visualizations when timeframe changes
    if (mapLoaded && activeFires.length > 0) {
      updateFireVisualizations();
    }
  }, [selectedTimeframe, mapLoaded, activeFires]);

  const initializeMap = async () => {
    try {
      if (mapRef.current) {
        const success = await mapboxService.initializeMap(mapRef.current);
        
        if (success) {
          setMapLoaded(true);
          toast.success('Map loaded successfully');
          
          // Add user marker
          if (userLocation) {
            mapboxService.addMarker({
              id: 'user-location',
              type: 'user',
              coordinates: userLocation,
              popup: {
                title: 'Your Location',
                content: 'You are here'
              }
            });
          } else {
            mapboxService.addMarker({
              id: 'default-location',
              type: 'user',
              coordinates: defaultLocation,
              popup: {
                title: 'Your Location',
                content: 'Default location (Los Angeles)'
              }
            });
          }
        } else {
          toast.error('Failed to load map. Please check your token.');
        }
      }
    } catch (error) {
      console.error('Error initializing map:', error);
      toast.error('Failed to load map');
    }
  };

  const loadFireData = async () => {
    try {
      const fires = await fireDataService.getAllActiveFires();
      setActiveFires(fires);
      console.log('Loaded fire data:', fires);
      
      updateFireVisualizations();
      
      // Add evacuation centers as shelter markers
      const shelters = [
        { id: 'shelter-1', name: 'Community Evacuation Center', coordinates: { lat: 34.07, lng: -118.15 } },
        { id: 'shelter-2', name: 'High School Shelter', coordinates: { lat: 34.10, lng: -118.12 } },
        { id: 'shelter-3', name: 'Red Cross Relief Center', coordinates: { lat: 34.02, lng: -118.20 } }
      ];
      
      shelters.forEach(shelter => {
        mapboxService.addMarker({
          id: shelter.id,
          type: 'shelter',
          coordinates: shelter.coordinates,
          popup: {
            title: shelter.name,
            content: 'Emergency shelter with food, water and medical supplies'
          }
        });
      });
      
      // Check if user is in a fire zone
      if (userLocation) {
        const inDanger = fireDataService.isLocationInFireZone(userLocation);
        if (inDanger) {
          toast.error('You are in an active fire zone!', {
            duration: 10000,
            action: {
              label: 'Evacuation Help',
              onClick: () => setIsEmergencyMode(true),
            },
          });
        }
      }
    } catch (error) {
      console.error('Error loading fire data:', error);
      toast.error('Failed to load fire information');
    }
  };

  const updateFireVisualizations = () => {
    // Clear existing fire visualizations
    activeFires.forEach((fire, index) => {
      mapboxService.removeLayer(`fire-zone-${fire.id}`);
      mapboxService.removeLayer(`fire-spread-${fire.id}`);
      mapboxService.removeLayer(`fire-affected-${fire.id}`);
    });
    
    // Add fire markers and visualizations with updated timeframe predictions
    activeFires.forEach((fire, index) => {
      // Add a marker for the fire
      mapboxService.addMarker({
        id: `fire-${index}`,
        type: 'fire',
        coordinates: fire.coordinates,
        popup: {
          title: `${fire.name} (${fire.severity})`,
          content: `Size: ${fire.size}km² | Status: ${fire.status} | Spreading at ${fire.spreadRate}m/hr`
        }
      });
      
      // Get predicted spread based on timeframe
      const prediction = fireDataService.getPredictedSpread(fire.id, selectedTimeframe);
      
      // Add fire core zone (already burning)
      mapboxService.addFireZone({
        id: `fire-zone-${fire.id}`,
        coordinates: fire.coordinates,
        radiusInMeters: fire.size * 250, // Convert to approx radius in meters
        color: 'rgba(255, 25, 25, 0.8)',
        borderColor: 'rgba(255, 25, 25, 1)',
        borderWidth: 2
      });
      
      // Add fire spread zone (where fire is actively spreading)
      mapboxService.addFireZone({
        id: `fire-spread-${fire.id}`,
        coordinates: fire.coordinates,
        radiusInMeters: prediction.spreadRadius,
        color: 'rgba(255, 125, 25, 0.5)',
        borderColor: 'rgba(255, 125, 25, 0.8)',
        borderWidth: 1
      });
      
      // Add affected zone (smoke, heat, potential danger)
      mapboxService.addFireZone({
        id: `fire-affected-${fire.id}`,
        coordinates: fire.coordinates,
        radiusInMeters: prediction.affectedRadius,
        color: 'rgba(255, 200, 25, 0.3)',
        borderColor: 'rgba(255, 200, 25, 0.5)',
        borderWidth: 1
      });
    });
  };

  const handleTimeframeChange = (value: string) => {
    setSelectedTimeframe(value);
    toast.info(`Showing fire prediction for ${value === 'current' ? 'current status' : value}`);
  };

  const handleLocateMe = () => {
    if (userLocation) {
      mapboxService.setCenter(userLocation);
      mapboxService.setZoom(14);
      toast.info('Centering map on your location');
    }
  };

  const handleEmergencyRequest = () => {
    setIsEmergencyMode(true);
    toast.warning('Emergency mode activated', {
      description: 'Please fill out the form to request evacuation assistance.'
    });
  };

  const handleViewSafeRoutes = () => {
    setShowSafeRoutes(true);
    toast.info('Showing evacuation routes');
  };

  const handleTokenSet = () => {
    setHasMapboxToken(true);
  };

  return (
    <div className="relative w-full h-[calc(100vh-4rem)] bg-muted/30">
      {/* MapBox Token Input */}
      {!hasMapboxToken && <MapboxTokenInput onTokenSet={handleTokenSet} />}
      
      {/* Map Container */}
      <div 
        ref={mapRef} 
        className="absolute inset-0 bg-gradient-to-br from-gray-100 to-blue-50 dark:from-gray-900 dark:to-blue-950 overflow-hidden"
      >
        {/* Fallback UI if map not loaded */}
        {!mapLoaded && hasMapboxToken && (
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <div className="animate-spin h-12 w-12 border-4 border-primary border-t-transparent rounded-full mb-4"></div>
            <p className="text-lg font-medium">Loading map...</p>
          </div>
        )}
      </div>
      
      {/* Map Controls */}
      {mapLoaded && (
        <div className="absolute top-4 right-4 flex flex-col gap-2">
          <Button 
            variant="outline" 
            size="icon" 
            className="map-controls hover-lift bg-white/80 backdrop-blur-sm hover:bg-white"
            onClick={handleLocateMe}
          >
            <LocateFixed className="h-5 w-5" />
            <span className="sr-only">Locate Me</span>
          </Button>
          
          <Button 
            variant="outline" 
            size="icon" 
            className="map-controls hover-lift bg-white/80 backdrop-blur-sm hover:bg-white"
          >
            <Layers className="h-5 w-5" />
            <span className="sr-only">Layers</span>
          </Button>
          
          <Button 
            variant="outline" 
            size="icon" 
            className="map-controls hover-lift bg-white/80 backdrop-blur-sm hover:bg-white"
          >
            <Compass className="h-5 w-5" />
            <span className="sr-only">Compass</span>
          </Button>
        </div>
      )}
      
      {/* Time Prediction Slider */}
      <div className="absolute bottom-32 left-1/2 transform -translate-x-1/2 glass-panel py-3 px-4 w-11/12 max-w-md bg-white/80 backdrop-blur-md rounded-lg shadow-lg">
        <div className="mb-2 flex justify-between items-center">
          <h3 className="text-sm font-medium">Fire Spread Prediction</h3>
          <span className="text-xs bg-primary/10 text-primary px-2 py-0.5 rounded-full">
            {selectedTimeframe === 'current' ? 'Current' : selectedTimeframe}
          </span>
        </div>
        <Tabs 
          value={selectedTimeframe} 
          onValueChange={handleTimeframeChange}
          className="w-full"
        >
          <TabsList className="grid grid-cols-5 h-9">
            {timeframeOptions.map(option => (
              <TabsTrigger 
                key={option.value} 
                value={option.value}
                className="text-xs h-7"
              >
                {option.label}
              </TabsTrigger>
            ))}
          </TabsList>
        </Tabs>
      </div>
      
      {/* Emergency Actions */}
      <div className="absolute bottom-12 left-1/2 transform -translate-x-1/2 flex gap-3 w-11/12 max-w-md">
        <Button 
          className="flex-1 bg-fire hover:bg-fire-dark text-white gap-2 hover-lift"
          onClick={handleEmergencyRequest}
        >
          <AlertTriangle className="h-4 w-4" />
          <span>Request Evacuation</span>
        </Button>
        
        <Button 
          variant="outline" 
          className="flex-1 border-safe text-safe hover:text-safe-foreground hover:bg-safe gap-2 hover-lift bg-white/80 backdrop-blur-sm"
          onClick={handleViewSafeRoutes}
        >
          <Navigation className="h-4 w-4" />
          <span>Safe Routes</span>
        </Button>
      </div>
      
      {/* Emergency Request Panel */}
      {isEmergencyMode && (
        <EmergencyPanel 
          userLocation={userLocation || defaultLocation}
          onClose={() => setIsEmergencyMode(false)}
        />
      )}
      
      {/* Safe Routes Panel */}
      {showSafeRoutes && (
        <SafeRoutes
          userLocation={userLocation || defaultLocation}
          onClose={() => setShowSafeRoutes(false)}
        />
      )}
      
      {/* Fire Legend */}
      {mapLoaded && (
        <div className="absolute top-4 left-4 bg-white/80 backdrop-blur-sm p-3 rounded-lg shadow-md">
          <h3 className="text-sm font-medium mb-2 flex items-center gap-1">
            <Flame className="h-4 w-4 text-red-500" />
            <span>Fire Legend</span>
          </h3>
          <div className="space-y-2 text-xs">
            <div className="flex items-center gap-2">
              <div className="w-4 h-4 rounded-full bg-red-600"></div>
              <span>Active Fire</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-4 h-4 rounded-full bg-orange-500"></div>
              <span>Spreading Area</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-4 h-4 rounded-full bg-yellow-400/70"></div>
              <span>Affected Zone</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-4 h-4 rounded-full bg-green-500"></div>
              <span>Evacuation Centers</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default MapView;
