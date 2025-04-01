
import { Button } from "@/components/ui/button";
import { ArrowLeft } from 'lucide-react';

type NavigationHeaderProps = {
  routeName: string | null;
  onExitNav: () => void;
};

export const NavigationHeader = ({ routeName, onExitNav }: NavigationHeaderProps) => {
  return (
    <div className="absolute top-0 left-0 right-0 bg-background/80 backdrop-blur-sm p-4 z-10">
      <div className="flex items-center justify-between">
        <Button 
          variant="ghost" 
          size="icon"
          onClick={onExitNav}
          className="h-9 w-9 rounded-full bg-background/90"
        >
          <ArrowLeft className="h-5 w-5" />
          <span className="sr-only">Exit Navigation</span>
        </Button>
        
        <div className="text-center">
          <h1 className="font-semibold text-lg">Active Navigation</h1>
          <p className="text-xs text-muted-foreground">{routeName}</p>
        </div>
        
        <div className="h-9 w-9" /> {/* Empty div for balance */}
      </div>
    </div>
  );
};
