import type { Coordinate } from './sunlightFinder';

export type NavigationMode = 'demo' | 'gps';

export interface NavigationRoute {
  coordinates: Coordinate[];
  distance: number;
  duration: number;
  mode: NavigationMode;
}

export interface NavigationProgress {
  remainingDistance: number;
  remainingTime: number;
  progress: number;
  arrived: boolean;
  estimatedArrival: string;
}

// Convert degrees into radians

function toRadians(degrees: number) {
  return (degrees * Math.PI) / 180;
}

// Calculate geographical distance in metres

export function navigationDistance(start: Coordinate, end: Coordinate): number {
  const earthRadius = 6371000;

  const lat1 = toRadians(start[1]);
  const lat2 = toRadians(end[1]);

  const deltaLat = toRadians(end[1] - start[1]);

  const deltaLng = toRadians(end[0] - start[0]);

  const a =
    Math.sin(deltaLat / 2) ** 2 +
    Math.cos(lat1) * Math.cos(lat2) * Math.sin(deltaLng / 2) ** 2;

  return 2 * earthRadius * Math.asin(Math.sqrt(Math.min(1, a)));
}

// Calculate walking time in minutes

export function walkingTime(distance: number, speed = 1.3): number {
  const safeSpeed = Math.max(speed, 0.1);

  return Math.ceil(Math.max(0, distance) / safeSpeed / 60);
}

// Calculate estimated arrival time

export function estimatedArrivalTime(minutes: number): string {
  const now = new Date();

  now.setMinutes(now.getMinutes() + minutes);

  return now.toLocaleTimeString('en-IN', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  });
}

// Calculate direction of movement

export function calculateBearing(start: Coordinate, end: Coordinate): number {
  const lat1 = toRadians(start[1]);
  const lat2 = toRadians(end[1]);

  const longitudeDifference = toRadians(end[0] - start[0]);

  const y = Math.sin(longitudeDifference) * Math.cos(lat2);

  const x =
    Math.cos(lat1) * Math.sin(lat2) -
    Math.sin(lat1) * Math.cos(lat2) * Math.cos(longitudeDifference);

  const bearing = (Math.atan2(y, x) * 180) / Math.PI;

  return (bearing + 360) % 360;
}

// Move avatar towards destination

export function moveTowards(
  start: Coordinate,
  destination: Coordinate,
  distanceToMove: number
): Coordinate {
  const totalDistance = navigationDistance(start, destination);

  if (totalDistance === 0 || distanceToMove >= totalDistance) {
    return destination;
  }

  const fraction = Math.max(0, distanceToMove) / totalDistance;

  return [
    start[0] + (destination[0] - start[0]) * fraction,

    start[1] + (destination[1] - start[1]) * fraction,
  ];
}

// Calculate total route distance

export function calculateRouteDistance(coordinates: Coordinate[]): number {
  let distance = 0;

  for (let i = 0; i < coordinates.length - 1; i++) {
    distance += navigationDistance(coordinates[i], coordinates[i + 1]);
  }

  return distance;
}

// Create a virtual demonstration route

export function createDemoRoute(
  start: Coordinate,
  destination: Coordinate
): NavigationRoute {
  const distance = navigationDistance(start, destination);

  const coordinates: Coordinate[] = [];

  const steps = Math.max(2, Math.ceil(distance / 5));

  for (let i = 0; i <= steps; i++) {
    const fraction = i / steps;

    coordinates.push([
      start[0] + (destination[0] - start[0]) * fraction,

      start[1] + (destination[1] - start[1]) * fraction,
    ]);
  }

  return {
    coordinates,
    distance,
    duration: walkingTime(distance),
    mode: 'demo',
  };
}

// Find a walking route using connected
// bidirectional pedestrian paths

