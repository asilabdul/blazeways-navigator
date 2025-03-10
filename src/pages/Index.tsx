
import { useEffect, useState } from 'react';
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
  
  useEffect(() => {
    // Display a welcome toast with basic info when the app first loads
    toast.info(
      "Welcome to BlazeWays",
      {
        description: "Stay safe with real-time wildfire tracking and evacuation routes",
        duration: 5000,
      }
    );
    
    // Try to get the user's actual location
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setUserLocation({
          lat: position.coords.latitude,
          lng: position.coords.longitude
        });
        console.log("Got user location:", position.coords.latitude, position.coords.longitude);
      },
      (error) => {
        console.error('Error getting location:', error);
        toast.error('Could not access your location. Using default location.');
      }
    );
  }, []);

  return (
    <Layout>
      <MapView />
      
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
