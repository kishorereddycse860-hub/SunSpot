import * as turf from '@turf/turf';

import { getSunPosition, getShadowOffset, getSunlightColor } from './sunEngine';

import type { Feature, Polygon, MultiPolygon } from 'geojson';

export type Coordinate = [number, number];

export interface Building {
  geometry: Polygon | MultiPolygon;
  height: number;
  estimatedHeight?: boolean;
}

export interface SunSpot {
  id: string;
  name: string;
  coordinates: Coordinate;
  percentage: number | null;
  distance: number;
  walkingTime: number;
  remainingMinutes: number | null;
  color: string;
  isSunny: boolean | null;
  score: number;
}

// Calculate distance in metres

export function calculateDistance(start: Coordinate, end: Coordinate) {
  const distance = turf.distance(turf.point(start), turf.point(end), {
    units: 'kilometers',
  });

  return Math.round(distance * 1000);
}

// Estimate walking time

export function calculateWalkingTime(distance: number) {
  const walkingSpeed = 1.3;

  return Math.ceil(distance / walkingSpeed / 60);
}

// Convert building geometry

function buildingFeature(building: Building): Feature<Polygon | MultiPolygon> {
  return {
    type: 'Feature',
    properties: {},
    geometry: building.geometry,
  };
}

// Check whether a location is inside a building

export function isInsideBuilding(
  coordinates: Coordinate,
  buildings: Building[]
) {
  const point = turf.point(coordinates);

  return buildings.some((building) =>
    turf.booleanPointInPolygon(point, buildingFeature(building))
  );
}

// Calculate sunlight at a particular time

export function checkSunlight(
  coordinates: Coordinate,
  date: Date,
  buildings: Building[]
): boolean | null {
  const [lng, lat] = coordinates;

  const sun = getSunPosition(date, lat, lng);

  // No sunlight at night

  if (sun.altitude <= 0) {
    return false;
  }

  // Insufficient building information

  if (buildings.length === 0) {
    return null;
  }

  const latitudeScale = 111320 * Math.cos((lat * Math.PI) / 180);

  for (const building of buildings) {
    const offset = getShadowOffset(building.height, sun.altitude, sun.azimuth);

    if (!offset) continue;

    // Trace a ray towards the sun

    const endpoint: Coordinate = [
      lng - offset.east / latitudeScale,
      lat - offset.north / 111320,
    ];

    const sunlightRay = turf.lineString([coordinates, endpoint]);

    const blocked = turf.booleanIntersects(
      sunlightRay,
      buildingFeature(building)
    );

    if (blocked) {
      return false;
    }
  }

  return true;
}

// Predict sunlight for the next 60 minutes

export function calculateSunlightExposure(
  coordinates: Coordinate,
  startTime: Date,
  buildings: Building[]
) {
  let sunnyIntervals = 0;
  let remainingMinutes = 0;
  let continuousSunlight = true;

  const interval = 5;
  const duration = 60;
  const totalIntervals = duration / interval;

  const currentSunlight = checkSunlight(coordinates, startTime, buildings);

  for (let minute = 0; minute < duration; minute += interval) {
    const futureTime = new Date(startTime.getTime() + minute * 60000);

    const sunny = checkSunlight(coordinates, futureTime, buildings);

    if (sunny === null) {
      return {
        percentage: null,
        remainingMinutes: null,
        isSunny: currentSunlight,
      };
    }

    if (sunny) {
      sunnyIntervals++;

      if (continuousSunlight) {
        remainingMinutes += interval;
      }
    } else {
      continuousSunlight = false;
    }
  }

  const percentage = Math.round((sunnyIntervals / totalIntervals) * 100);

  return {
    percentage,
    remainingMinutes,
    isSunny: currentSunlight,
  };
}

// Evaluate an outdoor location

export function evaluateSunSpot(
  id: string,
  name: string,
  coordinates: Coordinate,
  userLocation: Coordinate,
  selectedTime: Date,
  buildings: Building[]
): SunSpot | null {
  if (isInsideBuilding(coordinates, buildings)) {
    return null;
  }

  const distance = calculateDistance(userLocation, coordinates);

  const walkingTime = calculateWalkingTime(distance);

  const exposure = calculateSunlightExposure(
    coordinates,
    selectedTime,
    buildings
  );

  const percentage = exposure.percentage;

  const color = percentage === null ? '#94a3b8' : getSunlightColor(percentage);

  // Prioritize sunlight and shorter distances

  const distanceScore = Math.max(0, 100 - distance / 5);

  const score =
    percentage === null
      ? -1
      : Math.round(percentage * 0.7 + distanceScore * 0.3);

  return {
    id,
    name,
    coordinates,
    percentage,
    distance,
    walkingTime,
    remainingMinutes: exposure.remainingMinutes,
    color,
    isSunny: exposure.isSunny,
    score,
  };
}

// Rank recommended sunny spots

export function rankSunSpots(
  spots: SunSpot[],
  minimumDuration = 15,
  maximumDistance = 500
) {
  return spots
    .filter((spot) => {
      return (
        spot.percentage !== null &&
        spot.isSunny === true &&
        spot.distance <= maximumDistance &&
        spot.remainingMinutes !== null &&
        spot.remainingMinutes >= minimumDuration + spot.walkingTime
      );
    })
    .sort((a, b) => b.score - a.score);
}
