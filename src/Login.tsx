import { useState } from 'react';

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

  // Authentication will be connected
  // to Amazon Cognito later.

  function handleLogin() {
    setMessage(
      'Account authentication is being configured. Please continue as a guest.'
    );
  }

  function guestLogin() {
    onLogin('Guest');
  }

  function switchForm() {
    setRegister(!register);
    setMessage('');
    setPassword('');
    setConfirmPassword('');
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

          .login-layout {
            min-height: 100%;
            display: grid;
            grid-template-columns: 1.1fr 0.9fr;
          }

          .login-landscape {
            position: relative;
            overflow: hidden;
            min-height: 100vh;
            background:
              linear-gradient(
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
            background:
              radial-gradient(
                circle at 40% 35%,
                #fffbd1,
                #ffdc76,
                #ffb62e
              );
            box-shadow:
              0 0 55px #ffdb7899,
              0 0 110px #ffb93880,
              0 0 220px #ff9a4566;
            animation:
              loginSunrise 12s ease-in-out infinite alternate;
          }

          @keyframes loginSunrise {
            from {
              transform: translateY(30px);
            }
            to {
              transform: translateY(-25px);
            }
          }

          .login-cloud {
            position: absolute;
            height: 30px;
            width: 190px;
            background: #ffffff24;
            border-radius: 50%;
            filter: blur(13px);
            animation:
              loginCloudMove 32s linear infinite;
          }

          @keyframes loginCloudMove {
            from {
              transform: translateX(-260px);
            }
            to {
              transform: translateX(110vw);
            }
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
            background-image:
              radial-gradient(
                ellipse,
                #ffc65b66 15%,
                transparent 20%
              );
            background-size: 13px 18px;
            background-position: center;
            box-shadow:
              4px 0 0 #112642;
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
            background: rgba(17, 31, 53, 0.78);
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
            background:
              linear-gradient(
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
            color: #64748b;
            font-size: 12px;
          }

          .login-divider::before,
          .login-divider::after {
            content: "";
            flex: 1;
            height: 1px;
            background: #2b3b54;
          }

          .login-secondary {
            width: 100%;
            border: 1px solid #334966;
            padding: 14px;
            background: #1c2d46;
            color: white;
            font-size: 14px;
            border-radius: 14px;
            display: flex;
            align-items: center;
            justify-content: center;
            gap: 11px;
            cursor: pointer;
            margin-bottom: 12px;
            transition: all 0.2s;
          }

          .login-secondary:hover {
            background: #2b405c;
            border-color: #64748b;
          }

          .login-guest {
            width: 100%;
            border: 1px solid #fbbf2460;
            padding: 14px;
            background: #fbbf2410;
            color: #fbbf24;
            font-size: 14px;
            font-weight: 650;
            border-radius: 14px;
            display: flex;
            align-items: center;
            justify-content: center;
            gap: 11px;
            cursor: pointer;
            transition: all 0.2s;
          }

          .login-guest:hover {
            background: #fbbf2425;
          }

          .login-message {
            background: #fbbf2414;
            border: 1px solid #fbbf2430;
            color: #fcd34d;
            padding: 12px;
            border-radius: 12px;
            margin-bottom: 16px;
            font-size: 13px;
            line-height: 1.6;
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

          .mobile-login-brand {
            display: none;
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
          {/* Left side animated landscape */}

          <div className="login-landscape">
            <div className="login-sun" />

            <div
              className="login-cloud"
              style={{
                top: '20%',
                animationDelay: '-8s',
              }}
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

            {/* SunSpot logo */}

            <div className="login-brand">
              <div className="login-brand-icon">
                <Sun size={31} />
              </div>
              SunSpot
            </div>

            {/* Main heading */}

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
                Discover sunny spaces, explore moving shadows and plan warmer
                winter days with an interactive 3D map.
              </p>
            </div>

            {/* Mountain scenery */}

            <div className="login-mountain mountain-back" />

            <div className="login-mountain mountain-middle" />

            <div className="login-mountain mountain-front" />

            {/* City skyline */}

            <div className="login-skyline">
              {[
                35, 54, 72, 42, 60, 84, 52, 37, 64, 77, 45, 32, 59, 90, 75, 40,
                57, 81, 48, 39, 64, 52, 73, 95, 60, 76, 40, 56, 66, 35,
              ].map((height, index) => (
                <div
                  key={index}
                  className="login-building"
                  style={{
                    height: `${height}%`,
                  }}
                />
              ))}
            </div>

            {/* Feature badges */}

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

          {/* Right side login card */}

          <div className="login-right">
            <div className="login-card">
              <h2>{register ? 'Create your account' : 'Welcome back'}</h2>

              <p className="login-subtitle">
                {register
                  ? 'Start exploring sunny places around you.'
                  : 'Your next sunny spot is waiting for you.'}
              </p>

              {/* Login and registration tabs */}

              <div className="login-tabs">
                <button
                  className={!register ? 'login-tab active' : 'login-tab'}
                  onClick={() => {
                    if (register) switchForm();
                  }}
                >
                  Sign In
                </button>

                <button
                  className={register ? 'login-tab active' : 'login-tab'}
                  onClick={() => {
                    if (!register) switchForm();
                  }}
                >
                  Sign Up
                </button>
              </div>

              <div className="login-message">
                Preview mode — use Continue as Guest to explore SunSpot. Account
                sign-in will be available after AWS setup.
              </div>

              {/* Full name */}

              {register && (
                <div className="login-field">
                  <label htmlFor="sunspot-name">Full Name</label>

                  <div className="login-input">
                    <User size={19} />

                    <input
                      id="sunspot-name"
                      type="text"
                      placeholder="Enter your full name"
                      value={name}
                      onChange={(event) => setName(event.target.value)}
                      disabled
                    />
                  </div>
                </div>
              )}

              {/* Email address */}

              <div className="login-field">
                <label htmlFor="sunspot-email">Email Address</label>

                <div className="login-input">
                  <Mail size={19} />

                  <input
                    id="sunspot-email"
                    type="email"
                    placeholder="Enter your email"
                    value={email}
                    onChange={(event) => setEmail(event.target.value)}
                    disabled
                  />
                </div>
              </div>

              {/* Password */}

              <div className="login-field">
                <label htmlFor="sunspot-password">Password</label>

                <div className="login-input">
                  <Lock size={19} />

                  <input
                    id="sunspot-password"
                    type={showPassword ? 'text' : 'password'}
                    placeholder="Enter your password"
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                    disabled
                  />

                  <button
                    className="login-eye"
                    aria-label="Toggle password visibility"
                    onClick={() => setShowPassword(!showPassword)}
                  >
                    {showPassword ? <EyeOff size={19} /> : <Eye size={19} />}
                  </button>
                </div>
              </div>

              {/* Confirm password */}

              {register && (
                <div className="login-field">
                  <label htmlFor="sunspot-confirm">Confirm Password</label>

                  <div className="login-input">
                    <Lock size={19} />

                    <input
                      id="sunspot-confirm"
                      type={showPassword ? 'text' : 'password'}
                      placeholder="Confirm your password"
                      value={confirmPassword}
                      onChange={(event) =>
                        setConfirmPassword(event.target.value)
                      }
                      disabled
                    />
                  </div>
                </div>
              )}

              {/* Forgot password */}

              {!register && (
                <button
                  className="login-forgot"
                  onClick={() =>
                    setMessage(
                      'Password recovery will be available after AWS authentication setup.'
                    )
                  }
                >
                  Forgot password?
                </button>
              )}

              {message && <div className="login-message">{message}</div>}

              {/* Sign in button */}

              <button className="login-primary" onClick={handleLogin}>
                {register ? 'Create Account' : 'Sign In'}

                <ArrowRight size={19} />
              </button>

              <div className="login-divider">OR CONTINUE WITH</div>

              {/* Google sign in */}

              <button
                className="login-secondary"
                onClick={() =>
                  setMessage(
                    'Google sign-in will be connected during AWS authentication setup.'
                  )
                }
              >
                <span
                  style={{
                    color: '#60a5fa',
                    fontWeight: 'bold',
                    fontSize: '20px',
                  }}
                >
                  G
                </span>
                Continue with Google
              </button>

              {/* Guest access */}

              <button className="login-guest" onClick={guestLogin}>
                <Compass size={20} />
                Continue as Guest
                <ArrowRight size={17} />
              </button>

              {/* Account switching */}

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

                <button className="login-switch" onClick={switchForm}>
                  {register ? 'Sign In' : 'Sign Up'}
                </button>
              </div>
            </div>

            <div className="login-footer">
              <ShieldCheck size={15} />
              Guest access requires no password.
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
