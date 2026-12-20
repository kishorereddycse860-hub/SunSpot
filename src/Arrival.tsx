import { useEffect, useRef, useState } from 'react';

import {
  Sun,
  Clock,
  MapPin,
  Navigation,
  CheckCircle,
  AlertTriangle,
  Star,
  Minimize2,
  Maximize2,
  Timer,
} from 'lucide-react';

import type { Coordinate, SunSpot } from './sunlightFinder';

import { navigationDistance, formatDistance } from './navigationEngine';

interface Props {
  destination: SunSpot;

  userPosition: Coordinate;

  mode: 'demo' | 'gps';

  gpsAccuracy?: number;

  predictedAt: number;

  onFindAnother: () => void;

  onFinish: (timeSpent: number) => void;
}

export default function Arrival({
  destination,
  userPosition,
  mode,
  gpsAccuracy = Infinity,
  predictedAt,
  onFindAnother,
  onFinish,
}: Props) {
  const [arrivalTime] = useState(() => Date.now());

  const [currentTime, setCurrentTime] = useState(() => Date.now());

  const [minimized, setMinimized] = useState(false);

  const [showCelebration, setShowCelebration] = useState(true);

  const [departed, setDeparted] = useState(false);

  const departureStart = useRef<number | null>(null);

  const isDemo = mode === 'demo';

  // Update timer every second

  useEffect(() => {
    const timer = window.setInterval(() => {
      setCurrentTime(Date.now());
    }, 1000);

    return () => {
      window.clearInterval(timer);
    };
  }, []);

  // Arrival celebration

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setShowCelebration(false);
    }, 4000);

    return () => {
      window.clearTimeout(timer);
    };
  }, []);

  // Calculate time spent at location

  const elapsedSeconds = Math.max(
    0,
    Math.floor((currentTime - arrivalTime) / 1000)
  );

  const elapsedMinutes = Math.floor(elapsedSeconds / 60);

  // Calculate prediction age

  const predictionAge = Math.max(
    0,
    Math.floor((currentTime - predictedAt) / 1000)
  );

  const availableSeconds =
    destination.remainingMinutes === null
      ? null
      : destination.remainingMinutes * 60;

  // Remaining estimated sunlight

  const remainingSeconds =
    availableSeconds === null
      ? null
      : Math.max(0, availableSeconds - predictionAge);

  const predictionExpired = predictionAge >= 3600;

  const fullHourPrediction = destination.remainingMinutes === 60;

  const shadowApproaching =
    !predictionExpired &&
    !fullHourPrediction &&
    remainingSeconds !== null &&
    remainingSeconds > 0 &&
    remainingSeconds <= 300;

  const sunlightEnded =
    !predictionExpired && !fullHourPrediction && remainingSeconds === 0;

  const sunlightProgress =
    availableSeconds && remainingSeconds !== null
      ? Math.min(100, (remainingSeconds / availableSeconds) * 100)
      : 0;

  // Distance from destination

  const distanceFromSpot = navigationDistance(
    userPosition,
    destination.coordinates
  );

  // Detect departure using GPS

  useEffect(() => {
    if (isDemo) return;

    if (!Number.isFinite(gpsAccuracy) || gpsAccuracy > 20) {
      departureStart.current = null;

      return;
    }

    if (distanceFromSpot > 35) {
      if (departureStart.current === null) {
        departureStart.current = Date.now();
      }

      const timeAway = Date.now() - departureStart.current;

      // Remain outside the location
      // for at least 15 seconds

      if (timeAway >= 15000) {
        setDeparted(true);
        setMinimized(false);
      }
    } else {
      departureStart.current = null;
      setDeparted(false);
    }
  }, [distanceFromSpot, gpsAccuracy, currentTime, isDemo]);

  // Format countdown

  function formatTimer(seconds: number) {
    const hours = Math.floor(seconds / 3600);

    const minutes = Math.floor((seconds % 3600) / 60);

    const secs = seconds % 60;

    if (hours > 0) {
      return (
        String(hours).padStart(2, '0') +
        ':' +
        String(minutes).padStart(2, '0') +
        ':' +
        String(secs).padStart(2, '0')
      );
    }

    return (
      String(minutes).padStart(2, '0') + ':' + String(secs).padStart(2, '0')
    );
  }

  // Current sunlight status

  function getSunlightStatus() {
    if (destination.remainingMinutes === null) {
      return 'Sunlight data unavailable';
    }

    if (predictionExpired) {
      return 'Refresh sunlight prediction';
    }

    if (sunlightEnded) {
      return 'Predicted sunlight period ended';
    }

    if (shadowApproaching) {
      return 'Shadow approaching';
    }

    return 'Enjoy the sunshine!';
  }

  function getCountdownText() {
    if (predictionExpired || remainingSeconds === null) {
      return '--:--';
    }

    return formatTimer(remainingSeconds) + (fullHourPrediction ? '+' : '');
  }

  // End sunlight session

  function finishSession() {
    onFinish(elapsedSeconds);
  }

  // Minimized floating timer

  if (minimized) {
    return (
      <div
        style={{
          position: 'fixed',
          top: '25px',
          left: '50%',
          transform: 'translateX(-50%)',

          background: 'rgba(15,23,42,0.97)',

          color: 'white',

          padding: '15px 20px',

          borderRadius: '20px',

          display: 'flex',

          alignItems: 'center',

          gap: '15px',

          zIndex: 6000,

          boxShadow: '0 10px 30px #0004',

          fontFamily: 'Arial, sans-serif',

          border: '1px solid #334155',
        }}
      >
        <Sun size={28} color="#fbbf24" />

        <div>
          <div
            style={{
              fontSize: '12px',
              color: '#cbd5e1',
            }}
          >
            Sunlight remaining
          </div>

          <div
            style={{
              fontSize: '23px',
              fontWeight: 'bold',
              color: shadowApproaching ? '#fb923c' : '#fbbf24',
            }}
          >
            {getCountdownText()}
          </div>
        </div>

        <button
          onClick={() => setMinimized(false)}
          aria-label="Expand arrival panel"
          style={{
            background: '#334155',
            color: 'white',
            border: 'none',
            borderRadius: '10px',
            padding: '10px',
            cursor: 'pointer',
            display: 'flex',
          }}
        >
          <Maximize2 size={18} />
        </button>
      </div>
    );
  }

  return (
    <>
      <style>
        {`
          @keyframes sunspotArrival {
            from {
              opacity: 0;
              transform:
                translateY(35px)
                scale(0.92);
            }

            to {
              opacity: 1;
              transform:
                translateY(0)
                scale(1);
            }
          }

          @keyframes sunshinePulse {
            0%, 100% {
              transform: scale(1);
            }

            50% {
              transform: scale(1.09);
            }
          }

          @keyframes sunspotGlow {
            0%, 100% {
              box-shadow:
                0 0 15px #fbbf2430;
            }

            50% {
              box-shadow:
                0 0 35px #fbbf2470;
            }
          }

          @media (prefers-reduced-motion: reduce) {
            .sunspot-arrival,
            .sunspot-pulse,
            .sunspot-glow {
              animation: none !important;
            }
          }
        `}
      </style>

      <div
        style={{
          position: 'fixed',

          inset: 0,

          background: 'rgba(0,0,0,0.35)',

          backdropFilter: 'blur(4px)',

          display: 'flex',

          alignItems: 'center',

          justifyContent: 'center',

          padding: '15px',

          boxSizing: 'border-box',

          zIndex: 6000,
        }}
      >
        <div
          className="sunspot-arrival"
          role="dialog"
          aria-label="Destination reached"
          style={{
            width: '420px',

            maxWidth: '100%',

            maxHeight: '92vh',

            overflowY: 'auto',

            background: 'linear-gradient(145deg,#0f172a,#15243d)',

            color: 'white',

            padding: '24px',

            borderRadius: '28px',

            boxSizing: 'border-box',

            fontFamily: 'Arial, sans-serif',

            border: '1px solid #334155',

            boxShadow: '0 25px 90px #0006',

            textAlign: 'center',

            animation: 'sunspotArrival 0.5s ease-out',
          }}
        >
          {/* Header */}

          <div
            style={{
              display: 'flex',

              justifyContent: 'space-between',

              alignItems: 'center',

              marginBottom: '15px',
            }}
          >
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '9px',
                color: '#fbbf24',
                fontSize: '20px',
                fontWeight: 'bold',
              }}
            >
              <Sun size={24} />
              SunSpot
            </div>

            <button
              onClick={() => setMinimized(true)}
              aria-label="Minimize"
              style={{
                background: '#334155',
                color: 'white',
                border: 'none',
                padding: '10px',
                borderRadius: '12px',
                cursor: 'pointer',
                display: 'flex',
              }}
            >
              <Minimize2 size={18} />
            </button>
          </div>

          {/* Success animation */}

          <div
            className="sunspot-pulse"
            style={{
              width: '88px',

              height: '88px',

              borderRadius: '50%',

              background: 'rgba(34,197,94,0.15)',

              border: '1px solid #22c55e60',

              display: 'flex',

              alignItems: 'center',

              justifyContent: 'center',

              margin: '10px auto 18px',

              animation: showCelebration ? 'sunshinePulse 1s infinite' : 'none',
            }}
          >
            <CheckCircle size={50} color="#4ade80" />
          </div>

          <div
            style={{
              fontSize: '25px',

              fontWeight: 'bold',

              color: '#4ade80',

              marginBottom: '8px',
            }}
          >
            {isDemo ? 'Demo Destination Reached!' : "You've Arrived!"}
          </div>

          <div
            style={{
              color: '#cbd5e1',

              fontSize: '14px',

              lineHeight: 1.6,

              marginBottom: '20px',
            }}
          >
            {showCelebration ? '🎉 Welcome to your SunSpot!' : destination.name}
          </div>

          {/* Sunlight timer */}

          <div
            className="sunspot-glow"
            style={{
              background: 'linear-gradient(135deg,#fbbf2418,#f9731618)',

              border: '1px solid #fbbf2450',

              borderRadius: '22px',

              padding: '22px',

              marginBottom: '18px',

              animation: 'sunspotGlow 3s infinite',
            }}
          >
            <Sun size={40} color="#fbbf24" />

            <div
              style={{
                fontSize: '14px',

                color: '#fbbf24',

                marginTop: '10px',
              }}
            >
              Estimated Sunlight Remaining
            </div>

            <div
              style={{
                fontSize: '42px',

                fontWeight: 'bold',

                margin: '10px 0',

                color: shadowApproaching ? '#fb923c' : '#fbbf24',

                fontVariantNumeric: 'tabular-nums',
              }}
            >
              {getCountdownText()}
            </div>

            {/* Sunlight progress bar */}

            <div
              style={{
                height: '10px',

                width: '100%',

                background: '#334155',

                borderRadius: '20px',

                overflow: 'hidden',

                marginBottom: '12px',
              }}
            >
              <div
                style={{
                  height: '100%',

                  width: `${sunlightProgress}%`,

                  background: 'linear-gradient(90deg,#f97316,#fbbf24)',

                  borderRadius: '20px',

                  transition: 'width 1s linear',
                }}
              />
            </div>

            <div
              style={{
                color: '#e2e8f0',

                fontSize: '13px',
              }}
            >
              {getSunlightStatus()}
            </div>
          </div>

          {/* Session statistics */}

          <div
            style={{
              display: 'grid',

              gridTemplateColumns: '1fr 1fr',

              gap: '12px',

              marginBottom: '18px',
            }}
          >
            <div
              style={{
                background: '#1e293b',

                padding: '15px',

                borderRadius: '16px',
              }}
            >
              <Timer size={23} color="#60a5fa" />

              <div
                style={{
                  fontSize: '12px',
                  color: '#94a3b8',
                  marginTop: '8px',
                }}
              >
                Time spent
              </div>

              <div
                style={{
                  fontSize: '21px',

                  fontWeight: 'bold',

                  marginTop: '7px',
                }}
              >
                {formatTimer(elapsedSeconds)}
              </div>
            </div>

            <div
              style={{
                background: '#1e293b',

                padding: '15px',

                borderRadius: '16px',
              }}
            >
              <Sun size={23} color="#fbbf24" />

              <div
                style={{
                  fontSize: '12px',

                  color: '#94a3b8',

                  marginTop: '8px',
                }}
              >
                Predicted sunlight
              </div>

              <div
                style={{
                  fontSize: '21px',

                  fontWeight: 'bold',

                  marginTop: '7px',

                  color: destination.color,
                }}
              >
                {destination.percentage === null
                  ? 'Unknown'
                  : `${destination.percentage}%`}
              </div>
            </div>

            <div
              style={{
                background: '#1e293b',

                padding: '15px',

                borderRadius: '16px',
              }}
            >
              <MapPin size={23} color="#4ade80" />

              <div
                style={{
                  fontSize: '12px',

                  color: '#94a3b8',

                  marginTop: '8px',
                }}
              >
                Distance from spot
              </div>

              <div
                style={{
                  fontSize: '20px',

                  fontWeight: 'bold',

                  marginTop: '7px',
                }}
              >
                {formatDistance(distanceFromSpot)}
              </div>
            </div>

            <div
              style={{
                background: '#1e293b',

                padding: '15px',

                borderRadius: '16px',
              }}
            >
              <Clock size={23} color="#a78bfa" />

              <div
                style={{
                  fontSize: '12px',

                  color: '#94a3b8',

                  marginTop: '8px',
                }}
              >
                Arrival time
              </div>

              <div
                style={{
                  fontSize: '17px',

                  fontWeight: 'bold',

                  marginTop: '7px',
                }}
              >
                {new Date(arrivalTime).toLocaleTimeString('en-IN', {
                  hour: '2-digit',
                  minute: '2-digit',
                  hour12: true,
                })}
              </div>
            </div>
          </div>

          {/* Approaching shadow alert */}

          {shadowApproaching && (
            <div
              style={{
                background: '#fb923c20',

                border: '1px solid #fb923c60',

                padding: '14px',

                borderRadius: '15px',

                color: '#fdba74',

                marginBottom: '15px',

                fontSize: '13px',

                lineHeight: 1.6,
              }}
            >
              <AlertTriangle size={23} />
              <div
                style={{
                  fontWeight: 'bold',
                  marginTop: '6px',
                }}
              >
                Shadow Approaching!
              </div>
              This location may become shaded within the next five minutes.
            </div>
          )}

          {/* Departure detection */}

          {departed && (
            <div
              style={{
                background: '#60a5fa20',

                border: '1px solid #60a5fa60',

                borderRadius: '15px',

                color: '#93c5fd',

                padding: '15px',

                marginBottom: '15px',

                fontSize: '14px',

                lineHeight: 1.6,
              }}
            >
              <strong>Leaving your SunSpot?</strong>

              <div>
                Please share your experience to improve future recommendations.
              </div>
            </div>
          )}

          {/* Find another location */}

          <button
            onClick={onFindAnother}
            style={{
              width: '100%',

              padding: '15px',

              background: '#fbbf24',

              color: '#111827',

              border: 'none',

              borderRadius: '15px',

              fontSize: '15px',

              fontWeight: 'bold',

              cursor: 'pointer',

              display: 'flex',

              alignItems: 'center',

              justifyContent: 'center',

              gap: '9px',

              marginBottom: '12px',
            }}
          >
            <Navigation size={19} />
            Find Another Sunny Spot
          </button>

          {/* End sunlight session */}

          <button
            onClick={finishSession}
            style={{
              width: '100%',

              padding: '15px',

              background: '#16a34a',

              color: 'white',

              border: 'none',

              borderRadius: '15px',

              fontSize: '15px',

              fontWeight: 'bold',

              cursor: 'pointer',

              display: 'flex',

              alignItems: 'center',

              justifyContent: 'center',

              gap: '9px',
            }}
          >
            <Star size={19} />
            End Session & Give Feedback
          </button>

          <div
            style={{
              fontSize: '11px',

              color: '#94a3b8',

              lineHeight: 1.6,

              marginTop: '15px',
            }}
          >
            {isDemo ? 'Virtual demonstration session' : 'Live GPS session'}
            <br />
            Session duration: {elapsedMinutes} minutes
            <br />
            Sunlight predictions depend on available building data and may vary
            with weather.
          </div>
        </div>
      </div>
    </>
  );
}
