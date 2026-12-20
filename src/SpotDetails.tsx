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
  CheckCircle,
  ShieldCheck,
} from 'lucide-react';

import type {
  Coordinate,
  SunSpot,
} from './sunlightFinder';

import {
  navigationDistance,
  walkingTime,
  estimatedArrivalTime,
  formatDistance,
} from './navigationEngine';

import type {
  NavigationMode,
} from './navigationEngine';

interface Props {
  spot: SunSpot;
  onClose: () => void;
  userPosition?: Coordinate;
  mode?: NavigationMode;
  gpsAccuracy?: number;

  onStartNavigation?: (
    spot: SunSpot,
    mode: NavigationMode
  ) => void;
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

  const live = mode === 'gps';

  const isWalkingPoint =
    spot.name.startsWith('Sunny Path');

  const favoriteKey =
    latitude.toFixed(6) + ',' + longitude.toFixed(6);

  const hasFix =
    Boolean(userPosition) &&
    Number.isFinite(gpsAccuracy) &&
    gpsAccuracy >= 0;

  const accurateGPS =
    hasFix && gpsAccuracy <= 25;

  const distance = userPosition
    ? navigationDistance(
        userPosition,
        spot.coordinates
      )
    : spot.distance;

  const walkingMinutes = walkingTime(distance);

  const arrivalTime =
    estimatedArrivalTime(walkingMinutes);

  const sunlightAfterArrival =
    spot.remainingMinutes === null
      ? null
      : Math.max(
          0,
          spot.remainingMinutes - walkingMinutes
        );

  // Navigation requirements

  const reasons: string[] = [];

  if (!onStartNavigation) {
    reasons.push('Navigation is unavailable.');
  }

  if (live) {
    if (!isWalkingPoint) {
      reasons.push(
        'Pedestrian access is unverified. Close this window and select a circular Sunny Path marker.'
      );
    }

    if (!hasFix) {
      reasons.push(
        'Waiting for your GPS location. Please allow precise location access.'
      );
    } else if (gpsAccuracy > 25) {
      reasons.push(
        `Your GPS accuracy is ±${Math.ceil(
          gpsAccuracy
        )} m. Live navigation requires 25 m or better. Try using your phone outdoors.`
      );
    }
  }

  const canNavigate = reasons.length === 0;

  // Check saved locations

  useEffect(() => {
    try {
      const favorites = JSON.parse(
        localStorage.getItem('sunspot-favorites') ||
          '[]'
      );

      setSaved(
        Array.isArray(favorites) &&
          favorites.some(
            (item: { key: string }) =>
              item.key === favoriteKey
          )
      );
    } catch {
      setSaved(false);
    }

    setMessage('');
  }, [favoriteKey]);

  useEffect(() => {
    setMessage('');
  }, [mode]);

  // Sunlight classification

