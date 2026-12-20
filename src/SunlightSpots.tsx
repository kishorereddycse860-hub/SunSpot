import { useEffect, useRef, useState } from 'react';
import * as maplibregl from 'maplibre-gl';
import * as turf from '@turf/turf';

import { evaluateSunSpot } from './sunlightFinder';

import type { Building, Coordinate, SunSpot } from './sunlightFinder';

interface Props {
  map: maplibregl.Map;
  time: Date;
  onSelect: (spot: SunSpot) => void;
}

type SpotKind = 'Path' | 'Park sample' | 'Map sample';

interface Candidate {
  point: Coordinate;
  kind: SpotKind;
}

// Collect geographical information

function collectMapData(map: maplibregl.Map) {
  const source = (sourceLayer: string) =>
    map.querySourceFeatures('buildings', {
      sourceLayer,
    });

  const paths = source('transportation');

  const center = map.getCenter();

  const origin: Coordinate = [center.lng, center.lat];

  const canvas = map.getCanvas();

  const width = canvas.clientWidth;
  const height = canvas.clientHeight;

  const buildings: Building[] = [];

  const candidates: Candidate[] = [];

  const forbidden: GeoJSON.Feature<GeoJSON.Polygon | GeoJSON.MultiPolygon>[] =
    [];

  const parks: typeof forbidden = [];

  const roads: GeoJSON.Feature<GeoJSON.LineString>[] = [];

  // Check restricted access

  function restricted(properties: Record<string, any>) {
    return (
      properties.access === 'private' ||
      properties.access === 'no' ||
      properties.foot === 'no'
    );
  }

  // Collect buildings

  const buildingFeatures = source('building');

  for (const feature of buildingFeatures) {
    const geometry = feature.geometry;

    if (geometry.type !== 'Polygon' && geometry.type !== 'MultiPolygon') {
      continue;
    }

    const buildingHeight = Number(feature.properties?.render_height);

    buildings.push({
      geometry,
      height: buildingHeight > 0 ? buildingHeight : 8,
      estimatedHeight: !(buildingHeight > 0),
    });

    forbidden.push(turf.feature(geometry));
  }

  // Exclude lakes, rivers and water bodies

  const waterFeatures = source('water');

  for (const feature of waterFeatures) {
    const geometry = feature.geometry;

    if (geometry.type === 'Polygon' || geometry.type === 'MultiPolygon') {
      forbidden.push(turf.feature(geometry));
    }
  }

  // Identify parks, gardens and restricted areas

  const zones = [
    ...source('park'),
    ...source('landuse'),
    ...source('landcover'),
  ];

  for (const feature of zones) {
    const geometry = feature.geometry;

    if (geometry.type !== 'Polygon' && geometry.type !== 'MultiPolygon') {
      continue;
    }

    const properties = feature.properties ?? {};

    const category = String(properties.class ?? '');

    const polygon = turf.feature(geometry);

    if (
      restricted(properties) ||
      [
        'industrial',
        'military',
        'railway',
        'construction',
        'cemetery',
      ].includes(category)
    ) {
      forbidden.push(polygon);
    } else if (['park', 'garden', 'recreation_ground'].includes(category)) {
      parks.push(polygon);
    }
  }

  // Collect pedestrian pathways

  const pedestrianLines: number[][][] = [];

  for (const path of paths) {
    const geometry = path.geometry;

    if (geometry.type !== 'LineString' && geometry.type !== 'MultiLineString') {
      continue;
    }

    const properties = path.properties ?? {};

    const roadClass = properties.class;

    const subclass = properties.subclass;

    const pedestrian =
      subclass === 'footway' ||
      subclass === 'pedestrian' ||
      subclass === 'path' ||
      roadClass === 'pedestrian' ||
      (roadClass === 'path' && !subclass);

    const lines =
      geometry.type === 'LineString'
        ? [geometry.coordinates]
        : geometry.coordinates;

    if (
      !pedestrian ||
      restricted(properties) ||
      properties.brunnel === 'tunnel'
    ) {
      for (const line of lines) {
        if (line.length > 1) {
          roads.push(turf.lineString(line));
        }
      }

      continue;
    }

    pedestrianLines.push(...lines);
  }

  // Check whether a point is blocked

  function isBlocked(point: Coordinate) {
    const insideRestrictedArea = forbidden.some((polygon) =>
      turf.booleanPointInPolygon(point, polygon)
    );

    if (insideRestrictedArea) {
      return true;
    }

    const nearRoad = roads.some((road) => {
      const distance = turf.pointToLineDistance(point, road, {
        units: 'meters',
      });

      return distance < 8;
    });

    return nearRoad;
  }

  // Add suitable points

  function addCandidate(point: Coordinate, kind: SpotKind) {
    if (candidates.length >= 30) {
      return;
    }

    const screen = map.project(point);

    // Keep points inside the visible map

    if (
      screen.x < 16 ||
      screen.y < 16 ||
      screen.x > width - 16 ||
      screen.y > height - 16
    ) {
      return;
    }

    const distance = turf.distance(point, origin, { units: 'meters' });

    if (distance > 1000) {
      return;
    }

    // Prevent overlapping markers

    const tooClose = candidates.some((candidate) => {
      const existing = map.project(candidate.point);

      return Math.hypot(existing.x - screen.x, existing.y - screen.y) < 55;
    });

    if (tooClose || isBlocked(point)) {
      return;
    }

    candidates.push({
      point,
      kind,
    });
  }

  // Generate points along walking paths

  for (const line of pedestrianLines) {
    if (line.length < 2) continue;

    const route = turf.lineString(line);

    const length = turf.length(route, {
      units: 'meters',
    });

    const samples = Math.max(1, Math.min(60, Math.ceil(length / 40)));

    for (let i = 0; i < samples && candidates.length < 30; i++) {
      const point = turf.along(route, (length * (i + 0.5)) / samples, {
        units: 'meters',
      });

      addCandidate(point.geometry.coordinates as Coordinate, 'Path');
    }

    if (candidates.length >= 30) {
      break;
    }
  }

  // Create geographical analysis grid

  const grid: Coordinate[] = [];

  const verticalPositions = [0.45, 0.3, 0.6, 0.16, 0.72];

  const horizontalPositions = [0.42, 0.58, 0.32, 0.68, 0.5, 0.23, 0.77];

  for (const y of verticalPositions) {
    for (const x of horizontalPositions) {
      const position = map.unproject([x * width, y * height]);

      grid.push([position.lng, position.lat]);
    }
  }

  // Prioritize gardens and parks

  for (const point of grid) {
    if (candidates.length >= 30) {
      break;
    }

    const insidePark = parks.some((park) =>
      turf.booleanPointInPolygon(point, park)
    );

    if (insidePark) {
      addCandidate(point, 'Park sample');
    }
  }

  // Additional sunlight analysis points
  // when pedestrian data is unavailable

  for (const point of grid) {
    if (candidates.length >= 10) {
      break;
    }

    addCandidate(point, 'Map sample');
  }

  console.log('SunSpot Detection:', {
    buildings: buildings.length,
    paths: paths.length,
    parks: parks.length,
    candidates: candidates.length,
    zoom: map.getZoom(),
  });

  return {
    candidates,
    buildings,
    isBlocked,
    origin,
  };
}

