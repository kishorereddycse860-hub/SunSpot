import { useState } from 'react';

import {
  Sun,
  MapPin,
  Search,
  Navigation,
  ArrowRight,
  Clock,
  Heart,
  Compass,
  Globe,
  LogOut,
  LoaderCircle,
  LocateFixed,
  X,
} from 'lucide-react';

export interface SelectedLocation {
  name: string;
  latitude: number;
  longitude: number;
  type: 'gps' | 'search' | 'demo' | 'saved';
}

interface Props {
  user: string;

  onSelect: (location: SelectedLocation) => void;

  onLogout: () => void;
}

interface SearchResult {
  id: number;
  name: string;
  latitude: number;
  longitude: number;
  country?: string;
  admin1?: string;
}

function readLocations(key: string): SelectedLocation[] {
  try {
    const data = JSON.parse(localStorage.getItem(key) || '[]');

    if (!Array.isArray(data)) return [];

    return data.filter(
      (item) =>
        item &&
        typeof item.name === 'string' &&
        Number.isFinite(item.latitude) &&
        Number.isFinite(item.longitude)
    );
  } catch {
    return [];
  }
}

export default function LocationSelection({ user, onSelect, onLogout }: Props) {
  const [search, setSearch] = useState('');

  const [results, setResults] = useState<SearchResult[]>([]);

  const [loading, setLoading] = useState(false);

  const [gpsLoading, setGpsLoading] = useState(false);

  const [message, setMessage] = useState('');

  const [recent, setRecent] = useState<SelectedLocation[]>(() =>
    readLocations('sunspot-recent')
  );

  const [favorites] = useState<SelectedLocation[]>(() =>
    readLocations('sunspot-favorites')
  );

  const [activeTab, setActiveTab] = useState<'recent' | 'saved'>('recent');

  // Select location

  function selectLocation(location: SelectedLocation) {
    if (
      !Number.isFinite(location.latitude) ||
      !Number.isFinite(location.longitude) ||
      Math.abs(location.latitude) > 90 ||
      Math.abs(location.longitude) > 180
    ) {
      setMessage('Invalid location.');

      return;
    }

    // Save recent searches only

    if (location.type === 'search') {
      const updated = [
        location,

        ...recent.filter(
          (item) =>
            item.latitude !== location.latitude ||
            item.longitude !== location.longitude
        ),
      ].slice(0, 5);

      try {
        localStorage.setItem('sunspot-recent', JSON.stringify(updated));
      } catch {
        // Continue without saving history
      }

      setRecent(updated);
    }

    onSelect(location);
  }

  // Detect current GPS location

  function useCurrentLocation() {
    setMessage('');

    if (!navigator.geolocation) {
      setMessage('Your browser does not support GPS.');

      return;
    }

    setGpsLoading(true);

    navigator.geolocation.getCurrentPosition(
      (position) => {
        setGpsLoading(false);

        selectLocation({
          name: 'My Current Location',

          latitude: position.coords.latitude,

          longitude: position.coords.longitude,

          type: 'gps',
        });
      },

      (error) => {
        setGpsLoading(false);

        if (error.code === 1) {
          setMessage('Please allow location access in your browser.');
        } else if (error.code === 2) {
          setMessage('Location unavailable. Try searching for a city.');
        } else {
          setMessage('GPS request timed out. Please try again.');
        }
      },

      {
        enableHighAccuracy: true,
        timeout: 15000,
        maximumAge: 10000,
      }
    );
  }

  // Search cities worldwide

  async function searchLocation() {
    const query = search.trim();

    if (query.length < 2) {
      setMessage('Enter at least two characters.');

      return;
    }

    setLoading(true);

    setMessage('');

    setResults([]);

    try {
      const url =
        'https://geocoding-api.open-meteo.com/v1/search' +
        `?name=${encodeURIComponent(query)}` +
        '&count=8&language=en&format=json';

      const response = await fetch(url);

      if (!response.ok) {
        throw new Error('Search failed');
      }

      const data = await response.json();

      if (!Array.isArray(data.results) || data.results.length === 0) {
        setMessage('No locations found. Try a nearby city.');

        return;
      }

      setResults(data.results);
    } catch {
      setMessage('Unable to search locations. Check your internet connection.');
    } finally {
      setLoading(false);
    }
  }

  // Demo location

  function openDemo() {
    selectLocation({
      name: 'Rajkot, Gujarat',

      latitude: 22.3039,

      longitude: 70.8022,

      type: 'demo',
    });
  }

  // Clear recent searches

  function clearRecent() {
    try {
      localStorage.removeItem('sunspot-recent');
    } catch {
      // Storage may be unavailable
    }

    setRecent([]);
  }

  const displayedLocations = activeTab === 'recent' ? recent : favorites;

  return (
    <>
      <style>
        {`
          .location-page,
          .location-page * {
            box-sizing: border-box;
          }

          .location-page {
            position: fixed;
            inset: 0;
            overflow-y: auto;
            background:
              radial-gradient(
                circle at 15% 10%,
                #203c61,
                transparent 36%
              ),
              radial-gradient(
                circle at 85% 80%,
                #25385a,
                transparent 35%
              ),
              #081426;
            color: white;
            font-family: Inter, Arial, sans-serif;
            text-align: left;
          }

          .location-navbar {
            display: flex;
            align-items: center;
            justify-content: space-between;
            padding: 22px 6%;
            border-bottom: 1px solid #ffffff12;
            background: #08142680;
            backdrop-filter: blur(20px);
          }

          .location-logo {
            display: flex;
            align-items: center;
            gap: 12px;
            font-size: 25px;
            font-weight: 800;
            letter-spacing: -0.8px;
          }

          .location-logo-icon {
            display: grid;
            place-items: center;
            width: 45px;
            height: 45px;
            background: #fbbf24;
            border-radius: 14px;
            color: #10203a;
            box-shadow: 0 8px 25px #fbbf2430;
          }

          .location-user {
            display: flex;
            align-items: center;
            gap: 14px;
          }

          .location-avatar {
            width: 40px;
            height: 40px;
            background: #fbbf2420;
            color: #fbbf24;
            border: 1px solid #fbbf2450;
            border-radius: 50%;
            display: grid;
            place-items: center;
            font-size: 17px;
            font-weight: bold;
          }

          .location-logout {
            background: #1e293b;
            color: #cbd5e1;
            border: 1px solid #334155;
            border-radius: 12px;
            padding: 11px;
            cursor: pointer;
            display: flex;
          }

          .location-content {
            max-width: 1000px;
            margin: 0 auto;
            padding: 48px 28px;
            animation: locationEnter 0.6s ease-out;
          }

          @keyframes locationEnter {
            from {
              opacity: 0;
              transform: translateY(20px);
            }
            to {
              opacity: 1;
              transform: translateY(0);
            }
          }

          .location-heading {
            text-align: center;
            margin-bottom: 35px;
          }

          .location-heading h1 {
            font-size: clamp(30px,4vw,48px);
            line-height: 1.2;
            font-weight: 800;
            color: white;
            letter-spacing: -1.5px;
            margin: 12px 0;
          }

          .location-heading p {
            color: #94a3b8;
            font-size: 16px;
            line-height: 1.6;
          }

          .location-welcome {
            color: #fbbf24;
            font-size: 15px;
            font-weight: 600;
          }

          .location-options {
            display: grid;
            grid-template-columns: 1fr 1fr;
            gap: 22px;
            margin-bottom: 25px;
          }

          .location-option {
            position: relative;
            overflow: hidden;
            text-align: left;
            padding: 28px;
            border-radius: 24px;
            min-height: 235px;
            border: 1px solid #ffffff17;
            background:
              linear-gradient(
                145deg,
                #192e4a,
                #112038
              );
            transition: all 0.25s;
            color: white;
            cursor: pointer;
          }

          .location-option:hover {
            transform: translateY(-5px);
            border-color: #fbbf2480;
            box-shadow: 0 15px 40px #0003;
          }

          .location-option:disabled {
            opacity: 0.7;
            cursor: wait;
          }

          .gps-option {
            background:
              radial-gradient(
                circle at 90% 5%,
                #2563eb35,
                transparent 60%
              ),
              linear-gradient(
                145deg,
                #182f50,
                #102039
              );
          }

          .demo-option {
            background:
              radial-gradient(
                circle at 90% 5%,
                #fbbf2425,
                transparent 60%
              ),
              linear-gradient(
                145deg,
                #253451,
                #141f35
              );
          }

          .option-icon {
            display: grid;
            place-items: center;
            width: 58px;
            height: 58px;
            border-radius: 18px;
            margin-bottom: 20px;
          }

          .location-option h3 {
            font-size: 21px;
            margin: 0 0 10px;
            font-weight: 700;
            color: white;
          }

          .location-option p {
            color: #a8bbd4;
            font-size: 14px;
            line-height: 1.6;
            margin: 0 0 17px;
          }

          .option-action {
            display: flex;
            align-items: center;
            gap: 8px;
            font-size: 14px;
            font-weight: 700;
          }

          .location-search-card {
            padding: 25px;
            border-radius: 22px;
            background: #13243d;
            border: 1px solid #ffffff12;
            margin-bottom: 24px;
          }

          .location-section-title {
            display: flex;
            align-items: center;
            gap: 10px;
            font-size: 18px;
            font-weight: 700;
            margin-bottom: 18px;
          }

          .location-search-box {
            display: flex;
            align-items: center;
            gap: 12px;
            padding: 7px 8px 7px 16px;
            background: #081629;
            border: 1px solid #334966;
            border-radius: 15px;
          }

          .location-search-box:focus-within {
            border-color: #fbbf24;
            box-shadow: 0 0 0 3px #fbbf2415;
          }

          .location-search-box input {
            flex: 1;
            min-width: 0;
            color: white;
            background: transparent;
            border: none;
            outline: none;
            font-size: 15px;
          }

          .location-search-box input::placeholder {
            color: #64748b;
          }

          .location-search-btn {
            display: flex;
            align-items: center;
            justify-content: center;
            gap: 8px;
            padding: 13px 20px;
            background: #fbbf24;
            color: #101b30;
            font-weight: 700;
            border-radius: 11px;
            border: none;
            cursor: pointer;
          }

          .location-result {
            width: 100%;
            display: flex;
            align-items: center;
            gap: 15px;
            justify-content: space-between;
            background: #0d1d34;
            padding: 15px;
            margin-top: 10px;
            border: 1px solid #263d5b;
            border-radius: 14px;
            color: white;
            text-align: left;
            cursor: pointer;
            transition: all 0.2s;
          }

          .location-result:hover {
            background: #1e3655;
            border-color: #fbbf2455;
          }

          .location-result-content {
            display: flex;
            gap: 13px;
            align-items: center;
          }

          .result-name {
            font-size: 15px;
            font-weight: 600;
          }

          .result-description {
            font-size: 12px;
            color: #94a3b8;
            margin-top: 5px;
          }

          .location-history {
            background: #12233b;
            padding: 23px;
            border-radius: 22px;
            border: 1px solid #ffffff12;
          }

          .location-history-tabs {
            display: flex;
            gap: 12px;
            flex-wrap: wrap;
            align-items: center;
            justify-content: space-between;
          }

          .history-buttons {
            display: flex;
            gap: 10px;
          }

          .history-tab {
            display: flex;
            gap: 7px;
            align-items: center;
            background: transparent;
            color: #94a3b8;
            border: none;
            border-radius: 10px;
            padding: 10px 12px;
            font-size: 14px;
            font-weight: 600;
            cursor: pointer;
          }

          .history-tab.active {
            background: #fbbf2418;
            color: #fbbf24;
          }

          .history-clear {
            color: #94a3b8;
            background: transparent;
            border: none;
            cursor: pointer;
            padding: 7px;
            font-size: 12px;
          }

          .location-empty {
            text-align: center;
            padding: 25px 10px;
            color: #94a3b8;
            font-size: 14px;
          }

          .location-message {
            padding: 14px;
            background: #fbbf2415;
            color: #fcd34d;
            border: 1px solid #fbbf2430;
            border-radius: 14px;
            margin-top: 15px;
            font-size: 14px;
          }

          .location-spinner {
            animation: locationSpin 1s linear infinite;
          }

          @keyframes locationSpin {
            to {
              transform: rotate(360deg);
            }
          }

          @media (max-width: 700px) {
            .location-options {
              grid-template-columns: 1fr;
              gap: 15px;
            }

            .location-content {
              padding: 30px 17px;
            }

            .location-option {
              padding: 22px;
              min-height: 200px;
            }

            .location-search-card {
              padding: 18px;
            }

            .location-search-btn {
              padding: 13px;
            }

            .location-navbar {
              padding: 16px 5%;
            }

            .location-logo {
              font-size: 21px;
            }

            .location-history {
              padding: 16px;
            }
          }

          @media (prefers-reduced-motion: reduce) {
            .location-content,
            .location-spinner {
              animation: none;
            }
          }
        `}
      </style>

      <div className="location-page">
        {/* Navigation bar */}

        <div className="location-navbar">
          <div className="location-logo">
            <div className="location-logo-icon">
              <Sun size={29} />
            </div>
            SunSpot
          </div>

          <div className="location-user">
            <div className="location-avatar">
              {user.charAt(0).toUpperCase()}
            </div>

            <span>{user}</span>

            <button
              className="location-logout"
              onClick={onLogout}
              aria-label="Log out"
              title="Log out"
            >
              <LogOut size={20} />
            </button>
          </div>
        </div>

        <div className="location-content">
          {/* Main heading */}

          <div className="location-heading">
            <div className="location-welcome">☀️ Welcome, {user}!</div>

            <h1>
              Where would you like to{' '}
              <span style={{ color: '#fbbf24' }}>explore?</span>
            </h1>

            <p>
              Discover sunlight, explore shadows and find a warmer place to
              spend your day.
            </p>
          </div>

          {/* Main location options */}

          <div className="location-options">
            <button
              className="location-option gps-option"
              onClick={useCurrentLocation}
              disabled={gpsLoading}
            >
              <div
                className="option-icon"
                style={{
                  background: '#3b82f625',
                  color: '#60a5fa',
                }}
              >
                {gpsLoading ? (
                  <LoaderCircle size={32} className="location-spinner" />
                ) : (
                  <LocateFixed size={32} />
                )}
              </div>

              <h3>Use Current Location</h3>

              <p>
                Detect your current location and discover nearby sunny spaces.
              </p>

              <div className="option-action" style={{ color: '#60a5fa' }}>
                {gpsLoading ? 'Locating you...' : 'Detect my location'}

                <ArrowRight size={18} />
              </div>
            </button>

            <button
              className="location-option demo-option"
              onClick={openDemo}
              disabled={gpsLoading}
            >
              <div
                className="option-icon"
                style={{
                  background: '#fbbf2420',
                  color: '#fbbf24',
                }}
              >
                <Compass size={32} />
              </div>

              <h3>Explore Demo</h3>

              <p>
                Experience the interactive 3D map, virtual avatar and sunlight
                simulation in Rajkot.
              </p>

              <div className="option-action" style={{ color: '#fbbf24' }}>
                Start exploring
                <ArrowRight size={18} />
              </div>
            </button>
          </div>

          {/* Search another location */}

          <div className="location-search-card">
            <div className="location-section-title">
              <Globe size={22} color="#fbbf24" />
              Search Another Location
            </div>

            <form
              className="location-search-box"
              onSubmit={(event) => {
                event.preventDefault();

                if (!loading) {
                  searchLocation();
                }
              }}
            >
              <Search size={21} color="#94a3b8" />

              <input
                value={search}
                onChange={(event) => {
                  setSearch(event.target.value);

                  setMessage('');
                }}
                placeholder="Search a city or postal code..."
                aria-label="Search location"
              />

              {search && (
                <button
                  type="button"
                  onClick={() => {
                    setSearch('');
                    setResults([]);
                  }}
                  style={{
                    background: 'transparent',
                    border: 'none',
                    color: '#94a3b8',
                    padding: '3px',
                    display: 'flex',
                    cursor: 'pointer',
                  }}
                >
                  <X size={18} />
                </button>
              )}

              <button
                type="submit"
                className="location-search-btn"
                disabled={loading || gpsLoading}
              >
                {loading ? (
                  <LoaderCircle size={19} className="location-spinner" />
                ) : (
                  <>
                    Search
                    <ArrowRight size={16} />
                  </>
                )}
              </button>
            </form>

            {/* Search results */}

            {results.map((result) => (
              <button
                key={result.id}
                className="location-result"
                disabled={gpsLoading}
                onClick={() =>
                  selectLocation({
                    name: [result.name, result.admin1, result.country]
                      .filter(Boolean)
                      .join(', '),

                    latitude: result.latitude,

                    longitude: result.longitude,

                    type: 'search',
                  })
                }
              >
                <div className="location-result-content">
                  <MapPin size={22} color="#fbbf24" />

                  <div>
                    <div className="result-name">{result.name}</div>

                    <div className="result-description">
                      {[result.admin1, result.country]
                        .filter(Boolean)
                        .join(', ')}
                    </div>
                  </div>
                </div>

                <Navigation size={19} color="#60a5fa" />
              </button>
            ))}

            {message && (
              <div className="location-message" role="alert">
                {message}
              </div>
            )}

            <div
              style={{
                color: '#94a3b8',
                fontSize: '11px',
                marginTop: '13px',
              }}
            >
              Location search powered by{' '}
              <a
                href="https://open-meteo.com/"
                target="_blank"
                rel="noreferrer"
                style={{ color: '#93c5fd' }}
              >
                Open-Meteo
              </a>{' '}
              and GeoNames.
            </div>
          </div>

          {/* Saved locations and recent searches */}

          <div className="location-history">
            <div className="location-history-tabs">
              <div className="history-buttons">
                <button
                  className={
                    activeTab === 'recent'
                      ? 'history-tab active'
                      : 'history-tab'
                  }
                  onClick={() => setActiveTab('recent')}
                >
                  <Clock size={17} />
                  Recent
                </button>

                <button
                  className={
                    activeTab === 'saved' ? 'history-tab active' : 'history-tab'
                  }
                  onClick={() => setActiveTab('saved')}
                >
                  <Heart size={17} />
                  Saved
                </button>
              </div>

              {activeTab === 'recent' && recent.length > 0 && (
                <button className="history-clear" onClick={clearRecent}>
                  Clear history
                </button>
              )}
            </div>

            {displayedLocations.length === 0 ? (
              <div className="location-empty">
                {activeTab === 'recent'
                  ? 'Your recent searches will appear here.'
                  : 'Save a sunny spot to see it here.'}
              </div>
            ) : (
              displayedLocations.map((location, index) => (
                <button
                  key={location.name + index}
                  className="location-result"
                  disabled={gpsLoading}
                  onClick={() =>
                    selectLocation({
                      ...location,

                      type: activeTab === 'saved' ? 'saved' : 'search',
                    })
                  }
                >
                  <div className="location-result-content">
                    <MapPin size={20} color="#fbbf24" />

                    <div>
                      <div className="result-name">{location.name}</div>

                      <div className="result-description">
                        {location.latitude.toFixed(5)},{' '}
                        {location.longitude.toFixed(5)}
                      </div>
                    </div>
                  </div>

                  <ArrowRight size={18} color="#94a3b8" />
                </button>
              ))
            )}
          </div>

          <div
            style={{
              color: '#64748b',
              fontSize: '12px',
              textAlign: 'center',
              marginTop: '28px',
              lineHeight: 1.7,
            }}
          >
            SunSpot • Intelligent Sunlight Finder
            <br />
            Location access is optional.
          </div>
        </div>
      </div>
    </>
  );
}
