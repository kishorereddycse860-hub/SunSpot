import { useEffect, useState } from 'react';

import { UserRound, Sun } from 'lucide-react';

import {
  onAuthStateChanged,
  signOut,
} from 'firebase/auth';

import { auth } from './firebase';

import Login from './Login';
import LocationSelection from './LocationSelection';
import Profile from './Profile';
import SunMap from './SunMap';

import type {
  SelectedLocation,
} from './LocationSelection';

export default function App() {
  const [user, setUser] = useState<string | null>(null);

  const [location, setLocation] =
    useState<SelectedLocation | null>(null);

  const [showProfile, setShowProfile] = useState(false);

  const [loading, setLoading] = useState(true);

  const [guest, setGuest] = useState(false);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(
      auth,
      (firebaseUser) => {
        if (firebaseUser) {
          setGuest(false);

          setUser(
            firebaseUser.displayName ||
              firebaseUser.email?.split('@')[0] ||
              'SunSpot User'
          );
        } else {
          setUser(null);
          setGuest(false);
        }

        setLocation(null);
        setShowProfile(false);
        setLoading(false);
      },
      (error) => {
        console.error('Authentication error:', error);
        setUser(null);
        setGuest(false);
        setLoading(false);
      }
    );

    return () => unsubscribe();
  }, []);

  function handleLogin(name: string) {
    if (auth.currentUser) {
      setGuest(false);

      setUser(
        auth.currentUser.displayName ||
          auth.currentUser.email?.split('@')[0] ||
          name
      );
    } else if (name === 'Guest') {
      setGuest(true);
      setUser('Guest');
    } else {
      return;
    }

    setLocation(null);
    setShowProfile(false);
  }

  async function handleLogout() {
    try {
      if (!guest || auth.currentUser) {
        await signOut(auth);
      }

      setUser(null);
      setGuest(false);
      setLocation(null);
      setShowProfile(false);
    } catch (error) {
      console.error('Logout failed:', error);

      window.alert(
        'Logout failed. Please try again.'
      );
    }
  }

  function handleLocation(selected: SelectedLocation) {
    setLocation(selected);
    setShowProfile(false);
  }

  function changeLocation() {
    setLocation(null);
    setShowProfile(false);
  }

  if (loading) {
    return (
      <div
        style={{
          position: 'fixed',
          inset: 0,
          background:
            'linear-gradient(145deg, #09152b, #172d48)',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'center',
          alignItems: 'center',
          color: 'white',
          fontFamily: 'Arial, sans-serif',
          gap: '18px',
        }}
      >
        <style>
          {`
            @keyframes sunspotLoading {
              from {
                transform: rotate(0deg);
              }
              to {
                transform: rotate(360deg);
              }
            }
          `}
        </style>

        <Sun
          size={65}
          color="#fbbf24"
          style={{
            animation:
              'sunspotLoading 6s linear infinite',
          }}
        />

        <div
          style={{
            fontSize: '32px',
            fontWeight: 800,
            color: '#fbbf24',
          }}
        >
          SunSpot
        </div>

        <div
          style={{
            color: '#94a3b8',
            fontSize: '14px',
          }}
        >
          Getting things ready...
        </div>
      </div>
    );
  }

  if (!user) {
    return <Login onLogin={handleLogin} />;
  }

  if (showProfile) {
    return (
      <Profile
        user={user}
        onBack={() => setShowProfile(false)}
        onLogout={handleLogout}
        onSelect={handleLocation}
      />
    );
  }

  if (!location) {
    return (
      <>
        <LocationSelection
          user={user}
          onSelect={handleLocation}
          onLogout={handleLogout}
        />

        <button
          onClick={() => setShowProfile(true)}
          style={{
            position: 'fixed',
            bottom: '22px',
            right: '22px',
            zIndex: 1200,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '9px',
            background: '#fbbf24',
            color: '#0f172a',
            border: 'none',
            padding: '14px 20px',
            fontWeight: 700,
            fontSize: '14px',
            borderRadius: '16px',
            cursor: 'pointer',
            boxShadow: '0 8px 30px #0003',
            fontFamily: 'Arial, sans-serif',
          }}
        >
          <UserRound size={19} />

          My Profile
        </button>
      </>
    );
  }

  return (
    <SunMap
      key={`${location.latitude}-${location.longitude}`}
      initialLocation={location}
      onChangeLocation={changeLocation}
    />
  );
}
