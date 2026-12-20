import { useEffect, useState } from 'react';

import { ShieldCheck, ShieldAlert, LoaderCircle, X } from 'lucide-react';

import { initializeCedar, checkNavigationPermission } from './cedarPolicy';

type Status = 'loading' | 'ready' | 'error';

export default function CedarStatus() {
  const [status, setStatus] = useState<Status>('loading');

  const [expanded, setExpanded] = useState(false);

  const [tests, setTests] = useState<{ name: string; passed: boolean }[]>([]);

  useEffect(() => {
    let cancelled = false;

    async function loadCedar() {
      try {
        await initializeCedar();

        const validGPS = {
          mode: 'gps' as const,
          gpsAccuracy: 10,
          pedestrianAccess: true,
          currentTime: true,
          gpsEnabled: true,
        };

        const results = [
          {
            name: 'Demo navigation allowed',

            passed: checkNavigationPermission({
              ...validGPS,
              mode: 'demo',
              gpsEnabled: false,
              pedestrianAccess: false,
            }).allowed,
          },

          {
            name: 'Valid GPS allowed',

            passed: checkNavigationPermission(validGPS).allowed,
          },

          {
            name: 'Poor GPS blocked',

            passed: !checkNavigationPermission({
              ...validGPS,
              gpsAccuracy: 80,
            }).allowed,
          },

          {
            name: 'Unverified paths blocked',

            passed: !checkNavigationPermission({
              ...validGPS,
              pedestrianAccess: false,
            }).allowed,
          },

          {
            name: 'Simulated time blocked',

            passed: !checkNavigationPermission({
              ...validGPS,
              currentTime: false,
            }).allowed,
          },

          {
            name: 'Disabled GPS blocked',

            passed: !checkNavigationPermission({
              ...validGPS,
              gpsEnabled: false,
            }).allowed,
          },
        ];

        if (cancelled) return;

        setTests(results);

        setStatus(results.every((test) => test.passed) ? 'ready' : 'error');
      } catch (error) {
        console.error(error);

        if (!cancelled) {
          setStatus('error');
        }
      }
    }

    loadCedar();

    return () => {
      cancelled = true;
    };
  }, []);

  const color =
    status === 'ready' ? '#4ade80' : status === 'error' ? '#f87171' : '#fbbf24';

  return (
    <div
      style={{
        position: 'fixed',
        top: '185px',
        right: '15px',
        zIndex: 120,
        fontFamily: 'Arial, sans-serif',
        textAlign: 'left',
      }}
    >
      <button
        type="button"
        onClick={() => setExpanded(!expanded)}
        aria-expanded={expanded}
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: '8px',
          background: '#0f172af5',
          color,
          border: `1px solid ${color}55`,
          borderRadius: '14px',
          padding: '12px 15px',
          cursor: 'pointer',
          fontSize: '13px',
          fontWeight: 700,
          boxShadow: '0 8px 25px #0003',
          marginLeft: 'auto',
        }}
      >
        {status === 'loading' && <LoaderCircle size={18} />}

        {status === 'ready' && <ShieldCheck size={18} />}

        {status === 'error' && <ShieldAlert size={18} />}

        {status === 'loading'
          ? 'Loading Cedar...'
          : status === 'ready'
          ? 'Cedar Ready'
          : 'Cedar Error'}
      </button>

      {expanded && (
        <div
          style={{
            background: '#0f172af8',
            color: 'white',
            width: '260px',
            maxWidth: '85vw',
            padding: '18px',
            borderRadius: '18px',
            marginTop: '10px',
            boxShadow: '0 12px 40px #0004',
            border: '1px solid #ffffff20',
            boxSizing: 'border-box',
          }}
        >
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              marginBottom: '14px',
            }}
          >
            <strong
              style={{
                color: '#fbbf24',
                fontSize: '17px',
              }}
            >
              AWS Cedar
            </strong>

            <button
              type="button"
              aria-label="Close Cedar panel"
              onClick={() => setExpanded(false)}
              style={{
                background: 'transparent',
                border: 'none',
                color: 'white',
                cursor: 'pointer',
                padding: 0,
              }}
            >
              <X size={18} />
            </button>
          </div>

          <div
            style={{
              fontSize: '12px',
              color: '#94a3b8',
              marginBottom: '15px',
            }}
          >
            Navigation policy tests
          </div>

          {tests.map((test) => (
            <div
              key={test.name}
              style={{
                display: 'flex',
                gap: '8px',
                alignItems: 'center',
                marginBottom: '12px',
                fontSize: '12px',
              }}
            >
              <span
                style={{
                  color: test.passed ? '#4ade80' : '#f87171',
                }}
              >
                {test.passed ? '✓' : '×'}
              </span>

              {test.name}
            </div>
          ))}

          <div
            style={{
              borderTop: '1px solid #ffffff20',
              marginTop: '15px',
              paddingTop: '12px',
              color,
              fontSize: '13px',
              fontWeight: 700,
            }}
          >
            {status === 'ready'
              ? '6/6 policy tests passed'
              : status === 'loading'
              ? 'Initializing...'
              : 'Check browser console'}
          </div>

          <div
            style={{
              marginTop: '10px',
              color: '#94a3b8',
              fontSize: '11px',
            }}
          >
            Powered by Cedar WebAssembly
          </div>
        </div>
      )}
    </div>
  );
}
