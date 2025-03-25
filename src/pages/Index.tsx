
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Layout from '@/components/Layout';
import MapView from '@/components/MapView';
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Navigation, AlertTriangle, MessageCircle, MapPin } from "lucide-react";
import SafeRoutes from '@/components/SafeRoutes';
import EmergencyPanel from '@/components/EmergencyPanel';
import ChatPanel from '@/components/ChatPanel';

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
  
  useEffect(() => {
    // Get user data from localStorage
    const storedUsername = localStorage.getItem('blazeways_username');
    const storedLocation = localStorage.getItem('blazeways_location');
    
    // If user data is not set, redirect to start page
    if (!storedUsername || !storedLocation) {
      navigate('/start');
      return;
    }
    
    setUsername(storedUsername);
    
    try {
      const parsedLocation = JSON.parse(storedLocation);
      setUserLocation(parsedLocation);
      console.log("Using saved location:", parsedLocation);
    } catch (error) {
      console.error('Error parsing saved location:', error);
      // Try to get current location as fallback
      getCurrentLocation();
    }
    
    // Display a welcome toast with basic info when the app first loads
    toast.info(
      `Welcome, ${storedUsername}`,
      {
        description: "Stay safe with real-time wildfire tracking and evacuation routes",
        duration: 5000,
      }
    );
  }, [navigate]);

  // Get current location as a fallback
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
          
          // Save to localStorage for future use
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
      
      {/* Quick access buttons */}
      <div className="fixed bottom-4 right-4 z-20 flex flex-col gap-2">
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
