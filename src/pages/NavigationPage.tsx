
import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useNavigation } from '@/hooks/use-navigation';
import { toast } from "sonner";
import { NavigationMap, DirectionsPanel, NavigationHeader } from '@/components/navigation';

const NavigationPage = () => {
  const navigate = useNavigate();
  const navigation = useNavigation();
  
  // If navigation is not active, redirect to home page
  useEffect(() => {
    if (!navigation.isActive) {
      navigate('/');
    }
  }, [navigation.isActive, navigate]);

  const handleExitNavigation = () => {
    if (confirm('Are you sure you want to exit navigation?')) {
      navigation.endNavigation();
      navigate('/');
      toast.info('Navigation ended');
    }
  };
  
  if (!navigation.isActive || !navigation.currentLocation) {
    return null;
  }
  
  return (
    <div className="flex flex-col h-screen bg-background">
      {/* Map Container */}
      <div className="flex-1 relative">
        <NavigationMap onExitNav={handleExitNavigation} />
        <NavigationHeader 
          routeName={navigation.routeName} 
          onExitNav={handleExitNavigation} 
        />
      </div>
      
      {/* Navigation Instructions Panel */}
      <DirectionsPanel />
    </div>
  );
};

export default NavigationPage;
