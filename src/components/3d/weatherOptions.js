// Shared weather vocabulary for every scene, the selector and the command palette.
// Icons are lucide-react component names, resolved by the consumer.
export const WEATHER_OPTIONS = [
  { id: 'clear', label: 'Clear', icon: 'Sun' },
  { id: 'rain', label: 'Rain', icon: 'CloudRain' },
  { id: 'storm', label: 'Thunderstorm', icon: 'CloudLightning' },
  { id: 'snow', label: 'Snowfall', icon: 'Snowflake' },
  { id: 'mist', label: 'Mist', icon: 'CloudFog' },
];

export const WEATHER_IDS = WEATHER_OPTIONS.map((w) => w.id);
