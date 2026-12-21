'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';

interface PairedFriend {
  id?: string;
  name: string;
  phone: string;
}

const TOTAL_SECONDS = 300;

const EMBER_POSITIONS = [
  { left: '14%', bottom: '18%', delay: '0s' },
  { left: '28%', bottom: '12%', delay: '1.1s' },
  { left: '44%', bottom: '22%', delay: '2.2s' },
  { left: '61%', bottom: '16%', delay: '0.6s' },
  { left: '77%', bottom: '20%', delay: '1.8s' },
  { left: '88%', bottom: '14%', delay: '2.9s' },
];

const UNIFORM_COLORS = [
  { body: '#4d7c0f', dark: '#365314' },
  { body: '#2563eb', dark: '#1e3a8a' },
  { body: '#b45309', dark: '#78350f' },
  { body: '#7c3aed', dark: '#4c1d95' },
  { body: '#0f766e', dark: '#115e59' },
];

function MarchingSoldier({
  label,
  isHero = false,
  colorIndex = 0,
  stepDelay = '0s',
  hideLabel = false,
}: {
  label: string;
  isHero?: boolean;
  colorIndex?: number;
  stepDelay?: string;
  hideLabel?: boolean;
}) {
  const palette = isHero
    ? { body: '#ea580c', dark: '#9a3412' }
    : UNIFORM_COLORS[colorIndex % UNIFORM_COLORS.length];

  return (
    <div
      className={`xmas-walker ${isHero ? 'xmas-walker-hero' : 'xmas-walker-friend'}`}
      style={{ animationDelay: stepDelay }}
    >
      {!hideLabel && <span className="xmas-walker-name">{label}</span>}
      <svg
        className="xmas-walker-svg"
        viewBox="0 0 60 76"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
      >
        {/* Left Leg (animated stride) */}
        <g className="xmas-leg-left" style={{ animationDelay: stepDelay }}>
          <rect x="21" y="45" width="7" height="19" rx="3.5" fill={palette.dark} />
          <rect x="20" y="61" width="11" height="5" rx="2.5" fill="#18181b" stroke="#52525b" strokeWidth="1" />
        </g>

        {/* Right Leg (opposite phase stride) */}
        <g className="xmas-leg-right" style={{ animationDelay: stepDelay }}>
          <rect x="30" y="45" width="7" height="19" rx="3.5" fill={palette.body} />
          <rect x="29" y="61" width="11" height="5" rx="2.5" fill="#18181b" stroke="#52525b" strokeWidth="1" />
        </g>

        {/* Backpack */}
        <rect x="13" y="28" width="8" height="16" rx="3" fill="#27272a" stroke="#52525b" strokeWidth="1" />

        {/* Torso / Tactical Vest */}
        <rect x="19" y="26" width="20" height="22" rx="6" fill={palette.body} stroke="#09090b" strokeWidth="1.4" />
        <rect x="19" y="41" width="20" height="4" fill="#18181b" />
        <rect x="27" y="41" width="4" height="4" rx="1" fill="#ffb000" />

        {/* Head */}
        <circle cx="29" cy="18" r="8" fill="#fdba74" stroke="#09090b" strokeWidth="1.4" />
        {/* Eyes looking forward uphill */}
        <circle cx="31.5" cy="17.5" r="1.2" fill="#09090b" />
        <circle cx="35" cy="17.5" r="1.2" fill="#09090b" />

        {/* Santa Helmet / Christmas Hat */}
        <path d="M20 14 C21 4, 35 2, 39 13 Z" fill="#dc2626" stroke="#7f1d1d" strokeWidth="1.2" />
        <rect x="19" y="12" width="21" height="4.5" rx="2.2" fill="#ffffff" />
        <circle cx="19" cy="10" r="3.2" fill="#ffffff" />

        {/* Rifle Arm swinging slightly while marching */}
        <g className="xmas-arm-rifle" style={{ animationDelay: stepDelay }}>
          <rect x="27" y="31" width="14" height="5" rx="2.5" fill={palette.dark} />
          <rect x="33" y="27" width="23" height="4" rx="1.5" fill="#27272a" stroke="#71717a" strokeWidth="1" />
          <rect x="53" y="26.5" width="4" height="2" rx="1" fill="#ffb000" />
        </g>
      </svg>
      <div className="xmas-walker-shadow" style={{ animationDelay: stepDelay }} />
    </div>
  );
}

