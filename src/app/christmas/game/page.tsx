'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';

interface PairedFriend {
  id?: string;
  name: string;
  phone: string;
}

interface FiredShell {
  id: number;
  fromX: number;
  fromY: number;
  toX: number;
  toY: number;
  angle: number;
}

interface PeakImpact {
  id: number;
  x: number;
  y: number;
  damage: number;
}

const TOTAL_SECONDS = 300;
const DAMAGE_PER_SHOT = 5; // 20 direct hits destroys the mountain fortress early!
const FAST_FORWARD_STEP_SECONDS = 15; // 15s per 0.5s tick = 30x speed!
const EXPLOSION_DURATION_MS = 2800;

const EMBER_POSITIONS = [
  { left: '14%', bottom: '18%', delay: '0s' },
  { left: '28%', bottom: '12%', delay: '1.1s' },
  { left: '44%', bottom: '22%', delay: '2.2s' },
  { left: '61%', bottom: '16%', delay: '0.6s' },
  { left: '77%', bottom: '20%', delay: '1.8s' },
  { left: '88%', bottom: '14%', delay: '2.9s' },
];

const EXPLOSION_DEBRIS = [
  { dx: '-36vw', dy: '-28vh', size: '16px', rot: '-260deg', delay: '0ms' },
  { dx: '-22vw', dy: '-38vh', size: '12px', rot: '180deg', delay: '40ms' },
  { dx: '-8vw', dy: '-42vh', size: '18px', rot: '-320deg', delay: '20ms' },
  { dx: '10vw', dy: '-40vh', size: '14px', rot: '290deg', delay: '60ms' },
  { dx: '26vw', dy: '-34vh', size: '17px', rot: '-210deg', delay: '30ms' },
  { dx: '38vw', dy: '-22vh', size: '13px', rot: '340deg', delay: '80ms' },
  { dx: '42vw', dy: '-4vh', size: '15px', rot: '220deg', delay: '50ms' },
  { dx: '34vw', dy: '18vh', size: '19px', rot: '-190deg', delay: '100ms' },
  { dx: '20vw', dy: '30vh', size: '12px', rot: '260deg', delay: '70ms' },
  { dx: '4vw', dy: '34vh', size: '15px', rot: '-280deg', delay: '110ms' },
  { dx: '-16vw', dy: '32vh', size: '16px', rot: '310deg', delay: '90ms' },
  { dx: '-32vw', dy: '22vh', size: '14px', rot: '-240deg', delay: '40ms' },
  { dx: '-42vw', dy: '6vh', size: '18px', rot: '200deg', delay: '60ms' },
  { dx: '-30vw', dy: '-14vh', size: '11px', rot: '-350deg', delay: '130ms' },
  { dx: '18vw', dy: '-24vh', size: '10px', rot: '280deg', delay: '140ms' },
  { dx: '-12vw', dy: '-26vh', size: '13px', rot: '-170deg', delay: '120ms' },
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
    'loading' | 'locked' | 'playing' | 'capturing' | 'exploding' | 'victory' | 'error'
  >('loading');
  const [heroName, setHeroName] = useState('Hero');
  const [friendsCount, setFriendsCount] = useState(0);
  const [timeLeft, setTimeLeft] = useState(TOTAL_SECONDS);
  const [pairedFriend, setPairedFriend] = useState<PairedFriend | null>(null);
  const [errorMsg, setErrorMsg] = useState('');
  const [checkingStatus, setCheckingStatus] = useState(false);

  // Interactive combat & fast-forward states
  const [fastForwarding, setFastForwarding] = useState(false);
  const [mountainHp, setMountainHp] = useState(100);
  const [shotsFired, setShotsFired] = useState(0);
  const [shells, setShells] = useState<FiredShell[]>([]);
  const [impacts, setImpacts] = useState<PeakImpact[]>([]);
  const [hitShake, setHitShake] = useState(false);
  const [soundMuted, setSoundMuted] = useState(false);
  const [mountainExploded, setMountainExploded] = useState(false);

  const finishTriggeredRef = useRef(false);
  const usedFastForwardRef = useRef(false);
  const shotsFiredRef = useRef(0);
  const shellIdRef = useRef(1);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const soundMutedRef = useRef(false);

  useEffect(() => {
    soundMutedRef.current = soundMuted;
  }, [soundMuted]);

  const playSound = useCallback((type: 'fire' | 'megaExplosion') => {
    if (soundMutedRef.current || typeof window === 'undefined') return;
    try {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      if (!audioCtxRef.current) {
        audioCtxRef.current = new AudioCtx();
      }
      const ctx = audioCtxRef.current;
      if (ctx.state === 'suspended') {
        ctx.resume().catch(() => {});
      }
      const now = ctx.currentTime;

      if (type === 'fire') {
        // Punchy artillery thump + whoosh
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(190, now);
        osc.frequency.exponentialRampToValueAtTime(42, now + 0.22);
        gain.gain.setValueAtTime(0.22, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now);
        osc.stop(now + 0.25);
      } else {
        // Deep booming mountain detonation (sub-bass drop + white-noise blast)
        const osc = ctx.createOscillator();
        const oscGain = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(115, now);
        osc.frequency.exponentialRampToValueAtTime(24, now + 1.4);
        oscGain.gain.setValueAtTime(0.38, now);
        oscGain.gain.exponentialRampToValueAtTime(0.001, now + 1.6);
        osc.connect(oscGain);
        oscGain.connect(ctx.destination);
        osc.start(now);
        osc.stop(now + 1.65);

        const bufferSize = ctx.sampleRate * 1.5;
        const noiseBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
        const data = noiseBuffer.getChannelData(0);
        for (let i = 0; i < bufferSize; i++) {
          data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (ctx.sampleRate * 0.45));
        }
        const noise = ctx.createBufferSource();
        noise.buffer = noiseBuffer;
        const filter = ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(950, now);
        filter.frequency.exponentialRampToValueAtTime(140, now + 1.4);
        const noiseGain = ctx.createGain();
        noiseGain.gain.setValueAtTime(0.32, now);
        noiseGain.gain.exponentialRampToValueAtTime(0.001, now + 1.45);
        noise.connect(filter);
        filter.connect(noiseGain);
        noiseGain.connect(ctx.destination);
        noise.start(now);
      }
    } catch {
      // Ignore Web Audio restrictions
    }
  }, []);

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
    async (fastForward = false, mountainDestroyed = false) => {
      if (finishTriggeredRef.current) return;
      finishTriggeredRef.current = true;
      setFastForwarding(false);
      setMountainHp(0);
      setTimeLeft(0);
      setErrorMsg('');

      // Immediately trigger the dramatic Mountain Explosion sequence!
      setStatus('exploding');
      setMountainExploded(true);
      playSound('megaExplosion');

      const explosionWait = new Promise<void>((resolve) =>
        setTimeout(resolve, EXPLOSION_DURATION_MS)
      );

      try {
        const res = await fetch('/api/christmas/finish-game', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            ...getAuthHeaders(),
          },
          body: JSON.stringify({
            fastForward: fastForward || usedFastForwardRef.current,
            mountainDestroyed,
            shotsFired: shotsFiredRef.current,
          }),
        });
        const data = await res.json();

        if (res.status === 401) {
          router.push('/christmas/login');
          return;
        }

        if (res.status === 403 && data.friend) {
          await explosionWait;
          setPairedFriend(data.friend);
          setStatus('victory');
          return;
        }

        if (!res.ok) {
          finishTriggeredRef.current = false;
          setMountainExploded(false);
          setErrorMsg(data.message || 'Could not complete mountain capture.');
          setStatus('playing');
          return;
        }

        // Wait until the mountain explosion animation finishes before revealing the Christmas Friend
        await explosionWait;
        setPairedFriend(data.friend);
        setStatus('victory');
      } catch {
        finishTriggeredRef.current = false;
        setMountainExploded(false);
        setErrorMsg('Connection interrupted while capturing the mountain. Please retry.');
        setStatus('playing');
      }
    },
    [getAuthHeaders, playSound, router]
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
          setMountainExploded(true);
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
            setMountainExploded(true);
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
        const remaining =
          typeof startData.remainingSeconds === 'number'
            ? startData.remainingSeconds
            : TOTAL_SECONDS;
        setTimeLeft(remaining);
        setStatus('playing');
        setCheckingStatus(false);

        if (remaining <= 0) {
          finishBattle(false, false);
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

  // Countdown timer (1x normal speed, or 30x speed when Fast Forward is active)
  useEffect(() => {
    if (status !== 'playing') return;
    const tickMs = fastForwarding ? 500 : 1000;
    const decrement = fastForwarding ? FAST_FORWARD_STEP_SECONDS : 1;

    const timer = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= decrement) {
          clearInterval(timer);
          finishBattle(usedFastForwardRef.current, false);
          return 0;
        }
        return prev - decrement;
      });
    }, tickMs);
    return () => clearInterval(timer);
  }, [status, fastForwarding, finishBattle]);

  const minutes = Math.floor(timeLeft / 60);
  const seconds = timeLeft % 60;
  const progressPct = Math.min(100, Math.max(0, ((TOTAL_SECONDS - timeLeft) / TOTAL_SECONDS) * 100));

  // As timer progresses (0% -> 100%), the marching group climbs up the mountain slope toward the peak (left: 50%, top: 30%)
  const groupLeftPct = 36 + (progressPct / 100) * 14;
  const groupTopPct = 66 - (progressPct / 100) * 35;
  const altitudeMeters = Math.round(1200 + (progressPct / 100) * 1800);

  // Fire at the mountain! Launches shell from hero -> summit, shakes screen, damages mountain HP
  const fireAtMountain = useCallback(() => {
    if (status !== 'playing' || finishTriggeredRef.current) return;

    const id = shellIdRef.current++;
    const fromX = groupLeftPct;
    const fromY = groupTopPct - 4;
    // Slight random spread around the mountain summit
    const toX = 46 + Math.random() * 8;
    const toY = 23 + Math.random() * 7;
    const angle = (Math.atan2(toY - fromY, toX - fromX) * 180) / Math.PI;

    playSound('fire');
    shotsFiredRef.current += 1;
    setShotsFired(shotsFiredRef.current);

    setShells((prev) => [...prev.slice(-10), { id, fromX, fromY, toX, toY, angle }]);

    // Trigger screen recoil + peak impact explosion when shell lands
    setTimeout(() => {
      setShells((prev) => prev.filter((s) => s.id !== id));
      setHitShake(true);
      setTimeout(() => setHitShake(false), 220);

      setImpacts((prev) => [...prev.slice(-8), { id, x: toX, y: toY, damage: DAMAGE_PER_SHOT }]);
      setTimeout(() => {
        setImpacts((prev) => prev.filter((imp) => imp.id !== id));
      }, 580);

      setMountainHp((prev) => {
        const nextHp = Math.max(0, prev - DAMAGE_PER_SHOT);
        if (nextHp === 0 && !finishTriggeredRef.current) {
          finishBattle(false, true);
        }
        return nextHp;
      });
    }, 310);
  }, [status, groupLeftPct, groupTopPct, playSound, finishBattle]);

  // Keyboard shortcut: press Space to fire at the mountain!
  useEffect(() => {
    if (status !== 'playing') return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Space' && !e.repeat) {
        const tag = (e.target as HTMLElement | null)?.tagName;
        if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'BUTTON') return;
        e.preventDefault();
        fireAtMountain();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [status, fireAtMountain]);

  const handleFastForward = () => {
    if (status !== 'playing' || finishTriggeredRef.current) return;
    usedFastForwardRef.current = true;
    if (!fastForwarding) {
      // 1st click: engage 30x fast-forward sprint up the mountain!
      setFastForwarding(true);
    } else {
      // 2nd click: skip directly to mission completion & mountain explosion!
      finishBattle(true, false);
    }
  };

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

  const arenaClasses = [
    'xmas-arena',
    hitShake ? 'is-hit-shake' : '',
    fastForwarding ? 'is-fast-forward' : '',
    status === 'exploding' ? 'is-exploding' : '',
  ]
    .filter(Boolean)
    .join(' ');

  const mountainClasses = [
    'xmas-mountain-layer',
    status === 'exploding' ? 'is-exploding' : '',
    status === 'victory' && mountainExploded ? 'is-destroyed' : '',
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <div className={arenaClasses}>
      {/* Pitch-black Mountain War Scene */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        className={mountainClasses}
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

      {/* Player-Fired Artillery Shells Flying Toward the Mountain */}
      {shells.map((s) => (
        <span
          key={s.id}
          className="xmas-player-shell"
          style={
            {
              '--from-x': `${s.fromX}%`,
              '--from-y': `${s.fromY}%`,
              '--to-x': `${s.toX}%`,
              '--to-y': `${s.toY}%`,
              '--shell-angle': `${s.angle}deg`,
            } as React.CSSProperties
          }
          aria-hidden="true"
        />
      ))}

      {/* Mountain Peak Impact Explosions */}
      {impacts.map((imp) => (
        <div
          key={imp.id}
          className="xmas-impact-burst"
          style={{ left: `${imp.x}%`, top: `${imp.y}%` }}
          aria-hidden="true"
        >
          <span className="xmas-impact-ring" />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/christmas/explosion.jpg" alt="" />
          <span className="xmas-impact-dmg">-{imp.damage}% HIT!</span>
        </div>
      ))}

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
            {status === 'exploding'
              ? 'Detonation In Progress!'
              : fastForwarding
                ? 'Fast-Forward Assault · 30× Speed'
                : 'Live Assault · Mountain Capture'}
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
              {fastForwarding ? '⏩ Fast-Forwarding Countdown' : 'Summit Capture Countdown'}
            </div>
            <div className="xmas-timer-digits">
              {String(minutes).padStart(2, '0')}:{String(seconds).padStart(2, '0')}
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
          <button
            type="button"
            className="xmas-btn xmas-btn-ghost"
            style={{ padding: '8px 12px', fontSize: '0.82rem' }}
            onClick={() => setSoundMuted((m) => !m)}
            title={soundMuted ? 'Unmute battle sound effects' : 'Mute battle sound effects'}
          >
            {soundMuted ? '🔇 Muted' : '🔊 SFX On'}
          </button>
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

        {/* Target Summit Beacon + Mountain Fortress HP Bar */}
        <div className="xmas-summit-beacon">
          <span className="xmas-summit-label">
            {mountainHp <= 0 ? '💥 SUMMIT DESTROYED!' : `⛰ Summit Target · ${altitudeMeters}m / 3000m`}
          </span>
          <span className="xmas-summit-ring" />
          <div className="xmas-mountain-hp-wrap">
            <div className="xmas-mountain-hp-meta">
              <span>Mountain Fortress</span>
              <span>{mountainHp}%</span>
            </div>
            <div className="xmas-mountain-hp-track">
              <div className="xmas-mountain-hp-fill" style={{ width: `${mountainHp}%` }} />
            </div>
          </div>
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
          className={`xmas-march-group ${status === 'capturing' || status === 'exploding' ? 'is-charging' : ''}`}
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

      {/* Bottom Interactive Combat Bar, Progress & Status */}
      <footer className="xmas-hud-bottom">
        {/* Interactive Fire & Fast-Forward Tactical Controls */}
        {status === 'playing' && (
          <div className="xmas-controls-bar">
            <button
              type="button"
              className="xmas-btn-fire"
              onClick={fireAtMountain}
              aria-label="Fire at Mountain"
            >
              <span>🔥 FIRE AT MOUNTAIN</span>
            </button>

            <button
              type="button"
              className={`xmas-btn-ff ${fastForwarding ? 'is-active' : ''}`}
              onClick={handleFastForward}
              aria-label={fastForwarding ? 'Skip to Explosion' : 'Fast Forward Mission'}
            >
              {fastForwarding ? '⏭ Skip to Explosion' : '⏩ Fast Forward'}
            </button>

            <span className="xmas-shots-pill" title="Press Spacebar or click Fire to bombard the mountain">
              🎯 Hits: {shotsFired}
            </span>
          </div>
        )}

        <div className="xmas-progress-track">
          <div className="xmas-progress-fill" style={{ width: `${progressPct}%` }} />
        </div>

        <div style={{ textAlign: 'center', maxWidth: '820px', margin: '0 auto' }}>
          <h2 style={{ fontSize: 'clamp(1.1rem, 2.5vw, 1.45rem)', fontWeight: 800, marginBottom: '6px' }}>
            {status === 'exploding'
              ? '💥 Mountain Fortress Exploding! Securing Your Christmas Friend...'
              : status === 'capturing'
                ? 'Breaching the Summit... Selecting Your Christmas Friend!'
                : 'Fire at the Mountain or Hold Until 00:00 to Detonate the Summit!'}
          </h2>
          <p style={{ fontSize: '0.88rem', color: '#a1a1aa' }}>
            Tap <strong>🔥 FIRE AT MOUNTAIN</strong> (or press <strong>Space</strong>) to blast the
            fortress, or click <strong>⏩ Fast Forward</strong> to speed up the assault.
          </p>

          {errorMsg && (
            <div className="xmas-alert-error" style={{ maxWidth: '480px', margin: '12px auto 0' }}>
              {errorMsg}
            </div>
          )}

          <div className="xmas-friends-chips">
            <span className="xmas-friend-chip" style={{ borderColor: 'rgba(255, 176, 0, 0.35)', color: '#fde68a' }}>
              🔒 Christmas Friend Name Locked · Reveals When the Mountain Explodes
            </span>
          </div>
        </div>
      </footer>

      {/* Cinematic Mountain Explosion Overlay (plays for 2.8s on Mission Complete!) */}
      {status === 'exploding' && (
        <div className="xmas-explosion-overlay" role="status" aria-live="assertive">
          <div className="xmas-mega-flash" />
          <div className="xmas-mega-shockwave" />
          <div className="xmas-mega-shockwave is-wave-2" />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img className="xmas-mega-fireball" src="/christmas/explosion.jpg" alt="Mountain exploding" />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img className="xmas-mega-fireball is-fire-2" src="/christmas/explosion.jpg" alt="" />

          {EXPLOSION_DEBRIS.map((d, idx) => (
            <span
              key={idx}
              className="xmas-debris-shard"
              style={
                {
                  '--dx': d.dx,
                  '--dy': d.dy,
                  '--size': d.size,
                  '--rot': d.rot,
                  '--delay': d.delay,
                } as React.CSSProperties
              }
            />
          ))}

          <div className="xmas-explosion-banner">
            <div className="xmas-badge" style={{ margin: '0 auto 10px' }}>
              <span className="xmas-badge-dot" />
              Mission Complete · Target Obliterated
            </div>
            <h1
              style={{
                fontSize: 'clamp(1.6rem, 4.5vw, 2.4rem)',
                fontWeight: 900,
                marginBottom: '6px',
                background: 'linear-gradient(135deg, #FEF08A 0%, #FFB000 45%, #FF5A00 100%)',
                WebkitBackgroundClip: 'text',
                WebkitTextFillColor: 'transparent',
              }}
            >
              💥 MOUNTAIN EXPLODED!
            </h1>
            <p style={{ fontSize: '0.95rem', color: '#f4f4f5' }}>
              Summit breached! Revealing your Christmas Friend...
            </p>
          </div>
        </div>
      )}

      {/* Victory Overlay — Mountain Exploded & Christmas Friend Reveal */}
      {status === 'victory' && (
        <div className="xmas-victory-overlay">
          <div className="xmas-victory-card">
            <div className="xmas-badge" style={{ margin: '0 auto 14px' }}>
              <span className="xmas-badge-dot" />
              Mission Accomplished · Mountain Destroyed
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
              💥 Mountain Exploded &amp; Captured!
            </h1>

            <p style={{ fontSize: '0.95rem', color: '#d4d4d8', marginBottom: '18px' }}>
              <strong>{heroName}</strong>, the summit fortress is destroyed and your flag is planted
              {shotsFired > 0 ? ` (${shotsFired} artillery hits!)` : ''}. Your Christmas Friend is:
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
