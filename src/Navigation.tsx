import { useEffect, useRef, useState } from 'react';

import * as maplibregl from 'maplibre-gl';

import * as turf from '@turf/turf';

import {
  Navigation as NavigationIcon,
  Clock,
  Footprints,
  Pause,
  Play,
  X,
  Flag,
  MapPin,
  LocateFixed,
} from 'lucide-react';

import {
  navigationDistance,
  moveTowards,
  calculateBearing,
  checkArrival,
  getNavigationProgress,
  formatDistance,
  formatDuration,
} from './navigationEngine';

import type { NavigationRoute } from './navigationEngine';

import type { Coordinate, SunSpot } from './sunlightFinder';

interface Props {
  map: maplibregl.Map;

  route: NavigationRoute;

  destination: SunSpot;

  userPosition: Coordinate;

  gpsAccuracy?: number;

  onDemoMove: (position: Coordinate, bearing: number, speed: number) => void;

  onCancel: () => void;

  onArrive: () => void;
}

export default function Navigation({
  map,
  route,
  destination,
  userPosition,
  gpsAccuracy = Infinity,
  onDemoMove,
  onCancel,
  onArrive,
}: Props) {
  const [paused, setPaused] = useState(false);

  const [following, setFollowing] = useState(true);

  const [nearDestination, setNearDestination] = useState(false);

  const [offRoute, setOffRoute] = useState(false);

  const [remainingDistance, setRemainingDistance] = useState(route.distance);

  const [demoPosition, setDemoPosition] = useState<Coordinate>(
    route.coordinates[0] ?? userPosition
  );

  const positionRef = useRef<Coordinate>(route.coordinates[0] ?? userPosition);

  const segmentRef = useRef(1);

  const arrivedRef = useRef(false);

  const lastBearingRef = useRef(0);

  const onDemoMoveRef = useRef(onDemoMove);

  const onArriveRef = useRef(onArrive);

  const lastCameraUpdate = useRef(0);

  const isDemo = route.mode === 'demo';

  const currentPosition = isDemo ? demoPosition : userPosition;

  useEffect(() => {
    onDemoMoveRef.current = onDemoMove;
    onArriveRef.current = onArrive;
  }, [onDemoMove, onArrive]);

  // Initialize navigation route

  useEffect(() => {
    if (route.coordinates.length < 2) {
      return;
    }

    arrivedRef.current = false;

    segmentRef.current = 1;

    positionRef.current = route.coordinates[0];

    setDemoPosition(route.coordinates[0]);

    setRemainingDistance(route.distance);

    setNearDestination(false);

    setOffRoute(false);

    setPaused(false);

    const routeSource = 'sunspot-route';

    const routeOutline = 'sunspot-route-outline';

    const routeLayer = 'sunspot-route-line';

    // Create route coordinates

    const routeData = turf.lineString(route.coordinates);

    if (!map.getSource(routeSource)) {
      map.addSource(routeSource, {
        type: 'geojson',
        data: routeData,
      });
    } else {
      const source = map.getSource(routeSource) as maplibregl.GeoJSONSource;

      source.setData(routeData);
    }

    // Navigation route border

    if (!map.getLayer(routeOutline)) {
      map.addLayer({
        id: routeOutline,

        type: 'line',

        source: routeSource,

        layout: {
          'line-join': 'round',
          'line-cap': 'round',
        },

        paint: {
          'line-color': '#ffffff',
          'line-width': 12,
          'line-opacity': 0.9,
        },
      });
    }

    // Highlighted navigation route

    if (!map.getLayer(routeLayer)) {
      map.addLayer({
        id: routeLayer,

        type: 'line',

        source: routeSource,

        layout: {
          'line-join': 'round',
          'line-cap': 'round',
        },

        paint: {
          'line-color': isDemo ? '#8b5cf6' : '#2563eb',

          'line-width': 7,

          'line-opacity': 0.95,

          'line-dasharray': isDemo ? [2, 1] : [1, 0],
        },
      });
    }

    // Destination marker

    const element = document.createElement('div');

    element.style.width = '44px';
    element.style.height = '44px';

    element.style.background = 'linear-gradient(135deg,#fbbf24,#f97316)';

    element.style.borderRadius = '50% 50% 50% 5px';

    element.style.border = '4px solid white';

    element.style.display = 'flex';

    element.style.alignItems = 'center';

    element.style.justifyContent = 'center';

    element.style.fontSize = '23px';

    element.style.boxShadow = '0 8px 25px rgba(0,0,0,0.35)';

    element.style.pointerEvents = 'none';

    element.textContent = '🏁';

    const destinationMarker = new maplibregl.Marker({
      element,
      anchor: 'bottom',
    })
      .setLngLat(destination.coordinates)
      .addTo(map);

    // Show complete route

    const bounds = new maplibregl.LngLatBounds();

    route.coordinates.forEach((coordinate) => {
      bounds.extend(coordinate);
    });

    bounds.extend(destination.coordinates);

    map.fitBounds(bounds, {
      padding: 90,
      maxZoom: 18,
      duration: 1400,
    });

    return () => {
      destinationMarker.remove();

      if (!map.getStyle()) return;

      if (map.getLayer(routeLayer)) {
        map.removeLayer(routeLayer);
      }

      if (map.getLayer(routeOutline)) {
        map.removeLayer(routeOutline);
      }

      if (map.getSource(routeSource)) {
        map.removeSource(routeSource);
      }
    };
  }, [map, route, destination, isDemo]);

  // Automatic avatar movement in demo mode

  useEffect(() => {
    if (!isDemo) return;

    if (route.coordinates.length < 2) {
      return;
    }

    if (paused) {
      onDemoMoveRef.current(positionRef.current, lastBearingRef.current, 0);

      return;
    }

    let frame = 0;

    let previousTime = performance.now();

    let previousUpdate = 0;

    const simulationSpeed = 6;

    function animate(now: number) {
      if (arrivedRef.current) return;

      const delta = Math.min((now - previousTime) / 1000, 0.1);

      previousTime = now;

      let current = positionRef.current;

      let movement = simulationSpeed * delta;

      // Follow route segments

      while (movement > 0 && segmentRef.current < route.coordinates.length) {
        const target = route.coordinates[segmentRef.current];

        const distance = navigationDistance(current, target);

        if (distance < 0.01) {
          current = target;

          segmentRef.current++;

          continue;
        }

        lastBearingRef.current = calculateBearing(current, target);

        if (movement >= distance) {
          current = target;

          movement -= distance;

          segmentRef.current++;
        } else {
          current = moveTowards(current, target, movement);

          movement = 0;
        }
      }

      positionRef.current = current;

      // Move the existing avatar

      onDemoMoveRef.current(current, lastBearingRef.current, simulationSpeed);

      // Update dashboard

      if (now - previousUpdate > 100) {
        previousUpdate = now;

        setDemoPosition([...current]);

        let remaining = 0;

        if (segmentRef.current < route.coordinates.length) {
          remaining = navigationDistance(
            current,
            route.coordinates[segmentRef.current]
          );

          for (
            let i = segmentRef.current;
            i < route.coordinates.length - 1;
            i++
          ) {
            remaining += navigationDistance(
              route.coordinates[i],
              route.coordinates[i + 1]
            );
          }
        }

        setRemainingDistance(remaining);
      }

      // Check destination arrival

      if (segmentRef.current >= route.coordinates.length) {
        arrivedRef.current = true;

        setRemainingDistance(0);

        setDemoPosition([...current]);

        onDemoMoveRef.current(current, lastBearingRef.current, 0);

        onArriveRef.current();

        return;
      }

      frame = requestAnimationFrame(animate);
    }

    frame = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(frame);

      onDemoMoveRef.current(positionRef.current, lastBearingRef.current, 0);
    };
  }, [isDemo, paused, route]);

  // Live GPS navigation

  useEffect(() => {
    if (isDemo || paused) return;

    if (route.coordinates.length < 2) {
      return;
    }

    const routeLine = turf.lineString(route.coordinates);

    const nearest = turf.nearestPointOnLine(
      routeLine,
      turf.point(userPosition),
      {
        units: 'meters',
      }
    );

    const traveled = Number(nearest.properties.location ?? 0);

    const distanceFromRoute = Number(nearest.properties.dist ?? 0);

    const remaining = Math.max(0, route.distance - traveled);

    const directDistance = navigationDistance(
      userPosition,
      destination.coordinates
    );

    setRemainingDistance(Math.max(remaining, directDistance));

    setOffRoute(gpsAccuracy <= 25 && distanceFromRoute > 30);

    const nearby = checkArrival(
      userPosition,
      destination.coordinates,
      'gps',
      gpsAccuracy
    );

    setNearDestination(nearby);
  }, [userPosition, destination, route, gpsAccuracy, isDemo, paused]);

  // Follow the moving avatar

  useEffect(() => {
    if (!following || paused) {
      return;
    }

    const now = performance.now();

    if (now - lastCameraUpdate.current < 500) {
      return;
    }

    lastCameraUpdate.current = now;

    map.easeTo({
      center: currentPosition,
      zoom: 18,
      pitch: 60,
      duration: 500,
      essential: true,
    });
  }, [map, currentPosition, following, paused]);

  // Stop following when user drags map

  useEffect(() => {
    function stopFollowing() {
      setFollowing(false);
    }

    map.on('dragstart', stopFollowing);

    return () => {
      map.off('dragstart', stopFollowing);
    };
  }, [map]);

  // Recenter camera

  function recenter() {
    setFollowing(true);

    map.flyTo({
      center: currentPosition,
      zoom: 18,
      pitch: 60,
      duration: 900,
    });
  }

  // Confirm arrival

  function confirmArrival() {
    if (arrivedRef.current) return;

    arrivedRef.current = true;

    setRemainingDistance(0);

    onArrive();
  }

  const progress = getNavigationProgress(
    route.distance,
    remainingDistance,
    arrivedRef.current
  );

  return (
    <>
      {/* Navigation header */}

      <div
        style={{
          position: 'fixed',
          top: '20px',
          left: '50%',
          transform: 'translateX(-50%)',
          width: 'min(90vw,420px)',
          background: 'linear-gradient(135deg,#0f172a,#1e293b)',
          padding: '18px',
          color: 'white',
          borderRadius: '22px',
          boxShadow: '0 12px 35px #0004',
          zIndex: 3000,
          boxSizing: 'border-box',
          fontFamily: 'Arial, sans-serif',
          border: '1px solid #334155',
          backdropFilter: 'blur(15px)',
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '12px',
          }}
        >
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '12px',
            }}
          >
            <div
              style={{
                background: isDemo ? '#7c3aed' : '#2563eb',
                padding: '13px',
                borderRadius: '15px',
                display: 'flex',
              }}
            >
              <NavigationIcon size={25} />
            </div>

            <div>
              <div
                style={{
                  fontSize: '18px',
                  fontWeight: 'bold',
                  color: '#fbbf24',
                }}
              >
                {isDemo ? 'Demo Navigation' : 'Live Navigation'}
              </div>

              <div
                style={{
                  fontSize: '12px',
                  color: '#cbd5e1',
                  marginTop: '5px',
                }}
              >
                {paused ? 'Navigation paused' : 'Moving towards SunSpot'}
              </div>
            </div>
          </div>

          <button
            onClick={onCancel}
            aria-label="Cancel navigation"
            style={{
              background: '#334155',
              border: 'none',
              color: 'white',
              padding: '10px',
              borderRadius: '50%',
              display: 'flex',
              cursor: 'pointer',
            }}
          >
            <X size={19} />
          </button>
        </div>

        {/* Destination details */}

        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            marginTop: '15px',
            fontSize: '14px',
          }}
        >
          <Flag size={17} color="#4ade80" />

          <span>{destination.name}</span>
        </div>

        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            marginTop: '10px',
            fontSize: '13px',
            color: '#fbbf24',
          }}
        >
          ☀️ Predicted sunlight:
          {destination.percentage === null
            ? ' Unknown'
            : ` ${destination.percentage}%`}
        </div>

        {isDemo && (
          <div
            style={{
              color: '#c4b5fd',
              fontSize: '12px',
              marginTop: '12px',
            }}
          >
            Virtual simulation only. This route may cross obstacles.
          </div>
        )}

        {!isDemo && (
          <div
            style={{
              fontSize: '12px',
              color: gpsAccuracy <= 15 ? '#4ade80' : '#fbbf24',
              marginTop: '10px',
            }}
          >
            GPS accuracy:{' '}
            {Number.isFinite(gpsAccuracy)
              ? `±${Math.round(gpsAccuracy)} m`
              : 'Waiting for GPS'}
          </div>
        )}

        {offRoute && (
          <div
            style={{
              background: '#7f1d1d',
              color: '#fecaca',
              padding: '10px',
              borderRadius: '10px',
              marginTop: '12px',
              fontSize: '13px',
            }}
          >
            You appear to be away from the route. Check your position.
          </div>
        )}
      </div>

      {/* Bottom navigation dashboard */}

      <div
        style={{
          position: 'fixed',
          bottom: '25px',
          left: '50%',
          transform: 'translateX(-50%)',
          width: 'min(92vw,500px)',
          background: 'rgba(15,23,42,0.98)',
          color: 'white',
          borderRadius: '24px',
          padding: '20px',
          boxSizing: 'border-box',
          boxShadow: '0 15px 40px #0005',
          zIndex: 3000,
          fontFamily: 'Arial, sans-serif',
          border: '1px solid #334155',
        }}
      >
        {/* Journey statistics */}

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: '1fr 1fr 1fr',
            gap: '10px',
            textAlign: 'center',
          }}
        >
          <div>
            <MapPin size={22} color="#60a5fa" />

            <div
              style={{
                fontSize: '20px',
                fontWeight: 'bold',
                marginTop: '7px',
              }}
            >
              {formatDistance(progress.remainingDistance)}
            </div>

            <div
              style={{
                color: '#94a3b8',
                fontSize: '12px',
                marginTop: '5px',
              }}
            >
              Remaining
            </div>
          </div>

          <div>
            <Footprints size={22} color="#4ade80" />

            <div
              style={{
                fontSize: '20px',
                fontWeight: 'bold',
                marginTop: '7px',
                color: '#4ade80',
              }}
            >
              {formatDuration(progress.remainingTime)}
            </div>

            <div
              style={{
                color: '#94a3b8',
                fontSize: '12px',
                marginTop: '5px',
              }}
            >
              Walking time
            </div>
          </div>

          <div>
            <Clock size={22} color="#fbbf24" />

            <div
              style={{
                fontSize: '18px',
                fontWeight: 'bold',
                marginTop: '7px',
              }}
            >
              {progress.estimatedArrival}
            </div>

            <div
              style={{
                color: '#94a3b8',
                fontSize: '12px',
                marginTop: '5px',
              }}
            >
              Est. arrival
            </div>
          </div>
        </div>

        {/* Journey progress */}

        <div
          style={{
            marginTop: '20px',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            fontSize: '13px',
          }}
        >
          <span>Journey progress</span>

          <strong
            style={{
              color: '#fbbf24',
            }}
          >
            {Math.round(progress.progress)}%
          </strong>
        </div>

        <div
          style={{
            width: '100%',
            height: '9px',
            background: '#334155',
            borderRadius: '20px',
            overflow: 'hidden',
            marginTop: '9px',
          }}
        >
          <div
            style={{
              width: `${progress.progress}%`,
              height: '100%',
              background: 'linear-gradient(90deg,#fbbf24,#22c55e)',
              borderRadius: '20px',
              transition: 'width 0.3s ease',
            }}
          />
        </div>

        {/* Navigation controls */}

        <div
          style={{
            display: 'flex',
            gap: '10px',
            marginTop: '18px',
          }}
        >
          <button
            onClick={() => setPaused(!paused)}
            style={{
              flex: 1,
              padding: '13px',
              background: '#fbbf24',
              color: '#111827',
              border: 'none',
              borderRadius: '13px',
              fontWeight: 'bold',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '7px',
              cursor: 'pointer',
            }}
          >
            {paused ? <Play size={18} /> : <Pause size={18} />}

            {paused ? 'Resume' : 'Pause'}
          </button>

          <button
            onClick={recenter}
            aria-label="Recenter camera"
            style={{
              padding: '13px',
              background: '#2563eb',
              color: 'white',
              border: 'none',
              borderRadius: '13px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer',
            }}
          >
            <LocateFixed size={20} />
          </button>

          <button
            onClick={onCancel}
            style={{
              flex: 1,
              padding: '13px',
              background: '#dc2626',
              color: 'white',
              border: 'none',
              borderRadius: '13px',
              fontWeight: 'bold',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '7px',
              cursor: 'pointer',
            }}
          >
            <X size={18} />
            End
          </button>
        </div>

        {/* Manual arrival confirmation */}

        {!isDemo && (
          <button
            onClick={confirmArrival}
            style={{
              width: '100%',
              marginTop: '12px',
              background: nearDestination ? '#16a34a' : '#334155',
              color: 'white',
              border: 'none',
              padding: '13px',
              borderRadius: '13px',
              cursor: 'pointer',
              fontWeight: 'bold',
            }}
          >
            {nearDestination
              ? '🏁 Confirm Arrival'
              : 'I Have Reached the Location'}
          </button>
        )}
      </div>
    </>
  );
}