export default function ChristmasGamePage() {
  const router = useRouter();
  const [status, setStatus] = useState<
    'loading' | 'locked' | 'playing' | 'capturing' | 'victory' | 'error'
  >('loading');
  const [heroName, setHeroName] = useState('Hero');
  const [friendsCount, setFriendsCount] = useState(0);
  const [timeLeft, setTimeLeft] = useState(TOTAL_SECONDS);
  const [pairedFriend, setPairedFriend] = useState<PairedFriend | null>(null);
  const [allowFastForward, setAllowFastForward] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [checkingStatus, setCheckingStatus] = useState(false);

  const finishTriggeredRef = useRef(false);

  const getAuthHeaders = useCallback((): Record<string, string> => {
    const token =
      typeof window !== 'undefined' ? window.localStorage.getItem('xmas_token') : null;
    return token ? { Authorization: `Bearer ${token}` } : {};
  }, []);

  const handleLogout = async () => {
    await fetch('/api/christmas/logout', { method: 'POST' });
    if (typeof window !== 'undefined') {
      window.localStorage.removeItem('xmas_token');
      window.localStorage.removeItem('xmas_is_admin');
    }
    router.push('/christmas/login');
  };

  const finishBattle = useCallback(
    async (fastForward = false) => {
      if (finishTriggeredRef.current) return;
      finishTriggeredRef.current = true;
      setStatus('capturing');
      setErrorMsg('');

      try {
        const res = await fetch('/api/christmas/finish-game', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            ...getAuthHeaders(),
          },
          body: JSON.stringify({ fastForward }),
        });
        const data = await res.json();

        if (res.status === 401) {
          router.push('/christmas/login');
          return;
        }

        if (res.status === 403 && data.friend) {
          setPairedFriend(data.friend);
          setStatus('victory');
          return;
        }

        if (!res.ok) {
          finishTriggeredRef.current = false;
          setErrorMsg(data.message || 'Could not complete mountain capture.');
          setStatus('playing');
          return;
        }

        setPairedFriend(data.friend);
        setTimeLeft(0);
        setStatus('victory');
      } catch {
        finishTriggeredRef.current = false;
        setErrorMsg('Connection interrupted while capturing the mountain. Please retry.');
        setStatus('playing');
      }
    },
    [getAuthHeaders, router]
  );

  const initGame = useCallback(
    async (silent = false) => {
      if (!silent) setCheckingStatus(true);
      try {
        const meRes = await fetch('/api/christmas/me', {
          headers: getAuthHeaders(),
          cache: 'no-store',
        });

        if (meRes.status === 401) {
          router.push('/christmas/login');
          return;
        }

        const meData = await meRes.json();
        if (meData.user?.isAdmin) {
          router.push('/christmas/admin');
          return;
        }

        setHeroName(meData.user?.name || 'Hero');

        if (meData.user?.hasPlayed) {
          setPairedFriend(meData.user.friend || null);
          setStatus('victory');
          setCheckingStatus(false);
          return;
        }

        if (!meData.gameStarted) {
          setStatus('locked');
          setCheckingStatus(false);
          return;
        }

        const startRes = await fetch('/api/christmas/start-game', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            ...getAuthHeaders(),
          },
          body: JSON.stringify({}),
        });
        const startData = await startRes.json();

        if (startRes.status === 401) {
          router.push('/christmas/login');
          return;
        }

        if (startRes.status === 403) {
          if (startData.code === 'GAME_NOT_STARTED') {
            setStatus('locked');
          } else if (startData.code === 'ALREADY_PLAYED') {
            setPairedFriend(startData.friend || null);
            setStatus('victory');
          } else {
            setErrorMsg(startData.message || 'Access denied.');
            setStatus('error');
          }
          setCheckingStatus(false);
          return;
        }

        if (!startRes.ok) {
          setErrorMsg(startData.message || 'Unable to start mission.');
          setStatus('error');
          setCheckingStatus(false);
          return;
        }

        setFriendsCount(
          typeof startData.friendsCount === 'number' ? startData.friendsCount : 0
        );
        setAllowFastForward(Boolean(startData.allowFastForward));
        const remaining =
          typeof startData.remainingSeconds === 'number'
            ? startData.remainingSeconds
            : TOTAL_SECONDS;
        setTimeLeft(remaining);
        setStatus('playing');
        setCheckingStatus(false);

        if (remaining <= 0) {
          finishBattle(false);
        }
      } catch {
        setErrorMsg('Failed to connect to mission command.');
        setStatus('error');
        setCheckingStatus(false);
      }
    },
    [finishBattle, getAuthHeaders, router]
  );

  useEffect(() => {
    initGame();
  }, [initGame]);

  // Auto-poll every 5 seconds while waiting for Admin to press START PLAY
  useEffect(() => {
    if (status !== 'locked') return;
    const poll = setInterval(() => {
      initGame(true);
    }, 5000);
    return () => clearInterval(poll);
  }, [status, initGame]);

  // 5-minute countdown timer
  useEffect(() => {
    if (status !== 'playing') return;
    const timer = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          finishBattle(false);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [status, finishBattle]);

  const minutes = Math.floor(timeLeft / 60);
  const seconds = timeLeft % 60;
  const progressPct = Math.min(100, Math.max(0, ((TOTAL_SECONDS - timeLeft) / TOTAL_SECONDS) * 100));

  // As timer progresses (0% -> 100%), the marching group climbs up the mountain slope toward the peak (left: 50%, top: 30%)
  const groupLeftPct = 36 + (progressPct / 100) * 14;
  const groupTopPct = 66 - (progressPct / 100) * 35;
  const altitudeMeters = Math.round(1200 + (progressPct / 100) * 1800);

  // Show up to 4 anonymous marching squadmates alongside the Hero (no names revealed until mountain capture!)
  const squadSpriteCount = Math.min(4, Math.max(2, friendsCount));
  const anonymousSquadSlots = Array.from({ length: squadSpriteCount }, (_, i) => i);

  if (status === 'loading') {
    return (
      <div className="xmas-auth-page">
        <div style={{ textAlign: 'center', zIndex: 2 }}>
          <div className="xmas-badge">
            <span className="xmas-badge-dot" />
            Deploying to Battlefield
          </div>
          <h2 style={{ fontSize: '1.4rem' }}>Loading Mission Status...</h2>
        </div>
      </div>
    );
  }

  if (status === 'locked') {
    return (
      <div className="xmas-auth-page">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/christmas/mountain.jpg" alt="Mountain Peak" className="xmas-auth-bg-img" />
        <div className="xmas-auth-card" style={{ textAlign: 'center', maxWidth: '500px' }}>
          <div className="xmas-badge" style={{ margin: '0 auto 16px' }}>
            <span className="xmas-badge-dot" />
            Mission Standby — Hold Position
          </div>
          <h1 style={{ fontSize: '1.75rem', fontWeight: 800, marginBottom: '10px' }}>
            Waiting for Admin to Start Play
          </h1>
          <p style={{ fontSize: '0.95rem', marginBottom: '22px', lineHeight: 1.6 }}>
            Welcome, <strong style={{ color: '#ffffff' }}>{heroName}</strong>. The mountain assault
            is currently locked. As soon as the Admin presses{' '}
            <strong style={{ color: '#22c55e' }}>START PLAY</strong>, you will automatically enter
            the 5-minute battlefield.
          </p>
          <div style={{ display: 'flex', gap: '10px', justifyContent: 'center', flexWrap: 'wrap' }}>
            <button
              type="button"
              className="xmas-btn xmas-btn-primary"
              style={{ width: 'auto', minWidth: '180px' }}
              onClick={() => initGame(false)}
              disabled={checkingStatus}
            >
              {checkingStatus ? 'Checking...' : 'Check Status Now'}
            </button>
            <button type="button" className="xmas-btn xmas-btn-ghost" onClick={handleLogout}>
              Logout
            </button>
          </div>
          <p style={{ fontSize: '0.78rem', color: '#71717a', marginTop: '16px' }}>
            Auto-checking command signal every 5 seconds...
          </p>
        </div>
      </div>
    );
  }

  if (status === 'error') {
    return (
      <div className="xmas-auth-page">
        <div className="xmas-auth-card" style={{ textAlign: 'center' }}>
          <h2 style={{ color: '#f87171', marginBottom: '10px' }}>Mission Interrupted</h2>
          <p style={{ marginBottom: '20px' }}>{errorMsg}</p>
          <div style={{ display: 'flex', gap: '10px', justifyContent: 'center' }}>
            <button
              type="button"
              className="xmas-btn xmas-btn-primary"
              style={{ width: 'auto' }}
              onClick={() => initGame(false)}
            >
              Retry
            </button>
            <button type="button" className="xmas-btn xmas-btn-ghost" onClick={handleLogout}>
              Logout
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="xmas-arena">
      {/* Pitch-black Mountain War Scene */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        className="xmas-mountain-layer"
        src="/christmas/mountain.jpg"
        alt="Night mountain under fire"
      />
      <div className="xmas-vignette" />

      {/* Peak Explosions & Muzzle Flashes */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        className="xmas-explosion xmas-explosion-1"
        src="/christmas/explosion.jpg"
        alt="Peak explosion"
      />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        className="xmas-explosion xmas-explosion-2"
        src="/christmas/explosion.jpg"
        alt="Peak muzzle flash"
      />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        className="xmas-explosion xmas-explosion-3"
        src="/christmas/explosion.jpg"
        alt="Artillery burst"
      />

      {/* CSS Artillery Tracers Firing from Top of Mountain */}
      <div className="xmas-tracers" aria-hidden="true">
        <div className="xmas-tracer xmas-tracer-1" />
        <div className="xmas-tracer xmas-tracer-2" />
        <div className="xmas-tracer xmas-tracer-3" />
      </div>

      {/* Floating Glowing Battle Embers */}
      {EMBER_POSITIONS.map((e, i) => (
        <span
          key={i}
          className="xmas-ember"
          style={{ left: e.left, bottom: e.bottom, animationDelay: e.delay }}
        />
      ))}

      {/* Top Tactical HUD */}
      <header className="xmas-hud-top">
        <div>
          <div className="xmas-badge" style={{ marginBottom: '6px' }}>
            <span className="xmas-badge-dot" />
            Live Assault · Mountain Capture
          </div>
          <div style={{ fontSize: '0.9rem', color: '#d4d4d8' }}>
            Hero Unit: <strong style={{ color: '#ffffff' }}>{heroName}</strong>
          </div>
        </div>

        <div className="xmas-timer-box">
          <div>
            <div
              style={{
                fontSize: '0.68rem',
                textTransform: 'uppercase',
                letterSpacing: '0.09em',
                color: '#ffb000',
                fontWeight: 700,
              }}
            >
              Summit Capture Countdown
            </div>
            <div className="xmas-timer-digits">
              {String(minutes).padStart(2, '0')}:{String(seconds).padStart(2, '0')}
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
          {status === 'playing' && allowFastForward && (
            <button
              type="button"
              className="xmas-btn xmas-btn-amber"
              style={{ padding: '8px 14px', fontSize: '0.8rem' }}
              onClick={() => finishBattle(true)}
              title="Development testing only — hidden in production"
            >
              ⚡ Test: Fast-Forward Capture
            </button>
          )}
          <button
            type="button"
            className="xmas-btn xmas-btn-ghost"
            style={{ padding: '8px 14px', fontSize: '0.82rem' }}
            onClick={handleLogout}
          >
            Logout
          </button>
        </div>
      </header>

      {/* Animated Walking Group Climbing Up to the Mountain Top */}
      <main className="xmas-battle-stage">
        {/* Tactical Ridge Path leading to Summit Peak */}
        <svg className="xmas-ridge-svg" viewBox="0 0 1000 500" preserveAspectRatio="none" aria-hidden="true">
          <path
            className="xmas-ridge-path"
            d="M 190 420 Q 330 330 430 230 T 500 120"
          />
        </svg>

        {/* Target Summit Beacon on Top of Mountain */}
        <div className="xmas-summit-beacon">
          <span className="xmas-summit-label">⛰ Summit Target · {altitudeMeters}m / 3000m</span>
          <span className="xmas-summit-ring" />
        </div>

        {/* Upper Ridge Vanguard Group visibly walking across the top of the mountain */}
        <div className="xmas-peak-patrol" aria-hidden="true">
          <MarchingSoldier label="" isHero stepDelay="0s" hideLabel />
          <MarchingSoldier label="" colorIndex={0} stepDelay="0.16s" hideLabel />
          <MarchingSoldier label="" colorIndex={1} stepDelay="0.32s" hideLabel />
          <MarchingSoldier label="" colorIndex={2} stepDelay="0.48s" hideLabel />
        </div>

        {/* Main Hero + Anonymous Squad Walking Group Climbing Uphill (Only Hero Name Shown) */}
        <div
          className={`xmas-march-group ${status === 'capturing' ? 'is-charging' : ''}`}
          style={{
            left: `${groupLeftPct}%`,
            top: `${groupTopPct}%`,
          }}
        >
          <MarchingSoldier
            label={`★ HERO: ${heroName}`}
            isHero
            stepDelay="0s"
          />
          {anonymousSquadSlots.map((idx) => (
            <MarchingSoldier
              key={idx}
              label=""
              colorIndex={idx}
              stepDelay={`${((idx + 1) * 0.14).toFixed(2)}s`}
              hideLabel
            />
          ))}
        </div>

        {/* Corner Unit Reference Cards (Only Hero Name Displayed) */}
        <div className="xmas-corner-cards">
          <div className="xmas-hero-unit">
            <div className="xmas-hero-frame">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/christmas/hero.jpg" alt={`Hero ${heroName}`} />
            </div>
            <span className="xmas-unit-tag">★ {heroName}</span>
          </div>

          <div className="xmas-squad-unit">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              className="xmas-squad-img"
              src="/christmas/friends.jpg"
              alt="Squad advancing"
            />
            <span
              className="xmas-unit-tag"
              style={{
                background: 'rgba(255, 255, 255, 0.08)',
                borderColor: 'rgba(255, 255, 255, 0.25)',
                color: '#e4e4e7',
              }}
            >
              Mystery Squad Advancing
            </span>
          </div>
        </div>
      </main>

      {/* Bottom Progress & Squad Roster */}
      <footer className="xmas-hud-bottom">
        <div className="xmas-progress-track">
          <div className="xmas-progress-fill" style={{ width: `${progressPct}%` }} />
        </div>

        <div style={{ textAlign: 'center', maxWidth: '820px', margin: '0 auto' }}>
          <h2 style={{ fontSize: 'clamp(1.1rem, 2.5vw, 1.45rem)', fontWeight: 800, marginBottom: '6px' }}>
            {status === 'capturing'
              ? 'Breaching the Summit... Selecting Your Christmas Friend!'
              : 'You are the Hero! Advancing up the Mountain Under Fire...'}
          </h2>
          <p style={{ fontSize: '0.88rem', color: '#a1a1aa' }}>
            Hold the line until 00:00 — your Christmas Friend&apos;s identity stays secret until the
            mountain is captured!
          </p>

          {errorMsg && (
            <div className="xmas-alert-error" style={{ maxWidth: '480px', margin: '12px auto 0' }}>
              {errorMsg}
            </div>
          )}

          <div className="xmas-friends-chips">
            <span className="xmas-friend-chip" style={{ borderColor: 'rgba(255, 176, 0, 0.35)', color: '#fde68a' }}>
              🔒 Christmas Friend Name Locked · Reveals on Summit Capture
            </span>
          </div>
        </div>
      </footer>

      {/* Victory Overlay — Mountain Captured & Christmas Friend Reveal */}
      {status === 'victory' && (
        <div className="xmas-victory-overlay">
          <div className="xmas-victory-card">
            <div className="xmas-badge" style={{ margin: '0 auto 14px' }}>
              <span className="xmas-badge-dot" />
              Mission Accomplished · One Chance Complete
            </div>

            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              className="xmas-capture-img"
              src="/christmas/capture.jpg"
              alt="Hero and Christmas Friend capturing the snowy mountain"
            />

            <h1
              style={{
                fontSize: 'clamp(1.65rem, 4vw, 2.25rem)',
                fontWeight: 800,
                marginBottom: '6px',
                background: 'linear-gradient(135deg, #FFB000 0%, #FF5A00 100%)',
                WebkitBackgroundClip: 'text',
                WebkitTextFillColor: 'transparent',
              }}
            >
              Mountain Captured!
            </h1>

            <p style={{ fontSize: '0.95rem', color: '#d4d4d8', marginBottom: '18px' }}>
              <strong>{heroName}</strong>, you and your partner planted the flag at the summit.
              Your Christmas Friend is:
            </p>

            {pairedFriend ? (
              <div
                style={{
                  background: '#050507',
                  border: '1px solid rgba(255, 90, 0, 0.5)',
                  borderRadius: '16px',
                  padding: '20px',
                  marginBottom: '20px',
                }}
              >
                <div
                  style={{
                    fontSize: 'clamp(1.6rem, 4vw, 2.2rem)',
                    fontWeight: 800,
                    color: '#ff5a00',
                    marginBottom: '6px',
                  }}
                >
                  🎄 {pairedFriend.name}
                </div>
                <div style={{ fontSize: '1.05rem', color: '#ffffff', fontWeight: 600 }}>
                  Phone: {pairedFriend.phone}
                </div>
              </div>
            ) : (
              <p style={{ color: '#fca5a5', marginBottom: '18px' }}>
                Your match has been recorded in the database.
              </p>
            )}

            <p style={{ fontSize: '0.84rem', color: '#a1a1aa', marginBottom: '20px' }}>
              You have used your one chance and your Christmas Friend has been recorded. Merry Christmas!
            </p>

            <div style={{ display: 'flex', gap: '10px', justifyContent: 'center', flexWrap: 'wrap' }}>
              <button type="button" className="xmas-btn xmas-btn-ghost" onClick={handleLogout}>
                Logout
              </button>
              <Link
                href="/"
                className="xmas-btn xmas-btn-primary"
                style={{ width: 'auto', textDecoration: 'none' }}
              >
                Back to daoz360.ai
              </Link>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
