
import { useState, useEffect } from 'react';
import { Flame, AlertOctagon, MapPin, Menu, X } from 'lucide-react';
import { Button } from "@/components/ui/button";
import { toast } from "sonner";

const Header = () => {
  const [isScrolled, setIsScrolled] = useState(false);
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  
  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 10);
    };
    
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const toggleMenu = () => setIsMenuOpen(!isMenuOpen);
  
  const handleShare = () => {
    if (navigator.share) {
      navigator.share({
        title: 'BlazeWays - Wildfire Safety',
        text: 'Check out BlazeWays for real-time wildfire information and evacuation routes.',
        url: window.location.href,
      })
      .then(() => toast.success('Shared successfully'))
      .catch((error) => console.log('Error sharing', error));
    } else {
      // Fallback for browsers that don't support the Web Share API
      navigator.clipboard.writeText(window.location.href)
        .then(() => toast.success('Link copied to clipboard'))
        .catch(() => toast.error('Failed to copy link'));
    }
  };

  return (
    <header 
      className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 ${
        isScrolled 
          ? 'bg-white/90 dark:bg-gray-900/90 backdrop-blur-md shadow-md py-2' 
          : 'bg-transparent py-3'
      }`}
    >
      <div className="container max-w-7xl mx-auto px-4 flex items-center justify-between">
        <div className="flex items-center gap-2 -mt-1">
          <Flame className="w-8 h-8 text-fire animate-pulse-opacity" />
          <div className="flex flex-col">
            <h1 className="text-xl font-semibold tracking-tight">
              <span className="text-fire">Blaze</span>
              <span className="text-primary">Ways</span>
            </h1>
            <p className="text-xs text-muted-foreground hidden sm:block">Wildfire Safety & Evacuation</p>
          </div>
        </div>
        
        {/* Desktop Navigation */}
        <nav className="hidden md:flex items-center gap-6">
          <a 
            href="#map" 
            className="flex items-center gap-1.5 text-sm font-medium hover:text-primary transition-colors"
          >
            <MapPin className="w-4 h-4" />
            <span>Live Map</span>
          </a>
          <a 
            href="#alerts" 
            className="flex items-center gap-1.5 text-sm font-medium hover:text-primary transition-colors"
          >
            <AlertOctagon className="w-4 h-4" />
            <span>Alerts</span>
          </a>
          <Button 
            variant="default" 
            className="bg-fire hover:bg-fire-dark text-white transition-all duration-300"
          >
            Emergency Evacuation
          </Button>
        </nav>
        
        {/* Mobile Menu Button */}
        <Button
          variant="ghost"
          size="icon"
          className="md:hidden"
          onClick={toggleMenu}
          aria-label="Toggle Menu"
        >
          {isMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </Button>
        
        {/* Mobile Menu */}
        <div 
          className={`fixed inset-0 bg-background/95 backdrop-blur-md z-50 flex flex-col items-center justify-center space-y-8 ${
            isMenuOpen ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
          } transition-all duration-300 md:hidden`}
        >
          <Button
            variant="ghost"
            size="icon"
            className="absolute top-4 right-4"
            onClick={toggleMenu}
            aria-label="Close Menu"
          >
            <X className="w-5 h-5" />
          </Button>
          
          <div className="flex items-center gap-2 mb-8">
            <Flame className="w-10 h-10 text-fire" />
            <div>
              <h1 className="text-2xl font-bold tracking-tight">
                <span className="text-fire">Blaze</span>
                <span className="text-primary">Ways</span>
              </h1>
              <p className="text-sm text-muted-foreground">Wildfire Safety & Evacuation</p>
            </div>
          </div>
          
          <nav className="flex flex-col items-center gap-6 text-lg">
            <a 
              href="#map" 
              className="flex items-center gap-2 font-medium hover:text-primary transition-colors"
              onClick={toggleMenu}
            >
              <MapPin className="w-5 h-5" />
              <span>Live Map</span>
            </a>
            <a 
              href="#alerts" 
              className="flex items-center gap-2 font-medium hover:text-primary transition-colors"
              onClick={toggleMenu}
            >
              <AlertOctagon className="w-5 h-5" />
              <span>Alerts</span>
            </a>
            <Button 
              variant="default" 
              size="lg"
              className="mt-4 bg-fire hover:bg-fire-dark text-white transition-all duration-300 w-64"
              onClick={toggleMenu}
            >
              Emergency Evacuation
            </Button>
          </nav>
        </div>
      </div>
    </header>
  );
};

export default Header;