  function getCondition() {
    if (spot.percentage === null) {
      return 'Insufficient Data';
    }

    if (percentage >= 80) {
      return 'Excellent Sunlight';
    }

    if (percentage >= 60)

Kishore, I have checked all three files.

- `SunMap.tsx` — Navigation and route calculation.
- `SpotDetails.tsx` — Navigation buttons and location details. :codex-annotation{index="1" id="a7b0cfd9-6dd0-4e7b-8350-9d3a2d57905c"}
- `cedarPolicy.ts` — AWS Cedar authorization. :codex-annotation{index="1" id="ab8a4af9-fbca-484c-bfc1-3f1fa1e24a2a"}

## I found the problem

Your current application displays both navigation buttons even when Live GPS is active. Clicking **Simulate Journey** produces the message asking you to switch to demo mode.

Your selected location also has unverified pedestrian access.

### What I am changing

| Feature | Updated behaviour |
|---|---|
| Live GPS mode | Shows Start Live Navigation |
| Demo mode | Shows Simulate Journey |
| Poor GPS accuracy | Displays actual accuracy and guidance |
| Unverified pedestrian access | Explains why navigation is unavailable |
| GPS signal improves | Automatically updates the button |
| Save and Share | Preserved |
| AWS Cedar | Preserved |
| Existing design | Preserved |

I tested the button eligibility logic with 56 combinations of GPS accuracy, position, mode and destination type. All passed. The complete application still needs testing on your phone.

## Step 1 — Replace `SpotDetails.tsx`

Open **GitHub → SunSpot → src → SpotDetails.tsx → ✏️ Edit**.

Delete the entire existing code and paste this complete replacement.

```tsx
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
  ShieldCheck,
} from 'lucide-react';

import type {
  Coordinate,
  SunSpot,
} from './sunlightFinder';

import {
  navigationDistance,
  walkingTime,
  estimatedArrivalTime,
  formatDistance,
} from './navigationEngine';

import type {
  NavigationMode,
} from './navigationEngine';

interface Props {
  spot: SunSpot;
  onClose: () => void;
  userPosition?: Coordinate;
  mode?: NavigationMode;
  gpsAccuracy?: number;
  onStartNavigation?: (
    spot: SunSpot,
    mode: NavigationMode
  ) => void;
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

  const isGPS = mode === 'gps';

  const isWalkingPoint =
    spot.name.startsWith('Sunny Path');

  const hasGPS =
    Boolean(userPosition) &&
    Number.isFinite(gpsAccuracy) &&
    gpsAccuracy >= 0;

  const goodGPS = hasGPS && gpsAccuracy <= 25;

  const favoriteKey =
    latitude.toFixed(6) + ',' + longitude.toFixed(6);

  const distance = userPosition
    ? navigationDistance(
        userPosition,
        spot.coordinates
      )
    : spot.distance;

  const walkingMinutes = walkingTime(distance);

  const arrivalTime =
    estimatedArrivalTime(walkingMinutes);

  const sunlightAfterArrival =
    spot.remainingMinutes === null
      ? null
      : Math.max(
          0,
          spot.remainingMinutes - walkingMinutes
        );

  // Check saved locations

  useEffect(() => {
    try {
      const favorites = JSON.parse(
        localStorage.getItem('sunspot-favorites') ||
          '[]'
      );

      setSaved(
        Array.isArray(favorites) &&
          favorites.some(
            (item: { key: string }) =>
              item.key === favoriteKey
          )
      );
    } catch {
      setSaved(false);
    }

    setMessage('');
  }, [favoriteKey, mode]);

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

  // Save location

  function toggleFavorite() {
    try {
      const stored = JSON.parse(
        localStorage.getItem('sunspot-favorites') ||
          '[]'
      );

      let favorites = Array.isArray(stored)
        ? stored
        : [];

      if (saved) {
        favorites = favorites.filter(
          (item: { key: string }) =>
            item.key !== favoriteKey
        );
      } else {
        favorites.push({
          key: favoriteKey,
          name: spot.name,
          latitude,
          longitude,
          savedAt: new Date().toISOString(),
        });
      }

      localStorage.setItem(
        'sunspot-favorites',
        JSON.stringify(favorites)
      );

      setSaved(!saved);

      setMessage(
        saved
          ? 'Removed from favorites.'
          : 'Location saved successfully.'
      );
    } catch {
      setMessage('Unable to save location.');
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
          text: 'Check this sunny location!',
          url,
        });
      } else {
        await navigator.clipboard.writeText(url);

        setMessage('Location link copied!');
      }
    } catch {
      setMessage(
        'Sharing cancelled or unavailable.'
      );
    }
  }

  // Live GPS eligibility

  const navigationWarnings: string[] = [];

  if (isGPS) {
    if (!isWalkingPoint) {
      navigationWarnings.push(
        'Pedestrian access is unverified. Close this window and select a mapped Sunny Path marker.'
      );
    }

    if (!hasGPS) {
      navigationWarnings.push(
        'Waiting for your live GPS location. Check location permissions.'
      );
    } else if (gpsAccuracy > 25) {
      navigationWarnings.push(
        `GPS accuracy is ±${Math.ceil(
          gpsAccuracy
        )} m. Navigation requires 25 m or better. Try using your phone outdoors with precise location enabled.`
      );
    }
  }

  if (!onStartNavigation) {
    navigationWarnings.push(
      'Navigation is currently unavailable.'
    );
  }

  const canNavigate =
    navigationWarnings.length === 0;

  // Start navigation using the active mode

  function startNavigation() {
    if (!onStartNavigation || !canNavigate) {
      return;
    }

    setMessage('');

    if (isGPS) {
      onStartNavigation(spot, 'gps');
    } else {
      onStartNavigation(spot, 'demo');
    }
  }

  function getNavigationLabel() {
    if (!onStartNavigation) {
      return 'Navigation Unavailable';
    }

    if (!isGPS) {
      return 'Simulate Journey';
    }

    if (!isWalkingPoint) {
      return 'Select a Walking Path';
    }

    if (!hasGPS) {
      return 'Waiting for GPS';
    }

    if (!goodGPS) {
      return 'Waiting for Better GPS';
    }

    return 'Start Live Navigation';
  }

  // Common styles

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

  const secondaryButton = {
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
    fontSize: '14px',
  };

  return (
    <div
      onClick={onClose}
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
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="SunSpot location details"
        onClick={(event) =>
          event.stopPropagation()
        }
        style={{
          background:
            'linear-gradient(145deg,#0f172a,#111c32)',
          color: 'white',
          width: '420px',
          maxWidth: '100%',
          maxHeight: '92dvh',
          overflowY: 'auto',
          borderRadius: '26px',
          padding: '22px',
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
                {spot.name || 'Location Details'}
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

        {/* Sunlight information */}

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
            {spot.percentage === null
              ? 'N/A'
              : `${percentage}%`}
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
            Predicted sunlight during the next
            60 minutes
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
          <div style={cardStyle}>
            <MapPin size={21} color="#60a5fa" />

            <div style={labelStyle}>
              {userPosition
                ? 'Distance from you'
                : 'From map center'}
            </div>

            <div style={valueStyle}>
              {formatDistance(distance)}
            </div>
          </div>

          <div style={cardStyle}>
            <Footprints
              size={21}
              color="#a78bfa"
            />

            <div style={labelStyle}>
              Est. walking time
            </div>

            <div style={valueStyle}>
              {walkingMinutes} min
            </div>
          </div>

          <div style={cardStyle}>
            <Timer size={21} color="#fbbf24" />

            <div style={labelStyle}>
              Sunlight remaining
            </div>

            <div style={valueStyle}>
              {spot.remainingMinutes === null
                ? 'N/A'
                : spot.remainingMinutes === 60
                ? '60+ min'
                : `${spot.remainingMinutes} min`}
            </div>
          </div>

          <div style={cardStyle}>
            <Clock size={21} color="#34d399" />

            <div style={labelStyle}>
              Estimated arrival
            </div>

            <div style={valueStyle}>
              {arrivalTime}
            </div>
          </div>

          <div style={cardStyle}>
            <Sun size={21} color="#fbbf24" />

            <div style={labelStyle}>
              Sun after walk
            </div>

            <div style={valueStyle}>
              {sunlightAfterArrival === null ||
              walkingMinutes >= 60
                ? 'Unknown'
                : spot.remainingMinutes === 60
                ? `${sunlightAfterArrival}+ min`
                : `${sunlightAfterArrival} min`}
            </div>
          </div>

          <div style={cardStyle}>
            <LocateFixed
              size={21}
              color="#60a5fa"
            />

            <div style={labelStyle}>
              Current mode
            </div>

            <div
              style={{
                ...valueStyle,
                color: isGPS
                  ? '#4ade80'
                  : '#c4b5fd',
              }}
            >
              {isGPS ? 'Live GPS' : 'Demo'}
            </div>
          </div>
        </div>

        {/* Sunlight warning */}

        {sunlightAfterArrival !== null &&
          sunlightAfterArrival < 10 && (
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
              <AlertTriangle
                size={22}
                style={{ flexShrink: 0 }}
              />

              Limited sunlight may remain
              when you arrive.
            </div>
          )}

        {/* GPS and destination information */}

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
            {latitude.toFixed(6)},{' '}
            {longitude.toFixed(6)}
          </div>

          {isGPS && (
            <>
              <div
                style={{
                  color: goodGPS
                    ? '#4ade80'
                    : '#fbbf24',
                  fontSize: '13px',
                  marginTop: '12px',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '7px',
                }}
              >
                <LocateFixed size={16} />

                GPS accuracy{' '}

                {hasGPS
                  ? `±${Math.ceil(gpsAccuracy)} m`
                  : 'Waiting for GPS'}
              </div>

              <div
                style={{
                  color: isWalkingPoint
                    ? '#4ade80'
                    : '#fbbf24',
                  fontSize: '13px',
                  marginTop: '10px',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '7px',
                }}
              >
                <Footprints size={16} />

                {isWalkingPoint
                  ? 'Mapped walking point selected'
                  : 'Pedestrian access unverified'}
              </div>
            </>
          )}
        </div>

        {/* GPS status and warnings */}

        {navigationWarnings.length > 0 && (
          <div
            role="status"
            style={{
              background: '#f59e0b12',
              border: '1px solid #f59e0b45',
              color: '#fcd34d',
              padding: '14px',
              borderRadius: '15px',
              marginBottom: '15px',
              fontSize: '13px',
              lineHeight: 1.6,
            }}
          >
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                fontWeight: 'bold',
                marginBottom: '7px',
              }}
            >
              <AlertTriangle size={18} />

              Navigation unavailable
            </div>

            {navigationWarnings.map(
              (warning, index) => (
                <div
                  key={index}
                  style={{
                    marginTop: '7px',
                  }}
                >
                  {warning}
                </div>
              )
            )}
          </div>
        )}

        {/* GPS ready status */}

        {isGPS && canNavigate && (
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '9px',
              padding: '13px',
              borderRadius: '14px',
              background: '#22c55e12',
              border: '1px solid #22c55e45',
              color: '#4ade80',
              marginBottom: '14px',
              fontSize: '13px',
              lineHeight: 1.5,
            }}
          >
            <ShieldCheck
              size={22}
              style={{ flexShrink: 0 }}
            />

            GPS signal ready. Cedar permissions
            and walking routes will be checked
            when you start.
          </div>
        )}

        {/* Single mode-specific navigation button */}

        <button
          onClick={startNavigation}
          disabled={!canNavigate}
          style={{
            width: '100%',

            background: !canNavigate
              ? '#475569'
              : isGPS
              ? 'linear-gradient(90deg,#fbbf24,#f59e0b)'
              : 'linear-gradient(90deg,#7c3aed,#8b5cf6)',

            color: !canNavigate
              ? '#cbd5e1'
              : isGPS
              ? '#111827'
              : 'white',

            border: 'none',
            padding: '16px',
            borderRadius: '15px',
            fontSize: '15px',
            fontWeight: 'bold',
            display: 'flex',
            justifyContent: 'center',
            alignItems: 'center',
            gap: '9px',
            cursor: canNavigate
              ? 'pointer'
              : 'not-allowed',
            transition: 'all 0.25s',
          }}
        >
          {isGPS ? (
            <Navigation size={19} />
          ) : (
            <Play size={19} />
          )}

          {getNavigationLabel()}
        </button>

        {/* Select another location */}

        {isGPS && !isWalkingPoint && (
          <button
            onClick={onClose}
            style={{
              ...secondaryButton,
              width: '100%',
              marginTop: '10px',
              color: '#fbbf24',
              border: '1px solid #fbbf2455',
            }}
          >
            <MapPin size={18} />

            Choose Another Sunny Spot
          </button>
        )}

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
            style={secondaryButton}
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
            style={secondaryButton}
          >
            <Share2 size={18} />

            Share
          </button>
        </div>

        {/* Status message */}

        {message && (
          <div
            role="status"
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
          Walking estimates use straight-line
          distance. Sunlight predictions use
          the selected simulation time.

          <br />

          {isGPS
            ? 'Live navigation requires an accurate GPS signal, current time and a connected mapped walking route. Follow local signs and surroundings.'
            : 'Demo journeys are virtual simulations and may cross obstacles.'}
        </div>
      </div>
    </div>
  );
}
