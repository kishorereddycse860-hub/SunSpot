import { useEffect, useState } from 'react';
import { Sun, Play, Pause, Clock, Calendar, RotateCcw } from 'lucide-react';

interface Props {
  onTimeChange: (date: Date) => void;
}

function getToday() {
  const now = new Date();

  return [
    now.getFullYear(),
    String(now.getMonth() + 1).padStart(2, '0'),
    String(now.getDate()).padStart(2, '0'),
  ].join('-');
}

export default function SunControls({ onTimeChange }: Props) {
  const [playing, setPlaying] = useState(false);

  const [minutes, setMinutes] = useState(
    () => new Date().getHours() * 60 + new Date().getMinutes()
  );

  const [date, setDate] = useState(getToday);

  useEffect(() => {
    if (!date) return;

    const selected = new Date(date + 'T00:00:00');

    selected.setHours(Math.floor(minutes / 60), minutes % 60, 0, 0);

    onTimeChange(selected);
  }, [minutes, date, onTimeChange]);

  useEffect(() => {
    if (!playing) return;

    const timer = setInterval(() => {
      setMinutes((previous) => {
        if (previous >= 1435) return 0;
        return previous + 5;
      });
    }, 250);

    return () => clearInterval(timer);
  }, [playing]);

  const resetTime = () => {
    const now = new Date();

    setPlaying(false);
    setDate(getToday());
    setMinutes(now.getHours() * 60 + now.getMinutes());
  };

  const hours = Math.floor(minutes / 60);
  const mins = minutes % 60;

  const formattedTime =
    `${hours % 12 || 12}:` +
    `${String(mins).padStart(2, '0')} ` +
    `${hours >= 12 ? 'PM' : 'AM'}`;

  return (
    <div
      style={{
        position: 'fixed',
        bottom: '30px',
        left: '50%',
        transform: 'translateX(-50%)',
        width: 'min(90vw, 500px)',
        background: 'rgba(15,23,42,0.95)',
        backdropFilter: 'blur(20px)',
        padding: '20px',
        borderRadius: '24px',
        color: 'white',
        zIndex: 1000,
        boxShadow: '0 10px 40px #0004',
        boxSizing: 'border-box',
        fontFamily: 'Arial, sans-serif',
      }}
    >
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '10px',
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
          }}
        >
          <Sun color="#fbbf24" size={26} />
          <strong>SunSpot</strong>
        </div>

        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
          }}
        >
          <Clock size={18} />

          <strong style={{ color: '#fbbf24' }}>{formattedTime}</strong>
        </div>
      </div>

      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: '12px',
          marginTop: '18px',
        }}
      >
        <button
          aria-label={playing ? 'Pause' : 'Play'}
          onClick={() => setPlaying(!playing)}
          style={{
            background: '#fbbf24',
            color: '#111827',
            border: 'none',
            borderRadius: '50%',
            width: '44px',
            height: '44px',
            flexShrink: 0,
            padding: 0,
            display: 'grid',
            placeItems: 'center',
            cursor: 'pointer',
          }}
        >
          {playing ? <Pause size={20} /> : <Play size={20} />}
        </button>

        <input
          type="range"
          aria-label="Simulation time"
          min="0"
          max="1439"
          value={minutes}
          onChange={(e) => {
            setPlaying(false);
            setMinutes(Number(e.target.value));
          }}
          style={{
            flex: 1,
            minWidth: 0,
            accentColor: '#fbbf24',
            cursor: 'pointer',
          }}
        />

        <button
          aria-label="Reset to current time"
          onClick={resetTime}
          style={{
            background: '#334155',
            border: 'none',
            color: 'white',
            padding: '10px',
            borderRadius: '12px',
            cursor: 'pointer',
          }}
        >
          <RotateCcw size={18} />
        </button>
      </div>

      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          marginTop: '10px',
          fontSize: '12px',
          color: '#94a3b8',
        }}
      >
        <span>12 AM</span>
        <span>6 AM</span>
        <span>12 PM</span>
        <span>6 PM</span>
        <span>12 AM</span>
      </div>

      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          marginTop: '20px',
          gap: '10px',
          flexWrap: 'wrap',
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
          }}
        >
          <Calendar size={18} />

          <input
            type="date"
            aria-label="Simulation date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            style={{
              background: '#334155',
              color: 'white',
              border: 'none',
              padding: '8px',
              borderRadius: '8px',
              colorScheme: 'dark',
            }}
          />
        </div>

        <button
          onClick={resetTime}
          style={{
            background: '#15803d',
            color: 'white',
            border: 'none',
            padding: '9px 16px',
            borderRadius: '10px',
            fontWeight: 'bold',
            cursor: 'pointer',
          }}
        >
          Now
        </button>
      </div>
    </div>
  );
}
