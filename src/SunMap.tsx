import { useEffect, useRef, useState, useCallback } from 'react';

import * as maplibregl from 'maplibre-gl';

import 'maplibre-gl/dist/maplibre-gl.css';

import workerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url';

import AvatarControls from './AvatarControls';

import type { AvatarHandle } from './AvatarControls';

import SunControls from './SunControls';

import SunlightSpots from './SunlightSpots';

import SpotDetails from './SpotDetails';

import Navigation from './Navigation';

import Arrival from './Arrival';

import Feedback from './Feedback';

import MapToolbar from './MapToolbar';

import type { MapPanel } from './MapToolbar';

import type { SelectedLocation } from './LocationSelection';

// AWS Cedar integration

import CedarStatus from './CedarStatus';

import { initializeCedar, checkNavigationPermission } from './cedarPolicy';

import { getSunPosition, getShadowOffset } from './sunEngine';

import {
  createDemoRoute,
  findWalkingRoute,
  navigationDistance,
} from './navigationEngine';

import type { NavigationMode, NavigationRoute } from './navigationEngine';

import type { Coordinate, SunSpot } from './sunlightFinder';

maplibregl.setWorkerUrl(workerUrl);

type Point = [number, number];

type AppPhase = 'explore' | 'navigation' | 'arrival' | 'feedback';

interface SunMapProps {
  initialLocation: SelectedLocation;
  onChangeLocation: () => void;
}

