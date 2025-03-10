
import { useState, useEffect, useRef } from 'react';
import { 
  MapPin, Layers, Compass, AlertTriangle, 
  Navigation, Home, LocateFixed, Flame, Shield 
} from 'lucide-react';
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Slider } from "@/components/ui/slider";
import { Card, CardContent } from "@/components/ui/card";
import { toast } from "sonner";

import { mapService, type Coordinates } from '@/utils/mapService';
import { fireDataService, type FireData } from '@/utils/fireDataService';
import EmergencyPanel from './EmergencyPanel';
import SafeRoutes from './SafeRoutes';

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
  
  // Mock initial coordinates for demo
  const defaultLocation: Coordinates = {
    lat: 34.052235,
    lng: -118.243683
  };

  useEffect(() => {
    // Initialize map
    if (mapRef.current) {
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
  }, []);

  const initializeMap = async () => {
    try {
      // In a real implementation, we would include the Google Maps library and API key
      // For now, we'll simulate the map initialization
      if (mapRef.current) {
        // Mock map initialization
        const success = await mapService.initializeMap(mapRef.current);
        if (success) {
          setMapLoaded(true);
          toast.success('Map loaded successfully');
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

  const handleTimeframeChange = (value: string) => {
    setSelectedTimeframe(value);
    toast.info(`Showing fire prediction for ${value === 'current' ? 'current status' : value}`);
  };

  const handleLocateMe = () => {
    // In a real app, this would center the map on the user's location
    toast.info('Centering map on your location');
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

  return (
    <div className="relative w-full h-[calc(100vh-4rem)] bg-muted/30">
      {/* Map Container */}
      <div 
        ref={mapRef} 
        className="absolute inset-0 bg-gradient-to-br from-gray-100 to-blue-50 dark:from-gray-900 dark:to-blue-950 overflow-hidden"
      >
        {/* Mock map display since we can't actually load Google Maps */}
        <div className="absolute inset-0 opacity-30 bg-[url('data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNjAiIGhlaWdodD0iNjAiIHZpZXdCb3g9IjAgMCA2MCA2MCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48ZyBmaWxsPSJub25lIiBmaWxsLXJ1bGU9ImV2ZW5vZGQiPjxwYXRoIGQ9Ik0zNiAxOGMwLTkuOTQtOC4wNi0xOC0xOC0xOFYwYzkuOTQgMCAxOCA4LjA2IDE4IDE4aDYuMDNjLS4wMy05LjkzLTguMDktMTgtMTgtMThWMGM5LjkxIDAgMTggOC4wOSAxOCAxOCIgZmlsbD0iIzQ0NCIvPjwvZz48L3N2Zz4=')]"></div>
        
        {/* Mock fire areas */}
        <div className="absolute top-1/3 left-1/4 w-64 h-40 fire-area rounded-full transform -translate-x-1/2 -translate-y-1/2 animate-pulse-opacity">
          <div className="absolute inset-0 flex items-center justify-center">
            <Flame className="w-8 h-8 text-fire" />
          </div>
        </div>
        
        <div className="absolute top-2/3 right-1/3 w-48 h-36 fire-area rounded-full transform -translate-x-1/2 -translate-y-1/2 animate-pulse-opacity" style={{ animationDelay: '0.5s' }}>
          <div className="absolute inset-0 flex items-center justify-center">
            <Flame className="w-6 h-6 text-fire" />
          </div>
        </div>
        
        {/* Mock evacuation centers */}
        <div className="absolute top-1/4 right-1/4 safe-area w-16 h-16 rounded-full flex items-center justify-center">
          <Shield className="w-8 h-8 text-safe" />
        </div>
        
        <div className="absolute bottom-1/4 left-1/3 safe-area w-16 h-16 rounded-full flex items-center justify-center">
          <Shield className="w-8 h-8 text-safe" />
        </div>
        
        {/* Mock user location */}
        <div className="absolute top-1/2 left-1/2 w-8 h-8 bg-primary rounded-full border-4 border-white shadow-lg transform -translate-x-1/2 -translate-y-1/2 z-10 pulse-animation">
          <span className="sr-only">Your location</span>
        </div>
      </div>
      
      {/* Map Controls */}
      <div className="absolute top-4 right-4 flex flex-col gap-2">
        <Button 
          variant="outline" 
          size="icon" 
          className="map-controls hover-lift"
          onClick={handleLocateMe}
        >
          <LocateFixed className="h-5 w-5" />
          <span className="sr-only">Locate Me</span>
        </Button>
        
        <Button variant="outline" size="icon" className="map-controls hover-lift">
          <Layers className="h-5 w-5" />
          <span className="sr-only">Layers</span>
        </Button>
        
        <Button variant="outline" size="icon" className="map-controls hover-lift">
          <Compass className="h-5 w-5" />
          <span className="sr-only">Compass</span>
        </Button>
      </div>
      
      {/* Time Prediction Slider */}
      <div className="absolute bottom-32 left-1/2 transform -translate-x-1/2 glass-panel py-3 px-4 w-11/12 max-w-md">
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
          className="flex-1 border-safe text-safe hover:text-safe-foreground hover:bg-safe gap-2 hover-lift"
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
    </div>
  );
};

export default MapView;
