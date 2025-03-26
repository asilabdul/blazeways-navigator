
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Layout from '@/components/Layout';
import MapView from '@/components/MapView';
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Navigation, AlertTriangle, MessageCircle, MapPin, Menu } from "lucide-react";
import SafeRoutes from '@/components/SafeRoutes';
import EmergencyPanel from '@/components/EmergencyPanel';
import ChatPanel from '@/components/ChatPanel';
import { mapboxService } from '@/utils/mapboxService';
import { 
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger 
} from "@/components/ui/dropdown-menu";
import { useIsMobile } from '@/hooks/use-mobile';

const Index = () => {
  const [showSafeRoutes, setShowSafeRoutes] = useState(false);
  const [showEmergency, setShowEmergency] = useState(false);
  const [showChat, setShowChat] = useState(false);
  const [userLocation, setUserLocation] = useState({
    lat: 34.052235,
    lng: -118.243683
  });
  const [username, setUsername] = useState<string>('User');
  const navigate = useNavigate();
  const isMobile = useIsMobile();
  
  useEffect(() => {
    const storedUsername = localStorage.getItem('blazeways_username');
    const storedLocation = localStorage.getItem('blazeways_location');
    const mapboxToken = localStorage.getItem('mapbox_token');
    
    if (!storedUsername || !storedLocation || !mapboxToken) {
      console.log('Missing required user data, redirecting to start page');
      navigate('/start');
      return;
    }
    
    if (mapboxToken) {
      mapboxService.setToken(mapboxToken);
    }
    
    setUsername(storedUsername);
    
    try {
      const parsedLocation = JSON.parse(storedLocation);
      setUserLocation(parsedLocation);
      console.log("Using saved location:", parsedLocation);
    } catch (error) {
      console.error('Error parsing saved location:', error);
      getCurrentLocation();
    }
    
    toast.info(
      `Welcome, ${storedUsername}`,
      {
        description: "Stay safe with real-time wildfire tracking and evacuation routes",
        duration: 5000,
      }
    );
  }, [navigate]);

  const getCurrentLocation = () => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          const currentLocation = {
            lat: position.coords.latitude,
            lng: position.coords.longitude
          };
          setUserLocation(currentLocation);
          console.log("Using current location:", currentLocation);
          
          localStorage.setItem('blazeways_location', JSON.stringify(currentLocation));
        },
        (error) => {
          console.error("Error getting current location:", error);
          toast.error("Could not access your location");
        }
      );
    }
  };

  const handleTestSafeRoutes = () => {
    setShowSafeRoutes(true);
    toast.info('Testing safe evacuation routes', {
      description: 'Select a route and tap "Start Navigation" to begin test navigation',
      duration: 5000,
    });
  };

  const handleTestEmergency = () => {
    setShowEmergency(true);
    toast.warning('Testing emergency assistance', {
      description: 'Complete the emergency form to test evacuation assistance',
      duration: 5000,
    });
  };

  const handleChangeLocation = () => {
    navigate('/start');
  };

  return (
    <Layout>
      <MapView initialUserLocation={userLocation} username={username} />
      
      {isMobile ? (
        <div className="fixed bottom-2 right-4 z-20">
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button 
                variant="secondary" 
                size="icon" 
                className="h-12 w-12 rounded-full shadow-lg bg-white/80 backdrop-blur-sm hover:bg-white"
              >
                <Menu className="h-5 w-5" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-56">
              <DropdownMenuItem onClick={handleChangeLocation} className="cursor-pointer">
                <MapPin className="mr-2 h-4 w-4" />
                <span>Change Location</span>
              </DropdownMenuItem>
              <DropdownMenuItem onClick={handleTestSafeRoutes} className="cursor-pointer">
                <Navigation className="mr-2 h-4 w-4" />
                <span>Test Safe Routes</span>
              </DropdownMenuItem>
              <DropdownMenuItem onClick={handleTestEmergency} className="cursor-pointer text-danger">
                <AlertTriangle className="mr-2 h-4 w-4" />
                <span>Test Emergency</span>
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => setShowChat(true)} className="cursor-pointer text-primary">
                <MessageCircle className="mr-2 h-4 w-4" />
                <span>Open Chat</span>
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      ) : (
        <div className="fixed bottom-2 right-4 z-20 flex flex-col gap-2">
          <Button 
            variant="outline" 
            className="bg-white/80 backdrop-blur-sm hover:bg-white gap-2"
            onClick={handleChangeLocation}
          >
            <MapPin className="h-4 w-4" />
            <span>Change Location</span>
          </Button>
          
          <Button 
            variant="outline" 
            className="bg-white/80 backdrop-blur-sm hover:bg-white gap-2"
            onClick={handleTestSafeRoutes}
          >
            <Navigation className="h-4 w-4" />
            <span>Test Safe Routes</span>
          </Button>
          
          <Button 
            variant="outline" 
            className="bg-white/80 backdrop-blur-sm hover:bg-white gap-2 border-danger text-danger hover:text-danger"
            onClick={handleTestEmergency}
          >
            <AlertTriangle className="h-4 w-4" />
            <span>Test Emergency</span>
          </Button>
          
          <Button 
            variant="outline" 
            className="bg-white/80 backdrop-blur-sm hover:bg-white gap-2 border-primary text-primary hover:text-primary"
            onClick={() => setShowChat(true)}
          >
            <MessageCircle className="h-4 w-4" />
            <span>Open Chat</span>
          </Button>
        </div>
      )}
      
      {showSafeRoutes && (
        <SafeRoutes
          userLocation={userLocation}
          onClose={() => setShowSafeRoutes(false)}
        />
      )}
      
      {showEmergency && (
        <EmergencyPanel
          userLocation={userLocation}
          onClose={() => setShowEmergency(false)}
        />
      )}
      
      <ChatPanel
        open={showChat}
        onClose={() => setShowChat(false)}
        username={username}
        userLocation={userLocation}
      />
    </Layout>
  );
};

export default Index;