export default function SunMap({
  initialLocation,
  onChangeLocation,
}: SunMapProps) {
  // Map references

  const container = useRef<HTMLDivElement>(null);

  const mapRef = useRef<maplibregl.Map | null>(null);

  const avatarRef = useRef<AvatarHandle | null>(null);

  const initialPosition = useRef<Coordinate>([
    initialLocation.longitude,
    initialLocation.latitude,
  ]);

  // Map states

  const [activeMap, setActiveMap] = useState<maplibregl.Map | null>(null);

  const [ready, setReady] = useState(false);

  const [status, setStatus] = useState('Loading map...');

  // Toolbar controls

  const [activePanel, setActivePanel] = useState<MapPanel>(null);

  // Sunlight information

  const [time, setTime] = useState(new Date());

  const [altitude, setAltitude] = useState(0);

  const [azimuth, setAzimuth] = useState(0);

  const [selectedSpot, setSelectedSpot] = useState<SunSpot | null>(null);

  // Navigation states

  const [phase, setPhase] = useState<AppPhase>('explore');

  const [route, setRoute] = useState<NavigationRoute | null>(null);

  const [destination, setDestination] = useState<SunSpot | null>(null);

  const [navigationMode, setNavigationMode] = useState<NavigationMode>('demo');

  // User position

  const [userPosition, setUserPosition] = useState<Coordinate>(
    initialPosition.current
  );

  const [gpsAccuracy, setGpsAccuracy] = useState(Infinity);

  // AWS Cedar states

  const [cedarState, setCedarState] = useState<'loading' | 'ready' | 'error'>(
    'loading'
  );

  const [lastDecision, setLastDecision] = useState<{
    allowed: boolean;
    message: string;
  } | null>(null);

  // Session information

  const [timeSpent, setTimeSpent] = useState(0);

  const [predictedAt, setPredictedAt] = useState(Date.now());

  const selectedAtRef = useRef(Date.now());

  // Notification system

  const [notification, setNotification] = useState('');

  const notificationTimer = useRef<number | undefined>(undefined);

  const showNotification = useCallback((message: string) => {
    setNotification(message);

    window.clearTimeout(notificationTimer.current);

    notificationTimer.current = window.setTimeout(() => {
      setNotification('');
    }, 4500);
  }, []);

  useEffect(() => {
    return () => {
      window.clearTimeout(notificationTimer.current);
    };
  }, []);

  // Initialize AWS Cedar

  useEffect(() => {
    let cancelled = false;

    async function loadCedar() {
      try {
        await initializeCedar();

        if (cancelled) return;

        setCedarState('ready');

        console.log('SunSpot Cedar engine initialized');
      } catch (error) {
        console.error('AWS Cedar initialization failed', error);

        if (!cancelled) {
          setCedarState('error');

          showNotification('Cedar failed to load. Navigation is unavailable.');
        }
      }
    }

    loadCedar();

    return () => {
      cancelled = true;
    };
  }, [showNotification]);

  // Avatar position tracking

  const handlePositionChange = useCallback(
    (position: Coordinate, accuracy: number, mode: NavigationMode) => {
      setUserPosition(position);

      setGpsAccuracy(accuracy);

      setNavigationMode(mode);
    },
    []
  );

  const handleModeChange = useCallback((mode: NavigationMode) => {
    setNavigationMode(mode);

    setLastDecision(null);
  }, []);

  // Select sunlight location

  const handleSpotSelection = useCallback((spot: SunSpot) => {
    selectedAtRef.current = Date.now();

    setActivePanel(null);

    setLastDecision(null);

    setSelectedSpot(spot);
  }, []);

  // Find Me

  function handleLocate() {
    if (!avatarRef.current) {
      showNotification('Please wait for the map to load.');

      return;
    }

    avatarRef.current.centerAvatar();

    setActivePanel(null);

    showNotification(
      navigationMode === 'gps'
        ? 'Centered on your GPS position.'
        : 'Centered on your demo avatar.'
    );
  }

  // Initialize the real-world map

  useEffect(() => {
    if (!container.current) return;

    const map = new maplibregl.Map({
      container: container.current,

      style: 'https://tiles.openfreemap.org/styles/bright',

      center: initialPosition.current,

      zoom: 16,

      pitch: 55,

      bearing: -20,

      canvasContextAttributes: {
        antialias: true,
      },
    });

    mapRef.current = map;

    // Map controls

    map.addControl(new maplibregl.NavigationControl(), 'top-right');

    // GPS controls

    map.addControl(
      new maplibregl.GeolocateControl({
        positionOptions: {
          enableHighAccuracy: true,
        },

        trackUserLocation: true,

        showUserLocation: true,
      }),

      'top-right'
    );

    // Map error handling

    map.on('error', (event) => {
      console.error('Map error:', event.error);

      setStatus('Some map data could not load');
    });

    // Load map

    map.on('load', () => {
      map.addSource('buildings', {
        type: 'vector',

        url: 'https://tiles.openfreemap.org/planet',
      });

      map.addSource('shadows', {
        type: 'geojson',

        data: {
          type: 'FeatureCollection',
          features: [],
        },
      });

      const label = map
        .getStyle()
        .layers.find((layer) => layer.type === 'symbol');

      // Shadow layer

      map.addLayer(
        {
          id: 'shadow-layer',

          type: 'fill',

          source: 'shadows',

          paint: {
            'fill-color': '#243653',

            'fill-opacity': 0.32,

            'fill-antialias': false,
          },
        },

        label?.id
      );

      // 3D buildings

      map.addLayer(
        {
          id: '3d-buildings',

          source: 'buildings',

          'source-layer': 'building',

          type: 'fill-extrusion',

          minzoom: 14,

          filter: ['!=', ['get', 'hide_3d'], true],

          paint: {
            'fill-extrusion-color': '#d9dee8',

            'fill-extrusion-height': ['coalesce', ['get', 'render_height'], 8],

            'fill-extrusion-base': [
              'coalesce',
              ['get', 'render_min_height'],
              0,
            ],

            'fill-extrusion-opacity': 0.94,
          },
        },

        label?.id
      );

      setReady(true);

      setActiveMap(map);

      setStatus('Map ready');
    });

    return () => {
      map.remove();

      mapRef.current = null;
    };
  }, []);

  // Dynamic sunlight and shadows

  useEffect(() => {
    const map = mapRef.current;

    if (!map) return;

    let animationFrame = 0;

    function updateShadows() {
      if (!map) return;

      const center = map.getCenter();

      const sun = getSunPosition(time, center.lat, center.lng);

      setAltitude(sun.altitude);

      setAzimuth(sun.azimuth);

      if (!ready) return;

      const source = map.getSource('shadows') as maplibregl.GeoJSONSource;

      if (!source) return;

      const shadows: GeoJSON.Feature<GeoJSON.Polygon>[] = [];

      // Nighttime

      if (sun.altitude <= 0) {
        source.setData({
          type: 'FeatureCollection',

          features: [],
        });

        setStatus('Nighttime • No direct sunlight');

        return;
      }

      if (!map.getLayer('3d-buildings')) {
        return;
      }

      const buildings = map.queryRenderedFeatures({
        layers: ['3d-buildings'],
      });

      for (const building of buildings.slice(0, 400)) {
        const geometry = building.geometry;

        if (geometry.type !== 'Polygon' && geometry.type !== 'MultiPolygon') {
          continue;
        }

        const height = Number(building.properties?.render_height ?? 8);

        if (!Number.isFinite(height) || height <= 0) {
          continue;
        }

        const offset = getShadowOffset(height, sun.altitude, sun.azimuth);

        if (!offset) continue;

        const scale = Math.min(1, 500 / Math.max(offset.length, 1));

        const deltaLat = (offset.north * scale) / 111320;

        const deltaLng =
          (offset.east * scale) /
          (111320 * Math.cos((center.lat * Math.PI) / 180));

        const polygons =
          geometry.type === 'Polygon'
            ? [geometry.coordinates]
            : geometry.coordinates;

        for (const polygon of polygons) {
          const ring = polygon[0];

          if (!ring || ring.length < 4) {
            continue;
          }

          const shifted: Point[] = ring.map((point) => [
            point[0] + deltaLng,

            point[1] + deltaLat,
          ]);

          shadows.push({
            type: 'Feature',

            properties: {},

            geometry: {
              type: 'Polygon',

              coordinates: [shifted],
            },
          });

          // Connect shadow edges

          for (let i = 0; i < ring.length - 1; i++) {
            shadows.push({
              type: 'Feature',

              properties: {},

              geometry: {
                type: 'Polygon',

                coordinates: [
                  [ring[i], ring[i + 1], shifted[i + 1], shifted[i], ring[i]],
                ],
              },
            });
          }
        }
      }

      source.setData({
        type: 'FeatureCollection',

        features: shadows,
      });

      setStatus(
        buildings.length > 0
          ? `${Math.min(buildings.length, 400)} building features analyzed`
          : 'Waiting for building data'
      );
    }

    function handleSource(event: maplibregl.MapSourceDataEvent) {
      if (event.sourceId === 'buildings' && event.isSourceLoaded) {
        cancelAnimationFrame(animationFrame);

        animationFrame = requestAnimationFrame(updateShadows);
      }
    }

    updateShadows();

    map.on('moveend', updateShadows);

    map.on('sourcedata', handleSource);

    return () => {
      cancelAnimationFrame(animationFrame);

      map.off('moveend', updateShadows);

      map.off('sourcedata', handleSource);
    };
  }, [time, ready]);

  // Detect pedestrian walking paths

  function getPedestrianPaths(map: maplibregl.Map): Coordinate[][] {
    if (!map.getSource('buildings')) {
      return [];
    }

    const features = map.querySourceFeatures('buildings', {
      sourceLayer: 'transportation',
    });

    const paths: Coordinate[][] = [];

    for (const feature of features) {
      const properties = feature.properties ?? {};

      const roadClass = properties.class;

      const subclass = properties.subclass;

      const pedestrian =
        subclass === 'footway' ||
        subclass === 'pedestrian' ||
        subclass === 'path' ||
        roadClass === 'pedestrian' ||
        (roadClass === 'path' && !subclass);

      if (!pedestrian) continue;

      // Exclude restricted paths

      if (
        properties.access === 'private' ||
        properties.access === 'no' ||
        properties.foot === 'no' ||
        properties.brunnel === 'tunnel' ||
        properties.oneway === 1 ||
        properties.oneway === -1 ||
        properties.oneway === 'yes' ||
        properties.oneway === '1' ||
        properties.oneway === '-1'
      ) {
        continue;
      }

      const geometry = feature.geometry;

      if (geometry.type === 'LineString') {
        if (geometry.coordinates.length > 1) {
          paths.push(
            geometry.coordinates.map(
              (point): Coordinate => [point[0], point[1]]
            )
          );
        }
      }

      if (geometry.type === 'MultiLineString') {
        for (const line of geometry.coordinates) {
          if (line.length < 2) continue;

          paths.push(line.map((point): Coordinate => [point[0], point[1]]));
        }
      }
    }

    return paths;
  }

  // AWS Cedar navigation authorization

  function startNavigation(spot: SunSpot, mode: NavigationMode) {
    const map = mapRef.current;

    const avatar = avatarRef.current;

    if (!map || !avatar) {
      showNotification('Please wait for the map.');

      return;
    }

    // Check Cedar availability

    if (cedarState !== 'ready') {
      showNotification(
        cedarState === 'loading'
          ? 'AWS Cedar is initializing.'
          : 'Cedar is unavailable. Refresh the page.'
      );

      return;
    }

    const start = avatar.getPosition();

    const end = spot.coordinates;

    const distance = navigationDistance(start, end);

    if (distance < 2) {
      showNotification('You are already at this location.');

      return;
    }

    const actualMode = avatar.getMode();

    const accuracy = avatar.getAccuracy();

    const gpsEnabled = actualMode === 'gps';

    const pedestrianAccess = spot.name.startsWith('Sunny Path');

    const currentTime = Math.abs(Date.now() - time.getTime()) <= 120000;

    // Evaluate actual navigation request
    // using the AWS Cedar policy engine

    const decision = checkNavigationPermission({
      mode,

      gpsAccuracy: accuracy,

      pedestrianAccess,

      currentTime,

      gpsEnabled,
    });

    setLastDecision({
      allowed: decision.allowed,

      message: decision.message,
    });

    console.log('SunSpot navigation policy', {
      engine: decision.engine,

      requestedMode: mode,

      actualMode,

      pedestrianAccess,

      currentTime,

      allowed: decision.allowed,

      message: decision.message,
    });

    // Stop navigation if Cedar denies permission

    if (!decision.allowed) {
      showNotification(`Cedar denied • ${decision.message}`);

      return;
    }

    // Confirm avatar mode matches the request

    if (mode !== actualMode) {
      showNotification(
        mode === 'demo'
          ? 'Switch to Demo Mode first.'
          : 'Enable Live GPS first.'
      );

      return;
    }

    let newRoute: NavigationRoute | null = null;

    // Demo navigation

    if (mode === 'demo') {
      newRoute = createDemoRoute(start, end);
    }

    // Live GPS navigation

    if (mode === 'gps') {
      // Additional route validation

      if (!Number.isFinite(accuracy) || accuracy < 0 || accuracy > 25) {
        showNotification('Wait for a more accurate GPS signal.');

        return;
      }

      if (!pedestrianAccess || !currentTime) {
        showNotification('Select a mapped walking point and the current time.');

        return;
      }

      const pedestrianPaths = getPedestrianPaths(map);

      if (pedestrianPaths.length === 0) {
        showNotification('No mapped walking paths available.');

        return;
      }

      newRoute = findWalkingRoute(start, end, pedestrianPaths);

      if (!newRoute) {
        showNotification('No connected walking route found.');

        return;
      }
    }

    if (!newRoute) return;

    // Start authorized navigation

    avatar.stopAvatar();

    setActivePanel(null);

    setUserPosition(start);

    setNavigationMode(mode);

    setRoute(newRoute);

    setDestination(spot);

    setPredictedAt(mode === 'gps' ? time.getTime() : selectedAtRef.current);

    setSelectedSpot(null);

    setTimeSpent(0);

    setPhase('navigation');

    showNotification(
      mode === 'demo'
        ? 'Cedar approved demo navigation.'
        : 'Cedar approved GPS navigation.'
    );
  }

  // Automatic avatar movement

  const handleDemoMove = useCallback(
    (
      position: Coordinate,

      bearing: number,

      speed: number
    ) => {
      avatarRef.current?.moveAvatar(position, bearing, speed);
    },
    []
  );

  // Cancel navigation

  const cancelNavigation = useCallback(() => {
    avatarRef.current?.stopAvatar();

    setRoute(null);

    setDestination(null);

    setSelectedSpot(null);

    setPhase('explore');

    showNotification('Navigation ended.');
  }, [showNotification]);

  // Destination reached

  const handleArrival = useCallback(() => {
    const avatar = avatarRef.current;

    avatar?.stopAvatar();

    if (avatar) {
      setUserPosition(avatar.getPosition());
    }

    setPhase('arrival');

    if (mapRef.current && destination) {
      mapRef.current.flyTo({
        center: destination.coordinates,

        zoom: 18,

        pitch: 55,

        duration: 1100,
      });
    }
  }, [destination]);

  // Finish sunlight session

  const handleFinishSession = useCallback((seconds: number) => {
    setTimeSpent(seconds);

    setPhase('feedback');
  }, []);

  // Reset exploration

  const resetExploration = useCallback(() => {
    const avatar = avatarRef.current;

    avatar?.stopAvatar();

    setSelectedSpot(null);

    setDestination(null);

    setRoute(null);

    setTimeSpent(0);

    setActivePanel(null);

    setPhase('explore');

    if (avatar && mapRef.current) {
      mapRef.current.easeTo({
        center: avatar.getPosition(),

        zoom: 16,

        pitch: 55,

        duration: 1000,
      });
    }
  }, []);

  // Find another sunlight spot

  const findAnotherSpot = useCallback(() => {
    resetExploration();

    showNotification('Select another sunlight spot.');
  }, [resetExploration, showNotification]);

  // Close feedback

  const closeFeedback = useCallback(() => {
    resetExploration();
  }, [resetExploration]);

  const exploring = phase === 'explore' && selectedSpot === null;

  return (
    <>
      {/* Responsive styling */}

      <style>
        {`
          .ss-panel-hidden {
            display: none !important;
          }

          .ss-panel-visible {
            position: fixed;
            bottom: 130px;
            left: 50%;
            transform: translateX(-50%);
            z-index: 110;
            width: max-content;
            max-width: calc(100vw - 24px);
            max-height: calc(100dvh - 165px);
            overflow-y: auto;
            border-radius: 22px;
            animation: ssPanelOpen 0.22s ease;
          }

          .ss-panel-visible > div {
            position: relative !important;
            inset: auto !important;
            transform: none !important;
            margin: 0 !important;
            max-width: calc(100vw - 24px) !important;
            box-sizing: border-box !important;
            pointer-events: auto !important;
          }

          .ss-time-panel.ss-panel-visible {
            width: min(540px, calc(100vw - 24px));
          }

          .ss-time-panel.ss-panel-visible > div {
            width: 100% !important;
          }

          .ss-avatar-panel.ss-panel-visible {
            width: min(280px, calc(100vw - 24px));
          }

          .ss-avatar-panel.ss-panel-visible > div {
            width: 100% !important;
          }

          .ss-legend-panel.ss-panel-visible {
            width: min(300px, calc(100vw - 24px));
          }

          .ss-legend-panel.ss-panel-visible > div {
            width: 100% !important;
          }

          .ss-panel-visible input[type="range"] {
            min-width: 0;
            max-width: 100%;
          }

          .ss-panel-visible::-webkit-scrollbar {
            width: 5px;
          }

          .ss-panel-visible::-webkit-scrollbar-thumb {
            background: #475569;
            border-radius: 10px;
          }

          .ss-cedar-decision {
            position: fixed;
            bottom: 35px;
            left: 20px;
            z-index: 105;
            background: #0f172af5;
            border-radius: 15px;
            padding: 13px 17px;
            font-family: Arial, sans-serif;
            box-shadow: 0 8px 25px #0003;
            max-width: 220px;
            text-align: left;
            pointer-events: none;
          }

          .ss-cedar-mobile > div {
            max-width: calc(100vw - 30px);
          }

          @keyframes ssPanelOpen {
            from {
              opacity: 0;
              transform: translate(-50%, 15px);
            }

            to {
              opacity: 1;
              transform: translate(-50%, 0);
            }
          }

          @media (max-width: 850px) {
            .ss-cedar-decision {
              display: none;
            }
          }

          @media (max-width: 650px) {
            .ss-panel-visible {
              bottom: 115px;
              max-height: calc(100dvh - 150px);
            }

            .ss-panel-visible > div {
              padding: 15px !important;
            }

            .ss-panel-visible input {
              max-width: 100%;
            }

            .ss-cedar-mobile > div {
              top: 230px !important;
              right: 12px !important;
              max-height: calc(100dvh - 350px);
              overflow-y: auto;
            }
          }
        `}
      </style>

      {/* Full-screen map */}

      <div
        ref={container}
        style={{
          position: 'fixed',

          inset: 0,

          width: '100%',

          height: '100%',
        }}
      />

      {/* Day and night lighting */}

      <div
        style={{
          position: 'fixed',

          inset: 0,

          background:
            altitude <= 0
              ? 'rgba(5,15,45,0.58)'
              : altitude < 15
              ? 'rgba(255,145,40,0.12)'
              : 'transparent',

          pointerEvents: 'none',

          transition: 'background 0.5s',

          zIndex: 2,
        }}
      />

      {/* AWS Cedar status and six policy tests */}

      <div
        className="ss-cedar-mobile"
        style={{
          display: exploring && activePanel === null ? 'block' : 'none',
        }}
      >
        <CedarStatus />
      </div>

      {/* Last real Cedar permission decision */}

      {exploring && activePanel === null && lastDecision && (
        <div
          className="ss-cedar-decision"
          style={{
            border: lastDecision.allowed
              ? '1px solid #22c55e55'
              : '1px solid #ef444455',
          }}
        >
          <div
            style={{
              fontSize: '11px',

              color: '#94a3b8',

              marginBottom: '6px',
            }}
          >
            LAST AWS CEDAR DECISION
          </div>

          <div
            style={{
              color: lastDecision.allowed ? '#4ade80' : '#f87171',

              fontWeight: 700,

              fontSize: '14px',
            }}
          >
            {lastDecision.allowed
              ? '✓ Permission granted'
              : '✕ Permission denied'}
          </div>

          <div
            style={{
              color: '#cbd5e1',

              fontSize: '12px',

              lineHeight: 1.5,

              marginTop: '6px',
            }}
          >
            {lastDecision.message}
          </div>
        </div>
      )}

      {/* Floating toolbar */}

      {exploring && (
        <MapToolbar
          locationName={initialLocation.name}
          altitude={altitude}
          azimuth={azimuth}
          time={time}
          status={status}
          activePanel={activePanel}
          onPanelChange={setActivePanel}
          onSearch={onChangeLocation}
          onLocate={handleLocate}
        />
      )}

      {/* Animated avatar */}

      {activeMap && (
        <div
          className={
            exploring && activePanel === 'avatar'
              ? 'ss-avatar-panel ss-panel-visible'
              : 'ss-avatar-panel ss-panel-hidden'
          }
        >
          <AvatarControls
            ref={avatarRef}
            map={activeMap}
            navigating={phase === 'navigation'}
            hidden={!exploring}
            onPositionChange={handlePositionChange}
            onModeChange={handleModeChange}
          />
        </div>
      )}

      {/* Sunlight markers and legend */}

      {phase === 'explore' && activeMap && (
        <div
          className={
            exploring && activePanel === 'sunlight'
              ? 'ss-legend-panel ss-panel-visible'
              : 'ss-legend-panel ss-panel-hidden'
          }
        >
          <SunlightSpots
            map={activeMap}
            time={time}
            onSelect={handleSpotSelection}
          />
        </div>
      )}

      {/* Time simulation */}

      {phase === 'explore' && (
        <div
          className={
            exploring && activePanel === 'time'
              ? 'ss-time-panel ss-panel-visible'
              : 'ss-time-panel ss-panel-hidden'
          }
        >
          <SunControls onTimeChange={setTime} />
        </div>
      )}

      {/* Selected sunlight location */}

      {phase === 'explore' && selectedSpot && (
        <SpotDetails
          spot={selectedSpot}
          userPosition={userPosition}
          mode={navigationMode}
          gpsAccuracy={gpsAccuracy}
          onStartNavigation={startNavigation}
          onClose={() => setSelectedSpot(null)}
        />
      )}

      {/* Navigation */}

      {phase === 'navigation' && activeMap && route && destination && (
        <Navigation
          map={activeMap}
          route={route}
          destination={destination}
          userPosition={userPosition}
          gpsAccuracy={gpsAccuracy}
          onDemoMove={handleDemoMove}
          onCancel={cancelNavigation}
          onArrive={handleArrival}
        />
      )}

      {/* Arrival screen */}

      {phase === 'arrival' && destination && (
        <Arrival
          destination={destination}
          userPosition={userPosition}
          mode={navigationMode}
          gpsAccuracy={gpsAccuracy}
          predictedAt={predictedAt}
          onFindAnother={findAnotherSpot}
          onFinish={handleFinishSession}
        />
      )}

      {/* Feedback screen */}

      {phase === 'feedback' && destination && (
        <Feedback
          destination={destination}
          timeSpent={timeSpent}
          mode={navigationMode}
          onClose={closeFeedback}
        />
      )}

      {/* Notifications */}

      {notification && (
        <div
          role="status"
          style={{
            position: 'fixed',

            top: phase === 'navigation' ? '35%' : '25px',

            left: '50%',

            transform: 'translateX(-50%)',

            background: '#0f172af5',

            color: notification.includes('denied')
              ? '#f87171'
              : notification.includes('approved')
              ? '#4ade80'
              : '#fbbf24',

            padding: '15px 22px',

            borderRadius: '16px',

            fontSize: '14px',

            fontWeight: 600,

            fontFamily: 'Arial, sans-serif',

            boxShadow: '0 10px 35px #0004',

            border: '1px solid #ffffff20',

            zIndex: 10000,

            maxWidth: '85vw',

            textAlign: 'center',

            pointerEvents: 'none',
          }}
        >
          {notification}
        </div>
      )}
    </>
  );
}
