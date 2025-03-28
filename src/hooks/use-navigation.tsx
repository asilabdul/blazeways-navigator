
import { create } from 'zustand';
import { type Coordinates, type Route } from '@/utils/mapService';

export type NavigationStep = {
  instruction: string;
  distance: string;
  duration: string;
  maneuver?: {
    type?: string;
    instruction?: string;
  };
};

type NavigationState = {
  isActive: boolean;
  activeRouteId: string | null;
  routeName: string | null;
  routeDescription: string | null;
  destination: Coordinates | null;
  currentLocation: Coordinates | null;
  totalDistance: string | null;
  totalDuration: string | null;
  nextTurn: NavigationStep | null;
  remainingSteps: NavigationStep[];
  routeCoordinates: Coordinates[];
  
  // Actions
  startNavigation: (params: {
    routeId: string;
    routeName: string;
    routeDescription: string;
    destination: Coordinates;
    currentLocation: Coordinates;
    totalDistance: string;
    totalDuration: string;
    steps: NavigationStep[];
    routeCoordinates: Coordinates[];
  }) => void;
  updateLocation: (location: Coordinates) => void;
  updateNextStep: (stepIndex: number) => void;
  endNavigation: () => void;
};

export const useNavigation = create<NavigationState>((set, get) => ({
  isActive: false,
  activeRouteId: null,
  routeName: null,
  routeDescription: null,
  destination: null,
  currentLocation: null,
  totalDistance: null,
  totalDuration: null,
  nextTurn: null,
  remainingSteps: [],
  routeCoordinates: [],
  
  startNavigation: (params) => {
    const { 
      routeId, routeName, routeDescription, destination, currentLocation,
      totalDistance, totalDuration, steps, routeCoordinates
    } = params;
    
    set({
      isActive: true,
      activeRouteId: routeId,
      routeName,
      routeDescription,
      destination,
      currentLocation,
      totalDistance,
      totalDuration,
      nextTurn: steps.length > 0 ? steps[0] : null,
      remainingSteps: steps.slice(1),
      routeCoordinates
    });
  },
  
  updateLocation: (location) => {
    set({ currentLocation: location });
  },
  
  updateNextStep: (stepIndex) => {
    const { remainingSteps } = get();
    if (remainingSteps.length > 0) {
      set({
        nextTurn: remainingSteps[0],
        remainingSteps: remainingSteps.slice(1)
      });
    } else {
      set({ nextTurn: null });
    }
  },
  
  endNavigation: () => {
    set({
      isActive: false,
      activeRouteId: null,
      routeName: null,
      routeDescription: null,
      destination: null,
      currentLocation: null,
      totalDistance: null,
      totalDuration: null,
      nextTurn: null,
      remainingSteps: [],
      routeCoordinates: []
    });
  }
}));
