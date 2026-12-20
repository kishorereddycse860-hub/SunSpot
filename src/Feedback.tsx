import { useState } from 'react';

import {
  Star,
  Sun,
  CloudSun,
  Cloud,
  CheckCircle,
  MessageSquare,
  Send,
  X,
  Clock,
  Heart,
} from 'lucide-react';

import type { SunSpot } from './sunlightFinder';

interface Props {
  destination: SunSpot;
  timeSpent: number;
  mode: 'demo' | 'gps';
  onClose: () => void;
}

export default function Feedback({
  destination,
  timeSpent,
  mode,
  onClose,
}: Props) {
  const [rating, setRating] = useState(0);

  const [hoverRating, setHoverRating] = useState(0);

  const [sunlight, setSunlight] = useState('');

  const [accuracy, setAccuracy] = useState('');

  const [facilities, setFacilities] = useState<string[]>([]);

  const [comments, setComments] = useState('');

  const [submitted, setSubmitted] = useState(false);

  const [error, setError] = useState('');

  const facilityOptions = [
    '🪑 Seating',
    '🌳 Garden',
    '💧 Drinking Water',
    '🅿️ Parking',
    '♿ Accessibility',
    '🚻 Restroom',
    '☕ Cafeteria',
    '🚶 Walking Path',
  ];

  const accuracyOptions = [
    'Very Accurate',
    'Mostly Accurate',
    'Partially Accurate',
    'Inaccurate',
    'Unable to verify',
  ];

  const ratingLabels = ['', 'Poor', 'Fair', 'Good', 'Very Good', 'Excellent'];

  // Format session duration

  function formatSessionTime(seconds: number) {
    const minutes = Math.floor(seconds / 60);

    const remainingSeconds = seconds % 60;

    return `${minutes} min ${remainingSeconds} sec`;
  }

  // Select or deselect facilities

  function toggleFacility(facility: string) {
    setFacilities((previous) => {
      if (previous.includes(facility)) {
        return previous.filter((item) => item !== facility);
      }

      return [...previous, facility];
    });
  }

  // Submit feedback

  function submitFeedback() {
    setError('');

    if (rating === 0) {
      setError('Please select a star rating.');

      return;
    }

    if (!sunlight) {
      setError('Please select sunlight availability.');

      return;
    }

    if (!accuracy) {
      setError('Please select prediction accuracy.');

      return;
    }

    const feedback = {
      id: crypto.randomUUID(),

      locationName: destination.name,

      latitude: destination.coordinates[1],

      longitude: destination.coordinates[0],

      predictedSunlight: destination.percentage,

      actualSunlight: sunlight,

      predictionAccuracy: accuracy,

      rating,

      facilities,

      comments: comments.trim(),

      sessionDuration: timeSpent,

      mode,

      submittedAt: new Date().toISOString(),
    };

    try {
      // Keep demo and real feedback separate

      const storageKey =
        mode === 'demo' ? 'sunspot-demo-feedback' : 'sunspot-feedback';

      const stored = JSON.parse(localStorage.getItem(storageKey) || '[]');

      const previousFeedback = Array.isArray(stored) ? stored : [];

      previousFeedback.push(feedback);

      localStorage.setItem(storageKey, JSON.stringify(previousFeedback));

      setSubmitted(true);
    } catch {
      setError('Unable to save feedback. Please try again.');
    }
  }

  // Feedback success screen

  if (submitted) {
    return (
      <div
        style={{
          position: 'fixed',
          inset: 0,
          background: 'rgba(0,0,0,0.45)',
          backdropFilter: 'blur(6px)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 8000,
          padding: '20px',
          boxSizing: 'border-box',
        }}
      >
        <div
          style={{
            width: '390px',
            maxWidth: '100%',
            background: 'linear-gradient(145deg,#0f172a,#172554)',
            color: 'white',
            padding: '35px',
            borderRadius: '28px',
            textAlign: 'center',
            boxSizing: 'border-box',
            fontFamily: 'Arial, sans-serif',
            border: '1px solid #334155',
            boxShadow: '0 25px 70px #0006',
          }}
        >
          <div
            style={{
              background: '#22c55e20',
              width: '90px',
              height: '90px',
              borderRadius: '50%',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              margin: '0 auto 20px',
            }}
          >
            <CheckCircle size={52} color="#4ade80" />
          </div>

          <h2
            style={{
              color: '#4ade80',
              marginBottom: '12px',
            }}
          >
            Thank You!
          </h2>

          <div
            style={{
              color: '#cbd5e1',
              fontSize: '15px',
              lineHeight: 1.7,
            }}
          >
            Your feedback has been saved successfully on this device.
          </div>

          <div
            style={{
              display: 'flex',
              justifyContent: 'center',
              gap: '7px',
              margin: '20px 0',
            }}
          >
            {[1, 2, 3, 4, 5].map((value) => (
              <Star
                key={value}
                size={28}
                color={value <= rating ? '#fbbf24' : '#475569'}
                fill={value <= rating ? '#fbbf24' : 'none'}
              />
            ))}
          </div>

          <div
            style={{
              background: '#1e293b',
              borderRadius: '15px',
              padding: '16px',
              marginBottom: '22px',
              color: '#e2e8f0',
              fontSize: '14px',
            }}
          >
            ☀️ Time spent at SunSpot
            <div
              style={{
                fontSize: '22px',
                fontWeight: 'bold',
                color: '#fbbf24',
                marginTop: '8px',
              }}
            >
              {formatSessionTime(timeSpent)}
            </div>
          </div>

          <button
            onClick={onClose}
            style={{
              width: '100%',
              padding: '15px',
              background: '#fbbf24',
              color: '#111827',
              border: 'none',
              borderRadius: '15px',
              fontWeight: 'bold',
              cursor: 'pointer',
              fontSize: '15px',
            }}
          >
            Back to Map
          </button>
        </div>
      </div>
    );
  }

  // Main feedback form

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        background: 'rgba(0,0,0,0.40)',
        backdropFilter: 'blur(5px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '16px',
        boxSizing: 'border-box',
        zIndex: 8000,
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="SunSpot feedback"
        style={{
          width: '460px',
          maxWidth: '100%',
          maxHeight: '92vh',
          overflowY: 'auto',

          background: 'linear-gradient(145deg,#0f172a,#14213b)',

          color: 'white',
          borderRadius: '26px',
          padding: '24px',
          boxSizing: 'border-box',
          fontFamily: 'Arial, sans-serif',
          border: '1px solid #334155',
          boxShadow: '0 25px 80px #0006',
          textAlign: 'left',
        }}
      >
        {/* Header */}

        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginBottom: '20px',
          }}
        >
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '10px',
              fontSize: '21px',
              fontWeight: 'bold',
              color: '#fbbf24',
            }}
          >
            <Sun size={28} />
            SunSpot Feedback
          </div>

          <button
            onClick={onClose}
            aria-label="Close feedback"
            style={{
              background: '#334155',
              color: 'white',
              border: 'none',
              borderRadius: '50%',
              padding: '9px',
              cursor: 'pointer',
              display: 'flex',
            }}
          >
            <X size={19} />
          </button>
        </div>

        <div
          style={{
            color: '#cbd5e1',
            fontSize: '14px',
            lineHeight: 1.6,
            marginBottom: '18px',
          }}
        >
          How was your experience at this SunSpot?
        </div>

        {/* Session summary */}

        <div
          style={{
            background: '#1e293b',
            padding: '16px',
            borderRadius: '16px',
            marginBottom: '22px',
            display: 'grid',
            gridTemplateColumns: '1fr 1fr',
            gap: '12px',
          }}
        >
          <div>
            <Sun size={22} color="#fbbf24" />

            <div
              style={{
                color: '#94a3b8',
                fontSize: '12px',
                marginTop: '7px',
              }}
            >
              Predicted sunlight
            </div>

            <div
              style={{
                fontSize: '20px',
                color: '#fbbf24',
                fontWeight: 'bold',
                marginTop: '5px',
              }}
            >
              {destination.percentage === null
                ? 'Unknown'
                : `${destination.percentage}%`}
            </div>
          </div>

          <div>
            <Clock size={22} color="#60a5fa" />

            <div
              style={{
                color: '#94a3b8',
                fontSize: '12px',
                marginTop: '7px',
              }}
            >
              Time spent
            </div>

            <div
              style={{
                fontSize: '16px',
                color: 'white',
                fontWeight: 'bold',
                marginTop: '5px',
              }}
            >
              {formatSessionTime(timeSpent)}
            </div>
          </div>
        </div>

        {mode === 'demo' && (
          <div
            style={{
              color: '#c4b5fd',
              background: '#8b5cf620',
              padding: '12px',
              borderRadius: '12px',
              marginBottom: '18px',
              fontSize: '13px',
            }}
          >
            Demo session. Feedback will be stored separately from real visits.
          </div>
        )}

        {/* Star rating */}

        <div
          style={{
            textAlign: 'center',
            marginBottom: '25px',
          }}
        >
          <div
            style={{
              fontSize: '16px',
              fontWeight: 'bold',
              marginBottom: '15px',
            }}
          >
            Rate your experience
          </div>

          <div
            style={{
              display: 'flex',
              justifyContent: 'center',
              gap: '8px',
            }}
          >
            {[1, 2, 3, 4, 5].map((value) => (
              <button
                key={value}
                aria-label={`${value} stars`}
                aria-pressed={rating === value}
                onClick={() => setRating(value)}
                onMouseEnter={() => setHoverRating(value)}
                onMouseLeave={() => setHoverRating(0)}
                style={{
                  background: 'transparent',
                  border: 'none',
                  padding: '3px',
                  cursor: 'pointer',
                  display: 'flex',
                }}
              >
                <Star
                  size={34}
                  color={
                    value <= (hoverRating || rating) ? '#fbbf24' : '#64748b'
                  }
                  fill={value <= (hoverRating || rating) ? '#fbbf24' : 'none'}
                />
              </button>
            ))}
          </div>

          <div
            style={{
              fontSize: '14px',
              color: '#fbbf24',
              marginTop: '10px',
              minHeight: '18px',
              fontWeight: 'bold',
            }}
          >
            {ratingLabels[hoverRating || rating] || 'Select your rating'}
          </div>
        </div>

        {/* Actual sunlight availability */}

        <div
          style={{
            marginBottom: '24px',
          }}
        >
          <div
            style={{
              fontWeight: 'bold',
              fontSize: '15px',
              marginBottom: '12px',
            }}
          >
            Was sunlight available?
          </div>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: '1fr 1fr 1fr',
              gap: '8px',
            }}
          >
            {[
              {
                label: 'Yes',
                icon: <Sun size={26} />,
                color: '#4ade80',
              },
              {
                label: 'Partially',
                icon: <CloudSun size={26} />,
                color: '#fbbf24',
              },
              {
                label: 'No',
                icon: <Cloud size={26} />,
                color: '#f87171',
              },
            ].map((option) => (
              <button
                key={option.label}
                onClick={() => setSunlight(option.label)}
                aria-pressed={sunlight === option.label}
                style={{
                  padding: '15px 5px',

                  background:
                    sunlight === option.label ? `${option.color}25` : '#1e293b',

                  color: option.color,

                  border:
                    sunlight === option.label
                      ? `2px solid ${option.color}`
                      : '2px solid transparent',

                  borderRadius: '14px',

                  display: 'flex',

                  flexDirection: 'column',

                  alignItems: 'center',

                  gap: '8px',

                  cursor: 'pointer',

                  fontSize: '13px',

                  fontWeight: 'bold',
                }}
              >
                {option.icon}

                {option.label}
              </button>
            ))}
          </div>
        </div>

        {/* Prediction accuracy */}

        <div
          style={{
            marginBottom: '24px',
          }}
        >
          <div
            style={{
              fontWeight: 'bold',
              fontSize: '15px',
              marginBottom: '12px',
            }}
          >
            How accurate was our prediction?
          </div>

          <div
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              gap: '8px',
            }}
          >
            {accuracyOptions.map((option) => (
              <button
                key={option}
                onClick={() => setAccuracy(option)}
                aria-pressed={accuracy === option}
                style={{
                  background: accuracy === option ? '#fbbf24' : '#1e293b',

                  color: accuracy === option ? '#111827' : '#e2e8f0',

                  border: '1px solid #475569',

                  padding: '10px 13px',

                  borderRadius: '12px',

                  cursor: 'pointer',

                  fontSize: '13px',

                  fontWeight: 'bold',
                }}
              >
                {option}
              </button>
            ))}
          </div>
        </div>

        {/* Available facilities */}

        <div
          style={{
            marginBottom: '23px',
          }}
        >
          <div
            style={{
              fontWeight: 'bold',
              fontSize: '15px',
              marginBottom: '5px',
            }}
          >
            Available facilities
          </div>

          <div
            style={{
              color: '#94a3b8',
              fontSize: '12px',
              marginBottom: '12px',
            }}
          >
            Select all that apply (optional)
          </div>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: '1fr 1fr',
              gap: '8px',
            }}
          >
            {facilityOptions.map((facility) => (
              <button
                key={facility}
                onClick={() => toggleFacility(facility)}
                aria-pressed={facilities.includes(facility)}
                style={{
                  background: facilities.includes(facility)
                    ? '#16a34a35'
                    : '#1e293b',

                  color: facilities.includes(facility) ? '#4ade80' : '#e2e8f0',

                  border: facilities.includes(facility)
                    ? '1px solid #22c55e'
                    : '1px solid #334155',

                  borderRadius: '12px',

                  padding: '11px',

                  fontSize: '13px',

                  cursor: 'pointer',

                  textAlign: 'left',
                }}
              >
                {facility}
              </button>
            ))}
          </div>
        </div>

        {/* Comments */}

        <div
          style={{
            marginBottom: '20px',
          }}
        >
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              marginBottom: '12px',
              fontSize: '15px',
              fontWeight: 'bold',
            }}
          >
            <MessageSquare size={18} color="#fbbf24" />
            Additional comments
          </div>

          <textarea
            value={comments}
            onChange={(event) => setComments(event.target.value)}
            maxLength={500}
            placeholder="Tell us about your experience..."
            style={{
              width: '100%',
              minHeight: '95px',
              resize: 'vertical',
              background: '#1e293b',
              border: '1px solid #475569',
              color: 'white',
              padding: '14px',
              borderRadius: '14px',
              boxSizing: 'border-box',
              fontFamily: 'Arial, sans-serif',
              fontSize: '14px',
            }}
          />

          <div
            style={{
              fontSize: '11px',
              color: '#94a3b8',
              textAlign: 'right',
              marginTop: '5px',
            }}
          >
            {comments.length}/500
          </div>
        </div>

        {/* Validation error */}

        {error && (
          <div
            role="alert"
            style={{
              background: '#ef444420',
              border: '1px solid #ef444460',
              color: '#fca5a5',
              padding: '12px',
              borderRadius: '12px',
              fontSize: '13px',
              marginBottom: '15px',
            }}
          >
            {error}
          </div>
        )}

        {/* Submit button */}

        <button
          onClick={submitFeedback}
          style={{
            width: '100%',
            padding: '15px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '10px',
            background: 'linear-gradient(90deg,#fbbf24,#f59e0b)',
            color: '#111827',
            border: 'none',
            borderRadius: '15px',
            fontWeight: 'bold',
            fontSize: '15px',
            cursor: 'pointer',
          }}
        >
          <Send size={19} />
          Submit Feedback
        </button>

        {/* Skip button */}

        <button
          onClick={onClose}
          style={{
            width: '100%',
            padding: '13px',
            background: 'transparent',
            border: 'none',
            color: '#94a3b8',
            fontSize: '14px',
            marginTop: '5px',
            cursor: 'pointer',
          }}
        >
          Skip for now
        </button>

        <div
          style={{
            fontSize: '11px',
            color: '#94a3b8',
            lineHeight: 1.6,
            textAlign: 'center',
            marginTop: '10px',
          }}
        >
          <Heart size={13} color="#fb7185" /> Your feedback and selected
          location are stored in this browser.
        </div>
      </div>
    </div>
  );
}
