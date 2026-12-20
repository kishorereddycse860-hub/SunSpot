import {
  forwardRef,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
} from 'react';

import * as THREE from 'three';

import * as maplibregl from 'maplibre-gl';

import { createAvatar } from './Avatar';

import type { Coordinate } from './sunlightFinder';

import type { NavigationMode } from './navigationEngine';

interface Props {
  map: maplibregl.Map;

  navigating?: boolean;

  hidden?: boolean;

  onPositionChange?: (
    position: Coordinate,
    accuracy: number,
    mode: NavigationMode
  ) => void;

  onModeChange?: (mode: NavigationMode) => void;
}

// Functions accessible from SunMap

export interface AvatarHandle {
  moveAvatar: (position: Coordinate, bearing: number, speed: number) => void;

  stopAvatar: () => void;

  getPosition: () => Coordinate;

  getMode: () => NavigationMode;

  getAccuracy: () => number;

  centerAvatar: () => void;
}

const AvatarControls = forwardRef<AvatarHandle, Props>(function AvatarControls(
  { map, navigating = false, hidden = false, onPositionChange, onModeChange },
  ref
) {
  const [mode, setMode] = useState<NavigationMode>('demo');

  const [activity, setActivity] = useState('Standing');

  const [message, setMessage] = useState('');

  const modeRef = useRef<NavigationMode>('demo');

  const navigatingRef = useRef(false);

  const hiddenRef = useRef(false);

  const positionRef = useRef({
    lng: map.getCenter().lng,
    lat: map.getCenter().lat,
  });

  const speedRef = useRef(0);

  const directionRef = useRef(0);

  const accuracyRef = useRef<number>(Infinity);

  const positionCallbackRef = useRef(onPositionChange);

  const modeCallbackRef = useRef(onModeChange);

  const keysRef = useRef(new Set<string>());

  // Keep callbacks updated

  useEffect(() => {
    positionCallbackRef.current = onPositionChange;

    modeCallbackRef.current = onModeChange;
  }, [onPositionChange, onModeChange]);

  // Navigation control

  useEffect(() => {
    navigatingRef.current = navigating;

    hiddenRef.current = hidden;

    keysRef.current.clear();

    if (modeRef.current === 'demo') {
      speedRef.current = 0;
    }
  }, [navigating, hidden]);

  // Return current avatar location

  function getCurrentPosition(): Coordinate {
    return [positionRef.current.lng, positionRef.current.lat];
  }

  // Share avatar position

  function reportPosition() {
    positionCallbackRef.current?.(
      getCurrentPosition(),
      accuracyRef.current,
      modeRef.current
    );
  }

  // Center camera on avatar

  function centerAvatar() {
    map.flyTo({
      center: getCurrentPosition(),
      zoom: 18,
      pitch: 60,
      duration: 1200,
    });
  }

  // Navigation integration

  useImperativeHandle(
    ref,
    () => ({
      moveAvatar(position: Coordinate, bearing: number, speed: number) {
        if (modeRef.current !== 'demo') {
          return;
        }

        positionRef.current = {
          lng: position[0],
          lat: position[1],
        };

        directionRef.current = (bearing * Math.PI) / 180;

        speedRef.current = Math.max(0, speed);
      },

      stopAvatar() {
        speedRef.current = 0;

        keysRef.current.clear();

        reportPosition();
      },

      getPosition() {
        return getCurrentPosition();
      },

      getMode() {
        return modeRef.current;
      },

      getAccuracy() {
        return accuracyRef.current;
      },

      centerAvatar() {
        centerAvatar();
      },
    }),
    [map]
  );

  // Create 3D human avatar

  useEffect(() => {
    const scene = new THREE.Scene();

    const camera = new THREE.PerspectiveCamera(35, 1, 0.1, 100);

    camera.position.set(0, 2.3, 4.2);

    camera.lookAt(0, 1, 0);

    const renderer = new THREE.WebGLRenderer({
      alpha: true,
      antialias: true,
    });

    renderer.setSize(100, 100);

    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

    renderer.setClearColor(0x000000, 0);

    const element = document.createElement('div');

    element.style.width = '100px';

    element.style.height = '100px';

    element.style.pointerEvents = 'none';

    element.style.zIndex = '5';

    element.appendChild(renderer.domElement);

    // Ambient lighting

    const ambientLight = new THREE.AmbientLight(0xffffff, 1.8);

    scene.add(ambientLight);

    // Sunlight lighting

    const sunlight = new THREE.DirectionalLight(0xfff1cf, 2.2);

    sunlight.position.set(4, 8, 5);

    scene.add(sunlight);

    // Create character

    const avatar = createAvatar();

    scene.add(avatar.character);

    // Ground location indicator

    const ring = new THREE.Mesh(
      new THREE.RingGeometry(0.37, 0.46, 48),

      new THREE.MeshBasicMaterial({
        color: 0x3b82f6,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.85,
      })
    );

    ring.rotation.x = -Math.PI / 2;

    ring.position.y = 0.01;

    scene.add(ring);

    // Attach avatar to map

    const marker = new maplibregl.Marker({
      element,
      anchor: 'bottom',
    })
      .setLngLat([positionRef.current.lng, positionRef.current.lat])
      .addTo(map);

    const keys = keysRef.current;

    const validKeys = [
      'w',
      'a',
      's',
      'd',
      'arrowup',
      'arrowdown',
      'arrowleft',
      'arrowright',
      'shift',
    ];

    // Keyboard movement

    const keyDown = (event: KeyboardEvent) => {
      if (
        modeRef.current !== 'demo' ||
        navigatingRef.current ||
        hiddenRef.current
      ) {
        return;
      }

      const target = event.target as HTMLElement;

      if (
        target.tagName === 'INPUT' ||
        target.tagName === 'TEXTAREA' ||
        target.tagName === 'SELECT' ||
        target.isContentEditable
      ) {
        return;
      }

      const key = event.key.toLowerCase();

      if (validKeys.includes(key)) {
        event.preventDefault();

        keys.add(key);
      }
    };

    const keyUp = (event: KeyboardEvent) => {
      keys.delete(event.key.toLowerCase());
    };

    const clearKeys = () => {
      keys.clear();
    };

    window.addEventListener('keydown', keyDown);

    window.addEventListener('keyup', keyUp);

    window.addEventListener('blur', clearKeys);

    const keyboardEnabled = map.keyboard.isEnabled();

    map.keyboard.disable();

    let previousTime = performance.now();

    let previousActivity = '';

    let frame = 0;

    let lastCameraUpdate = 0;

    let lastPositionUpdate = 0;

    let previousLng = Infinity;

    let previousLat = Infinity;

    // Main animation loop

    function animate(now: number) {
      const delta = Math.min((now - previousTime) / 1000, 0.05);

      previousTime = now;

      // Manual movement in demo mode

      if (
        modeRef.current === 'demo' &&
        !navigatingRef.current &&
        !hiddenRef.current
      ) {
        let x = 0;

        let y = 0;

        // Forward

        if (keys.has('w') || keys.has('arrowup')) {
          y += 1;
        }

        // Backward

        if (keys.has('s') || keys.has('arrowdown')) {
          y -= 1;
        }

        // Left

        if (keys.has('a') || keys.has('arrowleft')) {
          x -= 1;
        }

        // Right

        if (keys.has('d') || keys.has('arrowright')) {
          x += 1;
        }

        const moving = x !== 0 || y !== 0;

        speedRef.current = moving ? (keys.has('shift') ? 5 : 1.8) : 0;

        if (moving) {
          const bearing = (map.getBearing() * Math.PI) / 180;

          const angle = Math.atan2(x, y) + bearing;

          directionRef.current = angle;

          const distance = speedRef.current * delta;

          const latitude = positionRef.current.lat;

          const latitudeScale = Math.max(
            0.01,
            Math.cos((latitude * Math.PI) / 180)
          );

          positionRef.current.lng +=
            (Math.sin(angle) * distance) / (111320 * latitudeScale);

          positionRef.current.lat += (Math.cos(angle) * distance) / 111320;
        }
      }

      const speed = speedRef.current;

      // Character activity

      const currentActivity =
        speed > 2.5 ? 'Running' : speed > 0.25 ? 'Walking' : 'Standing';

      if (currentActivity !== previousActivity) {
        previousActivity = currentActivity;

        setActivity(currentActivity);
      }

      const position = positionRef.current;

      // Update map marker

      if (position.lng !== previousLng || position.lat !== previousLat) {
        marker.setLngLat([position.lng, position.lat]);
      }

      // Automatic avatar rotation

      avatar.character.rotation.y =
        Math.PI - directionRef.current + (map.getBearing() * Math.PI) / 180;

      // Character animation

      avatar.animate(delta, speed);

      // Ground indicator colors

      if (navigatingRef.current) {
        ring.material.color.setHex(0x22c55e);
      } else if (modeRef.current === 'gps') {
        ring.material.color.setHex(0x3b82f6);
      } else {
        ring.material.color.setHex(0xfbbf24);
      }

      // Ground indicator pulse

      const pulse = 1 + Math.sin(now * 0.004) * 0.08;

      ring.scale.set(pulse, pulse, 1);

      // Report current avatar location

      if (now - lastPositionUpdate > 200) {
        lastPositionUpdate = now;

        if (position.lng !== previousLng || position.lat !== previousLat) {
          previousLng = position.lng;

          previousLat = position.lat;

          positionCallbackRef.current?.(
            [position.lng, position.lat],
            accuracyRef.current,
            modeRef.current
          );
        }
      }

      // Follow character during exploration

      if (
        !navigatingRef.current &&
        !hiddenRef.current &&
        speed > 0.25 &&
        now - lastCameraUpdate > 300
      ) {
        lastCameraUpdate = now;

        map.easeTo({
          center: [position.lng, position.lat],

          duration: 300,

          essential: true,
        });
      }

      // Render character

      renderer.render(scene, camera);

      frame = requestAnimationFrame(animate);
    }

    frame = requestAnimationFrame(animate);

    // Cleanup

    return () => {
      cancelAnimationFrame(frame);

      window.removeEventListener('keydown', keyDown);

      window.removeEventListener('keyup', keyUp);

      window.removeEventListener('blur', clearKeys);

      keys.clear();

      if (keyboardEnabled) {
        map.keyboard.enable();
      }

      marker.remove();

      avatar.dispose();

      ring.geometry.dispose();

      ring.material.dispose();

      renderer.dispose();
    };
  }, [map]);

  // GPS tracking and mode switching

  useEffect(() => {
    modeRef.current = mode;

    speedRef.current = 0;

    keysRef.current.clear();

    accuracyRef.current = Infinity;

    modeCallbackRef.current?.(mode);

    positionCallbackRef.current?.(
      [positionRef.current.lng, positionRef.current.lat],
      Infinity,
      mode
    );

    if (mode !== 'gps') {
      setMessage('');

      return;
    }

    if (!navigator.geolocation) {
      setMessage('GPS is unavailable');

      return;
    }

    setMessage('Getting your location...');

    let firstLocation = true;

    let active = true;

    let stopTimer: number | undefined;

    let staleTimer: number | undefined;

    const watchId = navigator.geolocation.watchPosition(
      (position) => {
        if (!active) return;

        const { latitude, longitude, speed, heading, accuracy } =
          position.coords;

        positionRef.current = {
          lng: longitude,
          lat: latitude,
        };

        accuracyRef.current = accuracy;

        speedRef.current = Math.max(0, speed ?? 0);

        // GPS direction

        if (heading !== null && Number.isFinite(heading)) {
          directionRef.current = (heading * Math.PI) / 180;
        }

        // GPS accuracy information

        setMessage(`GPS accuracy: ±${Math.round(accuracy)} m`);

        // Share live GPS coordinates

        positionCallbackRef.current?.([longitude, latitude], accuracy, 'gps');

        // Center on initial GPS reading

        if (firstLocation) {
          if (!navigatingRef.current && !hiddenRef.current) {
            map.flyTo({
              center: [longitude, latitude],

              zoom: 18,

              pitch: 60,

              duration: 1800,
            });
          }

          firstLocation = false;
        }

        // Stop walking animation
        // when movement updates stop

        window.clearTimeout(stopTimer);

        stopTimer = window.setTimeout(() => {
          speedRef.current = 0;
        }, 5000);

        // Mark old GPS readings as stale

        window.clearTimeout(staleTimer);

        staleTimer = window.setTimeout(() => {
          if (!active) return;

          accuracyRef.current = Infinity;

          setMessage('Waiting for fresh GPS data');

          positionCallbackRef.current?.(
            [positionRef.current.lng, positionRef.current.lat],
            Infinity,
            'gps'
          );
        }, 30000);
      },

      (error) => {
        if (!active) return;

        speedRef.current = 0;

        accuracyRef.current = Infinity;

        if (error.code === 1) {
          setMessage('Location permission denied');
        } else if (error.code === 2) {
          setMessage('Location unavailable');
        } else {
          setMessage('Waiting for GPS signal');
        }

        positionCallbackRef.current?.(
          [positionRef.current.lng, positionRef.current.lat],
          Infinity,
          'gps'
        );
      },

      {
        enableHighAccuracy: true,

        maximumAge: 1000,

        timeout: 15000,
      }
    );

    return () => {
      active = false;

      navigator.geolocation.clearWatch(watchId);

      window.clearTimeout(stopTimer);

      window.clearTimeout(staleTimer);
    };
  }, [mode, map]);

  // Switch to demo mode

  function enableDemoMode() {
    if (navigating) return;

    speedRef.current = 0;

    keysRef.current.clear();

    setMode('demo');
  }

  // Switch to live GPS mode

  function enableGPSMode() {
    if (navigating) return;

    speedRef.current = 0;

    keysRef.current.clear();

    setMode('gps');
  }

  // Move avatar to map center

  function moveHere() {
    if (navigating) return;

    const center = map.getCenter();

    positionRef.current = {
      lng: center.lng,
      lat: center.lat,
    };

    speedRef.current = 0;

    directionRef.current = 0;

    accuracyRef.current = Infinity;

    keysRef.current.clear();

    modeRef.current = 'demo';

    setMode('demo');

    reportPosition();
  }

  // Hide control panel during navigation
  // while keeping the 3D character active

  if (hidden || navigating) {
    return null;
  }

  // Shared button design

  const buttonStyle = {
    width: '100%',
    padding: '11px',
    border: 'none',
    borderRadius: '12px',
    marginBottom: '8px',
    cursor: 'pointer',
    fontWeight: 'bold',
    fontSize: '13px',
    transition: 'background 0.2s',
  };

  return (
    <div
      style={{
        position: 'fixed',

        right: '18px',

        top: '190px',

        background: 'rgba(15,23,42,0.96)',

        color: 'white',

        padding: '17px',

        borderRadius: '20px',

        zIndex: 100,

        width: '190px',

        maxWidth: '45vw',

        boxShadow: '0 10px 35px #0004',

        fontFamily: 'Arial, sans-serif',

        boxSizing: 'border-box',

        backdropFilter: 'blur(15px)',

        border: '1px solid #334155',
      }}
    >
      {/* Avatar heading */}

      <div
        style={{
          fontWeight: 'bold',

          color: '#fbbf24',

          marginBottom: '13px',

          fontSize: '17px',
        }}
      >
        🚶 My Avatar
      </div>

      {/* Movement status */}

      <div
        style={{
          fontSize: '13px',

          marginBottom: '15px',

          display: 'flex',

          alignItems: 'center',

          justifyContent: 'center',

          gap: '7px',
        }}
      >
        <div
          style={{
            width: '9px',

            height: '9px',

            borderRadius: '50%',

            background:
              activity === 'Running'
                ? '#f97316'
                : activity === 'Walking'
                ? '#22c55e'
                : '#94a3b8',
          }}
        />

        {activity}
      </div>

      {/* Demo mode */}

      <button
        onClick={enableDemoMode}
        style={{
          ...buttonStyle,

          background: mode === 'demo' ? '#fbbf24' : '#334155',

          color: mode === 'demo' ? '#111827' : 'white',
        }}
      >
        🎮 Demo Mode
      </button>

      {/* GPS mode */}

      <button
        onClick={enableGPSMode}
        style={{
          ...buttonStyle,

          background: mode === 'gps' ? '#16a34a' : '#334155',

          color: 'white',
        }}
      >
        📍 Live GPS
      </button>

      {/* Find current avatar */}

      <button
        onClick={centerAvatar}
        style={{
          ...buttonStyle,

          background: '#2563eb',

          color: 'white',
        }}
      >
        🎯 Find Me
      </button>

      {/* Move avatar to map center */}

      <button
        onClick={moveHere}
        style={{
          ...buttonStyle,

          background: '#475569',

          color: 'white',
        }}
      >
        Move Here
      </button>

      {/* Mode information */}

      <div
        style={{
          fontSize: '12px',

          color: '#cbd5e1',

          marginTop: '12px',

          lineHeight: 1.8,

          borderTop: '1px solid #334155',

          paddingTop: '12px',
        }}
      >
        {mode === 'demo' ? (
          <>
            <div>WASD — Move</div>

            <div>Shift — Run</div>

            <div>Arrow keys — Move</div>
          </>
        ) : (
          <div
            style={{
              color: '#cbd5e1',

              fontSize: '12px',

              lineHeight: 1.6,
            }}
          >
            {message}
          </div>
        )}
      </div>
    </div>
  );
});

export default AvatarControls;
