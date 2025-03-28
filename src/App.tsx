
import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { useEffect, useState } from "react";
import Index from "./pages/Index";
import NotFound from "./pages/NotFound";
import StartPage from "./pages/StartPage";
import NavigationPage from "./pages/NavigationPage";
import { mapboxService } from './utils/mapboxService';

// Add custom colors to CSS variables
import "./styles.css";

const queryClient = new QueryClient();

const App = () => {
  const [isUserConfigured, setIsUserConfigured] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  
  useEffect(() => {
    // Check if user has already configured their username and location
    const username = localStorage.getItem('blazeways_username');
    const location = localStorage.getItem('blazeways_location');
    const mapboxToken = localStorage.getItem('mapbox_token');
    
    if (mapboxToken) {
      mapboxService.setToken(mapboxToken);
    }
    
    console.log("Checking configuration:", { 
      username: !!username, 
      location: !!location, 
      mapboxToken: !!mapboxToken 
    });
    
    setIsUserConfigured(!!(username && location && mapboxToken));
    setIsLoading(false);
  }, []);

  // While checking configuration, show nothing
  if (isLoading) {
    return null;
  }

  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <Toaster />
        <Sonner position="top-right" closeButton theme="light" richColors />
        <BrowserRouter>
          <Routes>
            <Route path="/" element={isUserConfigured ? <Index /> : <Navigate to="/start" />} />
            <Route path="/start" element={<StartPage />} />
            <Route path="/navigation" element={<NavigationPage />} />
            {/* ADD ALL CUSTOM ROUTES ABOVE THE CATCH-ALL "*" ROUTE */}
            <Route path="*" element={<NotFound />} />
          </Routes>
        </BrowserRouter>
      </TooltipProvider>
    </QueryClientProvider>
  );
};

export default App;
