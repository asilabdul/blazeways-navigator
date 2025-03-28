
import { useState, useEffect, useRef } from 'react';
import { 
  Layers, AlertTriangle, 
  Navigation, LocateFixed, Flame, MapPin, Hospital,
  Sun, CloudSun, Cloud, CloudRain, ChevronDown
} from 'lucide-react';
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { toast } from "sonner";
import 'mapbox-gl/dist/mapbox-gl.css';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuTrigger,
  DropdownMenuItem
} from "@/components/ui/dropdown-menu";

import { mapboxService, type Coordinates, type MapMarker, type POI } from '@/utils/mapboxService';
import { fireDataService, type FireData } from '@/utils/fireDataService';
import EmergencyPanel from './EmergencyPanel';
import SafeRoutes from './SafeRoutes';
import MapboxTokenInput from './MapboxTokenInput';
import WeatherInfo, { generateMockWeather, type WeatherData } from './WeatherInfo';

const timeframeOptions = [
  { value: 'current', label: 'Current' },
  { value: '3h', label: '3 Hours' },
  { value: '6h', label: '6 Hours' },
  { value: '12h', label: '12 Hours' },
  { value: '24h', label: '24 Hours' },
];

interface MapViewProps {
  initialUserLocation?: Coordinates;
  username?: string;
}

