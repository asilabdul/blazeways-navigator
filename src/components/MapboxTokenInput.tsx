
import { useState, useEffect } from 'react';
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { mapboxService } from '@/utils/mapboxService';
import { Info, Lock } from 'lucide-react';

const MapboxTokenInput = ({ onTokenSet }: { onTokenSet: () => void }) => {
  const [token, setToken] = useState('');
  const [isEditing, setIsEditing] = useState(false);
  
  useEffect(() => {
    // Check if token is already stored
    const savedToken = mapboxService.getToken();
    if (savedToken) {
      setToken(savedToken);
    } else {
      setIsEditing(true);
    }
  }, []);

  const handleSetToken = () => {
    if (!token.trim()) {
      toast.error('Please enter a valid MapBox token');
      return;
    }
    
    mapboxService.setToken(token);
    toast.success('MapBox token saved');
    setIsEditing(false);
    onTokenSet();
  };

  if (!isEditing && token) {
    return (
      <div className="fixed top-4 left-4 z-10 flex gap-2 items-center bg-white/80 backdrop-blur-md p-2 rounded-lg shadow-sm border border-border animate-fade-in">
        <div className="flex items-center text-xs text-green-600 gap-1">
          <Lock className="h-3 w-3" />
          <span>MapBox Connected</span>
        </div>
        <Button 
          variant="ghost" 
          size="sm" 
          className="h-6 text-xs"
          onClick={() => setIsEditing(true)}
        >
          Change
        </Button>
      </div>
    );
  }

  return (
    <div className="fixed top-4 left-1/2 transform -translate-x-1/2 z-30 w-11/12 max-w-md p-4 bg-white dark:bg-gray-900 rounded-lg shadow-lg border border-border animate-fade-in">
      <div className="flex items-start gap-3 mb-3">
        <Info className="h-5 w-5 text-blue-500 flex-shrink-0 mt-0.5" />
        <div className="text-sm">
          <p className="font-medium mb-1">MapBox Token Required</p>
          <p className="text-muted-foreground">
            Please enter your MapBox public token to enable the interactive map.
            You can get one for free at <a href="https://mapbox.com/" target="_blank" rel="noopener noreferrer" className="text-blue-500 hover:underline">mapbox.com</a>
          </p>
        </div>
      </div>
      
      <div className="flex gap-2">
        <Input
          type="password"
          value={token}
          onChange={(e) => setToken(e.target.value)}
          placeholder="Enter your MapBox public token"
          className="flex-1"
        />
        <Button onClick={handleSetToken}>
          Set Token
        </Button>
      </div>
    </div>
  );
};

export default MapboxTokenInput;
