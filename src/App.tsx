import { useState } from 'react';

import { UserRound } from 'lucide-react';

import Login from './Login';

import LocationSelection from './LocationSelection';

import Profile from './Profile';

import SunMap from './SunMap';

import type { SelectedLocation } from './LocationSelection';

export default function App() {
  // User information

  const [user, setUser] = useState<string | null>(null);

  // Selected location

  const [location, setLocation] = useState<SelectedLocation | null>(null);

  // Profile visibility

  const [showProfile, setShowProfile] = useState(false);

  // Handle login

  function handleLogin(name: string) {
    setUser(name);

    setLocation(null);

    setShowProfile(false);
  }

  // Handle logout

  function handleLogout() {
    setUser(null);

    setLocation(null);

    setShowProfile(false);
  }

  // Handle location selection

  function handleLocation(selected: SelectedLocation) {
    setLocation(selected);

    setShowProfile(false);
  }

  // Change location

  function changeLocation() {
    setLocation(null);

    setShowProfile(false);
  }

  // Login page

  if (!user) {
    return <Login onLogin={handleLogin} />;
  }

  // Profile page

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

  // Location selection page

  if (!location) {
    return (
      <>
        <LocationSelection
          user={user}
          onSelect={handleLocation}
          onLogout={handleLogout}
        />

        <button
          type="button"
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

  // Main SunSpot map

  return (
    <SunMap
      key={`${location.latitude}-${location.longitude}`}
      initialLocation={location}
      onChangeLocation={changeLocation}
    />
  );
}