export function findWalkingRoute(
  start: Coordinate,
  destination: Coordinate,
  pedestrianPaths: Coordinate[][]
): NavigationRoute | null {
  const nodes = new Map<string, Coordinate>();

  const edges = new Map<string, Map<string, number>>();

  // Build pedestrian network

  for (const path of pedestrianPaths) {
    let previous = '';

    for (const point of path) {
      const key = point.join(',');

      nodes.set(key, point);

      if (!edges.has(key)) {
        edges.set(key, new Map());
      }

      if (previous && previous !== key) {
        const distance = navigationDistance(nodes.get(previous)!, point);

        edges.get(previous)!.set(key, distance);

        edges.get(key)!.set(previous, distance);
      }

      previous = key;
    }
  }

  // Find nearest mapped walking point

  function nearestNode(point: Coordinate): string {
    let nearest = '';

    let minimumDistance = 20;

    for (const [key, coordinates] of nodes) {
      const distance = navigationDistance(point, coordinates);

      if (distance <= minimumDistance) {
        minimumDistance = distance;
        nearest = key;
      }
    }

    return nearest;
  }

  const startNode = nearestNode(start);

  const endNode = nearestNode(destination);

  if (!startNode || !endNode || startNode === endNode) {
    return null;
  }

  // Dijkstra shortest path algorithm

  const costs = new Map<string, number>();

  const parent = new Map<string, string>();

  const open = new Set<string>();

  costs.set(startNode, 0);

  open.add(startNode);

  while (open.size > 0) {
    let current = '';

    let minimumCost = Infinity;

    for (const key of open) {
      const cost = costs.get(key)!;

      if (cost < minimumCost) {
        current = key;
        minimumCost = cost;
      }
    }

    // Destination reached

    if (current === endNode) {
      const route: Coordinate[] = [];

      let key = endNode;

      while (key) {
        route.push(nodes.get(key)!);

        key = parent.get(key) ?? '';
      }

      route.reverse();

      const distance = calculateRouteDistance(route);

      return {
        coordinates: route,
        distance,
        duration: walkingTime(distance),
        mode: 'gps',
      };
    }

    open.delete(current);

    const neighbors = edges.get(current);

    if (!neighbors) continue;

    for (const [neighbor, distance] of neighbors) {
      const newCost = minimumCost + distance;

      const existingCost = costs.get(neighbor) ?? Infinity;

      if (newCost < existingCost) {
        costs.set(neighbor, newCost);

        parent.set(neighbor, current);

        open.add(neighbor);
      }
    }
  }

  // No connected walking route available

  return null;
}

// Check whether the user is near destination

export function checkArrival(
  currentLocation: Coordinate,
  destination: Coordinate,
  mode: NavigationMode,
  gpsAccuracy = Infinity
): boolean {
  const distance = navigationDistance(currentLocation, destination);

  if (mode === 'demo') {
    return distance <= 2;
  }

  // Avoid automatic arrival with poor GPS accuracy

  return gpsAccuracy >= 0 && gpsAccuracy <= 15 && distance <= 15;
}

// Calculate navigation progress

export function getNavigationProgress(
  originalDistance: number,
  remainingDistance: number,
  arrived: boolean
): NavigationProgress {
  const remaining = arrived ? 0 : Math.max(0, remainingDistance);

  const remainingTime = walkingTime(remaining);

  const percentage =
    originalDistance > 0
      ? ((originalDistance - remaining) / originalDistance) * 100
      : 0;

  return {
    remainingDistance: Math.round(remaining),

    remainingTime,

    progress: arrived ? 100 : Math.max(0, Math.min(99, Math.round(percentage))),

    arrived,

    estimatedArrival: estimatedArrivalTime(remainingTime),
  };
}

// Format distance for display

export function formatDistance(distance: number): string {
  if (distance >= 1000) {
    return `${(distance / 1000).toFixed(2)} km`;
  }

  return `${Math.round(distance)} m`;
}

// Format time for display

export function formatDuration(minutes: number): string {
  if (minutes < 1) {
    return 'Less than 1 min';
  }

  if (minutes < 60) {
    return `${minutes} min`;
  }

  const hours = Math.floor(minutes / 60);

  const remaining = minutes % 60;

  return `${hours} hr ${remaining} min`;
}
