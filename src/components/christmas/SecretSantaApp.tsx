'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { FestiveActivities } from '@/components/christmas/FestiveActivities';
import { HumorousLoadingModal } from '@/components/christmas/HumorousLoadingModal';
import {
  CinematicRevealOverlay,
  type RevealedFriendDetails,
} from '@/components/christmas/CinematicRevealOverlay';
import { GreetingCardStudio } from '@/components/christmas/GreetingCardStudio';
import { SecretSantaGiftLogo } from '@/components/christmas/SecretSantaGiftLogo';
import { playFestiveSound } from '@/lib/christmas/festiveAudio';

interface ChristmasPlayer {
  id: string;
  name: string;
  phone: string;
  isAdmin: boolean;
  isActive: boolean;
  hasPlayed: boolean;
  friend: RevealedFriendDetails | null;
  giftReceived: boolean;
  giftPhotoUrl: string | null;
  giftNote: string;
  giftReceivedAt: string | null;
}

async function resizeGiftPhotoToDataUrl(file: File, maxDimension = 960): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read the selected image file.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Selected file is not a valid image.'));
      img.onload = () => {
        const scale = Math.min(1, maxDimension / Math.max(img.width, img.height));
        const targetW = Math.max(1, Math.round(img.width * scale));
        const targetH = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = targetW;
        canvas.height = targetH;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Could not process image in this browser.'));
          return;
        }
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, targetW, targetH);
        ctx.drawImage(img, 0, 0, targetW, targetH);
        const compressed = canvas.toDataURL('image/jpeg', 0.82);
        resolve(compressed);
      };
      img.src = String(reader.result || '');
    };
    reader.readAsDataURL(file);
  });
}

const SNOWFLAKES = Array.from({ length: 12 }, (_, i) => ({
  id: i,
  left: `${(i * 19 + 7) % 95}%`,
  duration: `${16 + (i % 5) * 3}s`,
  delay: `${(i * 1.6) % 12}s`,
  size: i % 3 === 0 ? '14px' : '11px',
}));

function getInitials(name: string): string {
  return (
    name
      .replace(/^(Dr\.|Prof\.|Mr\.|Ms\.|Mrs\.)\s*/i, '')
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((w) => w[0]?.toUpperCase() || '')
      .join('') || '🎁'
  );
}

function getFirstName(name: string): string {
  return (
    name
      .replace(/^(Dr\.|Prof\.|Mr\.|Ms\.|Mrs\.)\s*/i, '')
      .trim()
      .split(/\s+/)[0] || name
  );
}

function AboutSection({
  isLoggedIn,
  onNavigateStart,
}: {
  isLoggedIn: boolean;
  onNavigateStart: () => void;
}) {
  return (
    <div className="about-container">
      <section className="about-story-card">
        <span className="small-title">About the Celebration</span>
        <h1>Bringing Friends Together for One Festive Surprise</h1>
        <p>
          Secret Santa 2026 is a festive community gift exchange built around friendship,
          gratitude, and the simple joy of surprising someone special this Christmas season.
        </p>
        <p>
          Register once with your name and phone number, wait for the Organizer to unlock the
          round, and enjoy a quick 10-second festive activity—or unwrap your match directly—to
          discover your assigned Christmas Friend.
        </p>

        <div className="tradition-highlight">
          <strong>Fair, Confidential &amp; One Chance Only:</strong> Every active participant is
          matched one-to-one with zero self-matches. Once revealed, your match stays safely saved
          to your account across any device.
        </div>

        <div style={{ marginTop: 22 }}>
          <button type="button" onClick={onNavigateStart} className="primary">
            {isLoggedIn ? 'Go to My Dashboard →' : 'Join Secret Santa 2026 →'}
          </button>
        </div>
      </section>

      <div className="about-steps-grid">
        <div className="about-step-card">
          <span className="about-step-num">01</span>
          <h3>Quick Registration</h3>
          <p>
            Sign up in seconds with your full name, phone number, and password so your secret
            pairing stays private to you.
          </p>
        </div>

        <div className="about-step-card">
          <span className="about-step-num">02</span>
          <h3>Organizer Unlocks Play</h3>
          <p>
            Once an even group of active participants is ready, the Organizer clicks{' '}
            <strong>START PLAY</strong> from the Admin Console.
          </p>
        </div>

        <div className="about-step-card">
          <span className="about-step-num">03</span>
          <h3>Play, Unwrap &amp; Celebrate</h3>
          <p>
            Play any of 6 festive mini-games—or skip straight to the reveal—to unwrap your
            Christmas Friend and create a downloadable greeting card.
          </p>
        </div>
      </div>
    </div>
  );
}

function InvitationSideCard() {
  return (
    <aside className="card side">
      <div className="side-icon">🎁</div>
      <h2>One friend. One surprise.</h2>
      <p>
        Wonderful people, festive mini-games, and one confidential Christmas Friend gift exchange.
      </p>
      <div className="side-note">
        <span className="symbol">🎄</span>
        <div>
          <strong>6 Festive Mini-Games</strong>
          <p>
            Spin the Magic Wheel, open a Mystery Gift Box, shake a Snow Globe, or skip straight to
            your surprise reveal.
          </p>
        </div>
      </div>
      <div className="side-note">
        <span className="symbol">🔒</span>
        <div>
          <strong>Private &amp; One Chance Only</strong>
          <p>
            Only your assigned Christmas Friend is ever revealed to your account, with guaranteed
            zero self-matches.
          </p>
        </div>
      </div>
      <div className="side-note">
        <span className="symbol">💌</span>
        <div>
          <strong>Keepsake Greeting Card</strong>
          <p>
            Create and download a personalized anonymous festive greeting card for your match right
            from your dashboard.
          </p>
        </div>
      </div>
    </aside>
  );
}

