import { useState } from 'react';
import type { FormEvent } from 'react';

import {
  Sun,
  Mail,
  Lock,
  Eye,
  EyeOff,
  User,
  ArrowRight,
  MapPin,
  Navigation,
  ShieldCheck,
  Compass,
} from 'lucide-react';

import {
  signInWithPopup,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  updateProfile,
  sendPasswordResetEmail,
} from 'firebase/auth';

import { auth, googleProvider } from './firebase';

interface Props {
  onLogin: (name: string) => void;
}

export default function Login({ onLogin }: Props) {
  const [register, setRegister] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [message, setMessage] = useState('');
  const [success, setSuccess] = useState(false);
  const [loading, setLoading] = useState(false);

  function showError(error: unknown) {
    setSuccess(false);

    const code =
      typeof error === 'object' &&
      error !== null &&
      'code' in error
        ? String(error.code)
        : '';

    const errors: Record<string, string> = {
      'auth/invalid-email':
        'Please enter a valid email address.',

      'auth/invalid-credential':
        'Incorrect email or password.',

      'auth/user-not-found':
        'Incorrect email or password.',

      'auth/wrong-password':
        'Incorrect email or password.',

      'auth/email-already-in-use':
        'This email is already registered. Please sign in.',

      'auth/weak-password':
        'Please choose a stronger password.',

      'auth/popup-closed-by-user':
        'Google sign-in was cancelled.',

      'auth/popup-blocked':
        'Please allow pop-ups for this website.',

      'auth/network-request-failed':
        'Network error. Check your internet connection.',

      'auth/unauthorized-domain':
        'This website domain is not authorized in Firebase.',

      'auth/operation-not-allowed':
        'This sign-in method is not enabled in Firebase.',

      'auth/too-many-requests':
        'Too many attempts. Please try again later.',

      'auth/user-disabled':
        'This account has been disabled.',

      'auth/account-exists-with-different-credential':
        'Please sign in using your original sign-in method.',
    };

    setMessage(
      errors[code] ||
        `Authentication failed. Please try again. ${code}`
    );
  }

  async function handleGoogleLogin() {
    if (loading) return;

    setLoading(true);
    setMessage('');
    setSuccess(false);

    try {
      const result = await signInWithPopup(
        auth,
        googleProvider
      );

      onLogin(
        result.user.displayName ||
          result.user.email?.split('@')[0] ||
          'SunSpot User'
      );
    } catch (error) {
      showError(error);
    } finally {
      setLoading(false);
    }
  }

  async function handleLogin(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (loading) return;

    setMessage('');
    setSuccess(false);

    const cleanEmail = email.trim();

    if (!cleanEmail || !password) {
      setMessage('Please enter your email and password.');
      return;
    }

    if (register) {
      if (!name.trim()) {
        setMessage('Please enter your full name.');
        return;
      }

      if (password.length < 8) {
        setMessage('Password must contain at least 8 characters.');
        return;
      }

      if (password !== confirmPassword) {
        setMessage('Passwords do not match.');
        return;
      }
    }

    setLoading(true);

    try {
      if (register) {
        const result = await createUserWithEmailAndPassword(
          auth,
          cleanEmail,
          password
        );

        try {
          await updateProfile(result.user, {
            displayName: name.trim(),
          });
        } catch {
          console.warn('Account created, but profile update failed.');
        }

        if (auth.currentUser?.uid === result.user.uid) {
          onLogin(
            result.user.displayName ||
              result.user.email?.split('@')[0] ||
              'SunSpot User'
          );
        }
      } else {
        const result = await signInWithEmailAndPassword(
          auth,
          cleanEmail,
          password
        );

        onLogin(
          result.user.displayName ||
            result.user.email?.split('@')[0] ||
            'SunSpot User'
        );
      }
    } catch (error) {
      showError(error);
    } finally {
      setLoading(false);
    }
  }

  async function forgotPassword() {
    if (loading) return;

    setSuccess(false);
    setMessage('');

    if (!email.trim()) {
      setMessage('Enter your email address first.');
      return;
    }

    setLoading(true);

    try {
      await sendPasswordResetEmail(auth, email.trim());

      setSuccess(true);
      setMessage(
        'If an account exists, a password reset link will be sent to your email. Check your spam folder too.'
      );
    } catch (error) {
      showError(error);
    } finally {
      setLoading(false);
    }
  }

  function switchForm() {
    if (loading) return;

    setRegister(!register);
    setMessage('');
    setSuccess(false);
    setPassword('');
    setConfirmPassword('');
    setShowPassword(false);
  }

  function guestLogin() {
    if (!loading) {
      onLogin('Guest');
    }
  }

  return (
    <>
      <style>
        {`
        .sunspot-login,
        .sunspot-login * {
          box-sizing: border-box;
        }

        .sunspot-login {
          position: fixed;
          inset: 0;
          width: 100%;
          height: 100%;
          overflow: auto;
          z-index: 100;
          background: #09152b;
          color: white;
          font-family: Inter, Arial, sans-serif;
          text-align: left;
        }

        .sunspot-login button {
          font-family: inherit;
        }

        .sunspot-login button:disabled {
          opacity: 0.6;
          cursor: wait;
        }

        .login-layout {
          min-height: 100%;
          display: grid;
          grid-template-columns: 1.1fr 0.9fr;
        }

        .login-landscape {
          position: relative;
          overflow: hidden;
          min-height: 100vh;
          background: linear-gradient(
            180deg,
            #10244a 0%,
            #344e83 25%,
            #ba7884 48%,
            #f9a65c 68%,
            #ffd98a 85%,
            #ffca63 100%
          );
        }

        .login-sun {
          position: absolute;
          width: 220px;
          height: 220px;
          border-radius: 50%;
          left: 62%;
          bottom: 23%;
          background: radial-gradient(
            circle at 40% 35%,
            #fffbd1,
            #ffdc76,
            #ffb62e
          );
          box-shadow:
            0 0 55px #ffdb7899,
            0 0 110px #ffb93880,
            0 0 220px #ff9a4566;
          animation: loginSunrise 12s ease-in-out infinite alternate;
        }

        @keyframes loginSunrise {
          from { transform: translateY(30px); }
          to { transform: translateY(-25px); }
        }

        .login-cloud {
          position: absolute;
          height: 30px;
          width: 190px;
          background: #ffffff24;
          border-radius: 50%;
          filter: blur(13px);
          animation: loginCloudMove 32s linear infinite;
        }

        @keyframes loginCloudMove {
          from { transform: translateX(-260px); }
          to { transform: translateX(110vw); }
        }

        .login-mountain {
          position: absolute;
          bottom: 0;
          left: 0;
          width: 100%;
        }

        .mountain-back {
          height: 47%;
          background: #685778;
          opacity: 0.65;
          clip-path: polygon(
            0 52%, 13% 23%, 21% 43%,
            34% 10%, 45% 36%, 54% 20%,
            68% 53%, 79% 22%, 91% 46%,
            100% 29%, 100% 100%, 0 100%
          );
        }

        .mountain-middle {
          height: 38%;
          background: #344669;
          opacity: 0.95;
          clip-path: polygon(
            0 28%, 10% 42%, 22% 16%,
            32% 42%, 45% 23%, 56% 48%,
            68% 17%, 82% 42%, 94% 18%,
            100% 30%, 100% 100%, 0 100%
          );
        }

        .mountain-front {
          height: 29%;
          background: #172c49;
          clip-path: polygon(
            0 27%, 14% 47%, 23% 24%,
            35% 54%, 48% 30%, 62% 50%,
            78% 29%, 90% 49%, 100% 37%,
            100% 100%, 0 100%
          );
        }

        .login-skyline {
          position: absolute;
          bottom: 0;
          width: 100%;
          height: 24%;
          display: flex;
          align-items: flex-end;
          gap: 5px;
          padding: 0 4px;
        }

        .login-building {
          flex: 1;
          min-width: 12px;
          border-radius: 3px 3px 0 0;
          background-color: #0d1d35;
          background-image: radial-gradient(
            ellipse,
            #ffc65b66 15%,
            transparent 20%
          );
          background-size: 13px 18px;
          background-position: center;
          box-shadow: 4px 0 0 #112642;
        }

        .login-brand {
          position: absolute;
          top: 42px;
          left: 8%;
          display: flex;
          align-items: center;
          gap: 13px;
          z-index: 5;
          font-size: 29px;
          font-weight: 800;
          letter-spacing: -1px;
        }

        .login-brand-icon {
          width: 49px;
          height: 49px;
          background: #fbbf24;
          color: #14213b;
          display: flex;
          align-items: center;
          justify-content: center;
          border-radius: 16px;
          box-shadow: 0 8px 25px #fbbf2440;
        }

        .login-hero {
          position: relative;
          z-index: 4;
          padding: 0 8%;
          margin-top: 22vh;
          animation: loginFade 0.9s ease-out;
        }

        .login-tag {
          display: inline-flex;
          align-items: center;
          gap: 8px;
          background: #ffffff18;
          border: 1px solid #ffffff30;
          backdrop-filter: blur(10px);
          border-radius: 30px;
          padding: 10px 17px;
          font-size: 12px;
          color: #fff0c7;
          font-weight: 600;
          letter-spacing: 0.5px;
        }

        .login-title {
          font-size: clamp(42px, 4.8vw, 78px);
          line-height: 1.08;
          letter-spacing: -2.5px;
          margin: 25px 0 20px;
          color: white;
          font-weight: 800;
        }

        .login-title span {
          color: #ffda75;
        }

        .login-description {
          font-size: 17px;
          max-width: 450px;
          color: #f1f5f9;
          line-height: 1.75;
          margin: 0;
        }

        .login-features {
          position: absolute;
          z-index: 6;
          bottom: 42px;
          left: 8%;
          right: 8%;
          display: flex;
          flex-wrap: wrap;
          gap: 14px;
        }

        .login-feature {
          display: flex;
          align-items: center;
          gap: 8px;
          font-size: 13px;
          color: #e2e8f0;
          padding: 10px 13px;
          background: #0f172a88;
          border: 1px solid #ffffff20;
          border-radius: 12px;
          backdrop-filter: blur(12px);
        }

        .login-right {
          position: relative;
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          padding: 45px 30px;
          background:
            radial-gradient(
              circle at 80% 5%,
              #1e3556,
              transparent 45%
            ),
            radial-gradient(
              circle at 15% 95%,
              #172d48,
              transparent 35%
            ),
            #091426;
        }

        .login-card {
          width: 100%;
          max-width: 430px;
          padding: 32px;
          border-radius: 28px;
          background: rgba(17,31,53,0.78);
          border: 1px solid #ffffff14;
          box-shadow: 0 25px 70px #0003;
          backdrop-filter: blur(20px);
          animation: loginFade 0.6s ease-out;
        }

        @keyframes loginFade {
          from {
            opacity: 0;
            transform: translateY(22px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }

        .login-card h2 {
          font-size: 29px;
          font-weight: 750;
          color: #f8fafc;
          margin: 0 0 9px;
          letter-spacing: -0.8px;
        }

        .login-subtitle {
          font-size: 14px;
          color: #94a3b8;
          margin: 0 0 24px;
          line-height: 1.6;
        }

        .login-tabs {
          display: flex;
          background: #071122;
          padding: 5px;
          border-radius: 14px;
          margin-bottom: 23px;
        }

        .login-tab {
          flex: 1;
          padding: 12px;
          background: transparent;
          border: none;
          color: #94a3b8;
          font-weight: 600;
          border-radius: 10px;
          cursor: pointer;
          font-size: 14px;
          transition: all 0.25s;
        }

        .login-tab.active {
          background: #253750;
          color: #fbbf24;
        }

        .login-field {
          margin-bottom: 17px;
        }

        .login-field label {
          display: block;
          color: #e2e8f0;
          font-size: 13px;
          margin-bottom: 8px;
          font-weight: 500;
        }

        .login-input {
          display: flex;
          align-items: center;
          gap: 12px;
          background: #0a172b;
          border: 1px solid #2c405b;
          border-radius: 14px;
          padding: 0 15px;
          height: 51px;
          color: #94a3b8;
          transition: all 0.2s;
        }

        .login-input:focus-within {
          border-color: #fbbf24;
          box-shadow: 0 0 0 3px #fbbf2415;
        }

        .login-input input {
          width: 100%;
          min-width: 0;
          background: transparent;
          border: none;
          outline: none;
          font-size: 14px;
          color: white;
          font-family: inherit;
        }

        .login-input input::placeholder {
          color: #64748b;
        }

        .login-eye {
          padding: 0;
          border: none;
          background: transparent;
          color: #94a3b8;
          cursor: pointer;
          display: flex;
        }

        .login-forgot {
          display: block;
          margin: 0 0 19px auto;
          border: none;
          padding: 0;
          color: #fbbf24;
          background: transparent;
          font-size: 13px;
          cursor: pointer;
        }

        .login-primary {
          border: none;
          background: linear-gradient(
            120deg,
            #fbbf24,
            #f59e0b
          );
          color: #111827;
          padding: 15px;
          border-radius: 14px;
          font-weight: 750;
          cursor: pointer;
          width: 100%;
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 10px;
          font-size: 15px;
          transition: all 0.25s;
        }

        .login-primary:hover {
          transform: translateY(-2px);
          box-shadow: 0 10px 25px #fbbf2435;
        }

        .login-divider {
          display: flex;
          align-items: center;
          gap: 12px;
          margin: 22px 0;
          color: #94a3b8;
          font-size: 12px;
        }

        .login-divider::before,
        .login-divider::after {
          content: "";
          flex: 1;
          height: 1px;
          background: #2b3b54;
        }

        .login-secondary,
        .login-guest {
          width: 100%;
          padding: 14px;
          font-size: 14px;
          border-radius: 14px;
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 11px;
          cursor: pointer;
          transition: all 0.2s;
          font-weight: 600;
        }

        .login-secondary {
          border: 1px solid #334966;
          background: #1c2d46;
          color: white;
          margin-bottom: 12px;
        }

        .login-secondary:hover {
          background: #2b405c;
          border-color: #64748b;
        }

        .login-guest {
          border: 1px solid #fbbf2460;
          background: #fbbf2410;
          color: #fbbf24;
        }

        .login-guest:hover {
          background: #fbbf2425;
        }

        .login-message {
          background: #ef444415;
          border: 1px solid #ef444440;
          color: #fca5a5;
          padding: 12px;
          border-radius: 12px;
          margin-bottom: 16px;
          font-size: 13px;
          line-height: 1.6;
          overflow-wrap: anywhere;
        }

        .login-message.success {
          background: #22c55e15;
          border-color: #22c55e40;
          color: #86efac;
        }

        .login-footer {
          margin-top: 20px;
          font-size: 12px;
          color: #94a3b8;
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 7px;
          text-align: center;
        }

        .login-switch {
          border: none;
          background: transparent;
          color: #fbbf24;
          padding: 0;
          cursor: pointer;
          font-size: 13px;
          font-weight: 600;
        }

        @media (max-width: 900px) {
          .login-layout {
            grid-template-columns: 1fr;
          }

          .login-landscape {
            min-height: 340px;
          }

          .login-hero {
            margin-top: 110px;
            padding-bottom: 25px;
          }

          .login-title {
            font-size: 42px;
            margin: 15px 0 12px;
          }

          .login-description {
            font-size: 14px;
            max-width: 340px;
          }

          .login-brand {
            top: 25px;
            font-size: 24px;
          }

          .login-features {
            display: none;
          }

          .login-sun {
            width: 130px;
            height: 130px;
            bottom: 14%;
            left: 70%;
          }

          .login-right {
            padding: 30px 18px;
          }

          .login-card {
            padding: 24px;
          }
        }

        @media (max-width: 480px) {
          .login-landscape {
            min-height: 290px;
          }

          .login-title {
            font-size: 36px;
            letter-spacing: -1px;
          }

          .login-description {
            font-size: 13px;
            max-width: 260px;
          }

          .login-tag {
            display: none;
          }

          .login-card h2 {
            font-size: 25px;
          }
        }

        @media (prefers-reduced-motion: reduce) {
          .sunspot-login * {
            animation: none !important;
            transition: none !important;
          }
        }
        `}
      </style>

      <div className="sunspot-login">
        <div className="login-layout">

          <div className="login-landscape">
            <div className="login-sun" />

            <div
              className="login-cloud"
              style={{ top: '20%', animationDelay: '-8s' }}
            />

            <div
              className="login-cloud"
              style={{
                top: '38%',
                animationDelay: '-19s',
                width: '250px',
              }}
            />

            <div
              className="login-cloud"
              style={{
                top: '55%',
                animationDelay: '-27s',
                width: '160px',
              }}
            />

            <div className="login-brand">
              <div className="login-brand-icon">
                <Sun size={31} />
              </div>
              SunSpot
            </div>

            <div className="login-hero">
              <div className="login-tag">
                <Compass size={15} />
                INTELLIGENT SUNLIGHT FINDER
              </div>

              <h1 className="login-title">
                Find your
                <br />
                place in the
                <br />
                <span>sunshine.</span>
              </h1>

              <p className="login-description">
                Discover sunny spaces, explore moving shadows
                and plan warmer winter days with an
                interactive 3D map.
              </p>
            </div>

            <div className="login-mountain mountain-back" />
            <div className="login-mountain mountain-middle" />
            <div className="login-mountain mountain-front" />

            <div className="login-skyline">
              {[
                35, 54, 72, 42, 60, 84, 52, 37, 64, 77,
                45, 32, 59, 90, 75, 40, 57, 81, 48, 39,
                64, 52, 73, 95, 60, 76, 40, 56, 66, 35,
              ].map((height, index) => (
                <div
                  key={index}
                  className="login-building"
                  style={{ height: `${height}%` }}
                />
              ))}
            </div>

            <div className="login-features">
              <div className="login-feature">
                <MapPin size={17} color="#fbbf24" />
                Real-world maps
              </div>

              <div className="login-feature">
                <Sun size={17} color="#fbbf24" />
                Sunlight prediction
              </div>

              <div className="login-feature">
                <Navigation size={17} color="#fbbf24" />
                Smart navigation
              </div>
            </div>
          </div>

          <div className="login-right">
            <div className="login-card">

              <h2>
                {register
                  ? 'Create your account'
                  : 'Welcome back'}
              </h2>

              <p className="login-subtitle">
                {register
                  ? 'Start exploring sunny places around you.'
                  : 'Your next sunny spot is waiting for you.'}
              </p>

              <div className="login-tabs">
                <button
                  type="button"
                  disabled={loading}
                  className={
                    !register ? 'login-tab active' : 'login-tab'
                  }
                  onClick={() => register && switchForm()}
                >
                  Sign In
                </button>

                <button
                  type="button"
                  disabled={loading}
                  className={
                    register ? 'login-tab active' : 'login-tab'
                  }
                  onClick={() => !register && switchForm()}
                >
                  Sign Up
                </button>
              </div>

              <form onSubmit={handleLogin}>
                {register && (
                  <div className="login-field">
                    <label htmlFor="sunspot-name">
                      Full Name
                    </label>

                    <div className="login-input">
                      <User size={19} />

                      <input
                        id="sunspot-name"
                        type="text"
                        autoComplete="name"
                        placeholder="Enter your full name"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        disabled={loading}
                        maxLength={80}
                        required
                      />
                    </div>
                  </div>
                )}

                <div className="login-field">
                  <label htmlFor="sunspot-email">
                    Email Address
                  </label>

                  <div className="login-input">
                    <Mail size={19} />

                    <input
                      id="sunspot-email"
                      type="email"
                      autoComplete="email"
                      placeholder="Enter your email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      disabled={loading}
                      required
                    />
                  </div>
                </div>

                <div className="login-field">
                  <label htmlFor="sunspot-password">
                    Password
                  </label>

                  <div className="login-input">
                    <Lock size={19} />

                    <input
                      id="sunspot-password"
                      type={showPassword ? 'text' : 'password'}
                      autoComplete={
                        register
                          ? 'new-password'
                          : 'current-password'
                      }
                      placeholder={
                        register
                          ? 'At least 8 characters'
                          : 'Enter your password'
                      }
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      disabled={loading}
                      required
                    />

                    <button
                      type="button"
                      className="login-eye"
                      aria-label="Toggle password visibility"
                      onClick={() =>
                        setShowPassword(!showPassword)
                      }
                    >
                      {showPassword
                        ? <EyeOff size={19} />
                        : <Eye size={19} />}
                    </button>
                  </div>
                </div>

                {register && (
                  <div className="login-field">
                    <label htmlFor="sunspot-confirm">
                      Confirm Password
                    </label>

                    <div className="login-input">
                      <Lock size={19} />

                      <input
                        id="sunspot-confirm"
                        type={showPassword ? 'text' : 'password'}
                        autoComplete="new-password"
                        placeholder="Confirm your password"
                        value={confirmPassword}
                        onChange={(e) =>
                          setConfirmPassword(e.target.value)
                        }
                        disabled={loading}
                        required
                      />
                    </div>
                  </div>
                )}

                {!register && (
                  <button
                    type="button"
                    className="login-forgot"
                    onClick={forgotPassword}
                    disabled={loading}
                  >
                    Forgot password?
                  </button>
                )}

                {message && (
                  <div
                    role="status"
                    className={
                      success
                        ? 'login-message success'
                        : 'login-message'
                    }
                  >
                    {message}
                  </div>
                )}

                <button
                  type="submit"
                  className="login-primary"
                  disabled={loading}
                >
                  {loading
                    ? 'Please wait...'
                    : register
                      ? 'Create Account'
                      : 'Sign In'}

                  <ArrowRight size={19} />
                </button>
              </form>

              <div className="login-divider">
                OR CONTINUE WITH
              </div>

              <button
                type="button"
                className="login-secondary"
                onClick={handleGoogleLogin}
                disabled={loading}
              >
                <svg
                  width="21"
                  height="21"
                  viewBox="0 0 24 24"
                  aria-hidden="true"
                >
                  <path
                    fill="#4285F4"
                    d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.09-1.92 3.27-4.75 3.27-8.1z"
                  />
                  <path
                    fill="#34A853"
                    d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.99.66-2.25 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84A11 11 0 0 0 12 23z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M5.84 14.09A6.6 6.6 0 0 1 5.49 12c0-.73.13-1.43.35-2.09V7.07H2.18A11 11 0 0 0 1 12c0 1.77.42 3.44 1.18 4.93l3.66-2.84z"
                  />
                  <path
                    fill="#EA4335"
                    d="M12 5.38c1.62 0 3.06.56 4.2 1.64l3.15-3.15A10.55 10.55 0 0 0 12 1a11 11 0 0 0-9.82 6.07l3.66 2.84C6.71 7.31 9.14 5.38 12 5.38z"
                  />
                </svg>

                Continue with Google
              </button>

              <button
                type="button"
                className="login-guest"
                onClick={guestLogin}
                disabled={loading}
              >
                <Compass size={20} />
                Continue as Guest
                <ArrowRight size={17} />
              </button>

              <div
                style={{
                  textAlign: 'center',
                  marginTop: '22px',
                  color: '#94a3b8',
                  fontSize: '13px',
                }}
              >
                {register
                  ? 'Already have an account? '
                  : "Don't have an account? "}

                <button
                  type="button"
                  className="login-switch"
                  onClick={switchForm}
                  disabled={loading}
                >
                  {register ? 'Sign In' : 'Sign Up'}
                </button>
              </div>
            </div>

            <div className="login-footer">
              <ShieldCheck size={15} />
              Authentication powered by Firebase
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
