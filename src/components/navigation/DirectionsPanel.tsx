
import { useState } from 'react';
import { formatDistanceToNow } from 'date-fns';
import { useNavigation, NavigationStep } from '@/hooks/use-navigation';
import { Separator } from "@/components/ui/separator";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import {
  Navigation, Clock, ChevronRight, ChevronDown, 
  CornerDownLeft, CornerUpRight, MapPin, AlertTriangle,
  Compass, ArrowUpRight
} from 'lucide-react';

export const DirectionsPanel = () => {
  const navigation = useNavigation();
  const [showDirections, setShowDirections] = useState(false);
  const [arrivalTime, setArrivalTime] = useState<Date | null>(() => {
    if (navigation.totalDuration) {
      const durationMatch = navigation.totalDuration.match(/(\d+)/);
      if (durationMatch) {
        const minutes = parseInt(durationMatch[1], 10);
        const arrival = new Date();
        arrival.setMinutes(arrival.getMinutes() + minutes);
        return arrival;
      }
    }
    return null;
  });
  
  const getManeuverIcon = (type?: string) => {
    switch (type) {
      case 'turn':
        return <CornerDownLeft className="h-6 w-6" />;
      case 'continue':
        return <ChevronRight className="h-6 w-6" />;
      case 'arrive':
        return <MapPin className="h-6 w-6" />;
      case 'depart':
        return <ArrowUpRight className="h-6 w-6" />;
      default:
        return <ChevronRight className="h-6 w-6" />;
    }
  };

  return (
    <div className="bg-card shadow-lg border-t border-border">
      {/* Next Turn Instructions */}
      <div className="p-4">
        <div className="flex items-center justify-between mb-2">
          <div className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
            <Clock className="h-3.5 w-3.5" />
            {arrivalTime ? (
              <span>Arrival in {formatDistanceToNow(arrivalTime)}</span>
            ) : (
              <span>{navigation.totalDuration} remaining</span>
            )}
          </div>
          
          <div className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
            <Navigation className="h-3.5 w-3.5" />
            <span>{navigation.totalDistance}</span>
          </div>
        </div>
        
        <div className="bg-muted rounded-lg p-4">
          <div className="flex items-start gap-3">
            <div className="bg-primary/20 text-primary p-2 rounded-full mt-1">
              {navigation.nextTurn?.maneuver ? (
                getManeuverIcon(navigation.nextTurn.maneuver.type)
              ) : (
                <Compass className="h-6 w-6" />
              )}
            </div>
            
            <div className="flex-1">
              <h2 className="font-semibold text-lg">
                {navigation.nextTurn?.maneuver?.instruction || 'Follow the route'}
              </h2>
              
              <div className="flex items-center gap-3 mt-1.5">
                {navigation.nextTurn?.distance && (
                  <div className="flex items-center gap-1 text-muted-foreground text-sm">
                    <Navigation className="h-4 w-4" />
                    <span>{navigation.nextTurn.distance}</span>
                  </div>
                )}
                
                {navigation.nextTurn?.duration && (
                  <div className="flex items-center gap-1 text-muted-foreground text-sm">
                    <Clock className="h-4 w-4" />
                    <span>{navigation.nextTurn.duration}</span>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
      
      <Separator />
      
      {/* Upcoming Instructions (collapsed by default) */}
      <div className="px-4 py-2">
        <button 
          className="w-full flex items-center justify-between text-sm font-medium"
          onClick={() => setShowDirections(!showDirections)}
        >
          <span>All Directions</span>
          {showDirections ? (
            <ChevronDown className="h-4 w-4 text-muted-foreground" />
          ) : (
            <ChevronRight className="h-4 w-4 text-muted-foreground" />
          )}
        </button>
        
        {showDirections && (
          <div className="mt-2 space-y-3 max-h-48 overflow-y-auto pb-2">
            {[...(navigation.nextTurn ? [navigation.nextTurn] : []), ...navigation.remainingSteps].map((step, index) => (
              <div key={index} className="flex items-start gap-2 py-1">
                <div className={`
                  p-1.5 rounded-full mt-0.5
                  ${index === 0 ? 'bg-primary/20 text-primary' : 'bg-muted text-muted-foreground'}
                `}>
                  {getManeuverIcon(step.maneuver?.type)}
                </div>
                <div>
                  <p className={`font-medium text-sm ${index === 0 ? 'text-primary' : ''}`}>
                    {step.maneuver?.instruction || 'Continue on the route'}
                  </p>
                  <div className="flex items-center gap-2 mt-0.5 text-xs text-muted-foreground">
                    {step.distance && (
                      <span className="flex items-center gap-0.5">
                        <Navigation className="h-3 w-3" />
                        {step.distance}
                      </span>
                    )}
                  </div>
                </div>
              </div>
            ))}
            
            <div className="flex items-start gap-2 py-1">
              <div className="bg-success/20 text-success p-1.5 rounded-full mt-0.5">
                <MapPin className="h-4 w-4" />
              </div>
              <div>
                <p className="font-medium text-sm text-success">
                  Arrive at destination
                </p>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Safe evacuation center
                </p>
              </div>
            </div>
          </div>
        )}
      </div>
      
      {/* Emergency Button */}
      <div className="p-4 border-t border-border mt-1">
        <Button 
          variant="outline"
          className="w-full py-6 border-danger text-danger hover:text-danger gap-2"
          onClick={() => {
            toast.warning('Emergency services contacted', {
              description: 'Help is on the way. Stay on this line.',
              duration: 5000,
            });
          }}
        >
          <AlertTriangle className="h-4 w-4" />
          <span>Emergency Assistance</span>
        </Button>
      </div>
    </div>
  );
};