export function SecretSantaApp({
  initialAuthTab = 'register',
  initialLoggedInView = 'overview',
}: {
  initialAuthTab?: 'register' | 'login';
  initialLoggedInView?: 'overview' | 'games' | 'about';
}) {
  const router = useRouter();
  const [initializing, setInitializing] = useState(true);
  const [user, setUser] = useState<ChristmasPlayer | null>(null);
  const [gameStarted, setGameStarted] = useState(false);

  // Sound is muted by default
  const [soundEnabled, setSoundEnabled] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (mq.matches) setReducedMotion(true);
  }, []);

  const [view, setView] = useState<'overview' | 'games' | 'about'>(initialLoggedInView);
  const [publicPage, setPublicPage] = useState<'home' | 'about'>('home');
  const [authTab, setAuthTab] = useState<'register' | 'login'>(initialAuthTab);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [authBusy, setAuthBusy] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [checkingStatus, setCheckingStatus] = useState(false);

  const [regForm, setRegForm] = useState({
    name: '',
    phone: '',
    password: '',
  });

  const [loginForm, setLoginForm] = useState({
    phone: '',
    password: '',
  });

  // Modals: Humorous Loading, Cinematic Reveal & Greeting Card Studio
  const [humorousLoading, setHumorousLoading] = useState(false);
  const [revealedFriend, setRevealedFriend] = useState<RevealedFriendDetails | null>(null);
  const [revealOverlayOpen, setRevealOverlayOpen] = useState(false);
  const [revealInstantMode, setRevealInstantMode] = useState(false);
  const [greetingStudioOpen, setGreetingStudioOpen] = useState(false);

  // Received Christmas Gift Photo Upload State
  const [giftDraftUrl, setGiftDraftUrl] = useState<string | null>(null);
  const [giftNoteInput, setGiftNoteInput] = useState('');
  const [giftEditing, setGiftEditing] = useState(false);
  const [giftBusy, setGiftBusy] = useState(false);
  const [giftError, setGiftError] = useState<string | null>(null);
  const [giftLightboxOpen, setGiftLightboxOpen] = useState(false);
  const giftFileInputRef = useRef<HTMLInputElement | null>(null);

  // Toast
  const [toastText, setToastText] = useState<string | null>(null);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const revealingRef = useRef(false);

  const notify = useCallback((msg: string) => {
    setToastText(msg);
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => setToastText(null), 3400);
  }, []);

  const getAuthHeaders = useCallback((): Record<string, string> => {
    const token =
      typeof window !== 'undefined' ? window.localStorage.getItem('xmas_token') : null;
    return token ? { Authorization: `Bearer ${token}` } : {};
  }, []);

  const loadSession = useCallback(
    async (silent = false) => {
      if (!silent) setCheckingStatus(true);
      try {
        const res = await fetch('/api/christmas/me', {
          headers: getAuthHeaders(),
          cache: 'no-store',
        });
        if (!res.ok) {
          setUser(null);
          setRevealedFriend(null);
          setInitializing(false);
          setCheckingStatus(false);
          return;
        }
        const data = await res.json();
        if (data.user?.isAdmin) {
          router.push('/christmas/admin');
          return;
        }
        const loadedUser: ChristmasPlayer = {
          id: data.user.id,
          name: data.user.name,
          phone: data.user.phone,
          isAdmin: false,
          isActive: data.user.isActive !== false,
          hasPlayed: Boolean(data.user.hasPlayed),
          friend: data.user.friend || null,
          giftReceived: Boolean(data.user.giftReceived),
          giftPhotoUrl: data.user.giftPhotoUrl || null,
          giftNote: data.user.giftNote || '',
          giftReceivedAt: data.user.giftReceivedAt || null,
        };
        setUser(loadedUser);
        setGiftNoteInput((prev) => (prev ? prev : loadedUser.giftNote));
        setGameStarted(Boolean(data.gameStarted));
        if (loadedUser.hasPlayed && loadedUser.friend) {
          setRevealedFriend(loadedUser.friend);
        }
      } catch {
        // ignore network hiccup on silent poll
      } finally {
        setInitializing(false);
        setCheckingStatus(false);
      }
    },
    [getAuthHeaders, router]
  );

  useEffect(() => {
    loadSession(false);
  }, [loadSession]);

  // Auto-poll every 5 seconds while logged in and waiting for Admin START PLAY
  useEffect(() => {
    if (!user || user.hasPlayed || gameStarted) return;
    const timer = setInterval(() => {
      loadSession(true);
    }, 5000);
    return () => clearInterval(timer);
  }, [user, gameStarted, loadSession]);

  /* ---------------- AUTH HANDLERS (Existing Phone + Password Logic) ---------------- */
  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setAuthBusy(true);
    try {
      const res = await fetch('/api/christmas/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: regForm.name.trim(),
          phone: regForm.phone.trim(),
          password: regForm.password,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setAuthError(data.message || 'Registration failed.');
        return;
      }

      // Auto-login immediately after registering so experience feels seamless
      const loginRes = await fetch('/api/christmas/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          phone: regForm.phone.trim(),
          password: regForm.password,
        }),
      });
      const loginData = await loginRes.json();
      if (loginRes.ok && loginData.token) {
        if (typeof window !== 'undefined') {
          window.localStorage.setItem('xmas_token', loginData.token);
          window.localStorage.setItem('xmas_is_admin', 'false');
        }
        await loadSession(false);
        setView('overview');
        playFestiveSound('bell', soundEnabled);
        notify(`Welcome, ${getFirstName(regForm.name.trim())}!`);
      } else {
        setAuthTab('login');
        setLoginForm({ phone: regForm.phone.trim(), password: '' });
        notify('Account created! Please sign in.');
      }
    } catch {
      setAuthError('Network error. Please try again.');
    } finally {
      setAuthBusy(false);
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setAuthBusy(true);
    try {
      const res = await fetch('/api/christmas/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          phone: loginForm.phone.trim(),
          password: loginForm.password,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setAuthError(data.message || 'Invalid phone number or password.');
        return;
      }

      const isAdmin = Boolean(data.user?.isAdmin ?? data.is_admin);
      if (typeof window !== 'undefined' && data.token) {
        window.localStorage.setItem('xmas_token', data.token);
        window.localStorage.setItem('xmas_is_admin', isAdmin ? 'true' : 'false');
      }

      if (isAdmin) {
        router.push('/christmas/admin');
        return;
      }

      await loadSession(false);
      setView('overview');
      playFestiveSound('bell', soundEnabled);
      notify(`Welcome back, ${getFirstName(data.user?.name || 'Friend')}!`);
    } catch {
      setAuthError('Network error. Please try again.');
    } finally {
      setAuthBusy(false);
    }
  };

  const handleLogout = async () => {
    await fetch('/api/christmas/logout', { method: 'POST' });
    if (typeof window !== 'undefined') {
      window.localStorage.removeItem('xmas_token');
      window.localStorage.removeItem('xmas_is_admin');
    }
    setUser(null);
    setRevealedFriend(null);
    setRevealOverlayOpen(false);
    setGreetingStudioOpen(false);
    setGiftDraftUrl(null);
    setGiftNoteInput('');
    setGiftEditing(false);
    setGiftError(null);
    setGiftLightboxOpen(false);
    setGameStarted(false);
    setMobileMenuOpen(false);
    setPublicPage('home');
    setAuthTab('login');
    notify('Signed out safely.');
  };

  /* ---------------- REVEAL / DRAW FLOW (Existing start-game + finish-game Logic) ---------------- */
  const triggerRevealFlow = useCallback(
    async (instant: boolean) => {
      if (!user || revealingRef.current) return;

      // Already revealed -> show instantly without re-drawing!
      if (user.hasPlayed && revealedFriend) {
        setRevealInstantMode(instant);
        setRevealOverlayOpen(true);
        return;
      }

      if (!gameStarted) {
        notify('Waiting for Admin to press START PLAY before unwrapping.');
        return;
      }

      revealingRef.current = true;
      const showHumor = !instant && !reducedMotion;
      if (showHumor) {
        setHumorousLoading(true);
      }

      const minDelay = showHumor
        ? new Promise<void>((resolve) => setTimeout(resolve, 2300))
        : Promise.resolve();

      try {
        const headers = {
          'Content-Type': 'application/json',
          ...getAuthHeaders(),
        };

        // Step 1: Ensure player's game session is started on backend
        const startRes = await fetch('/api/christmas/start-game', {
          method: 'POST',
          headers,
          body: JSON.stringify({}),
        });
        const startData = await startRes.json();

        if (startRes.status === 401) {
          setHumorousLoading(false);
          revealingRef.current = false;
          setUser(null);
          notify('Session expired. Please sign in again.');
          return;
        }

        // If already played on another device, reveal their persisted friend
        if (startRes.status === 403 && startData.code === 'ALREADY_PLAYED' && startData.friend) {
          await minDelay;
          setHumorousLoading(false);
          setRevealedFriend(startData.friend);
          setUser((prev) => (prev ? { ...prev, hasPlayed: true, friend: startData.friend } : prev));
          setRevealInstantMode(instant);
          setRevealOverlayOpen(true);
          revealingRef.current = false;
          return;
        }

        if (!startRes.ok) {
          setHumorousLoading(false);
          revealingRef.current = false;
          notify(startData.message || 'Could not start the reveal yet.');
          await loadSession(true);
          return;
        }

        // Step 2: Execute the confidential Secret Santa draw on backend (one chance only!)
        const finishRes = await fetch('/api/christmas/finish-game', {
          method: 'POST',
          headers,
          body: JSON.stringify({ fastForward: true }),
        });
        const finishData = await finishRes.json();
        await minDelay;
        setHumorousLoading(false);

        if (finishRes.status === 403 && finishData.friend) {
          setRevealedFriend(finishData.friend);
          setUser((prev) =>
            prev ? { ...prev, hasPlayed: true, friend: finishData.friend } : prev
          );
          setRevealInstantMode(instant);
          setRevealOverlayOpen(true);
          revealingRef.current = false;
          return;
        }

        if (!finishRes.ok) {
          notify(finishData.message || 'Could not reveal your Christmas Friend right now.');
          revealingRef.current = false;
          return;
        }

        const matched: RevealedFriendDetails = finishData.friend;
        setRevealedFriend(matched);
        setUser((prev) => (prev ? { ...prev, hasPlayed: true, friend: matched } : prev));
        setView('overview');
        setRevealInstantMode(instant);
        setRevealOverlayOpen(true);
      } catch {
        setHumorousLoading(false);
        notify('Network error while unwrapping your match. Please try again.');
      } finally {
        revealingRef.current = false;
      }
    },
    [user, revealedFriend, gameStarted, reducedMotion, getAuthHeaders, loadSession, notify]
  );

  const handleCopyFriendDetails = (f: RevealedFriendDetails) => {
    const text = `My Secret Santa 2026 Christmas Friend:\nName: ${f.name}\nPhone: ${f.phone}`;
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(text).then(
        () => notify('Christmas Friend details copied!'),
        () => notify('Could not access clipboard.')
      );
    } else {
      notify('Clipboard unavailable in this browser.');
    }
  };

  /* ---------------- RECEIVED CHRISTMAS GIFT PHOTO HANDLERS ---------------- */
  const handleSelectGiftFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setGiftError(null);
    if (!file.type.startsWith('image/')) {
      setGiftError('Please select a valid image file (JPG, PNG, or WebP).');
      e.target.value = '';
      return;
    }
    if (file.size > 15 * 1024 * 1024) {
      setGiftError('Image file is too large (max 15 MB).');
      e.target.value = '';
      return;
    }
    try {
      const compressed = await resizeGiftPhotoToDataUrl(file);
      setGiftDraftUrl(compressed);
      setGiftEditing(true);
    } catch (err) {
      setGiftError(err instanceof Error ? err.message : 'Could not load image.');
    } finally {
      e.target.value = '';
    }
  };

  const handleSaveGiftPhoto = async (e: React.FormEvent) => {
    e.preventDefault();
    const photoToSave = giftDraftUrl || user?.giftPhotoUrl;
    if (!photoToSave) {
      setGiftError('Please choose a photo of the Christmas gift you received first.');
      return;
    }
    setGiftBusy(true);
    setGiftError(null);
    try {
      const res = await fetch('/api/christmas/gift', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...getAuthHeaders() },
        body: JSON.stringify({
          photoDataUrl: photoToSave,
          note: giftNoteInput.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setGiftError(data.message || 'Could not upload gift photo.');
        return;
      }
      setUser((prev) =>
        prev
          ? {
              ...prev,
              giftReceived: true,
              giftPhotoUrl: data.gift.giftPhotoUrl,
              giftNote: data.gift.giftNote || '',
              giftReceivedAt: data.gift.giftReceivedAt,
            }
          : prev
      );
      setGiftDraftUrl(null);
      setGiftEditing(false);
      setGiftNoteInput(data.gift.giftNote || '');
      playFestiveSound('bell', soundEnabled);
      notify('🎁 Gift photo uploaded! Marked as Gift Received.');
    } catch {
      setGiftError('Network error while uploading photo. Please try again.');
    } finally {
      setGiftBusy(false);
    }
  };

  const handleRemoveGiftPhoto = async () => {
    setGiftBusy(true);
    setGiftError(null);
    try {
      const res = await fetch('/api/christmas/gift', {
        method: 'DELETE',
        headers: getAuthHeaders(),
      });
      const data = await res.json();
      if (!res.ok) {
        setGiftError(data.message || 'Could not remove gift photo.');
        return;
      }
      setUser((prev) =>
        prev
          ? {
              ...prev,
              giftReceived: false,
              giftPhotoUrl: null,
              giftNote: '',
              giftReceivedAt: null,
            }
          : prev
      );
      setGiftDraftUrl(null);
      setGiftNoteInput('');
      setGiftEditing(false);
      notify('Gift photo removed.');
    } catch {
      setGiftError('Network error while removing gift photo.');
    } finally {
      setGiftBusy(false);
    }
  };

  const navigateHome = () => {
    setMobileMenuOpen(false);
    if (user) {
      setView('overview');
    } else {
      setPublicPage('home');
    }
  };

  return (
    <>
      {/* Subtle Ambient Snowfall */}
      {!reducedMotion ? (
        <div className="ambient-snow-layer" aria-hidden="true">
          {SNOWFLAKES.map((f) => (
            <span
              key={f.id}
              className="ambient-flake"
              style={{
                left: f.left,
                fontSize: f.size,
                animationDuration: f.duration,
                animationDelay: f.delay,
              }}
            >
              ❄
            </span>
          ))}
        </div>
      ) : null}

      {/* STICKY 3D NAVBAR */}
      <div className="topbar-wrap">
        <header>
          <button
            type="button"
            onClick={navigateHome}
            className="brand"
            style={{ border: 'none', background: 'none', padding: 0 }}
            aria-label="Go to Secret Santa 2026 Home"
          >
            <SecretSantaGiftLogo />
            <div className="wordmark-row">
              <span className="wordmark">Secret Santa</span>
              <span className="year-pill">2026</span>
            </div>
          </button>

          {/* Desktop 3D Menu Dock */}
          <nav className="nav-3d-dock" aria-label="Christmas navigation">
            {!user ? (
              <>
                <button
                  type="button"
                  onClick={() => setPublicPage('home')}
                  className={`nav-3d-item ${publicPage === 'home' ? 'active' : ''}`}
                >
                  Home
                </button>
                <button
                  type="button"
                  onClick={() => setPublicPage('about')}
                  className={`nav-3d-item ${publicPage === 'about' ? 'active' : ''}`}
                >
                  About
                </button>
                <Link
                  href="/christmas/admin"
                  className="nav-3d-item"
                  style={{ textDecoration: 'none' }}
                >
                  Admin
                </Link>
              </>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => setView('overview')}
                  className={`nav-3d-item ${view === 'overview' ? 'active' : ''}`}
                >
                  Overview
                </button>
                <button
                  type="button"
                  onClick={() => setView('games')}
                  className={`nav-3d-item ${view === 'games' ? 'active' : ''}`}
                >
                  🎁 Festive Games
                </button>
                <button
                  type="button"
                  onClick={() => setView('about')}
                  className={`nav-3d-item ${view === 'about' ? 'active' : ''}`}
                >
                  About
                </button>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="nav-3d-item logout-3d"
                >
                  Sign out
                </button>
              </>
            )}
          </nav>

          {/* Right Controls */}
          <div className="header-right">
            <button
              type="button"
              onClick={() => {
                const next = !soundEnabled;
                setSoundEnabled(next);
                if (next) playFestiveSound('bell', true);
              }}
              className="header-btn"
              title={soundEnabled ? 'Mute festive chimes' : 'Enable festive chimes'}
            >
              {soundEnabled ? '🔊 Chimes On' : '🔇 Sound Off'}
            </button>

            {user ? (
              <div className="user-chip">
                <span className="user-chip-avatar">{getInitials(user.name)}</span>
                <span>{getFirstName(user.name)}</span>
              </div>
            ) : null}

            <button
              type="button"
              className="mobile-3d-toggle"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-expanded={mobileMenuOpen}
            >
              {mobileMenuOpen ? '✕ Close' : '☰ Menu'}
            </button>
          </div>
        </header>

        {/* Mobile 3D Drawer */}
        {mobileMenuOpen ? (
          <div className="mobile-3d-drawer open">
            {!user ? (
              <>
                <button
                  type="button"
                  onClick={() => {
                    setPublicPage('home');
                    setMobileMenuOpen(false);
                  }}
                  className={`nav-3d-item ${publicPage === 'home' ? 'active' : ''}`}
                >
                  Home
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setPublicPage('about');
                    setMobileMenuOpen(false);
                  }}
                  className={`nav-3d-item ${publicPage === 'about' ? 'active' : ''}`}
                >
                  About
                </button>
                <Link
                  href="/christmas/admin"
                  onClick={() => setMobileMenuOpen(false)}
                  className="nav-3d-item"
                  style={{ textDecoration: 'none', textAlign: 'center' }}
                >
                  Admin Console
                </Link>
              </>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => {
                    setView('overview');
                    setMobileMenuOpen(false);
                  }}
                  className={`nav-3d-item ${view === 'overview' ? 'active' : ''}`}
                >
                  Overview
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setView('games');
                    setMobileMenuOpen(false);
                  }}
                  className={`nav-3d-item ${view === 'games' ? 'active' : ''}`}
                >
                  🎁 Festive Games
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setView('about');
                    setMobileMenuOpen(false);
                  }}
                  className={`nav-3d-item ${view === 'about' ? 'active' : ''}`}
                >
                  About
                </button>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="nav-3d-item logout-3d"
                >
                  Sign out
                </button>
              </>
            )}
          </div>
        ) : null}
      </div>

      {/* MAIN CONTENT */}
      <main>
        {initializing ? (
          <section className="card" style={{ textAlign: 'center', padding: '56px 24px', marginTop: 24 }}>
            <span className="small-title">Secret Santa 2026</span>
            <h2>Loading your festive workspace...</h2>
            <p style={{ color: 'var(--muted)' }}>Checking your account and event status.</p>
          </section>
        ) : !user ? (
          /* ================= LOGGED-OUT VIEW ================= */
          publicPage === 'about' ? (
            <AboutSection
              isLoggedIn={false}
              onNavigateStart={() => {
                setPublicPage('home');
                setAuthTab('register');
              }}
            />
          ) : (
            <>
              {/* Midnight Winter Hero */}
              <section className="hero">
                <div className="hero-content">
                  <div className="eyebrow">SECRET SANTA 2026 · CHRISTMAS EXCHANGE</div>
                  <h1>Unwrap a Little Holiday Magic.</h1>
                  <p>
                    Register in seconds, enjoy a light-hearted festive game once the Organizer
                    unlocks play, and discover your secret Christmas Friend.
                  </p>
                  <div className="hero-meta">
                    <span>🎁 6 Festive Mini-Games</span>
                    <span>🔒 Confidential 1-to-1 Match</span>
                    <span>💌 Keepsake Greeting Cards</span>
                  </div>
                </div>
                <div className="hero-art" aria-hidden="true">
                  <span className="spark a">✦</span>
                  <span className="spark b">✧</span>
                  <span className="snow one">❄</span>
                  <div className="present p1">
                    <div className="bow">⋈</div>
                    <div className="band" />
                  </div>
                  <div className="present p2">
                    <div className="bow">⋈</div>
                    <div className="band" />
                  </div>
                  <div className="present p3">
                    <div className="bow">⋈</div>
                    <div className="band" />
                  </div>
                </div>
              </section>

              {/* Auth + Invitation Side Card Grid */}
              <div className="grid">
                <section className="card">
                  <div className="auth-tabs" role="tablist">
                    <button
                      type="button"
                      role="tab"
                      aria-selected={authTab === 'register'}
                      className={`auth-tab ${authTab === 'register' ? 'active' : ''}`}
                      onClick={() => {
                        setAuthTab('register');
                        setAuthError(null);
                      }}
                    >
                      Quick Registration
                    </button>
                    <button
                      type="button"
                      role="tab"
                      aria-selected={authTab === 'login'}
                      className={`auth-tab ${authTab === 'login' ? 'active' : ''}`}
                      onClick={() => {
                        setAuthTab('login');
                        setAuthError(null);
                      }}
                    >
                      Member Login
                    </button>
                  </div>

                  {authError ? (
                    <div className="alert-error" role="alert">
                      {authError}
                    </div>
                  ) : null}

                  {authTab === 'register' ? (
                    <form onSubmit={handleRegister} className="form-stack">
                      <span className="small-title">Participant Registration</span>
                      <h2>Join Secret Santa 2026</h2>
                      <p style={{ color: 'var(--muted)', marginBottom: 4 }}>
                        Enter your name, phone number, and a password to join the Christmas Friend
                        exchange.
                      </p>

                      <div className="field-card">
                        <label htmlFor="xmas-reg-name">
                          FULL NAME <span className="req">*</span>
                        </label>
                        <input
                          id="xmas-reg-name"
                          type="text"
                          required
                          autoComplete="name"
                          placeholder="e.g. Alex Joseph"
                          value={regForm.name}
                          onChange={(e) => setRegForm({ ...regForm, name: e.target.value })}
                          className="field-input"
                        />
                      </div>

                      <div className="field-card">
                        <label htmlFor="xmas-reg-phone">
                          PHONE NUMBER <span className="req">*</span>
                        </label>
                        <input
                          id="xmas-reg-phone"
                          type="tel"
                          required
                          autoComplete="tel"
                          placeholder="e.g. 9876543210"
                          value={regForm.phone}
                          onChange={(e) => setRegForm({ ...regForm, phone: e.target.value })}
                          className="field-input"
                        />
                      </div>

                      <div className="field-card">
                        <label htmlFor="xmas-reg-password">
                          PASSWORD <span className="req">*</span>
                        </label>
                        <input
                          id="xmas-reg-password"
                          type="password"
                          required
                          minLength={4}
                          autoComplete="new-password"
                          placeholder="Create a password (min 4 chars)"
                          value={regForm.password}
                          onChange={(e) => setRegForm({ ...regForm, password: e.target.value })}
                          className="field-input"
                        />
                      </div>

                      <button type="submit" disabled={authBusy} className="primary full">
                        {authBusy ? 'Creating Account...' : '🎁 Register & Enter Secret Santa'}
                      </button>
                    </form>
                  ) : (
                    <form onSubmit={handleLogin} className="form-stack">
                      <span className="small-title">Returning Participant</span>
                      <h2>Sign In to Your Account</h2>
                      <p style={{ color: 'var(--muted)', marginBottom: 4 }}>
                        Use the phone number and password you registered with.
                      </p>

                      <div className="field-card">
                        <label htmlFor="xmas-login-phone">
                          PHONE NUMBER <span className="req">*</span>
                        </label>
                        <input
                          id="xmas-login-phone"
                          type="text"
                          required
                          autoComplete="username"
                          placeholder="Your registered phone number"
                          value={loginForm.phone}
                          onChange={(e) => setLoginForm({ ...loginForm, phone: e.target.value })}
                          className="field-input"
                        />
                      </div>

                      <div className="field-card">
                        <label htmlFor="xmas-login-password">
                          PASSWORD <span className="req">*</span>
                        </label>
                        <input
                          id="xmas-login-password"
                          type="password"
                          required
                          autoComplete="current-password"
                          placeholder="Enter your password"
                          value={loginForm.password}
                          onChange={(e) => setLoginForm({ ...loginForm, password: e.target.value })}
                          className="field-input"
                        />
                      </div>

                      <button type="submit" disabled={authBusy} className="primary full">
                        {authBusy ? 'Signing In...' : 'Sign In →'}
                      </button>

                      <p style={{ fontSize: 13.5, color: 'var(--muted)', textAlign: 'center', marginTop: 4 }}>
                        Organizer?{' '}
                        <Link
                          href="/christmas/admin"
                          style={{ color: 'var(--crimson)', fontWeight: 700, textDecoration: 'none' }}
                        >
                          Sign in on the Admin Console →
                        </Link>
                      </p>
                    </form>
                  )}
                </section>

                <InvitationSideCard />
              </div>
            </>
          )
        ) : (
          /* ================= LOGGED-IN PLAYER WORKSPACE ================= */
          <>
            {view === 'about' ? (
              <AboutSection isLoggedIn onNavigateStart={() => setView('overview')} />
            ) : view === 'games' ? (
              !gameStarted && !user.hasPlayed ? (
                <section className="card" style={{ textAlign: 'center', padding: '44px 28px' }}>
                  <span className="small-title">Mission Standby</span>
                  <h2>Waiting for Organizer to Press START PLAY</h2>
                  <p style={{ maxWidth: 520, margin: '8px auto 20px', color: 'var(--muted)' }}>
                    Welcome, <strong>{user.name}</strong>! The festive games and Secret Santa
                    unwrap will unlock automatically as soon as the Organizer starts the round.
                  </p>
                  <div style={{ display: 'flex', gap: 10, justifyContent: 'center', flexWrap: 'wrap' }}>
                    <button
                      type="button"
                      className="primary"
                      onClick={() => loadSession(false)}
                      disabled={checkingStatus}
                    >
                      {checkingStatus ? 'Checking...' : 'Check Status Now'}
                    </button>
                    <button
                      type="button"
                      className="secondary"
                      onClick={() => setView('overview')}
                    >
                      Back to Overview
                    </button>
                  </div>
                </section>
              ) : (
                <FestiveActivities
                  firstName={getFirstName(user.name)}
                  hasRevealedFriend={user.hasPlayed}
                  reducedMotion={reducedMotion}
                  soundEnabled={soundEnabled}
                  onTriggerReveal={() => triggerRevealFlow(false)}
                  onViewFriendInstant={() => triggerRevealFlow(true)}
                  onOpenGreetingCard={() => setGreetingStudioOpen(true)}
                />
              )
            ) : (
              /* OVERVIEW DASHBOARD */
              <>
                <section className="dash-welcome-bar">
                  <div className="dash-welcome-user">
                    <div className="dash-avatar-lg">{getInitials(user.name)}</div>
                    <div>
                      <h1>Welcome, {user.name}!</h1>
                      <p>
                        {user.hasPlayed
                          ? 'Your Secret Santa Christmas Friend has been unwrapped! View their details anytime or craft a festive greeting card.'
                          : gameStarted
                            ? 'Play is LIVE! Pick a quick festive game to unwrap your secret Christmas Friend, or skip straight to the reveal.'
                            : 'You are registered for Secret Santa 2026. Hang tight while the Organizer clicks START PLAY.'}
                      </p>
                    </div>
                  </div>

                  <div className="dash-welcome-actions">
                    {user.hasPlayed && revealedFriend ? (
                      <>
                        <button
                          type="button"
                          onClick={() => triggerRevealFlow(false)}
                          className="gold-cta-btn"
                        >
                          ✨ Replay Grand Reveal
                        </button>
                        <button
                          type="button"
                          onClick={() => setGreetingStudioOpen(true)}
                          className="header-btn"
                        >
                          💌 Create Greeting Card
                        </button>
                      </>
                    ) : gameStarted ? (
                      <>
                        <button
                          type="button"
                          onClick={() => setView('games')}
                          className="gold-cta-btn"
                        >
                          🎁 Play Festive Games
                        </button>
                        <button
                          type="button"
                          onClick={() => triggerRevealFlow(false)}
                          className="header-btn"
                        >
                          Skip &amp; Reveal Now
                        </button>
                      </>
                    ) : (
                      <button
                        type="button"
                        onClick={() => loadSession(false)}
                        disabled={checkingStatus}
                        className="gold-cta-btn"
                      >
                        {checkingStatus ? 'Checking...' : '🔄 Check Event Status'}
                      </button>
                    )}
                  </div>
                </section>

                {/* 3-Column KPI Strip */}
                <div className="kpi-grid">
                  <div className="kpi-card">
                    <div className="kpi-top">
                      <span className="kpi-label">Participant Account</span>
                      <span className={`status-pill ${user.isActive ? 'green' : 'slate'}`}>
                        {user.isActive ? 'Active' : 'Paused'}
                      </span>
                    </div>
                    <div className="kpi-value">{user.phone}</div>
                    <p className="kpi-sub">Registered as {user.name}</p>
                  </div>

                  <div className="kpi-card">
                    <div className="kpi-top">
                      <span className="kpi-label">Round Status</span>
                      <span className={`status-pill ${gameStarted ? 'green' : 'gold'}`}>
                        {gameStarted ? 'Play Live' : 'Standby'}
                      </span>
                    </div>
                    <div className="kpi-value">
                      {gameStarted ? 'Unlocked by Organizer' : 'Waiting for START PLAY'}
                    </div>
                    <p className="kpi-sub">
                      {gameStarted
                        ? 'All 6 festive mini-games are open!'
                        : 'Auto-checking command status every 5 seconds.'}
                    </p>
                  </div>

                  <div className="kpi-card">
                    <div className="kpi-top">
                      <span className="kpi-label">Christmas Friend Match</span>
                      <span className={`status-pill ${user.hasPlayed ? 'green' : 'gold'}`}>
                        {user.hasPlayed ? 'Unwrapped' : 'Ready'}
                      </span>
                    </div>
                    <div className="kpi-value">
                      {user.hasPlayed && revealedFriend ? revealedFriend.name : 'Secret Locked 🔒'}
                    </div>
                    {user.hasPlayed && revealedFriend ? (
                      <button
                        type="button"
                        className="link-btn"
                        onClick={() => triggerRevealFlow(true)}
                      >
                        View Match Details →
                      </button>
                    ) : gameStarted ? (
                      <button
                        type="button"
                        className="link-btn"
                        onClick={() => setView('games')}
                      >
                        Unwrap via Festive Games →
                      </button>
                    ) : (
                      <p className="kpi-sub">Unlocks once the round starts.</p>
                    )}
                  </div>
                </div>

                {/* Main Dashboard Workspace */}
                <div className="dash-workspace-grid">
                  {user.hasPlayed && revealedFriend ? (
                    <section className="matched-friend-panel">
                      <div className="matched-friend-top">
                        <div className="matched-person">
                          <div className="matched-avatar">{getInitials(revealedFriend.name)}</div>
                          <div>
                            <span className="small-title">Your Assigned Christmas Friend</span>
                            <h2>🎄 {revealedFriend.name}</h2>
                            <div className="matched-meta">Permanent 1-to-1 Secret Santa Match</div>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleCopyFriendDetails(revealedFriend)}
                          className="primary"
                        >
                          📋 Copy Details
                        </button>
                      </div>

                      <div className="matched-body">
                        <div className="info-block">
                          <div className="info-block-head">
                            <span className="info-block-label">Full Name</span>
                          </div>
                          <div className="info-block-val">{revealedFriend.name}</div>
                        </div>

                        <div className="info-block">
                          <div className="info-block-head">
                            <span className="info-block-label">Phone Number</span>
                            <button
                              type="button"
                              className="mini-copy-btn"
                              onClick={() => {
                                navigator.clipboard?.writeText(revealedFriend.phone);
                                notify('Phone number copied!');
                              }}
                            >
                              Copy
                            </button>
                          </div>
                          <div className="info-block-val">{revealedFriend.phone}</div>
                        </div>

                        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginTop: 4 }}>
                          <button
                            type="button"
                            onClick={() => setGreetingStudioOpen(true)}
                            className="gold-outline-btn"
                          >
                            💌 Create a Festive Greeting Card
                          </button>
                          <button
                            type="button"
                            onClick={() => setView('games')}
                            className="secondary"
                          >
                            🎮 Play Festive Games for Fun
                          </button>
                        </div>
                      </div>
                    </section>
                  ) : gameStarted ? (
                    <section className="card">
                      <span className="small-title">Ready to Unwrap</span>
                      <h2>Your Secret Santa Surprise Awaits!</h2>
                      <p style={{ color: 'var(--muted)', marginBottom: 18 }}>
                        Play one of our 6 festive mini-games—Magic Wheel, Mystery Gift Box,
                        Santa&apos;s Gift Dash, Golden Envelope, Magic Snow Globe, or Festive Memory
                        Match—or skip straight to your cinematic reveal.
                      </p>
                      <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
                        <button
                          type="button"
                          onClick={() => setView('games')}
                          className="primary"
                        >
                          🎁 Choose a Festive Game →
                        </button>
                        <button
                          type="button"
                          onClick={() => triggerRevealFlow(false)}
                          className="gold-outline-btn"
                        >
                          ✨ Skip Games &amp; Reveal Now
                        </button>
                      </div>
                    </section>
                  ) : (
                    <section className="card">
                      <span className="small-title">Standby · Hold Position</span>
                      <h2>Waiting for Organizer to Start Play</h2>
                      <p style={{ color: 'var(--muted)', marginBottom: 18 }}>
                        Your registration is confirmed! As soon as the Organizer activates{' '}
                        <strong>START PLAY</strong> in the Admin Console, your festive games and
                        Secret Santa reveal will unlock right here automatically.
                      </p>
                      <button
                        type="button"
                        onClick={() => loadSession(false)}
                        disabled={checkingStatus}
                        className="primary"
                      >
                        {checkingStatus ? 'Checking...' : 'Check Status Now'}
                      </button>
                    </section>
                  )}

                  <aside className="card gift-upload-card">
                    <div className="heading-row" style={{ marginBottom: 6 }}>
                      <span className="small-title">Celebration Gift Proof</span>
                      <span className={`status-pill ${user.giftReceived ? 'green' : 'gold'}`}>
                        {user.giftReceived ? '🎁 Gift Received ✓' : '⏳ Pending Photo'}
                      </span>
                    </div>
                    <h2 style={{ marginTop: 2 }}>My Received Christmas Gift</h2>
                    <p style={{ color: 'var(--muted)', fontSize: 14, marginBottom: 14 }}>
                      {user.giftReceived && !giftEditing
                        ? 'Thank you for sharing! Your Christmas gift receipt is confirmed for the Organizer report.'
                        : 'Received your Secret Santa present? Upload a photo of your gift below to confirm you got it!'}
                    </p>

                    {giftError ? (
                      <div className="alert-error" role="alert">
                        {giftError}
                      </div>
                    ) : null}

                    <input
                      ref={giftFileInputRef}
                      type="file"
                      accept="image/*"
                      onChange={handleSelectGiftFile}
                      style={{ display: 'none' }}
                      aria-label="Upload Christmas gift photo"
                    />

                    {user.giftReceived && user.giftPhotoUrl && !giftEditing ? (
                      <div className="gift-saved-view">
                        <button
                          type="button"
                          className="gift-photo-frame"
                          onClick={() => setGiftLightboxOpen(true)}
                          title="Click to view full-size gift photo"
                        >
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={user.giftPhotoUrl}
                            alt="Christmas gift received"
                            className="gift-photo-img"
                          />
                          <span className="gift-zoom-tag">🔍 View Full Photo</span>
                        </button>

                        {user.giftNote ? (
                          <div className="gift-note-box">
                            <strong>Your Note:</strong> {user.giftNote}
                          </div>
                        ) : null}

                        {user.giftReceivedAt ? (
                          <div className="gift-timestamp">
                            Confirmed on {new Date(user.giftReceivedAt).toLocaleString()}
                          </div>
                        ) : null}

                        <div className="admin-action-row" style={{ marginTop: 12 }}>
                          <button
                            type="button"
                            disabled={giftBusy}
                            onClick={() => {
                              setGiftNoteInput(user.giftNote || '');
                              setGiftDraftUrl(null);
                              setGiftEditing(true);
                            }}
                            className="secondary btn-sm"
                          >
                            🔄 Change Photo / Note
                          </button>
                          <button
                            type="button"
                            disabled={giftBusy}
                            onClick={handleRemoveGiftPhoto}
                            className="btn-danger-outline btn-sm"
                          >
                            Remove
                          </button>
                        </div>
                      </div>
                    ) : (
                      <form onSubmit={handleSaveGiftPhoto} className="form-stack">
                        {giftDraftUrl || user.giftPhotoUrl ? (
                          <div className="gift-photo-frame static">
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                              src={giftDraftUrl || user.giftPhotoUrl || ''}
                              alt="Selected Christmas gift preview"
                              className="gift-photo-img"
                            />
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => giftFileInputRef.current?.click()}
                            className="gift-dropzone"
                          >
                            <span className="gift-drop-icon">📸</span>
                            <strong>Tap to Upload Gift Photo</strong>
                            <span>JPG, PNG or WebP · Auto-compressed for fast upload</span>
                          </button>
                        )}

                        {giftDraftUrl || user.giftPhotoUrl ? (
                          <button
                            type="button"
                            onClick={() => giftFileInputRef.current?.click()}
                            className="secondary full"
                            disabled={giftBusy}
                          >
                            📷 Choose Different Photo
                          </button>
                        ) : null}

                        <div className="field-card" style={{ padding: '10px 12px' }}>
                          <label htmlFor="xmas-gift-note">
                            THANK-YOU NOTE <span style={{ color: 'var(--muted)', fontWeight: 400 }}>(Optional)</span>
                          </label>
                          <input
                            id="xmas-gift-note"
                            type="text"
                            maxLength={240}
                            placeholder="e.g. Loved my Secret Santa gift!"
                            value={giftNoteInput}
                            onChange={(e) => setGiftNoteInput(e.target.value)}
                            className="field-input"
                          />
                        </div>

                        <div className="admin-action-row">
                          <button
                            type="submit"
                            disabled={giftBusy || (!giftDraftUrl && !user.giftPhotoUrl)}
                            className="primary"
                            style={{ flex: 1 }}
                          >
                            {giftBusy
                              ? 'Uploading Gift Photo...'
                              : user.giftReceived
                                ? '💾 Save Changes'
                                : '🎁 Upload & Confirm Gift Received'}
                          </button>
                          {giftEditing && user.giftReceived ? (
                            <button
                              type="button"
                              disabled={giftBusy}
                              onClick={() => {
                                setGiftEditing(false);
                                setGiftDraftUrl(null);
                                setGiftError(null);
                              }}
                              className="secondary"
                            >
                              Cancel
                            </button>
                          ) : null}
                        </div>
                      </form>
                    )}
                  </aside>
                </div>
              </>
            )}
          </>
        )}
      </main>

      {/* Clean Footer */}
      <footer>
        <div>
          <strong>Secret Santa 2026</strong> · DAOZ360 Christmas Friend Exchange
        </div>
        <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap', alignItems: 'center' }}>
          <Link href="/" style={{ color: 'var(--muted)', textDecoration: 'none' }}>
            ← Back to daoz360.ai
          </Link>
          <Link
            href="/christmas/admin"
            style={{ color: 'var(--midnight)', fontWeight: 700, textDecoration: 'none' }}
          >
            Organizer Admin Console
          </Link>
        </div>
      </footer>

      {/* Humorous Loading Modal */}
      <HumorousLoadingModal open={humorousLoading} reducedMotion={reducedMotion} />

      {/* Cinematic 4-Scene Golden Box Reveal */}
      <CinematicRevealOverlay
        open={revealOverlayOpen}
        friend={revealedFriend}
        instantMode={revealInstantMode}
        reducedMotion={reducedMotion}
        soundEnabled={soundEnabled}
        onCopyDetails={handleCopyFriendDetails}
        onOpenGreetingCard={() => {
          setRevealOverlayOpen(false);
          setGreetingStudioOpen(true);
        }}
        onClose={() => setRevealOverlayOpen(false)}
      />

      {/* Personalized Downloadable Greeting Card Studio */}
      <GreetingCardStudio
        open={greetingStudioOpen}
        friendName={revealedFriend?.name || ''}
        onClose={() => setGreetingStudioOpen(false)}
      />

      {/* Full-size Received Gift Photo Lightbox */}
      {giftLightboxOpen && user?.giftPhotoUrl ? (
        <div
          className="cinematic-backdrop"
          role="dialog"
          aria-modal="true"
          onClick={() => setGiftLightboxOpen(false)}
        >
          <div
            className="modal-card-light gift-modal-card"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="heading-row" style={{ marginBottom: 12 }}>
              <div>
                <span className="small-title">My Received Christmas Gift</span>
                <h2 style={{ margin: '2px 0 0' }}>🎁 {user.name}</h2>
              </div>
              <button
                type="button"
                className="secondary btn-sm"
                onClick={() => setGiftLightboxOpen(false)}
              >
                ✕ Close
              </button>
            </div>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={user.giftPhotoUrl}
              alt="Christmas gift received full view"
              className="gift-modal-img"
            />
            {user.giftNote ? (
              <div className="gift-note-box" style={{ marginTop: 12 }}>
                <strong>Note:</strong> {user.giftNote}
              </div>
            ) : null}
          </div>
        </div>
      ) : null}

      {/* Toast Notification */}
      {toastText ? (
        <div id="toast" role="status" aria-live="polite">
          {toastText}
        </div>
      ) : null}
    </>
  );
}
