import * as SunCalc from 'suncalc';

// Calculate sun position
export function getSunPosition(
  date: Date,
  latitude: number,
  longitude: number
) {
  const sun = SunCalc.getPosition(date, latitude, longitude);

  return {
    altitude: sun.altitude,
    azimuth: sun.azimuth,
    isDaylight: sun.altitude > 0,
  };
}

// Calculate sunrise and sunset
export function getSunTimes(date: Date, latitude: number, longitude: number) {
  const times = SunCalc.getTimes(date, latitude, longitude);

  return {
    sunrise: times.sunrise,
    sunset: times.sunset,
    solarNoon: times.solarNoon,
  };
}

// Calculate building shadow length in metres
export function getShadowLength(buildingHeight: number, altitude: number) {
  if (altitude <= 0) return null;

  const radians = (altitude * Math.PI) / 180;

  return buildingHeight / Math.tan(radians);
}

// Calculate shadow direction
export function getShadowDirection(azimuth: number) {
  return (azimuth + 180) % 360;
}

// Calculate shadow displacement in metres
export function getShadowOffset(
  height: number,
  altitude: number,
  azimuth: number
) {
  const length = getShadowLength(height, altitude);

  if (length === null) return null;

  const direction = getShadowDirection(azimuth);

  const angle = (direction * Math.PI) / 180;

  return {
    east: length * Math.sin(angle),
    north: length * Math.cos(angle),
    length,
    direction,
  };
}

// Determine sunlight indicator color
export function getSunlightColor(percentage: number) {
  if (percentage >= 80) return '#22c55e';
  if (percentage >= 60) return '#eab308';
  if (percentage >= 30) return '#f97316';

  return '#ef4444';
}