const MapView = ({ initialUserLocation, username = 'User' }: MapViewProps) => {
  const mapRef = useRef<HTMLDivElement>(null);
  const [mapLoaded, setMapLoaded] = useState(false);
  const [userLocation, setUserLocation] = useState<Coordinates | null>(null);
  const [selectedTimeframe, setSelectedTimeframe] = useState('current');
  const [activeFires, setActiveFires] = useState<FireData[]>([]);
  const [isEmergencyMode, setIsEmergencyMode] = useState(false);
  const [showSafeRoutes, setShowSafeRoutes] = useState(false);
  const [hasMapboxToken, setHasMapboxToken] = useState(!!mapboxService.getToken());
  const [shelters, setShelters] = useState<MapMarker[]>([]);
  const [hospitals, setHospitals] = useState<MapMarker[]>([]);
  const [medicalPOIs, setMedicalPOIs] = useState<POI[]>([]);
  const [safeZones, setSafeZones] = useState<MapMarker[]>([]);
  const [isLoadingPOIs, setIsLoadingPOIs] = useState(false);
  const [currentWeather, setCurrentWeather] = useState<WeatherData | null>(null);
  const [hoveredLocationName, setHoveredLocationName] = useState<string>('');
  const [showWeatherTooltip, setShowWeatherTooltip] = useState(false);
  const [hoverCoordinates, setHoverCoordinates] = useState<Coordinates | null>(null);
  const [isLegendVisible, setIsLegendVisible] = useState(false);
  const [isLegendHovered, setIsLegendHovered] = useState(false);
  const legendRef = useRef<HTMLDivElement>(null);
  
  const defaultLocation: Coordinates = {
    lat: 34.052235,
    lng: -118.243683
  };

  useEffect(() => {
    if (initialUserLocation) {
      setUserLocation(initialUserLocation);
    }
  }, [initialUserLocation]);

  useEffect(() => {
    if (mapRef.current && hasMapboxToken && userLocation) {
      initializeMap();
    }
    
    if (!userLocation) {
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
          setUserLocation(initialUserLocation || defaultLocation);
        }
      );
    }

    return () => {
      mapboxService.cleanup();
    };
  }, [hasMapboxToken, userLocation, initialUserLocation]);

  useEffect(() => {
    if (mapLoaded && userLocation) {
      loadFireData();
      fetchMedicalLocations();
      generateShelters();
      
      const initialWeather = generateMockWeather(userLocation.lat, userLocation.lng);
      setCurrentWeather(initialWeather);
      
      const map = mapboxService.getMap();
      if (map) {
        map.on('mousemove', handleMapMouseMove);
      }
    }
    
    return () => {
      const map = mapboxService.getMap();
      if (map) {
        map.off('mousemove', handleMapMouseMove);
      }
    };
  }, [mapLoaded, userLocation]);

  useEffect(() => {
    if (mapLoaded && activeFires.length > 0) {
      updateFireVisualizations();
    }
  }, [selectedTimeframe, mapLoaded, activeFires]);

  const initializeMap = async () => {
    try {
      if (mapRef.current && userLocation) {
        const success = await mapboxService.initializeMap(mapRef.current, {
          center: [userLocation.lng, userLocation.lat],
          zoom: 11,
          attributionControl: false
        });
        
        if (success) {
          setMapLoaded(true);
          toast.success('Map loaded successfully');
          
          mapboxService.addMarker({
            id: 'user-location',
            type: 'user',
            coordinates: userLocation,
            size: 36, // Slightly larger for user location
            popup: {
              title: `${username}'s Location`,
              content: 'You are here'
            }
          });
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
      if (!userLocation) return;
      
      const generatedFires = generateRandomFires(userLocation);
      setActiveFires(generatedFires);
      console.log('Generated fire data:', generatedFires);
      
      updateFireVisualizations();
      
      const inDanger = isLocationNearFires(userLocation, generatedFires);
      if (inDanger) {
        toast.error('You are near an active fire zone!', {
          duration: 10000,
          action: {
            label: 'Evacuation Help',
            onClick: () => setIsEmergencyMode(true),
          },
        });
      }
    } catch (error) {
      console.error('Error loading fire data:', error);
      toast.error('Failed to load fire information');
    }
  };

  const fetchMedicalLocations = async () => {
    if (!userLocation) return;
    
    try {
      setIsLoadingPOIs(true);
      console.log('Fetching medical locations near:', userLocation);
      
      const mockHospitals = generateMockHospitals(userLocation, 5);
      const hospitalMarkers: MapMarker[] = mockHospitals.map(hospital => ({
        id: hospital.id,
        type: 'hospital',
        coordinates: hospital.coordinates,
        color: '#0074d9',
        size: 32, // Appropriate size for visibility
        popup: {
          title: hospital.name,
          content: `Distance: ${hospital.properties?.distanceKm.toFixed(1)}km`
        }
      }));
      
      setMedicalPOIs(mockHospitals);
      setHospitals(hospitalMarkers);
      
      const fetchedHospitals = await mapboxService.fetchPOIs('hospital', userLocation, 20);
      const fetchedClinics = await mapboxService.fetchPOIs('medical clinic', userLocation, 20);
      
      const allMedicalPOIs = [...fetchedHospitals, ...fetchedClinics];
      console.log('API returned medical POIs:', allMedicalPOIs.length);
      
      if (allMedicalPOIs.length > 0) {
        const uniquePOIs = allMedicalPOIs.filter((poi, index, self) => 
          index === self.findIndex(p => p.coordinates.lat === poi.coordinates.lat && 
                                     p.coordinates.lng === poi.coordinates.lng)
        );
        
        setMedicalPOIs(uniquePOIs);
        
        const realHospitalMarkers: MapMarker[] = uniquePOIs.map(poi => ({
          id: poi.id,
          type: 'hospital',
          coordinates: poi.coordinates,
          color: '#0074d9',
          size: 32, // Appropriate size for visibility
          popup: {
            title: poi.name,
            content: `${poi.properties?.fullName || ''}<br>Distance: ${poi.properties?.distanceKm.toFixed(1)}km`
          }
        }));
        
        setHospitals(realHospitalMarkers);
        
        mockHospitals.forEach(hospital => {
          mapboxService.removeMarker(hospital.id);
        });
        
        hospitalMarkers.length = 0;
      }
      
      const markersToShow = hospitalMarkers.length > 0 ? hospitalMarkers : mockHospitals.map(h => ({
        id: h.id,
        type: 'hospital' as const,
        coordinates: h.coordinates,
        color: '#0074d9',
        size: 32, // Appropriate size for visibility
        popup: {
          title: h.name,
          content: `Distance: ${h.properties?.distanceKm.toFixed(1)}km`
        }
      }));
      
      markersToShow.forEach(marker => {
        mapboxService.addMarker(marker);
      });
      
      console.log('Loaded medical facilities:', markersToShow.length);
      toast.success(`Found ${markersToShow.length} medical facilities nearby`);
    } catch (error) {
      console.error('Error fetching medical locations:', error);
      toast.error('Failed to load medical facilities');
    } finally {
      setIsLoadingPOIs(false);
    }
  };
  
  const generateMockHospitals = (location: Coordinates, count: number): POI[] => {
    const hospitals: POI[] = [];
    
    for (let i = 0; i < count; i++) {
      const distance = 1 + Math.random() * 7;
      const angle = Math.random() * Math.PI * 2;
      
      const latChange = (distance / 111) * Math.cos(angle);
      const lngChange = (distance / (111 * Math.cos(location.lat * Math.PI / 180))) * Math.sin(angle);
      
      const coordinates = {
        lat: location.lat + latChange,
        lng: location.lng + lngChange
      };
      
      const hospitalTypes = ['General Hospital', 'Medical Center', 'Community Hospital', 'Emergency Care', 'Regional Medical'];
      const hospitalNames = ['Mercy', 'Saint Mary', 'Central', 'Memorial', 'United', 'County', 'Regional', 'Community'];
      
      const name = `${hospitalNames[Math.floor(Math.random() * hospitalNames.length)]} ${hospitalTypes[Math.floor(Math.random() * hospitalTypes.length)]}`;
      
      hospitals.push({
        id: `mock-hospital-${i}`,
        name: name,
        coordinates: coordinates,
        category: 'hospital',
        properties: {
          distanceKm: distance,
          fullName: name,
          phone: `(555) ${100 + Math.floor(Math.random() * 900)}-${1000 + Math.floor(Math.random() * 9000)}`
        }
      });
    }
    
    return hospitals;
  };

  const generateRandomFires = (location: Coordinates): FireData[] => {
    const fires: FireData[] = [];
    const numFires = Math.floor(Math.random() * 3) + 2;
    
    for (let i = 0; i < numFires; i++) {
      const distanceKm = 5 + Math.random() * 15;
      const angle = Math.random() * Math.PI * 2;
      
      const latChange = (distanceKm / 111) * Math.cos(angle);
      const lngChange = (distanceKm / (111 * Math.cos(location.lat * Math.PI / 180))) * Math.sin(angle);
      
      const fireCoords = {
        lat: location.lat + latChange,
        lng: location.lng + lngChange
      };
      
      const fireSize = 3 + Math.random() * 20;
      const fireRadius = Math.sqrt(fireSize / Math.PI);
      const numPoints = 8;
      const area: {lat: number, lng: number}[] = [];
      
      for (let j = 0; j <= numPoints; j++) {
        const pointAngle = (j / numPoints) * Math.PI * 2;
        const ptLatChange = (fireRadius / 111) * Math.cos(pointAngle);
        const ptLngChange = (fireRadius / (111 * Math.cos(fireCoords.lat * Math.PI / 180))) * Math.sin(pointAngle);
        
        area.push({
          lat: fireCoords.lat + ptLatChange,
          lng: fireCoords.lng + ptLngChange
        });
      }
      
      const spreadDirection = Math.floor(Math.random() * 360);
      const spreadRate = 200 + Math.floor(Math.random() * 800);
      
      const severityOptions: FireData['severity'][] = ['low', 'medium', 'high', 'extreme'];
      const statusOptions: FireData['status'][] = ['active', 'contained', 'active'];
      
      fires.push({
        id: `fire-${i}`,
        name: getRandomFireName(),
        coordinates: fireCoords,
        severity: severityOptions[Math.floor(Math.random() * severityOptions.length)],
        size: fireSize,
        status: statusOptions[Math.floor(Math.random() * statusOptions.length)],
        area: area,
        spreadRadius: fireRadius * 1000,
        spreadDirection: spreadDirection,
        affectedRadius: fireRadius * 1500,
        spreadRate: spreadRate,
        updatedAt: new Date().toISOString()
      });
    }
    
    return fires;
  };

  const getRandomFireName = (): string => {
    const prefixes = ['Canyon', 'Mountain', 'Forest', 'Ridge', 'Valley', 'Hill', 'Meadow', 'Creek', 'Lake', 'River'];
    const suffixes = ['Fire', 'Blaze', 'Wildfire', 'Inferno', 'Burn', 'Flames'];
    
    const prefix = prefixes[Math.floor(Math.random() * prefixes.length)];
    const suffix = suffixes[Math.floor(Math.random() * suffixes.length)];
    
    return `${prefix} ${suffix}`;
  };

  const isLocationNearFires = (location: Coordinates, fires: FireData[]): boolean => {
    for (const fire of fires) {
      const distance = calculateDistance(location, fire.coordinates);
      if (distance < 8) {
        return true;
      }
    }
    return false;
  };

  const calculateDistance = (point1: Coordinates, point2: Coordinates): number => {
    const R = 6371;
    const dLat = (point2.lat - point1.lat) * Math.PI / 180;
    const dLon = (point2.lng - point1.lng) * Math.PI / 180;
    const a = 
      Math.sin(dLat/2) * Math.sin(dLat/2) +
      Math.cos(point1.lat * Math.PI / 180) * Math.cos(point2.lat * Math.PI / 180) * 
      Math.sin(dLon/2) * Math.sin(dLon/2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a)); 
    return R * c;
  };

  const generateShelters = () => {
    if (!userLocation) return;
    
    const newShelters: MapMarker[] = [];
    const newSafeZones: MapMarker[] = [];
    
    const numShelters = Math.floor(Math.random() * 3) + 3;
    for (let i = 0; i < numShelters; i++) {
      const distance = 2 + Math.random() * 6;
      const angle = Math.random() * Math.PI * 2;
      
      const latChange = (distance / 111) * Math.cos(angle);
      const lngChange = (distance / (111 * Math.cos(userLocation.lat * Math.PI / 180))) * Math.sin(angle);
      
      const shelterLocation = {
        lat: userLocation.lat + latChange,
        lng: userLocation.lng + lngChange
      };
      
      newShelters.push({
        id: `shelter-${i}`,
        type: 'shelter',
        coordinates: shelterLocation,
        size: 34, // Appropriate size for visibility
        popup: {
          title: getShelterName(),
          content: 'Emergency shelter with food, water, and medical supplies'
        }
      });
    }
    
    const numSafeZones = Math.floor(Math.random() * 3) + 4;
    for (let i = 0; i < numSafeZones; i++) {
      const distance = 1 + Math.random() * 5;
      const angle = Math.random() * Math.PI * 2;
      
      const latChange = (distance / 111) * Math.cos(angle);
      const lngChange = (distance / (111 * Math.cos(userLocation.lat * Math.PI / 180))) * Math.sin(angle);
      
      const safeZoneLocation = {
        lat: userLocation.lat + latChange,
        lng: userLocation.lng + lngChange
      };
      
      newSafeZones.push({
        id: `safezone-${i}`,
        type: 'custom',
        coordinates: safeZoneLocation,
        color: '#2ecc40',
        size: 30, // Appropriate size for visibility
        popup: {
          title: 'Safe Zone',
          content: 'Area designated as safe from fire spread'
        }
      });
    }
    
    setShelters(newShelters);
    setSafeZones(newSafeZones);
    
    [...newShelters, ...newSafeZones].forEach(marker => {
      mapboxService.addMarker(marker);
    });
  };

  const getShelterName = (): string => {
    const prefixes = ['Community', 'Red Cross', 'City', 'County', 'Emergency', 'Public'];
    const suffixes = ['Evacuation Center', 'Shelter', 'Relief Center', 'Safe Haven', 'Refuge'];
    
    const prefix = prefixes[Math.floor(Math.random() * prefixes.length)];
    const suffix = suffixes[Math.floor(Math.random() * suffixes.length)];
    
    return `${prefix} ${suffix}`;
  };

  const updateFireVisualizations = () => {
    activeFires.forEach((fire) => {
      mapboxService.removeLayer(`fire-zone-${fire.id}`);
      mapboxService.removeLayer(`fire-spread-${fire.id}`);
      mapboxService.removeLayer(`fire-affected-${fire.id}`);
    });
    
    activeFires.forEach((fire, index) => {
      if (fire.status === 'active') {
        mapboxService.addMarker({
          id: `fire-${index}`,
          type: 'fire',
          coordinates: fire.coordinates,
          size: 40, // Larger size for fire markers
          popup: {
            title: `${fire.name} (${fire.severity})`,
            content: `Size: ${fire.size.toFixed(1)}km² | Status: ${fire.status} | Spreading at ${fire.spreadRate}m/hr`
          }
        });
        
        let prediction;
        if (selectedTimeframe === 'current') {
          prediction = { spreadRadius: fire.spreadRadius, affectedRadius: fire.affectedRadius };
        } else {
          prediction = fireDataService.getPredictedSpread(fire.id, selectedTimeframe);
        }
        
        mapboxService.addFireZone({
          id: `fire-zone-${fire.id}`,
          coordinates: fire.coordinates,
          radiusInMeters: fire.spreadRadius,
          color: 'rgba(255, 25, 25, 0.8)',
          borderColor: 'rgba(255, 25, 25, 1)',
          borderWidth: 2
        });
        
        mapboxService.addFireZone({
          id: `fire-spread-${fire.id}`,
          coordinates: fire.coordinates,
          radiusInMeters: prediction.spreadRadius,
          color: 'rgba(255, 125, 25, 0.5)',
          borderColor: 'rgba(255, 125, 25, 0.8)',
          borderWidth: 1
        });
        
        mapboxService.addFireZone({
          id: `fire-affected-${fire.id}`,
          coordinates: fire.coordinates,
          radiusInMeters: prediction.affectedRadius,
          color: 'rgba(255, 200, 25, 0.3)',
          borderColor: 'rgba(255, 200, 25, 0.5)',
          borderWidth: 1
        });
      }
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

  const handleMapMouseMove = (e: mapboxgl.MapMouseEvent) => {
    if (!mapLoaded) return;
    
    const now = Date.now();
    if (now - (window as any).lastWeatherUpdate < 200) return;
    (window as any).lastWeatherUpdate = now;
    
    const coordinates = {
      lat: e.lngLat.lat,
      lng: e.lngLat.lng
    };
    
    setHoverCoordinates(coordinates);
    
    const distance = calculateDistance(userLocation!, coordinates);
    const bearing = calculateBearing(userLocation!, coordinates);
    const cardinalDirection = getCardinalDirection(bearing);
    
    if (distance < 1) {
      setHoveredLocationName('Current Area');
    } else {
      setHoveredLocationName(`${distance.toFixed(1)}km ${cardinalDirection}`);
    }
    
    const weather = generateMockWeather(coordinates.lat, coordinates.lng);
    setCurrentWeather(weather);
    setShowWeatherTooltip(true);
  };

  const calculateBearing = (point1: Coordinates, point2: Coordinates): number => {
    const startLat = point1.lat * Math.PI / 180;
    const startLng = point1.lng * Math.PI / 180;
    const destLat = point2.lat * Math.PI / 180;
    const destLng = point2.lng * Math.PI / 180;
    
    const y = Math.sin(destLng - startLng) * Math.cos(destLat);
    const x = Math.cos(startLat) * Math.sin(destLat) -
              Math.sin(startLat) * Math.cos(destLat) * Math.cos(destLng - startLng);
    let bearing = Math.atan2(y, x) * 180 / Math.PI;
    bearing = (bearing + 360) % 360;
    
    return bearing;
  };

  const getCardinalDirection = (bearing: number): string => {
    const directions = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW', 'N'];
    return directions[Math.round(bearing / 45)];
  };

  const toggleLegend = () => {
    setIsLegendVisible(!isLegendVisible);
  };

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (legendRef.current && !legendRef.current.contains(event.target as Node) && isLegendVisible) {
        setIsLegendVisible(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isLegendVisible]);

  return (
    <div className="relative w-full h-[calc(100vh-4rem)] bg-muted/30">
      {!hasMapboxToken && <MapboxTokenInput onTokenSet={handleTokenSet} />}
      
      <div 
        ref={mapRef} 
        className="absolute inset-0 bg-gradient-to-br from-gray-100 to-blue-50 dark:from-gray-900 dark:to-blue-950 overflow-hidden"
      >
        {!mapLoaded && hasMapboxToken && (
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <div className="animate-spin h-12 w-12 border-4 border-primary border-t-transparent rounded-full mb-4"></div>
            <p className="text-lg font-medium">Loading map...</p>
          </div>
        )}
      </div>
      
      {mapLoaded && showWeatherTooltip && currentWeather && hoverCoordinates && (
        <div className="absolute top-2 left-4 z-20">
          <div className="bg-white/80 backdrop-blur-sm p-2 rounded-lg shadow-lg text-xs">
            <div className="flex items-center gap-2">
              {currentWeather.condition === 'sunny' && <Sun className="h-3 w-3 text-amber-500" />}
              {currentWeather.condition === 'partly-cloudy' && <CloudSun className="h-3 w-3 text-blue-400" />}
              {currentWeather.condition === 'cloudy' && <Cloud className="h-3 w-3 text-gray-400" />}
              {currentWeather.condition === 'rainy' && <CloudRain className="h-3 w-3 text-blue-500" />}
              <span className="font-medium">{hoveredLocationName}</span>
              <span>{currentWeather.temperature.toFixed(1)}°C</span>
            </div>
          </div>
        </div>
      )}
      
      {mapLoaded && (
        <div className="absolute top-20 right-4 flex flex-col gap-2 z-10">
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
            className={`map-controls hover-lift bg-white/80 backdrop-blur-sm hover:bg-white ${isLegendVisible ? 'bg-primary/10 text-primary' : ''}`}
            onClick={toggleLegend}
            onMouseEnter={() => setIsLegendHovered(true)}
            onMouseLeave={() => setIsLegendHovered(false)}
          >
            <Flame className="h-5 w-5" />
            <span className="sr-only">Map Legend</span>
          </Button>
        </div>
      )}
      
      <div className="absolute bottom-6 left-1/2 transform -translate-x-1/2 flex flex-col gap-3 w-11/12 max-w-md">
        <div className="flex justify-center mb-1">
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button 
                variant="outline" 
                className="bg-white/90 backdrop-blur-sm hover:bg-white flex items-center gap-2"
              >
                <Flame className="h-4 w-4 text-fire" />
                <span>Fire Prediction: {selectedTimeframe === 'current' ? 'Current' : selectedTimeframe}</span>
                <ChevronDown className="h-4 w-4 ml-2" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="center" className="w-48">
              {timeframeOptions.map(option => (
                <DropdownMenuItem
                  key={option.value}
                  className={`cursor-pointer ${selectedTimeframe === option.value ? 'bg-primary/10 font-medium' : ''}`}
                  onClick={() => handleTimeframeChange(option.value)}
                >
                  {option.label}
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
        
        <div className="flex gap-3">
          <Button 
            className="flex-1 bg-fire hover:bg-fire-dark text-white gap-2 hover-lift"
            onClick={() => setIsEmergencyMode(true)}
          >
            <AlertTriangle className="h-4 w-4" />
            <span>Request Evacuation</span>
          </Button>
          
          <Button 
            variant="outline" 
            className="flex-1 border-safe text-safe hover:text-safe-foreground hover:bg-safe gap-2 hover-lift bg-white/80 backdrop-blur-sm"
            onClick={() => setShowSafeRoutes(true)}
          >
            <Navigation className="h-4 w-4" />
            <span>Safe Routes</span>
          </Button>
        </div>
      </div>
      
      {isEmergencyMode && userLocation && (
        <EmergencyPanel 
          userLocation={userLocation}
          onClose={() => setIsEmergencyMode(false)}
        />
      )}
      
      {showSafeRoutes && userLocation && (
        <SafeRoutes
          userLocation={userLocation}
          onClose={() => setShowSafeRoutes(false)}
        />
      )}
      
      {mapLoaded && (isLegendVisible || isLegendHovered) && (
        <div 
          ref={legendRef}
          className="absolute top-20 left-4 bg-white/80 backdrop-blur-sm p-3 rounded-lg shadow-md z-10 transition-opacity duration-200"
          onMouseEnter={() => setIsLegendHovered(true)}
          onMouseLeave={() => setIsLegendHovered(false)}
        >
          <h3 className="text-sm font-medium mb-2 flex items-center gap-1">
            <Flame className="h-4 w-4 text-red-500" />
            <span>Map Legend</span>
          </h3>
          <div className="space-y-2 text-xs">
            <div className="flex items-center gap-2">
              <div className="w-4 h-4 flex items-center justify-center">
                <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="#ff4136" stroke="white" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M12 2c.46 0 .9.18 1.24.5 3.2 2.83 5.76 7.92 5.76 11.5 0 4.42-3.58 8-8 8s-8-3.58-8-8c0-3.58 2.56-8.67 5.76-11.5A1.74 1.74 0 0 1 12 2Z"/>
                </svg>
              </div>
              <span>Active Fire</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-4 h-4 flex items-center justify-center">
                <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="#2ecc40" stroke="white" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M21 12V7H5v14h11c0-3.28 2-6 5-6Z"/>
                </svg>
              </div>
              <span>Safe Zone</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-4 h-4 flex items-center justify-center">
                <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="#0074d9" stroke="white" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M8 9h8m-4-4v8m-6 3h12a2 2 0 0 0 2-2V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v10a2 2 0 0 0 2 2z"/>
                </svg>
              </div>
              <span>Hospital</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-4 h-4 flex items-center justify-center">
                <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="#f39c12" stroke="white" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M12 2 2 7l10 5 10-5-10-5Z M2 17l10 5 10-5M2 12l10 5 10-5"/>
                </svg>
              </div>
              <span>Shelter</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-4 h-4 flex items-center justify-center">
                <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="#3498db" stroke="white" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="12" cy="12" r="10"/>
                  <circle cx="12" cy="12" r="4"/>
                </svg>
              </div>
              <span>Your Location</span>
            </div>
            <div className="pt-1 mt-1 border-t border-gray-200">
              <div className="flex items-center gap-2">
                <div className="w-4 h-4 bg-red-600/80 rounded-sm"></div>
                <span>Current Fire Area</span>
              </div>
              <div className="flex items-center gap-2 mt-1">
                <div className="w-4 h-4 bg-orange-400/50 rounded-sm"></div>
                <span>Predicted Spread</span>
              </div>
              <div className="flex items-center gap-2 mt-1">
                <div className="w-4 h-4 bg-amber-300/30 rounded-sm"></div>
                <span>Affected Area</span>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default MapView;
