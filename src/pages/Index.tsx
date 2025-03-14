
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Layout from '@/components/Layout';
import MapView from '@/components/MapView';
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Navigation, AlertTriangle } from "lucide-react";
import SafeRoutes from '@/components/SafeRoutes';
import EmergencyPanel from '@/components/EmergencyPanel';

const Index = () => {
  const [showSafeRoutes, setShowSafeRoutes] = useState(false);
  const [showEmergency, setShowEmergency] = useState(false);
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

  return (
    <Layout>
      <MapView initialUserLocation={userLocation} username={username} />
      
      {/* Quick access testing buttons - only for proof of concept */}
      <div className="fixed bottom-4 right-4 z-10 flex flex-col gap-2">
        <Button 
          variant="outline" 
          className="bg-white/80 backdrop-blur-sm hover:bg-white gap-2"
          onClick={() => setShowSafeRoutes(true)}
        >
          <Navigation className="h-4 w-4" />
          <span>Test Safe Routes</span>
        </Button>
        
        <Button 
          variant="outline" 
          className="bg-white/80 backdrop-blur-sm hover:bg-white gap-2 border-danger text-danger hover:text-danger"
          onClick={() => setShowEmergency(true)}
        >
          <AlertTriangle className="h-4 w-4" />
          <span>Test Emergency</span>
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
    </Layout>
  );
};

export default Index;
