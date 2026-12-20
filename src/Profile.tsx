import { useState } from 'react';

import {
  Sun,
  MapPin,
  Heart,
  Clock,
  Star,
  ArrowLeft,
  LogOut,
  Navigation,
  MessageSquare,
  Trash2,
  Compass,
  Activity,
  History,
  ChevronRight,
} from 'lucide-react';

import type { SelectedLocation } from './LocationSelection';

interface Props {
  user: string;
  onBack: () => void;
  onLogout: () => void;
  onSelect: (location: SelectedLocation) => void;
}

interface Favorite {
  key: string;
  name: string;
  latitude: number;
  longitude: number;
  savedAt?: string;
}

interface FeedbackRecord {
  id: string;
  locationName: string;
  latitude: number;
  longitude: number;
  predictedSunlight: number | null;
  actualSunlight: string;
  predictionAccuracy: string;
  rating: number;
  facilities: string[];
  comments: string;
  sessionDuration: number;
  submittedAt: string;
}

function readStorage<T>(key: string): T[] {
  try {
    const data = JSON.parse(localStorage.getItem(key) || '[]');

    return Array.isArray(data) ? data : [];
  } catch {
    return [];
  }
}

export default function Profile({ user, onBack, onLogout, onSelect }: Props) {
  const [favorites, setFavorites] = useState<Favorite[]>(() =>
    readStorage<Favorite>('sunspot-favorites')
  );

  const [recent] = useState<SelectedLocation[]>(() =>
    readStorage<SelectedLocation>('sunspot-recent')
  );

  const [realFeedback] = useState<FeedbackRecord[]>(() =>
    readStorage<FeedbackRecord>('sunspot-feedback')
  );

  const [demoFeedback] = useState<FeedbackRecord[]>(() =>
    readStorage<FeedbackRecord>('sunspot-demo-feedback')
  );

  const [tab, setTab] = useState<'favorites' | 'history' | 'feedback'>(
    'favorites'
  );

  const [demoMode, setDemoMode] = useState(false);

  const [message, setMessage] = useState('');

  const feedback = demoMode ? demoFeedback : realFeedback;

  // Calculate user statistics

  const totalVisits = feedback.length;

  const totalSeconds = feedback.reduce(
    (total, item) => total + (Number(item.sessionDuration) || 0),
    0
  );

  const totalMinutes = Math.floor(totalSeconds / 60);

  const totalHours = Math.floor(totalMinutes / 60);

  const remainingMinutes = totalMinutes % 60;

  const averageRating =
    totalVisits > 0
      ? (
          feedback.reduce(
            (total, item) => total + (Number(item.rating) || 0),
            0
          ) / totalVisits
        ).toFixed(1)
      : '—';

  // Count successful sunlight experiences

  const sunnyVisits = feedback.filter(
    (item) => item.actualSunlight === 'Yes'
  ).length;

  const partialVisits = feedback.filter(
    (item) => item.actualSunlight === 'Partially'
  ).length;

  const shadedVisits = feedback.filter(
    (item) => item.actualSunlight === 'No'
  ).length;

  // Remove a favorite

  function removeFavorite(key: string) {
    try {
      const updated = favorites.filter((item) => item.key !== key);

      localStorage.setItem('sunspot-favorites', JSON.stringify(updated));

      setFavorites(updated);

      setMessage('Favorite location removed.');
    } catch {
      setMessage('Unable to remove location.');
    }
  }

  // Open a location on map

  function openLocation(name: string, latitude: number, longitude: number) {
    if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) {
      setMessage('Location information unavailable.');

      return;
    }

    onSelect({
      name,
      latitude,
      longitude,
      type: 'saved',
    });
  }

  function formatDate(date: string) {
    const value = new Date(date);

    if (Number.isNaN(value.getTime())) {
      return '';
    }

    return value.toLocaleDateString('en-IN', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    });
  }

  const statistics = [
    {
      title: 'Recorded Visits',
      value: totalVisits,
      icon: <MapPin size={25} />,
      color: '#60a5fa',
    },

    {
      title: 'Time at Spots',
      value:
        totalHours > 0
          ? `${totalHours}h ${remainingMinutes}m`
          : totalMinutes > 0
          ? `${totalMinutes} min`
          : `${totalSeconds} sec`,
      icon: <Clock size={25} />,
      color: '#fbbf24',
    },

    {
      title: 'Saved Locations',
      value: favorites.length,
      icon: <Heart size={25} />,
      color: '#fb7185',
    },

    {
      title: 'Average Rating',
      value: averageRating,
      icon: <Star size={25} />,
      color: '#4ade80',
    },
  ];

  return (
    <>
      <style>
        {`
          .profile-page,
          .profile-page * {
            box-sizing: border-box;
          }

          .profile-page {
            position: fixed;
            inset: 0;
            overflow-y: auto;
            color: white;
            background:
              radial-gradient(
                circle at 15% 0%,
                #1d3658,
                transparent 40%
              ),
              radial-gradient(
                circle at 95% 95%,
                #183252,
                transparent 35%
              ),
              #081426;
            font-family: Inter, Arial, sans-serif;
            text-align: left;
          }

          .profile-navbar {
            display: flex;
            justify-content: space-between;
            align-items: center;
            padding: 22px 6%;
            background: #0a1629aa;
            border-bottom: 1px solid #ffffff12;
            backdrop-filter: blur(18px);
          }

          .profile-back,
          .profile-logout {
            display: flex;
            align-items: center;
            gap: 9px;
            border: 1px solid #334155;
            color: #e2e8f0;
            padding: 12px 16px;
            background: #182840;
            border-radius: 13px;
            cursor: pointer;
            font-size: 14px;
          }

          .profile-logout {
            color: #fda4af;
          }

          .profile-brand {
            display: flex;
            align-items: center;
            gap: 10px;
            color: #fbbf24;
            font-size: 24px;
            font-weight: 800;
          }

          .profile-container {
            max-width: 1100px;
            margin: 0 auto;
            padding: 40px 25px;
            animation: profileEnter 0.5s ease-out;
          }

          @keyframes profileEnter {
            from {
              opacity: 0;
              transform: translateY(20px);
            }
            to {
              opacity: 1;
              transform: translateY(0);
            }
          }

          .profile-banner {
            position: relative;
            overflow: hidden;
            padding: 35px;
            background:
              radial-gradient(
                circle at 85% 30%,
                #fbbf2425,
                transparent 35%
              ),
              linear-gradient(
                135deg,
                #1b3455,
                #13233c
              );
            border: 1px solid #ffffff15;
            border-radius: 26px;
            display: flex;
            align-items: center;
            gap: 24px;
            margin-bottom: 28px;
          }

          .profile-avatar {
            width: 105px;
            height: 105px;
            flex-shrink: 0;
            border-radius: 50%;
            background:
              linear-gradient(
                135deg,
                #fde68a,
                #f59e0b
              );
            display: grid;
            place-items: center;
            color: #10213a;
            font-size: 45px;
            font-weight: 800;
            box-shadow: 0 0 40px #fbbf2430;
            border: 4px solid #ffffff35;
          }

          .profile-name {
            margin: 0 0 8px;
            font-size: 31px;
            font-weight: 750;
            letter-spacing: -0.8px;
          }

          .profile-subtitle {
            color: #a8bbd4;
            font-size: 14px;
            margin-bottom: 14px;
          }

          .profile-badge {
            display: inline-flex;
            align-items: center;
            gap: 7px;
            color: #fbbf24;
            background: #fbbf2415;
            border: 1px solid #fbbf2430;
            padding: 8px 13px;
            border-radius: 25px;
            font-size: 12px;
            font-weight: 600;
          }

          .profile-banner-sun {
            position: absolute;
            right: 7%;
            color: #fbbf2425;
            pointer-events: none;
          }

          .profile-stats {
            display: grid;
            grid-template-columns:
              repeat(4,minmax(0,1fr));
            gap: 18px;
            margin-bottom: 25px;
          }

          .profile-stat {
            background: #13243d;
            padding: 23px;
            border-radius: 20px;
            border: 1px solid #ffffff12;
            transition: all 0.25s;
          }

          .profile-stat:hover {
            transform: translateY(-4px);
            border-color: #fbbf2440;
          }

          .profile-stat-icon {
            width: 48px;
            height: 48px;
            border-radius: 15px;
            display: grid;
            place-items: center;
            margin-bottom: 17px;
          }

          .profile-stat-value {
            font-size: 29px;
            font-weight: 750;
            margin-bottom: 7px;
          }

          .profile-stat-title {
            color: #94a3b8;
            font-size: 13px;
          }

          .profile-section {
            background: #12233b;
            border: 1px solid #ffffff12;
            border-radius: 23px;
            padding: 25px;
            margin-bottom: 25px;
          }

          .profile-section-heading {
            display: flex;
            justify-content: space-between;
            align-items: center;
            gap: 15px;
            flex-wrap: wrap;
            margin-bottom: 23px;
          }

          .profile-heading {
            display: flex;
            align-items: center;
            gap: 10px;
            font-size: 19px;
            font-weight: 700;
          }

          .profile-mode {
            display: flex;
            padding: 5px;
            background: #081629;
            border-radius: 12px;
            gap: 5px;
          }

          .profile-mode button {
            padding: 9px 15px;
            background: transparent;
            color: #94a3b8;
            border: none;
            border-radius: 9px;
            font-size: 13px;
            font-weight: 600;
            cursor: pointer;
          }

          .profile-mode button.active {
            background: #fbbf24;
            color: #111827;
          }

          .profile-bar {
            margin-bottom: 20px;
          }

          .profile-bar-label {
            display: flex;
            justify-content: space-between;
            align-items: center;
            margin-bottom: 9px;
            font-size: 14px;
            color: #cbd5e1;
          }

          .profile-bar-track {
            width: 100%;
            height: 12px;
            border-radius: 20px;
            overflow: hidden;
            background: #081629;
          }

          .profile-tabs {
            display: flex;
            gap: 12px;
            flex-wrap: wrap;
            margin-bottom: 20px;
          }

          .profile-tab {
            display: flex;
            align-items: center;
            gap: 8px;
            background: transparent;
            color: #94a3b8;
            border: 1px solid transparent;
            padding: 12px 16px;
            border-radius: 13px;
            cursor: pointer;
            font-size: 14px;
            font-weight: 600;
          }

          .profile-tab.active {
            background: #fbbf2418;
            border-color: #fbbf2430;
            color: #fbbf24;
          }

          .profile-item {
            display: flex;
            align-items: center;
            justify-content: space-between;
            gap: 15px;
            background: #0b1b32;
            border: 1px solid #263b56;
            padding: 17px;
            border-radius: 17px;
            margin-bottom: 12px;
          }

          .profile-item-content {
            display: flex;
            align-items: center;
            gap: 13px;
            min-width: 0;
          }

          .profile-item-icon {
            width: 45px;
            height: 45px;
            flex-shrink: 0;
            display: grid;
            place-items: center;
            background: #fbbf2415;
            color: #fbbf24;
            border-radius: 14px;
          }

          .profile-item-name {
            font-size: 15px;
            font-weight: 650;
            margin-bottom: 6px;
            overflow-wrap: anywhere;
          }

          .profile-item-description {
            font-size: 12px;
            color: #94a3b8;
            line-height: 1.6;
          }

          .profile-actions {
            display: flex;
            gap: 9px;
          }

          .profile-action {
            background: #213855;
            color: #93c5fd;
            display: flex;
            padding: 11px;
            border-radius: 12px;
            cursor: pointer;
            border: none;
          }

          .profile-action:hover {
            background: #304b70;
          }

          .profile-delete {
            background: #ef444415;
            color: #f87171;
          }

          .profile-empty {
            text-align: center;
            padding: 35px 15px;
            color: #94a3b8;
            font-size: 14px;
          }

          .profile-feedback-card {
            border: 1px solid #263b56;
            background: #0b1b32;
            border-radius: 17px;
            padding: 20px;
            margin-bottom: 14px;
          }

          .profile-explore {
            display: flex;
            justify-content: center;
            align-items: center;
            gap: 10px;
            width: 100%;
            background:
              linear-gradient(
                120deg,
                #fbbf24,
                #f59e0b
              );
            border: none;
            border-radius: 16px;
            padding: 17px;
            font-weight: 700;
            font-size: 16px;
            color: #111827;
            cursor: pointer;
          }

          .profile-note {
            color: #94a3b8;
            font-size: 12px;
            line-height: 1.6;
            margin-top: 25px;
            text-align: center;
          }

          @media (max-width: 750px) {
            .profile-stats {
              grid-template-columns: 1fr 1fr;
              gap: 12px;
            }

            .profile-container {
              padding: 25px 15px;
            }

            .profile-banner {
              padding: 25px 18px;
              gap: 17px;
            }

            .profile-avatar {
              width: 75px;
              height: 75px;
              font-size: 32px;
            }

            .profile-name {
              font-size: 23px;
            }

            .profile-banner-sun {
              display: none;
            }

            .profile-section {
              padding: 17px;
            }

            .profile-stat {
              padding: 17px;
            }

            .profile-stat-value {
              font-size: 23px;
            }

            .profile-navbar {
              padding: 16px;
            }

            .profile-brand {
              font-size: 19px;
            }

            .profile-back,
            .profile-logout {
              font-size: 12px;
              padding: 10px;
            }

            .profile-tab {
              font-size: 12px;
              padding: 9px;
            }

            .profile-item {
              flex-wrap: wrap;
            }
          }
        `}
      </style>

      <div className="profile-page">
        {/* Navigation bar */}

        <div className="profile-navbar">
          <button className="profile-back" onClick={onBack}>
            <ArrowLeft size={18} />
            Back
          </button>

          <div className="profile-brand">
            <Sun size={27} />
            SunSpot
          </div>

          <button className="profile-logout" onClick={onLogout}>
            <LogOut size={18} />
            Logout
          </button>
        </div>

        <div className="profile-container">
          {/* Profile information */}

          <div className="profile-banner">
            <div className="profile-avatar">{user.charAt(0).toUpperCase()}</div>

            <div>
              <h1 className="profile-name">{user}</h1>

              <div className="profile-subtitle">
                Welcome to your personal dashboard
              </div>

              <div className="profile-badge">
                <Compass size={16} />
                Sunshine Explorer
              </div>
            </div>

            <Sun size={150} className="profile-banner-sun" />
          </div>

          {/* Statistics */}

          <div className="profile-stats">
            {statistics.map((item) => (
              <div key={item.title} className="profile-stat">
                <div
                  className="profile-stat-icon"
                  style={{
                    background: `${item.color}20`,

                    color: item.color,
                  }}
                >
                  {item.icon}
                </div>

                <div
                  className="profile-stat-value"
                  style={{
                    color: item.color,
                  }}
                >
                  {item.value}
                </div>

                <div className="profile-stat-title">{item.title}</div>
              </div>
            ))}
          </div>

          {/* Sunlight activity */}

          <div className="profile-section">
            <div className="profile-section-heading">
              <div className="profile-heading">
                <Activity size={23} color="#fbbf24" />
                Sunlight Activity
              </div>

              <div className="profile-mode">
                <button
                  className={!demoMode ? 'active' : ''}
                  onClick={() => setDemoMode(false)}
                >
                  Real Visits
                </button>

                <button
                  className={demoMode ? 'active' : ''}
                  onClick={() => setDemoMode(true)}
                >
                  Demo Visits
                </button>
              </div>
            </div>

            {[
              {
                label: 'Sunny locations',
                value: sunnyVisits,
                color: '#4ade80',
              },

              {
                label: 'Partially sunny locations',
                value: partialVisits,
                color: '#fbbf24',
              },

              {
                label: 'Shaded locations',
                value: shadedVisits,
                color: '#f87171',
              },
            ].map((item) => (
              <div className="profile-bar" key={item.label}>
                <div className="profile-bar-label">
                  <span>{item.label}</span>

                  <strong
                    style={{
                      color: item.color,
                    }}
                  >
                    {item.value} visits
                  </strong>
                </div>

                <div className="profile-bar-track">
                  <div
                    style={{
                      width:
                        totalVisits > 0
                          ? `${(item.value / totalVisits) * 100}%`
                          : '0%',

                      height: '100%',

                      background: item.color,

                      borderRadius: '20px',

                      transition: 'width 0.6s ease',
                    }}
                  />
                </div>
              </div>
            ))}

            {totalVisits === 0 && (
              <div
                style={{
                  color: '#94a3b8',
                  fontSize: '13px',
                  lineHeight: 1.6,
                }}
              >
                Complete a journey and submit feedback to see your activity.
              </div>
            )}
          </div>

          {/* Saved locations and history */}

          <div className="profile-section">
            <div className="profile-tabs">
              <button
                className={
                  tab === 'favorites' ? 'profile-tab active' : 'profile-tab'
                }
                onClick={() => setTab('favorites')}
              >
                <Heart size={17} />
                Favorites
              </button>

              <button
                className={
                  tab === 'history' ? 'profile-tab active' : 'profile-tab'
                }
                onClick={() => setTab('history')}
              >
                <History size={17} />
                Recent Searches
              </button>

              <button
                className={
                  tab === 'feedback' ? 'profile-tab active' : 'profile-tab'
                }
                onClick={() => setTab('feedback')}
              >
                <MessageSquare size={17} />
                Feedback
              </button>
            </div>

            {/* Favorites */}

            {tab === 'favorites' && (
              <>
                {favorites.length === 0 ? (
                  <div className="profile-empty">
                    <Heart size={42} color="#64748b" />

                    <p>You haven't saved any SunSpots yet.</p>
                  </div>
                ) : (
                  favorites.map((item) => (
                    <div className="profile-item" key={item.key}>
                      <div className="profile-item-content">
                        <div className="profile-item-icon">
                          <Sun size={23} />
                        </div>

                        <div>
                          <div className="profile-item-name">{item.name}</div>

                          <div className="profile-item-description">
                            {Number(item.latitude).toFixed(5)},{' '}
                            {Number(item.longitude).toFixed(5)}
                            {item.savedAt && (
                              <div>Saved on {formatDate(item.savedAt)}</div>
                            )}
                          </div>
                        </div>
                      </div>

                      <div className="profile-actions">
                        <button
                          className="profile-action"
                          aria-label="Open location"
                          onClick={() =>
                            openLocation(
                              item.name,
                              item.latitude,
                              item.longitude
                            )
                          }
                        >
                          <Navigation size={19} />
                        </button>

                        <button
                          className="profile-action profile-delete"
                          aria-label="Remove favorite"
                          onClick={() => removeFavorite(item.key)}
                        >
                          <Trash2 size={19} />
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </>
            )}

            {/* Recent searches */}

            {tab === 'history' && (
              <>
                {recent.length === 0 ? (
                  <div className="profile-empty">
                    <History size={42} color="#64748b" />

                    <p>No recent searches yet.</p>
                  </div>
                ) : (
                  recent.map((item, index) => (
                    <div key={index} className="profile-item">
                      <div className="profile-item-content">
                        <div className="profile-item-icon">
                          <MapPin size={22} />
                        </div>

                        <div>
                          <div className="profile-item-name">{item.name}</div>

                          <div className="profile-item-description">
                            {Number(item.latitude).toFixed(5)},{' '}
                            {Number(item.longitude).toFixed(5)}
                          </div>
                        </div>
                      </div>

                      <button
                        className="profile-action"
                        aria-label="Explore location"
                        onClick={() =>
                          openLocation(item.name, item.latitude, item.longitude)
                        }
                      >
                        <ChevronRight size={21} />
                      </button>
                    </div>
                  ))
                )}
              </>
            )}

            {/* Feedback records */}

            {tab === 'feedback' && (
              <>
                {feedback.length === 0 ? (
                  <div className="profile-empty">
                    <MessageSquare size={42} color="#64748b" />

                    <p>No feedback submitted yet.</p>
                  </div>
                ) : (
                  [...feedback].reverse().map((item) => (
                    <div className="profile-feedback-card" key={item.id}>
                      <div
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          flexWrap: 'wrap',
                          gap: '10px',
                        }}
                      >
                        <strong>{item.locationName}</strong>

                        <span
                          style={{
                            fontSize: '12px',
                            color: '#94a3b8',
                          }}
                        >
                          {formatDate(item.submittedAt)}
                        </span>
                      </div>

                      <div
                        style={{
                          display: 'flex',
                          gap: '5px',
                          margin: '13px 0',
                        }}
                      >
                        {[1, 2, 3, 4, 5].map((value) => (
                          <Star
                            key={value}
                            size={18}
                            color={value <= item.rating ? '#fbbf24' : '#475569'}
                            fill={value <= item.rating ? '#fbbf24' : 'none'}
                          />
                        ))}
                      </div>

                      <div
                        style={{
                          color: '#cbd5e1',
                          fontSize: '14px',
                          lineHeight: 1.9,
                        }}
                      >
                        <div>
                          Predicted sunlight:{' '}
                          {item.predictedSunlight === null
                            ? 'Unknown'
                            : `${item.predictedSunlight}%`}
                        </div>

                        <div>Actual sunlight: {item.actualSunlight}</div>

                        <div>
                          Prediction accuracy: {item.predictionAccuracy}
                        </div>

                        <div>
                          Time spent: {Math.floor(item.sessionDuration / 60)}{' '}
                          min {item.sessionDuration % 60} sec
                        </div>

                        {item.facilities?.length > 0 && (
                          <div>Facilities: {item.facilities.join(', ')}</div>
                        )}
                      </div>

                      {item.comments && (
                        <div
                          style={{
                            marginTop: '12px',
                            padding: '13px',
                            borderRadius: '12px',
                            background: '#162a46',
                            color: '#e2e8f0',
                            fontSize: '14px',
                            overflowWrap: 'anywhere',
                          }}
                        >
                          {item.comments}
                        </div>
                      )}
                    </div>
                  ))
                )}
              </>
            )}

            {message && (
              <div
                style={{
                  color: '#fbbf24',
                  fontSize: '13px',
                  marginTop: '14px',
                }}
              >
                {message}
              </div>
            )}
          </div>

          <button className="profile-explore" onClick={onBack}>
            <Compass size={21} />
            Explore More SunSpots
            <ChevronRight size={19} />
          </button>

          <div className="profile-note">
            Statistics are based on submitted feedback and saved locations in
            this browser.
            <br />
            SunSpot • Intelligent Sunlight Finder
          </div>
        </div>
      </div>
    </>
  );
}
