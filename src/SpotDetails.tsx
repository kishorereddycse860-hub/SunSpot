import { useEffect, useState } from 'react';

import {
  Sun,
  CloudSun,
  Moon,
  MapPin,
  Clock,
  Navigation,
  Heart,
  Share2,
  X,
  Footprints,
  Timer,
  Play,
  AlertTriangle,
  LocateFixed,
} from 'lucide-react';

import type { Coordinate, SunSpot } from './sunlightFinder';

import {
  navigationDistance,
  walkingTime,
  estimatedArrivalTime,
  formatDistance,
} from './navigationEngine';

import type { NavigationMode } from './navigationEngine';

interface Props {
  spot: SunSpot;

  onClose: () => void;

  userPosition?: Coordinate;

  mode?: NavigationMode;

  gpsAccuracy?: number;

  onStartNavigation?: (spot: SunSpot, mode: NavigationMode) => void;
}

export default function SpotDetails({
  spot,
  onClose,
  userPosition,
  mode = 'demo',
  gpsAccuracy = Infinity,
  onStartNavigation,
}: Props) {
  const [saved, setSaved] = useState(false);

  const [message, setMessage] = useState('');

  const percentage = spot.percentage ?? 0;

  const latitude = spot.coordinates[1];

  const longitude = spot.coordinates[0];

  const isWalkingPoint = spot.name.startsWith('Sunny Path');

  const favoriteKey = latitude.toFixed(6) + ',' + longitude.toFixed(6);

  // Calculate distance from avatar

  const distance = userPosition
    ? navigationDistance(userPosition, spot.coordinates)
    : spot.distance;

  // Calculate walking time

  const walkingMinutes = walkingTime(distance);

  // Estimated arrival time

  const arrivalTime = estimatedArrivalTime(walkingMinutes);

  // Sunlight remaining after arrival

  const sunlightAfterArrival =
    spot.remainingMinutes === null
      ? null
      : Math.max(0, spot.remainingMinutes - walkingMinutes);

  // Check saved locations

  useEffect(() => {
    try {
      const favorites = JSON.parse(
        localStorage.getItem('sunspot-favorites') || '[]'
      );

      if (Array.isArray(favorites)) {
        setSaved(
          favorites.some((item: { key: string }) => item.key === favoriteKey)
        );
      }
    } catch {
      setSaved(false);
    }

    setMessage('');
  }, [favoriteKey]);

  // Sunlight classification

  function getCondition() {
    if (spot.percentage === null) {
      return 'Insufficient Data';
    }

    if (percentage >= 80) {
      return 'Excellent Sunlight';
    }

    if (percentage >= 60) {
      return 'Moderate Sunlight';
    }

    if (percentage >= 30) {
      return 'Limited Sunlight';
    }

    return 'Low Sunlight';
  }

  // Dynamic sunlight icon

  function getIcon() {
    if (spot.percentage === null) {
      return <CloudSun size={32} />;
    }

    if (percentage >= 60) {
      return <Sun size={32} />;
    }

    if (percentage > 0) {
      return <CloudSun size={32} />;
    }

    return <Moon size={32} />;
  }

  // Save favorite locations

  function toggleFavorite() {
    try {
      const stored = JSON.parse(
        localStorage.getItem('sunspot-favorites') || '[]'
      );

      let favorites = Array.isArray(stored) ? stored : [];

      if (saved) {
        favorites = favorites.filter(
          (item: { key: string }) => item.key !== favoriteKey
        );

        setMessage('Removed from favorites');
      } else {
        favorites.push({
          key: favoriteKey,

          name: spot.name,

          latitude,

          longitude,

          savedAt: new Date().toISOString(),
        });

        setMessage('Location saved successfully');
      }

      localStorage.setItem('sunspot-favorites', JSON.stringify(favorites));

      setSaved(!saved);
    } catch {
      setMessage('Unable to save location');
    }
  }

  // Share location

  async function shareLocation() {
    const url =
      'https://www.google.com/maps/search/' +
      `?api=1&query=${latitude},${longitude}`;

    try {
      if (navigator.share) {
        await navigator.share({
          title: 'SunSpot Location',

          text: 'Check this location on SunSpot!',

          url,
        });
      } else {
        await navigator.clipboard.writeText(url);

        setMessage('Location link copied!');
      }
    } catch {
      setMessage('Sharing cancelled or unavailable');
    }
  }

  // Start virtual navigation

  function startDemoNavigation() {
    if (!onStartNavigation) {
      setMessage('Navigation integration pending.');

      return;
    }

    if (mode !== 'demo') {
      setMessage('Switch to Demo Mode first.');

      return;
    }

    onStartNavigation(spot, 'demo');
  }

  // Start real GPS navigation

  function startLiveNavigation() {
    if (!onStartNavigation) {
      setMessage('Navigation integration pending.');

      return;
    }

    if (mode !== 'gps') {
      setMessage('Please enable Live GPS first.');

      return;
    }

    if (!userPosition || !Number.isFinite(gpsAccuracy)) {
      setMessage('Waiting for your GPS location.');

      return;
    }

    if (!isWalkingPoint) {
      setMessage('Pedestrian access is unverified.');

      return;
    }

    onStartNavigation(spot, 'gps');
  }

  // Common information card style

  const cardStyle = {
    background: '#1e293b',

    padding: '14px',

    borderRadius: '16px',

    minWidth: 0,

    border: '1px solid #334155',
  };

  const labelStyle = {
    fontSize: '12px',

    color: '#94a3b8',

    marginTop: '8px',
  };

  const valueStyle = {
    fontSize: '19px',

    fontWeight: 'bold',

    marginTop: '6px',
  };

  return (
    <div
      style={{
        position: 'fixed',

        inset: 0,

        background: 'rgba(0,0,0,0.35)',

        backdropFilter: 'blur(5px)',

        display: 'flex',

        justifyContent: 'center',

        alignItems: 'center',

        zIndex: 5000,

        padding: '16px',

        boxSizing: 'border-box',
      }}
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="SunSpot location details"
        onClick={(event) => event.stopPropagation()}
        style={{
          background: 'linear-gradient(145deg,#0f172a,#111c32)',

          color: 'white',

          width: '420px',

          maxWidth: '100%',

          maxHeight: '92vh',

          overflowY: 'auto',

          borderRadius: '26px',

          padding: '24px',

          boxSizing: 'border-box',

          boxShadow: '0 25px 80px #0006',

          border: '1px solid #334155',

          fontFamily: 'Arial, sans-serif',

          textAlign: 'left',
        }}
      >
        {/* Header */}

        <div
          style={{
            display: 'flex',

            justifyContent: 'space-between',

            alignItems: 'center',

            marginBottom: '18px',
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
                background: `${spot.color}25`,

                color: spot.color,

                padding: '12px',

                borderRadius: '16px',

                display: 'flex',
              }}
            >
              {getIcon()}
            </div>

            <div>
              <div
                style={{
                  fontSize: '21px',

                  fontWeight: 'bold',

                  color: '#fbbf24',
                }}
              >
                SunSpot
              </div>

              <div
                style={{
                  fontSize: '13px',

                  color: '#94a3b8',

                  marginTop: '5px',
                }}
              >
                Location Details
              </div>
            </div>
          </div>

          <button
            onClick={onClose}
            aria-label="Close"
            style={{
              background: '#334155',

              color: 'white',

              border: 'none',

              borderRadius: '50%',

              padding: '10px',

              cursor: 'pointer',

              display: 'flex',
            }}
          >
            <X size={18} />
          </button>
        </div>

        {/* Sunlight percentage */}

        <div
          style={{
            background: `${spot.color}12`,

            border: `1px solid ${spot.color}55`,

            borderRadius: '20px',

            padding: '18px',

            marginBottom: '16px',
          }}
        >
          <div
            style={{
              fontSize: '15px',

              color: spot.color,

              fontWeight: 'bold',
            }}
          >
            {getCondition()}
          </div>

          <div
            style={{
              fontSize: '44px',

              color: spot.color,

              fontWeight: 'bold',

              marginTop: '6px',
            }}
          >
            {spot.percentage === null ? 'N/A' : `${percentage}%`}
          </div>

          <div
            style={{
              width: '100%',

              height: '10px',

              background: '#334155',

              borderRadius: '20px',

              overflow: 'hidden',

              marginTop: '10px',
            }}
          >
            <div
              style={{
                width: `${percentage}%`,

                height: '100%',

                background: spot.color,

                borderRadius: '20px',

                transition: 'width 0.5s ease',
              }}
            />
          </div>

          <div
            style={{
              color: '#94a3b8',

              fontSize: '12px',

              marginTop: '12px',
            }}
          >
            Predicted sunlight during the next 60 minutes
          </div>
        </div>

        {/* Location information */}

        <div
          style={{
            display: 'grid',

            gridTemplateColumns: '1fr 1fr',

            gap: '10px',

            marginBottom: '16px',
          }}
        >
          {/* Distance */}

          <div style={cardStyle}>
            <MapPin size={21} color="#60a5fa" />

            <div style={labelStyle}>
              {userPosition ? 'Distance from you' : 'From map center'}
            </div>

            <div style={valueStyle}>{formatDistance(distance)}</div>
          </div>

          {/* Walking time */}

          <div style={cardStyle}>
            <Footprints size={21} color="#a78bfa" />

            <div style={labelStyle}>Est. walking time</div>

            <div style={valueStyle}>{walkingMinutes} min</div>
          </div>

          {/* Sunlight remaining */}

          <div style={cardStyle}>
            <Timer size={21} color="#fbbf24" />

            <div style={labelStyle}>Sunlight remaining</div>

            <div style={valueStyle}>
              {spot.remainingMinutes === null
                ? 'N/A'
                : spot.remainingMinutes === 60
                ? '60+ min'
                : `${spot.remainingMinutes} min`}
            </div>
          </div>

          {/* Arrival time */}

          <div style={cardStyle}>
            <Clock size={21} color="#34d399" />

            <div style={labelStyle}>Est. arrival if leaving now</div>

            <div style={valueStyle}>{arrivalTime}</div>
          </div>

          {/* Sunlight after arrival */}

          <div style={cardStyle}>
            <Sun size={21} color="#fbbf24" />

            <div style={labelStyle}>Sun after walk</div>

            <div style={valueStyle}>
              {sunlightAfterArrival === null || walkingMinutes >= 60
                ? 'Unknown'
                : spot.remainingMinutes === 60
                ? `${sunlightAfterArrival}+ min`
                : `${sunlightAfterArrival} min`}
            </div>
          </div>

          {/* Navigation mode */}

          <div style={cardStyle}>
            <LocateFixed size={21} color="#60a5fa" />

            <div style={labelStyle}>Current mode</div>

            <div
              style={{
                ...valueStyle,

                color: mode === 'gps' ? '#4ade80' : '#c4b5fd',
              }}
            >
              {mode === 'gps' ? 'Live GPS' : 'Demo'}
            </div>
          </div>
        </div>

        {/* Sunlight warning */}

        {sunlightAfterArrival !== null && sunlightAfterArrival < 10 && (
          <div
            style={{
              background: '#f9731620',

              border: '1px solid #f9731650',

              padding: '13px',

              borderRadius: '14px',

              color: '#fdba74',

              marginBottom: '15px',

              display: 'flex',

              alignItems: 'center',

              gap: '10px',

              fontSize: '13px',

              lineHeight: 1.5,
            }}
          >
            <AlertTriangle size={22} style={{ flexShrink: 0 }} />
            Limited sunlight may remain when you arrive. Consider another
            location.
          </div>
        )}

        {/* GPS information */}

        <div
          style={{
            background: '#1e293b',

            padding: '14px',

            borderRadius: '15px',

            marginBottom: '16px',
          }}
        >
          <div
            style={{
              color: '#94a3b8',

              fontSize: '12px',

              marginBottom: '7px',
            }}
          >
            Destination Coordinates
          </div>

          <div
            style={{
              fontSize: '14px',

              fontWeight: 'bold',
            }}
          >
            {latitude.toFixed(6)}, {longitude.toFixed(6)}
          </div>

          {mode === 'gps' && (
            <div
              style={{
                color: gpsAccuracy <= 15 ? '#4ade80' : '#fbbf24',

                fontSize: '12px',

                marginTop: '8px',
              }}
            >
              GPS accuracy:{' '}
              {Number.isFinite(gpsAccuracy)
                ? `±${Math.round(gpsAccuracy)} m`
                : 'Waiting for GPS'}
            </div>
          )}
        </div>

        {/* Demo navigation button */}

        <button
          onClick={startDemoNavigation}
          style={{
            width: '100%',

            background: 'linear-gradient(90deg,#7c3aed,#8b5cf6)',

            color: 'white',

            border: 'none',

            padding: '15px',

            borderRadius: '15px',

            fontSize: '15px',

            fontWeight: 'bold',

            display: 'flex',

            justifyContent: 'center',

            alignItems: 'center',

            gap: '9px',

            cursor: 'pointer',

            marginBottom: '10px',
          }}
        >
          <Play size={19} />
          Simulate Journey
        </button>

        {/* Live navigation button */}

        <button
          onClick={startLiveNavigation}
          disabled={!isWalkingPoint}
          style={{
            width: '100%',

            background: isWalkingPoint ? '#fbbf24' : '#475569',

            color: isWalkingPoint ? '#111827' : '#cbd5e1',

            border: 'none',

            padding: '15px',

            borderRadius: '15px',

            fontSize: '15px',

            fontWeight: 'bold',

            display: 'flex',

            justifyContent: 'center',

            alignItems: 'center',

            gap: '9px',

            cursor: isWalkingPoint ? 'pointer' : 'not-allowed',
          }}
        >
          <Navigation size={19} />

          {isWalkingPoint ? 'Start Navigation' : 'Pedestrian Access Unverified'}
        </button>

        {/* Save and share */}

        <div
          style={{
            display: 'flex',

            gap: '12px',

            marginTop: '12px',
          }}
        >
          <button
            onClick={toggleFavorite}
            style={{
              flex: 1,

              display: 'flex',

              justifyContent: 'center',

              alignItems: 'center',

              gap: '8px',

              background: '#1e293b',

              border: '1px solid #334155',

              color: 'white',

              padding: '13px',

              borderRadius: '14px',

              cursor: 'pointer',
            }}
          >
            <Heart
              size={18}
              color={saved ? '#fb7185' : 'white'}
              fill={saved ? '#fb7185' : 'none'}
            />

            {saved ? 'Saved' : 'Save'}
          </button>

          <button
            onClick={shareLocation}
            style={{
              flex: 1,

              display: 'flex',

              justifyContent: 'center',

              alignItems: 'center',

              gap: '8px',

              background: '#1e293b',

              border: '1px solid #334155',

              color: 'white',

              padding: '13px',

              borderRadius: '14px',

              cursor: 'pointer',
            }}
          >
            <Share2 size={18} />
            Share
          </button>
        </div>

        {/* Status message */}

        {message && (
          <div
            style={{
              marginTop: '14px',

              fontSize: '13px',

              textAlign: 'center',

              color: '#fbbf24',

              background: '#fbbf2415',

              padding: '12px',

              borderRadius: '12px',
            }}
          >
            {message}
          </div>
        )}

        {/* Information */}

        <div
          style={{
            fontSize: '11px',

            lineHeight: 1.6,

            color: '#94a3b8',

            textAlign: 'center',

            marginTop: '16px',
          }}
        >
          Walking estimates use straight-line distance. Sunlight predictions use
          the selected simulation time.
          <br />
          Demo journeys are virtual simulations and may cross obstacles.
        </div>
      </div>
    </div>
  );
}