// Main React component

export default function SunlightSpots({ map, time, onSelect }: Props) {
  const [status, setStatus] = useState('Searching for sunlight...');

  const [spotCount, setSpotCount] = useState(0);

  const [sampleCount, setSampleCount] = useState(0);

  const clock = useRef(time);

  const refresh = useRef<() => void>(() => {});

  const manual = useRef<Coordinate | null>(null);

  // Update sunlight when time changes

  useEffect(() => {
    clock.current = time;

    refresh.current();
  }, [time]);

  useEffect(() => {
    let data: ReturnType<typeof collectMapData> | undefined;

    let timer = 0;

    const markers: maplibregl.Marker[] = [];

    // Clear existing sunlight markers

    function clearMarkers() {
      markers.forEach((marker) => {
        marker.remove();
      });

      markers.length = 0;
    }

    // Calculate sunlight at a location

    function estimateSunlight(point: Coordinate, name: string) {
      if (!data) return null;

      const nearbyBuildings = data.buildings
        .map((building) => {
          const [west, south, east, north] = turf.bbox(building.geometry);

          const dx =
            Math.max(0, west - point[0], point[0] - east) *
            Math.cos((point[1] * Math.PI) / 180);

          const dy = Math.max(0, south - point[1], point[1] - north);

          const distance = Math.hypot(dx, dy) * 111320;

          return {
            building,
            distance,
          };
        })
        .filter((item) => item.distance <= 500)
        .sort((a, b) => a.distance - b.distance)
        .slice(0, 150)
        .map((item) => item.building);

      return evaluateSunSpot(
        point.join(','),
        name,
        point,
        data.origin,
        clock.current,
        nearbyBuildings
      );
    }

    // Create interactive colored markers

    function drawMarker(spot: SunSpot, sample: boolean) {
      const element = document.createElement('button');

      element.type = 'button';

      element.style.width = '27px';
      element.style.height = '27px';

      element.style.padding = '0';
      element.style.margin = '0';

      element.style.borderRadius = sample ? '7px' : '50%';

      element.style.backgroundColor = spot.color;

      element.style.border = '3px solid white';

      element.style.cursor = 'pointer';

      element.style.boxSizing = 'border-box';

      element.style.pointerEvents = 'auto';

      element.style.boxShadow = `0 0 0 6px ${spot.color}35,
         0 4px 12px rgba(0,0,0,0.35)`;

      element.style.transition = 'box-shadow 0.2s ease';

      element.title =
        spot.percentage === null
          ? 'Insufficient building data'
          : `${spot.percentage}% predicted sunlight`;

      element.setAttribute('aria-label', `${spot.name} ${element.title}`);

      // White center point

      const centerDot = document.createElement('div');

      centerDot.style.width = '7px';
      centerDot.style.height = '7px';
      centerDot.style.background = 'white';
      centerDot.style.borderRadius = '50%';
      centerDot.style.margin = 'auto';
      centerDot.style.pointerEvents = 'none';

      element.appendChild(centerDot);

      // Hover animation

      element.addEventListener('mouseenter', () => {
        element.style.boxShadow = `0 0 0 12px ${spot.color}55,
             0 6px 20px rgba(0,0,0,0.4)`;
      });

      element.addEventListener('mouseleave', () => {
        element.style.boxShadow = `0 0 0 6px ${spot.color}35,
             0 4px 12px rgba(0,0,0,0.35)`;
      });

      // Open sunlight details

      element.addEventListener('click', (event) => {
        event.preventDefault();
        event.stopPropagation();

        onSelect(spot);
      });

      const marker = new maplibregl.Marker({
        element,
        anchor: 'center',
      })
        .setLngLat(spot.coordinates)
        .addTo(map);

      markers.push(marker);
    }

    // Display sunlight markers

    function displaySpots() {
      if (!data) return;

      clearMarkers();

      let paths = 0;
      let samples = 0;

      for (const candidate of data.candidates) {
        try {
          const sample = candidate.kind !== 'Path';

          const name = sample
            ? `${candidate.kind} · Access unverified`
            : `Sunny Path ${paths + 1}`;

          const spot = estimateSunlight(candidate.point, name);

          if (!spot) continue;

          drawMarker(spot, sample);

          if (sample) {
            samples++;
          } else {
            paths++;
          }
        } catch (error) {
          console.error('Sunlight calculation error:', error);
        }
      }

      // Display manually selected location

      if (manual.current && !data.isBlocked(manual.current)) {
        const spot = estimateSunlight(manual.current, 'Selected Location');

        if (spot) {
          drawMarker(spot, true);
        }
      }

      setSpotCount(paths);
      setSampleCount(samples);

      if (paths + samples > 0) {
        setStatus('Click a marker for details');
      } else {
        setStatus('Move the map or select a location');
      }

      console.log('SunSpot Results:', {
        mappedPathPoints: paths,
        analysisPoints: samples,
        total: paths + samples,
      });
    }

    // Load map information

    function loadSpots() {
      if (map.getZoom() < 15) {
        clearMarkers();

        data = undefined;

        setSpotCount(0);
        setSampleCount(0);

        setStatus('Zoom in to find sunlight spots');

        return;
      }

      if (!map.getSource('buildings')) {
        setStatus('Waiting for map data...');
        return;
      }

      try {
        data = collectMapData(map);

        displaySpots();
      } catch (error) {
        console.error('SunSpot detection failed:', error);

        setStatus('Map analysis failed. Check Console.');
      }
    }

    // Prevent unnecessary recalculations

    function scheduleUpdate() {
      window.clearTimeout(timer);

      timer = window.setTimeout(loadSpots, 150);
    }

    // Check newly loaded map information

    function handleSource(event: maplibregl.MapSourceDataEvent) {
      if (event.sourceId === 'buildings' && event.isSourceLoaded) {
        scheduleUpdate();
      }
    }

    // Manual sunlight detection

    function handleMapClick(event: maplibregl.MapMouseEvent) {
      if (!data) return;

      const point: Coordinate = [event.lngLat.lng, event.lngLat.lat];

      if (data.isBlocked(point)) {
        setStatus('Please select an open area');

        return;
      }

      const spot = estimateSunlight(point, 'Selected Location');

      if (spot) {
        manual.current = point;

        displaySpots();

        onSelect(spot);

        setStatus('Location analyzed');
      }
    }

    // Initialize

    refresh.current = displaySpots;

    scheduleUpdate();

    map.on('moveend', scheduleUpdate);

    map.on('sourcedata', handleSource);

    map.on('click', handleMapClick);

    // Cleanup

    return () => {
      refresh.current = () => {};

      window.clearTimeout(timer);

      map.off('moveend', scheduleUpdate);

      map.off('sourcedata', handleSource);

      map.off('click', handleMapClick);

      clearMarkers();
    };
  }, [map, onSelect]);

  // Sunlight information panel

  return (
    <div
      style={{
        position: 'fixed',
        top: '235px',
        left: '20px',
        background: 'rgba(15,23,42,0.96)',
        color: 'white',
        padding: '18px',
        borderRadius: '20px',
        zIndex: 50,
        width: '235px',
        maxWidth: '42vw',
        boxSizing: 'border-box',
        fontFamily: 'Arial, sans-serif',
        boxShadow: '0 8px 30px #0003',
        backdropFilter: 'blur(18px)',
        pointerEvents: 'none',
      }}
    >
      <div
        style={{
          fontSize: '17px',
          fontWeight: 'bold',
          color: '#fbbf24',
          marginBottom: '14px',
        }}
      >
        ☀️ Sunlight Spots
      </div>

      <div
        style={{
          fontSize: '13px',
          lineHeight: 2,
        }}
      >
        <div>🟢 Excellent — 80–100%</div>
        <div>🟡 Moderate — 60–79%</div>
        <div>🟠 Limited — 30–59%</div>
        <div>🔴 Low — 0–29%</div>
        <div>⚪ Insufficient data</div>
      </div>

      <div
        style={{
          marginTop: '13px',
          paddingTop: '12px',
          borderTop: '1px solid #475569',
          fontSize: '13px',
          lineHeight: 1.8,
        }}
      >
        <div
          style={{
            color: '#4ade80',
            fontWeight: 'bold',
          }}
        >
          {spotCount + sampleCount} points detected
        </div>

        <div>● Walking path points: {spotCount}</div>

        <div>■ Analysis points: {sampleCount}</div>
      </div>

      <div
        style={{
          fontSize: '12px',
          marginTop: '10px',
          color: '#cbd5e1',
          lineHeight: 1.5,
        }}
      >
        {status}
      </div>

      <div
        style={{
          fontSize: '11px',
          color: '#94a3b8',
          marginTop: '10px',
          lineHeight: 1.5,
        }}
      >
        Estimated exposure over 60 minutes. Square markers are analysis points
        with unverified pedestrian access.
      </div>
    </div>
  );
}
