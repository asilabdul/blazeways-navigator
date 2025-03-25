
import { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import mapboxgl from 'mapbox-gl';
import 'mapbox-gl/dist/mapbox-gl.css';

import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { MapPin, User, ArrowRight, Search, Locate } from 'lucide-react';
import { mapboxService, type Coordinates } from '@/utils/mapboxService';
import MapboxTokenInput from '@/components/MapboxTokenInput';

const StartPage = () => {
  const [username, setUsername] = useState('');
  const [selectedLocation, setSelectedLocation] = useState<Coordinates | null>(null);
  const [isMapLoaded, setIsMapLoaded] = useState(false);
  const [hasMapboxToken, setHasMapboxToken] = useState(!!mapboxService.getToken());
  const [searchQuery, setSearchQuery] = useState('');
  const [isSearching, setIsSearching] = useState(false);
  
  const mapRef = useRef<HTMLDivElement>(null);
  const navigate = useNavigate();
  
  // Default to Los Angeles if location not provided
  const defaultLocation: Coordinates = {
    lat: 34.052235,
    lng: -118.243683
  };
  
  useEffect(() => {
    if (mapRef.current && mapboxService.getToken()) {
      initializeMap();
    }
    
    // Check for saved location first
    const savedLocation = localStorage.getItem('blazeways_location');
    if (savedLocation) {
      try {
        const parsedLocation = JSON.parse(savedLocation);
        setSelectedLocation(parsedLocation);
        
        if (isMapLoaded) {
          mapboxService.setCenter(parsedLocation);
          updateLocationMarker(parsedLocation);
        }
      } catch (error) {
        console.error('Error parsing saved location:', error);
      }
    }
    
    // Check for saved username
    const savedUsername = localStorage.getItem('blazeways_username');
    if (savedUsername) {
      setUsername(savedUsername);
    }
    
    return () => {
      mapboxService.cleanup();
    };
  }, [isMapLoaded, hasMapboxToken]);
  
  const initializeMap = async () => {
    try {
      if (!mapRef.current) return;
      
      const success = await mapboxService.initializeMap(mapRef.current);
      
      if (success) {
        setIsMapLoaded(true);
        
        // Add click handler to set location
        mapboxService.getMap()?.on('click', (e) => {
          const coords = {
            lat: e.lngLat.lat,
            lng: e.lngLat.lng
          };
          setSelectedLocation(coords);
          updateLocationMarker(coords);
        });
        
        // If we already have a location, show it
        if (selectedLocation) {
          updateLocationMarker(selectedLocation);
        } else {
          // Set to default location if nothing is selected yet
          setSelectedLocation(defaultLocation);
          updateLocationMarker(defaultLocation);
        }
      } else {
        toast.error('Failed to load map. Please check your token.');
      }
    } catch (error) {
      console.error('Error initializing map:', error);
      toast.error('Failed to load map');
    }
  };
  
  const updateLocationMarker = (coords: Coordinates) => {
    mapboxService.addMarker({
      id: 'selected-location',
      type: 'user',
      coordinates: coords,
      popup: {
        title: 'Selected Location',
        content: 'You will be placed here'
      }
    });
  };
  
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!username.trim()) {
      toast.error('Please enter a username');
      return;
    }
    
    if (!selectedLocation) {
      toast.error('Please select a location');
      return;
    }
    
    if (!mapboxService.getToken()) {
      toast.error('Please set your Mapbox token first');
      return;
    }
    
    // Save user data to localStorage
    localStorage.setItem('blazeways_username', username);
    localStorage.setItem('blazeways_location', JSON.stringify(selectedLocation));
    localStorage.setItem('mapbox_token', mapboxService.getToken() || '');
    
    console.log('Saved configuration:', {
      username,
      location: selectedLocation,
      token: !!mapboxService.getToken()
    });
    
    toast.success('Welcome to BlazeWays, ' + username);
    
    // Navigate to main app
    navigate('/');
  };
  
  const handleTokenSet = () => {
    setHasMapboxToken(true);
    if (mapRef.current) {
      initializeMap();
    }
  };
  
  const handleDetectLocation = () => {
    navigator.geolocation.getCurrentPosition(
      (position) => {
        const userCoords = {
          lat: position.coords.latitude,
          lng: position.coords.longitude
        };
        setSelectedLocation(userCoords);
        
        if (isMapLoaded) {
          mapboxService.setCenter(userCoords);
          updateLocationMarker(userCoords);
        }
        
        toast.success('Location detected');
      },
      (error) => {
        console.error('Error getting user location:', error);
        toast.error('Could not detect your location, please select manually');
      }
    );
  };
  
  const handleSearchLocation = async () => {
    if (!searchQuery.trim()) {
      toast.error('Please enter a location to search');
      return;
    }
    
    setIsSearching(true);
    try {
      const token = mapboxService.getToken();
      if (!token) {
        toast.error('Mapbox token not found');
        return;
      }
      
      // Use the Mapbox Geocoding API to search for the location
      const response = await fetch(
        `https://api.mapbox.com/geocoding/v5/mapbox.places/${encodeURIComponent(searchQuery)}.json?access_token=${token}&limit=1`
      );
      
      if (!response.ok) {
        throw new Error('Location search failed');
      }
      
      const data = await response.json();
      
      if (data.features && data.features.length > 0) {
        const [lng, lat] = data.features[0].center;
        const coords = { lat, lng };
        
        setSelectedLocation(coords);
        
        if (isMapLoaded) {
          mapboxService.setCenter(coords);
          updateLocationMarker(coords);
        }
        
        toast.success(`Location found: ${data.features[0].place_name}`);
      } else {
        toast.error('No locations found. Try a different search term.');
      }
    } catch (error) {
      console.error('Location search error:', error);
      toast.error('Failed to search for location');
    } finally {
      setIsSearching(false);
    }
  };
  
  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-50 to-slate-100 dark:from-slate-950 dark:to-slate-900 flex flex-col">
      <header className="p-4 text-center">
        <h1 className="text-3xl font-bold text-fire">BlazeWays</h1>
        <p className="text-muted-foreground">Stay safe with real-time wildfire tracking and evacuation routes</p>
      </header>
      
      <main className="flex-1 container max-w-4xl mx-auto px-4 py-8 flex flex-col lg:flex-row gap-8">
        <div className="flex-1 order-2 lg:order-1">
          <div ref={mapRef} className="w-full h-96 lg:h-full rounded-xl shadow-lg overflow-hidden bg-slate-200 dark:bg-slate-800">
            {!hasMapboxToken ? (
              <div className="h-full flex items-center justify-center p-6 text-center">
                <MapboxTokenInput onTokenSet={handleTokenSet} />
              </div>
            ) : !isMapLoaded ? (
              <div className="h-full flex items-center justify-center">
                <div className="animate-spin h-12 w-12 border-4 border-primary border-t-transparent rounded-full"></div>
              </div>
            ) : null}
          </div>
        </div>
        
        <div className="flex-1 order-1 lg:order-2">
          <div className="bg-white dark:bg-slate-800 p-6 rounded-xl shadow-lg">
            <h2 className="text-2xl font-semibold mb-6 flex items-center gap-2">
              <User className="h-5 w-5 text-primary" />
              <span>Getting Started</span>
            </h2>
            
            <form onSubmit={handleSubmit} className="space-y-6">
              <div className="space-y-2">
                <Label htmlFor="username">Your Name</Label>
                <Input
                  id="username"
                  placeholder="Enter your name"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  required
                />
              </div>
              
              <div className="space-y-4">
                <Label>Your Location</Label>
                
                {/* Location search */}
                <div className="flex gap-2">
                  <Input
                    placeholder="Search for a location"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="flex-1"
                  />
                  <Button 
                    type="button" 
                    onClick={handleSearchLocation}
                    variant="outline"
                    disabled={isSearching || !searchQuery.trim()}
                  >
                    {isSearching ? (
                      <div className="animate-spin h-4 w-4 border-2 border-current border-t-transparent rounded-full" />
                    ) : (
                      <Search className="h-4 w-4" />
                    )}
                  </Button>
                </div>
                
                {/* Use current location button */}
                <Button
                  type="button"
                  variant="outline"
                  className="w-full gap-2"
                  onClick={handleDetectLocation}
                >
                  <Locate className="h-4 w-4" />
                  <span>Use My Current Location</span>
                </Button>
                
                <div className="text-xs text-muted-foreground text-center">
                  You can also click anywhere on the map to set your location
                </div>
                
                <div className="p-4 border border-input rounded-md bg-muted/20">
                  {selectedLocation ? (
                    <div>
                      <div className="flex justify-between items-center mb-2">
                        <span className="text-sm font-medium">Selected Location</span>
                        <span className="text-xs bg-primary/10 text-primary px-2 py-1 rounded-full">
                          Set
                        </span>
                      </div>
                      <p className="text-sm text-muted-foreground mb-1">
                        Latitude: {selectedLocation.lat.toFixed(6)}
                      </p>
                      <p className="text-sm text-muted-foreground">
                        Longitude: {selectedLocation.lng.toFixed(6)}
                      </p>
                    </div>
                  ) : (
                    <div className="text-center py-4">
                      <MapPin className="h-8 w-8 mx-auto mb-2 text-muted-foreground" />
                      <p className="text-muted-foreground">No location selected yet</p>
                    </div>
                  )}
                </div>
              </div>
              
              <Button 
                type="submit" 
                className="w-full gap-2"
                disabled={!hasMapboxToken || !selectedLocation || !username.trim()}
              >
                <span>Continue to App</span>
                <ArrowRight className="h-4 w-4" />
              </Button>
            </form>
          </div>
        </div>
      </main>
    </div>
  );
};

export default StartPage;
