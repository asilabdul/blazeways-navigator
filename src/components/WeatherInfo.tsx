
import React from 'react';
import { Cloud, CloudRain, Sun, CloudSun, Thermometer, Wind } from 'lucide-react';
import { HoverCard, HoverCardContent, HoverCardTrigger } from "@/components/ui/hover-card";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";

export type WeatherData = {
  temperature: number;
  condition: 'sunny' | 'partly-cloudy' | 'cloudy' | 'rainy' | 'stormy';
  humidity: number;
  windSpeed: number;
  windDirection: string;
};

interface WeatherInfoProps {
  data: WeatherData;
  locationName?: string;
  className?: string;
  children?: React.ReactNode;
  displayMode?: 'tooltip' | 'hover-card';
}

export const generateMockWeather = (lat: number, lng: number): WeatherData => {
  // Use coordinates to create somewhat consistent mock weather
  const hash = Math.abs((lat * 10) + (lng * 5));
  
  // Set temperature range (20-40°C)
  const temperature = 20 + (hash % 20);
  
  // Weather condition options
  const conditions: WeatherData['condition'][] = ['sunny', 'partly-cloudy', 'cloudy', 'rainy', 'stormy'];
  const condition = conditions[hash % conditions.length];
  
  // Generate humidity (30-90%)
  const humidity = 30 + (hash % 60);
  
  // Wind speed (0-30 km/h)
  const windSpeed = (hash % 30);
  
  // Wind direction
  const directions = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
  const windDirection = directions[hash % directions.length];
  
  return {
    temperature,
    condition,
    humidity,
    windSpeed,
    windDirection
  };
};

const WeatherIcon = ({ condition }: { condition: WeatherData['condition'] }) => {
  switch (condition) {
    case 'sunny':
      return <Sun className="h-5 w-5 text-amber-500" />;
    case 'partly-cloudy':
      return <CloudSun className="h-5 w-5 text-blue-400" />;
    case 'cloudy':
      return <Cloud className="h-5 w-5 text-gray-400" />;
    case 'rainy':
      return <CloudRain className="h-5 w-5 text-blue-500" />;
    case 'stormy':
      return <CloudRain className="h-5 w-5 text-purple-500" />;
    default:
      return <Sun className="h-5 w-5 text-amber-500" />;
  }
};

const WeatherInfo: React.FC<WeatherInfoProps> = ({ 
  data, 
  locationName = 'Current Location',
  className,
  children,
  displayMode = 'hover-card'
}) => {
  const weatherContent = (
    <div className="flex flex-col space-y-2">
      <div className="font-medium text-sm">{locationName} Weather</div>
      <div className="flex items-center gap-3">
        <WeatherIcon condition={data.condition} />
        <div className="flex items-center gap-1">
          <Thermometer className="h-4 w-4 text-rose-500" />
          <span className="text-sm font-medium">{data.temperature.toFixed(1)}°C</span>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-2 text-xs text-muted-foreground mt-1">
        <div className="flex items-center gap-1">
          <Wind className="h-3 w-3" />
          <span>{data.windSpeed} km/h {data.windDirection}</span>
        </div>
        <div className="flex items-center gap-1">
          <CloudRain className="h-3 w-3" />
          <span>{data.humidity}% humidity</span>
        </div>
      </div>
      
      <div className="text-xs text-muted-foreground mt-1">
        {getWeatherRiskMessage(data)}
      </div>
    </div>
  );

  if (displayMode === 'tooltip') {
    return (
      <TooltipProvider>
        <Tooltip delayDuration={300}>
          <TooltipTrigger asChild>
            {children}
          </TooltipTrigger>
          <TooltipContent className={className}>
            {weatherContent}
          </TooltipContent>
        </Tooltip>
      </TooltipProvider>
    );
  }

  return (
    <HoverCard openDelay={200} closeDelay={100}>
      <HoverCardTrigger asChild>
        {children}
      </HoverCardTrigger>
      <HoverCardContent className={`w-64 p-4 ${className}`} side="top">
        {weatherContent}
      </HoverCardContent>
    </HoverCard>
  );
};

// Helper function to generate risk messages based on weather conditions
function getWeatherRiskMessage(data: WeatherData): string {
  const { temperature, condition, windSpeed, humidity } = data;
  
  if (temperature > 35 && humidity < 30 && windSpeed > 15) {
    return "⚠️ Extreme fire danger due to high temperature, low humidity, and winds";
  } else if (temperature > 32 && humidity < 40 && windSpeed > 10) {
    return "⚠️ High fire risk - hot, dry, and windy conditions";
  } else if (condition === 'sunny' && temperature > 30 && humidity < 50) {
    return "Increased fire risk due to hot and dry conditions";
  } else if (condition === 'rainy' || condition === 'stormy') {
    return "Lower fire risk due to precipitation";
  } else if (windSpeed > 20) {
    return "Warning: High winds may spread fires quickly";
  }
  
  return "Moderate fire conditions";
}

export default WeatherInfo;
