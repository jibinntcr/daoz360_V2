'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { FestiveActivities, type ActivityId } from '@/components/christmas/FestiveActivities';
import { HumorousLoadingModal } from '@/components/christmas/HumorousLoadingModal';
import {
  CinematicRevealOverlay,
  type RevealedFriendDetails,
} from '@/components/christmas/CinematicRevealOverlay';
import { GreetingCardStudio } from '@/components/christmas/GreetingCardStudio';
import { SecretSantaGiftLogo } from '@/components/christmas/SecretSantaGiftLogo';
import { SocialPromoCardStudio } from '@/components/christmas/SocialPromoCardStudio';
import { SecretSantaPuzzleCard } from '@/components/christmas/SecretSantaPuzzleCard';
import { ScoreboardPanel } from '@/components/christmas/ScoreboardPanel';
import { playFestiveSound } from '@/lib/christmas/festiveAudio';

interface ChristmasPlayer {
  id: string;
  name: string;
  phone: string;
  email: string;
  deliveryAddress: string;
  city: string;
  state: string;
  department: string;
  wishlist: string;
  photoUrl: string;
  isAdmin: boolean;
  isActive: boolean;
  hasPlayed: boolean;
  friend: RevealedFriendDetails | null;
  giftReceived: boolean;
  giftPhotoUrl: string | null;
  giftNote: string;
  giftReceivedAt: string | null;
  score: number;
  puzzleSolved: boolean;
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

const GIFT_INSPIRATION_IDEAS = [
  '📚 Books and premium journals',
  '☕ Personalised coffee mugs',
  '✒️ Premium pens and stationery',
  '🪴 Indoor plants and desk greenery',
  '🍫 Chocolates and festive treats',
  '🗂️ Desk accessories',
  '🎁 Personalised keepsakes',
  '🧺 Elegant gift hampers',
  '🕯️ Home décor accessories',
  '🎀 Thoughtfully wrapped surprise gifts',
];

function AboutSection({
  isLoggedIn,
  onNavigateStart,
}: {
  isLoggedIn: boolean;
  onNavigateStart: () => void;
}) {
  return (
    <div className="about-container">
      {/* 1. Hero Story — Third Consecutive Year */}
      <section className="about-story-card">
        <span className="small-title">Celebrating Our Third Consecutive Year</span>
        <h1>More Than Just a Gift</h1>
        <p style={{ fontWeight: 600, color: 'var(--midnight)', fontSize: 17 }}>
          A Celebration of Friendship, Thoughtfulness and Togetherness
        </p>
        <p>
          Secret Santa 2026 brings colleagues together beyond everyday meetings and busy
          schedules—one thoughtful gift, one unexpected surprise, and another memory to cherish.
        </p>
        <p>
          Now in its third consecutive year, our year-end gift exchange connects friends and
          colleagues across different cities through simple, meaningful gestures of appreciation.
        </p>

        {/* 2. The Joy of Giving */}
        <div className="section-divider" style={{ marginTop: 22, paddingTop: 20 }}>
          <span className="small-title">The Joy of Giving</span>
          <h2 style={{ marginTop: 6 }}>Someone, Somewhere, Is Thinking of You</h2>
          <p>
            Every participant becomes someone&apos;s Secret Santa while having a Secret Santa of
            their own—from the excitement of discovering your matched colleague to choosing a gift
            tailored to their preferences.
          </p>
          <p>
            It is never about expensive gifts or grand gestures. Choose something thoughtful,
            respect your friend&apos;s hints, and enjoy the happiness of making someone feel
            remembered.
          </p>
        </div>

        <div className="tradition-highlight">
          <strong>
            &ldquo;Sometimes, the most beautiful gift is simply knowing that someone thought about
            you.&rdquo;
          </strong>
        </div>
      </section>

      {/* 3. How the Celebration Works — 4 Steps */}
      <section className="card">
        <span className="small-title">How the Celebration Works</span>
        <h2>Four Simple Steps to a Memorable Surprise</h2>
        <div className="about-four-steps-grid" style={{ marginTop: 16 }}>
          <div className="about-step-card">
            <span className="about-step-num">01</span>
            <h3>Join the Celebration</h3>
            <p>
              Register in under a minute and share your gift preferences and private delivery
              address.
            </p>
          </div>

          <div className="about-step-card">
            <span className="about-step-num">02</span>
            <h3>Discover Your Secret Friend</h3>
            <p>
              Uncover who you will be surprising this season through our confidential one-to-one
              match.
            </p>
          </div>

          <div className="about-step-card">
            <span className="about-step-num">03</span>
            <h3>Choose Something Thoughtful</h3>
            <p>
              Choose something meaningful guided by your friend&apos;s interests and gift
              preferences.
            </p>
          </div>

          <div className="about-step-card">
            <span className="about-step-num">04</span>
            <h3>Enjoy the Surprise</h3>
            <p>
              Send your thoughtful gift, await your own surprise, and share a warm festive memory.
            </p>
          </div>
        </div>
        <p
          style={{
            marginTop: 16,
            marginBottom: 0,
            fontStyle: 'italic',
            color: 'var(--midnight)',
            fontWeight: 600,
          }}
        >
          The secret makes it exciting. The thought makes it meaningful. The smile makes it
          worthwhile.
        </p>
      </section>

      {/* 4. Gift Inspiration */}
      <section className="card">
        <span className="small-title">Gift Inspiration</span>
        <h2>Little Gifts. Beautiful Memories.</h2>
        <p>
          Wondering what to gift your secret friend? Here are a few ideas to inspire you. Sometimes,
          the simplest gifts leave the most lasting impressions.
        </p>
        <div className="gift-ideas-grid">
          {GIFT_INSPIRATION_IDEAS.map((idea) => (
            <div key={idea} className="gift-idea-chip">
              {idea}
            </div>
          ))}
        </div>
        <p style={{ marginTop: 14, marginBottom: 0, fontSize: 14 }}>
          These are just a few ideas. Feel free to surprise your secret friend with something
          uniquely thoughtful.
        </p>
      </section>

      {/* 5. Meet the Organiser & Note of Appreciation */}
      <section className="card">
        <span className="small-title">Meet the Organiser</span>
        <h2>Bringing Us Together</h2>
        <div className="organiser-grid" style={{ marginTop: 14 }}>
          <div className="organiser-profile-box">
            <span className="status-pill gold" style={{ marginBottom: 10, display: 'inline-block' }}>
              Organiser — Secret Santa 2026
            </span>
            <h3 style={{ margin: '0 0 4px', fontSize: 21, color: 'var(--midnight)' }}>
              Dr. Y V K Ravikumar
            </h3>
            <p style={{ margin: '0 0 14px', fontSize: 14, color: 'var(--evergreen)', fontWeight: 600 }}>
              Associate Professor (Off Campus) · Department of Computer Science &amp; Information
              Systems, BITS Pilani
            </p>
            <div className="organiser-detail-list">
              <div>
                <strong>Office Address:</strong> Off Campus Center C2, Spaces and More Building,
                Road Number 36, Jubilee Hills, Hyderabad – 500033
              </div>
              <div>
                <strong>Email:</strong>{' '}
                <a
                  href="mailto:yvk.ravikumar@pilani.bits-pilani.ac.in"
                  style={{ color: 'var(--crimson)', fontWeight: 600, textDecoration: 'none' }}
                >
                  yvk.ravikumar@pilani.bits-pilani.ac.in
                </a>
              </div>
              <div>
                <strong>Contact Number:</strong>{' '}
                <a
                  href="tel:+919490233116"
                  style={{ color: 'var(--midnight)', fontWeight: 600, textDecoration: 'none' }}
                >
                  +91 94902 33116
                </a>
              </div>
            </div>
          </div>

          <div className="organiser-appreciation-box">
            <span className="small-title">Note of Appreciation</span>
            <p style={{ marginTop: 8 }}>
              Behind every memorable celebration is someone who takes the initiative to bring people
              together.
            </p>
            <p>
              A special note of appreciation to <strong>Dr. Y V K Ravikumar</strong> for organising
              Secret Santa for its third consecutive year and creating another opportunity for
              colleagues to connect, share happiness and celebrate friendship beyond their everyday
              professional lives.
            </p>
            <p style={{ marginBottom: 0, fontStyle: 'italic', color: 'var(--midnight)' }}>
              It&apos;s thoughtful initiatives like these that turn colleagues into friends and
              simple occasions into lasting memories.
            </p>
          </div>
        </div>
      </section>

      {/* 6. Three Years of Shared Smiles + Closing CTA */}
      <section className="card">
        <span className="small-title">Celebrating Three Wonderful Years</span>
        <h2>Three Years of Shared Smiles</h2>
        <div className="about-steps-grid" style={{ marginTop: 14 }}>
          <div className="about-step-card">
            <span className="about-step-num" style={{ width: 'auto', padding: '0 12px' }}>
              2024
            </span>
            <h3>2024 — The Beginning</h3>
            <p>A simple idea to bring people together through the joy of giving.</p>
          </div>
          <div className="about-step-card">
            <span className="about-step-num" style={{ width: 'auto', padding: '0 12px' }}>
              2025
            </span>
            <h3>2025 — Growing Closer Together</h3>
            <p>Another season of friendship, thoughtful surprises and shared happiness.</p>
          </div>
          <div className="about-step-card" style={{ borderColor: 'var(--gold)', background: '#fffdf7' }}>
            <span
              className="about-step-num"
              style={{
                width: 'auto',
                padding: '0 12px',
                background: 'var(--midnight)',
                color: 'var(--gold-bright)',
              }}
            >
              2026
            </span>
            <h3>2026 — Creating More Beautiful Memories</h3>
            <p>
              Our third consecutive year of coming together, celebrating friendship and ending the
              year with a smile.
            </p>
          </div>
        </div>

        <div className="about-closing-cta">
          <h3>Let&apos;s Make Someone Smile This Year</h3>
          <p>
            Another year is coming to an end, and what better way to celebrate it than by bringing a
            little happiness into someone else&apos;s life? One Secret Friend. One Thoughtful Gift.
            Countless Smiles.
          </p>
          <button type="button" onClick={onNavigateStart} className="primary">
            {isLoggedIn ? 'Go to My Dashboard →' : 'Join the Celebration →'}
          </button>
        </div>
      </section>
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
  initialLoggedInView?: 'overview' | 'games' | 'promo' | 'scoreboard' | 'about';
}) {
  const router = useRouter();
  const [initializing, setInitializing] = useState(true);
  const [user, setUser] = useState<ChristmasPlayer | null>(null);
  const [gameStarted, setGameStarted] = useState(false);
  const [puzzleEnabled, setPuzzleEnabled] = useState(false);
  const [scoreboardRefresh, setScoreboardRefresh] = useState(0);

  // Sound is muted by default
  const [soundEnabled, setSoundEnabled] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (mq.matches) setReducedMotion(true);
  }, []);

  const [view, setView] = useState<'overview' | 'games' | 'promo' | 'scoreboard' | 'about'>(
    initialLoggedInView
  );
  const [publicPage, setPublicPage] = useState<'home' | 'about'>('home');
  const [authTab, setAuthTab] = useState<'register' | 'login'>(initialAuthTab);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [authBusy, setAuthBusy] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [checkingStatus, setCheckingStatus] = useState(false);

  const [regForm, setRegForm] = useState({
    name: '',
    email: '',
    phone: '',
    deliveryAddress: '',
    password: '',
  });

  const [loginForm, setLoginForm] = useState({
    identifier: '',
    password: '',
  });

  // Change Password Modal State
  const [changePwOpen, setChangePwOpen] = useState(false);
  const [changePwForm, setChangePwForm] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });
  const [changePwBusy, setChangePwBusy] = useState(false);
  const [changePwError, setChangePwError] = useState<string | null>(null);

  // Update Profile Modal State (with Profile Photo)
  const [profileOpen, setProfileOpen] = useState(false);
  const [profileForm, setProfileForm] = useState({
    name: '',
    phone: '',
    deliveryAddress: '',
    city: '',
    state: '',
    department: '',
    wishlist: '',
    photoUrl: '',
  });
  const [profileBusy, setProfileBusy] = useState(false);
  const [profileError, setProfileError] = useState<string | null>(null);
  const profilePhotoInputRef = useRef<HTMLInputElement | null>(null);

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
          router.push('/secret-santa-2026/admin');
          return;
        }
        const loadedUser: ChristmasPlayer = {
          id: data.user.id,
          name: data.user.name,
          phone: data.user.phone || '',
          email: data.user.email || '',
          deliveryAddress: data.user.deliveryAddress || '',
          city: data.user.city || '',
          state: data.user.state || '',
          department: data.user.department || '',
          wishlist: data.user.wishlist || '',
          photoUrl: data.user.photoUrl || '',
          isAdmin: false,
          isActive: data.user.isActive !== false,
          hasPlayed: Boolean(data.user.hasPlayed),
          friend: data.user.friend || null,
          giftReceived: Boolean(data.user.giftReceived),
          giftPhotoUrl: data.user.giftPhotoUrl || null,
          giftNote: data.user.giftNote || '',
          giftReceivedAt: data.user.giftReceivedAt || null,
          score: typeof data.user.score === 'number' ? data.user.score : 0,
          puzzleSolved: Boolean(data.user.puzzleSolved),
        };
        setUser(loadedUser);
        setGiftNoteInput((prev) => (prev ? prev : loadedUser.giftNote));
        setGameStarted(Boolean(data.gameStarted));
        setPuzzleEnabled(Boolean(data.puzzleEnabled));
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
          email: regForm.email.trim(),
          phone: regForm.phone.trim(),
          deliveryAddress: regForm.deliveryAddress.trim(),
          password: regForm.password,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setAuthError(data.message || 'Registration failed.');
        return;
      }

      // Auto-login immediately after registering so experience feels seamless
      const loginIdentifier = regForm.email.trim() || regForm.phone.trim();
      const loginRes = await fetch('/api/christmas/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          identifier: loginIdentifier,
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
        setLoginForm({ identifier: loginIdentifier, password: '' });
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
          identifier: loginForm.identifier.trim(),
          password: loginForm.password,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setAuthError(data.message || 'Invalid email/phone or password.');
        return;
      }

      const isAdmin = Boolean(data.user?.isAdmin ?? data.is_admin);
      if (typeof window !== 'undefined' && data.token) {
        window.localStorage.setItem('xmas_token', data.token);
        window.localStorage.setItem('xmas_is_admin', isAdmin ? 'true' : 'false');
      }

      if (isAdmin) {
        router.push('/secret-santa-2026/admin');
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

  const recordActivity = useCallback(
    async (activityKey: string) => {
      try {
        const res = await fetch('/api/christmas/activity', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', ...getAuthHeaders() },
          body: JSON.stringify({ activityKey }),
        });
        if (!res.ok) return;
        const data = await res.json();
        if (typeof data.totalScore === 'number') {
          setUser((prev) => (prev ? { ...prev, score: data.totalScore } : prev));
          setScoreboardRefresh((v) => v + 1);
        }
        if (data.awarded && data.pointsAdded > 0) {
          notify(`🏆 +${data.pointsAdded} Scoreboard pts · ${data.label}`);
        }
      } catch {
        // ignore network hiccup
      }
    },
    [getAuthHeaders, notify]
  );

  const handleMiniGameComplete = useCallback(
    (activityId: Exclude<ActivityId, 'hub'>) => {
      recordActivity(`play_game_${activityId}`);
    },
    [recordActivity]
  );

  const openProfileModal = () => {
    if (!user) return;
    setProfileForm({
      name: user.name || '',
      phone: user.phone || '',
      deliveryAddress: user.deliveryAddress || '',
      city: user.city || '',
      state: user.state || '',
      department: user.department || '',
      wishlist: user.wishlist || '',
      photoUrl: user.photoUrl || '',
    });
    setProfileError(null);
    setProfileOpen(true);
  };

  const handleSelectProfilePhoto = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setProfileError(null);
    if (!file.type.startsWith('image/')) {
      setProfileError('Please select a valid image file (JPG, PNG, or WebP).');
      e.target.value = '';
      return;
    }
    try {
      const compressed = await resizeGiftPhotoToDataUrl(file, 360);
      setProfileForm((prev) => ({ ...prev, photoUrl: compressed }));
    } catch (err) {
      setProfileError(err instanceof Error ? err.message : 'Could not load image.');
    } finally {
      e.target.value = '';
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setProfileError(null);
    if (profileForm.name.trim().length < 2) {
      setProfileError('Please enter your full name.');
      return;
    }
    if (profileForm.deliveryAddress.trim().length < 5) {
      setProfileError('Please enter your complete delivery address.');
      return;
    }
    setProfileBusy(true);
    try {
      const res = await fetch('/api/christmas/profile', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', ...getAuthHeaders() },
        body: JSON.stringify({
          name: profileForm.name.trim(),
          phone: profileForm.phone.trim(),
          deliveryAddress: profileForm.deliveryAddress.trim(),
          city: profileForm.city.trim(),
          state: profileForm.state.trim(),
          department: profileForm.department.trim(),
          wishlist: profileForm.wishlist.trim(),
          photoUrl: profileForm.photoUrl || '',
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setProfileError(data.message || 'Could not update profile.');
        return;
      }
      setUser((prev) =>
        prev
          ? {
              ...prev,
              name: data.profile.name,
              phone: data.profile.phone,
              deliveryAddress: data.profile.deliveryAddress,
              city: data.profile.city,
              state: data.profile.state,
              department: data.profile.department,
              wishlist: data.profile.wishlist,
              photoUrl: data.profile.photoUrl || '',
              score: typeof data.totalScore === 'number' ? data.totalScore : prev.score,
            }
          : prev
      );
      setScoreboardRefresh((v) => v + 1);
      setProfileOpen(false);
      notify(data.message || '👤 Profile updated successfully!');
    } catch {
      setProfileError('Network error while saving profile.');
    } finally {
      setProfileBusy(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setChangePwError(null);
    if (changePwForm.newPassword.length < 4) {
      setChangePwError('New password must be at least 4 characters long.');
      return;
    }
    if (changePwForm.newPassword !== changePwForm.confirmPassword) {
      setChangePwError('New password and confirmation do not match.');
      return;
    }
    setChangePwBusy(true);
    try {
      const res = await fetch('/api/christmas/change-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...getAuthHeaders() },
        body: JSON.stringify({
          currentPassword: changePwForm.currentPassword,
          newPassword: changePwForm.newPassword,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setChangePwError(data.message || 'Could not update password.');
        return;
      }
      setChangePwOpen(false);
      setChangePwForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
      if (typeof data.totalScore === 'number') {
        setUser((prev) => (prev ? { ...prev, score: data.totalScore } : prev));
        setScoreboardRefresh((v) => v + 1);
      }
      notify(data.message || '🔑 Password updated successfully!');
    } catch {
      setChangePwError('Network error while updating password.');
    } finally {
      setChangePwBusy(false);
    }
  };

  const handleCopyFriendDetails = (f: RevealedFriendDetails) => {
    const lines = [
      'My Secret Santa 2026 Christmas Friend:',
      `Name: ${f.name}`,
      f.email ? `Email: ${f.email}` : '',
      f.phone ? `Phone: ${f.phone}` : '',
      f.deliveryAddress ? `Delivery Address: ${f.deliveryAddress}` : '',
      f.city || f.state ? `Location: ${[f.city, f.state].filter(Boolean).join(', ')}` : '',
      f.department ? `Department: ${f.department}` : '',
      f.wishlist ? `Wishlist: ${f.wishlist}` : '',
    ].filter(Boolean);
    const text = lines.join('\n');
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
              score: typeof data.totalScore === 'number' ? data.totalScore : prev.score,
            }
          : prev
      );
      setScoreboardRefresh((v) => v + 1);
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
                  🎁 Games
                </button>
                <button
                  type="button"
                  onClick={() => setView('promo')}
                  className={`nav-3d-item ${view === 'promo' ? 'active' : ''}`}
                >
                  🎨 Share Card
                </button>
                <button
                  type="button"
                  onClick={() => setView('scoreboard')}
                  className={`nav-3d-item ${view === 'scoreboard' ? 'active' : ''}`}
                >
                  🏆 Score ({user.score})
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
                  onClick={() => {
                    setChangePwError(null);
                    setChangePwOpen(true);
                  }}
                  className="nav-3d-item"
                >
                  🔑 Password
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
              className="header-btn sound-toggle-btn"
              title={soundEnabled ? 'Mute festive chimes' : 'Enable festive chimes'}
              aria-label={soundEnabled ? 'Mute festive chimes' : 'Enable festive chimes'}
            >
              <span>{soundEnabled ? '🔊' : '🔇'}</span>
              <span className="sound-toggle-label">
                {soundEnabled ? 'Chimes On' : 'Sound Off'}
              </span>
            </button>

            {user ? (
              <button
                type="button"
                onClick={openProfileModal}
                className="user-chip"
                title="Update Profile & Photo"
              >
                {user.photoUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={user.photoUrl}
                    alt={user.name}
                    className="user-chip-avatar"
                  />
                ) : (
                  <span className="user-chip-avatar">{getInitials(user.name)}</span>
                )}
                <span>{getFirstName(user.name)}</span>
              </button>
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
                    setView('promo');
                    setMobileMenuOpen(false);
                  }}
                  className={`nav-3d-item ${view === 'promo' ? 'active' : ''}`}
                >
                  🎨 Share Promo Card
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setView('scoreboard');
                    setMobileMenuOpen(false);
                  }}
                  className={`nav-3d-item ${view === 'scoreboard' ? 'active' : ''}`}
                >
                  🏆 Scoreboard ({user.score} pts)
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
                  onClick={() => {
                    openProfileModal();
                    setMobileMenuOpen(false);
                  }}
                  className="nav-3d-item"
                >
                  👤 Update Profile
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setChangePwError(null);
                    setChangePwOpen(true);
                    setMobileMenuOpen(false);
                  }}
                  className="nav-3d-item"
                >
                  🔑 Change Password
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
                        <label htmlFor="xmas-reg-email">
                          EMAIL ADDRESS <span className="req">*</span>
                        </label>
                        <input
                          id="xmas-reg-email"
                          type="email"
                          required
                          autoComplete="email"
                          placeholder="e.g. alex@example.com"
                          value={regForm.email}
                          onChange={(e) => setRegForm({ ...regForm, email: e.target.value })}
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
                        <label htmlFor="xmas-reg-address">
                          DELIVERY ADDRESS <span className="req">*</span>
                        </label>
                        <input
                          id="xmas-reg-address"
                          type="text"
                          required
                          minLength={5}
                          autoComplete="street-address"
                          placeholder="Full postal delivery address for your Secret Santa gift"
                          value={regForm.deliveryAddress}
                          onChange={(e) =>
                            setRegForm({ ...regForm, deliveryAddress: e.target.value })
                          }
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
                        Sign in using your registered <strong>email address</strong> or{' '}
                        <strong>phone number</strong> and password.
                      </p>

                      <div className="field-card">
                        <label htmlFor="xmas-login-phone">
                          EMAIL OR PHONE NUMBER <span className="req">*</span>
                        </label>
                        <input
                          id="xmas-login-phone"
                          type="text"
                          required
                          autoComplete="username"
                          placeholder="Your registered email or phone number"
                          value={loginForm.identifier}
                          onChange={(e) =>
                            setLoginForm({ ...loginForm, identifier: e.target.value })
                          }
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
            ) : view === 'promo' ? (
              <SocialPromoCardStudio
                userName={user.name}
                userTagline={
                  [user.department, user.city].filter(Boolean).join(' · ') ||
                  'Secret Santa 2026 Participant'
                }
                userScore={user.score}
                onCardGenerated={() => recordActivity('create_promo_card')}
                onNotify={notify}
              />
            ) : view === 'scoreboard' ? (
              <ScoreboardPanel
                getAuthHeaders={getAuthHeaders}
                refreshTrigger={scoreboardRefresh}
                onNavigateGames={() => setView('games')}
                onNavigatePromoCard={() => setView('promo')}
                onNavigateOverview={() => setView('overview')}
              />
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
                      className="gold-outline-btn"
                      onClick={() => setView('promo')}
                    >
                      🎨 Create Social Share Card While Waiting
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
                  onActivityComplete={handleMiniGameComplete}
                />
              )
            ) : (
              /* OVERVIEW DASHBOARD */
              <>
                <section className="dash-welcome-bar">
                  <div className="dash-welcome-user">
                    {user.photoUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={user.photoUrl}
                        alt={user.name}
                        className="dash-avatar-lg"
                      />
                    ) : (
                      <div className="dash-avatar-lg">{getInitials(user.name)}</div>
                    )}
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
                    <button
                      type="button"
                      onClick={openProfileModal}
                      className="header-btn"
                    >
                      👤 Update Profile
                    </button>
                    <button
                      type="button"
                      onClick={() => setView('promo')}
                      className="header-btn"
                    >
                      🎨 Share Social Card
                    </button>
                  </div>
                </section>

                {/* 4-Column KPI Strip */}
                <div className="kpi-grid kpi-grid-4">
                  <div className="kpi-card">
                    <div className="kpi-top">
                      <span className="kpi-label">Participant Account</span>
                      <span className={`status-pill ${user.isActive ? 'green' : 'slate'}`}>
                        {user.isActive ? 'Active' : 'Paused'}
                      </span>
                    </div>
                    <div className="kpi-value" style={{ fontSize: 16, wordBreak: 'break-word' }}>
                      {user.email || user.phone}
                    </div>
                    <p className="kpi-sub">
                      {user.phone && user.email ? `📞 ${user.phone} · ` : ''}
                      Registered as {user.name}
                    </p>
                    <div style={{ display: 'flex', gap: 14, flexWrap: 'wrap' }}>
                      <button
                        type="button"
                        className="link-btn"
                        onClick={openProfileModal}
                      >
                        👤 Update Profile &amp; Photo →
                      </button>
                      <button
                        type="button"
                        className="link-btn"
                        onClick={() => {
                          setChangePwError(null);
                          setChangePwOpen(true);
                        }}
                      >
                        🔑 Change Password →
                      </button>
                    </div>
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

                  <div className="kpi-card">
                    <div className="kpi-top">
                      <span className="kpi-label">Festive Scoreboard</span>
                      <span className="status-pill green">🏆 Live</span>
                    </div>
                    <div className="kpi-value">{user.score} pts</div>
                    <p className="kpi-sub">Earn pts from games, cards, gift photo &amp; puzzle</p>
                    <button
                      type="button"
                      className="link-btn"
                      onClick={() => setView('scoreboard')}
                    >
                      Open Scoreboard &amp; Rank →
                    </button>
                  </div>
                </div>

                {/* Main Dashboard Workspace */}
                <div className="dash-workspace-grid">
                  {user.hasPlayed && revealedFriend ? (
                    <section className="matched-friend-panel">
                      <div className="matched-friend-top">
                        <div className="matched-person">
                          {revealedFriend.photoUrl ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                              src={revealedFriend.photoUrl}
                              alt={revealedFriend.name}
                              className="matched-avatar"
                            />
                          ) : (
                            <div className="matched-avatar">{getInitials(revealedFriend.name)}</div>
                          )}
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

                        {revealedFriend.email ? (
                          <div className="info-block">
                            <div className="info-block-head">
                              <span className="info-block-label">Email Address</span>
                              <button
                                type="button"
                                className="mini-copy-btn"
                                onClick={() => {
                                  navigator.clipboard?.writeText(revealedFriend.email || '');
                                  notify('Email address copied!');
                                }}
                              >
                                Copy
                              </button>
                            </div>
                            <div className="info-block-val" style={{ wordBreak: 'break-word' }}>
                              {revealedFriend.email}
                            </div>
                          </div>
                        ) : null}

                        {revealedFriend.phone ? (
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
                        ) : null}

                        <div className="info-block">
                          <div className="info-block-head">
                            <span className="info-block-label">Delivery Address</span>
                            {revealedFriend.deliveryAddress ? (
                              <button
                                type="button"
                                className="mini-copy-btn"
                                onClick={() => {
                                  navigator.clipboard?.writeText(
                                    revealedFriend.deliveryAddress || ''
                                  );
                                  notify('Delivery address copied!');
                                }}
                              >
                                Copy
                              </button>
                            ) : null}
                          </div>
                          <div className="info-block-val">
                            {revealedFriend.deliveryAddress ? (
                              <>
                                {revealedFriend.deliveryAddress}
                                {revealedFriend.city || revealedFriend.state
                                  ? ` — ${[revealedFriend.city, revealedFriend.state]
                                      .filter(Boolean)
                                      .join(', ')}`
                                  : ''}
                              </>
                            ) : (
                              <span style={{ color: 'var(--muted)', fontStyle: 'italic' }}>
                                Delivery address not added yet — please reach out via email or ask
                                the Organizer.
                              </span>
                            )}
                          </div>
                        </div>

                        {revealedFriend.wishlist ? (
                          <div className="info-block">
                            <div className="info-block-head">
                              <span className="info-block-label">Wishlist / Gift Ideas</span>
                            </div>
                            <div className="info-block-val">{revealedFriend.wishlist}</div>
                          </div>
                        ) : null}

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

                {/* Admin-Controlled "Guess Your Secret Santa" Mystery Puzzle Window */}
                {puzzleEnabled ? (
                  <SecretSantaPuzzleCard
                    getAuthHeaders={getAuthHeaders}
                    onSolved={(newScore) => {
                      if (typeof newScore === 'number') {
                        setUser((prev) =>
                          prev ? { ...prev, score: newScore, puzzleSolved: true } : prev
                        );
                      }
                      setScoreboardRefresh((v) => v + 1);
                    }}
                    onNotify={notify}
                  />
                ) : null}

                {/* Social Media Promo Card Banner right on Home Dashboard */}
                <section className="card promo-banner-strip" style={{ marginTop: 22 }}>
                  <div className="heading-row">
                    <div>
                      <span className="small-title">Promote the Celebration · +25 Scoreboard Pts</span>
                      <h2 style={{ margin: '2px 0 4px' }}>
                        🎨 Create Your Secret Santa 2026 Social Share Card
                      </h2>
                      <p style={{ margin: 0, color: 'var(--muted)', fontSize: 14.5 }}>
                        Generate a personalized HD festive badge announcing you&apos;re playing
                        Secret Santa 2026 on DAOZ360 — ready for Instagram, WhatsApp, LinkedIn &amp;
                        X!
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setView('promo')}
                      className="gold-cta-btn"
                    >
                      ✨ Open Card Designer →
                    </button>
                  </div>
                </section>
              </>
            )}
          </>
        )}
      </main>

      {/* Clean Footer */}
      <footer>
        <div>
          <strong>Secret Santa 2026</strong> · Festive Community Gift Exchange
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
        onCardDownloaded={() => recordActivity('create_greeting_card')}
      />

      {/* Update Profile Modal (with Profile Photo Upload) */}
      {profileOpen ? (
        <div
          className="cinematic-backdrop"
          role="dialog"
          aria-modal="true"
          onClick={() => !profileBusy && setProfileOpen(false)}
        >
          <div
            className="modal-card-light profile-modal-card"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="heading-row" style={{ marginBottom: 8 }}>
              <div>
                <span className="small-title">Participant Profile · +15 Scoreboard Pts</span>
                <h2 style={{ margin: '2px 0 0' }}>👤 Update My Profile</h2>
              </div>
              <button
                type="button"
                disabled={profileBusy}
                onClick={() => setProfileOpen(false)}
                className="secondary btn-sm"
              >
                ✕ Close
              </button>
            </div>
            <p style={{ color: 'var(--muted)', fontSize: 13.5, marginBottom: 14 }}>
              Keep your profile photo, phone number, delivery address, and gift wishlist up to date
              so your Secret Santa can surprise you smoothly!
            </p>

            {profileError ? (
              <div className="alert-error" role="alert">
                {profileError}
              </div>
            ) : null}

            <form onSubmit={handleSaveProfile} className="form-stack">
              {/* Profile Image Uploader */}
              <div className="photo-uploader" style={{ marginBottom: 4 }}>
                {profileForm.photoUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={profileForm.photoUrl}
                    alt="Profile preview"
                    className="photo-preview"
                  />
                ) : (
                  <div className="photo-preview">{getInitials(profileForm.name || user?.name || '🎁')}</div>
                )}
                <div style={{ flex: 1, minWidth: 180 }}>
                  <strong style={{ display: 'block', color: 'var(--midnight)', fontSize: 14.5 }}>
                    Profile Photo
                  </strong>
                  <span className="field-note" style={{ marginBottom: 8 }}>
                    Shown on your dashboard and to your assigned Secret Santa.
                  </span>
                  <input
                    ref={profilePhotoInputRef}
                    type="file"
                    accept="image/*"
                    onChange={handleSelectProfilePhoto}
                    style={{ display: 'none' }}
                    aria-label="Upload profile photo"
                  />
                  <div className="admin-action-row">
                    <button
                      type="button"
                      disabled={profileBusy}
                      onClick={() => profilePhotoInputRef.current?.click()}
                      className="secondary btn-sm"
                    >
                      📷 {profileForm.photoUrl ? 'Change Photo' : 'Upload Photo'}
                    </button>
                    {profileForm.photoUrl ? (
                      <button
                        type="button"
                        disabled={profileBusy}
                        onClick={() => setProfileForm((prev) => ({ ...prev, photoUrl: '' }))}
                        className="btn-danger-outline btn-sm"
                      >
                        Remove
                      </button>
                    ) : null}
                  </div>
                </div>
              </div>

              <div className="form-two-col">
                <div className="field-card">
                  <label htmlFor="prof-name">
                    FULL NAME <span className="req">*</span>
                  </label>
                  <input
                    id="prof-name"
                    type="text"
                    required
                    minLength={2}
                    maxLength={100}
                    value={profileForm.name}
                    onChange={(e) => setProfileForm({ ...profileForm, name: e.target.value })}
                    className="field-input"
                  />
                </div>

                <div className="field-card">
                  <label htmlFor="prof-phone">PHONE NUMBER</label>
                  <input
                    id="prof-phone"
                    type="tel"
                    placeholder="e.g. +91 9876543210"
                    value={profileForm.phone}
                    onChange={(e) => setProfileForm({ ...profileForm, phone: e.target.value })}
                    className="field-input"
                  />
                </div>
              </div>

              <div className="field-card">
                <label htmlFor="prof-address">
                  DELIVERY ADDRESS <span className="req">*</span>
                </label>
                <textarea
                  id="prof-address"
                  rows={2}
                  required
                  minLength={5}
                  maxLength={400}
                  placeholder="Full postal address with PIN code for gift delivery"
                  value={profileForm.deliveryAddress}
                  onChange={(e) =>
                    setProfileForm({ ...profileForm, deliveryAddress: e.target.value })
                  }
                  className="field-input"
                />
              </div>

              <div className="form-two-col">
                <div className="field-card">
                  <label htmlFor="prof-city">CITY</label>
                  <input
                    id="prof-city"
                    type="text"
                    maxLength={80}
                    placeholder="e.g. Hyderabad"
                    value={profileForm.city}
                    onChange={(e) => setProfileForm({ ...profileForm, city: e.target.value })}
                    className="field-input"
                  />
                </div>

                <div className="field-card">
                  <label htmlFor="prof-state">STATE</label>
                  <input
                    id="prof-state"
                    type="text"
                    maxLength={80}
                    placeholder="e.g. Telangana"
                    value={profileForm.state}
                    onChange={(e) => setProfileForm({ ...profileForm, state: e.target.value })}
                    className="field-input"
                  />
                </div>
              </div>

              <div className="field-card">
                <label htmlFor="prof-dept">DEPARTMENT / TEAM</label>
                <input
                  id="prof-dept"
                  type="text"
                  maxLength={120}
                  placeholder="e.g. Computer Science"
                  value={profileForm.department}
                  onChange={(e) => setProfileForm({ ...profileForm, department: e.target.value })}
                  className="field-input"
                />
              </div>

              <div className="field-card">
                <label htmlFor="prof-wishlist">WISHLIST / GIFT PREFERENCES</label>
                <textarea
                  id="prof-wishlist"
                  rows={2}
                  maxLength={400}
                  placeholder="e.g. Coffee mug, mystery novels, indoor plant, dark chocolates..."
                  value={profileForm.wishlist}
                  onChange={(e) => setProfileForm({ ...profileForm, wishlist: e.target.value })}
                  className="field-input"
                />
              </div>

              <div className="admin-action-row" style={{ justifyContent: 'flex-end' }}>
                <button
                  type="button"
                  disabled={profileBusy}
                  onClick={() => setProfileOpen(false)}
                  className="secondary"
                >
                  Cancel
                </button>
                <button type="submit" disabled={profileBusy} className="primary">
                  {profileBusy ? 'Saving Profile...' : '💾 Save Profile'}
                </button>
              </div>
            </form>
          </div>
        </div>
      ) : null}

      {/* Change Password Modal */}
      {changePwOpen ? (
        <div
          className="cinematic-backdrop"
          role="dialog"
          aria-modal="true"
          onClick={() => !changePwBusy && setChangePwOpen(false)}
        >
          <div className="modal-card-light" onClick={(e) => e.stopPropagation()}>
            <span className="small-title">Account Security</span>
            <h2 style={{ marginBottom: 6 }}>🔑 Change Your Password</h2>
            <p style={{ color: 'var(--muted)', fontSize: 14, marginBottom: 14 }}>
              Update your Secret Santa 2026 password to keep your match private.
            </p>

            {changePwError ? (
              <div className="alert-error" role="alert">
                {changePwError}
              </div>
            ) : null}

            <form onSubmit={handleChangePassword} className="form-stack">
              <div className="field-card">
                <label htmlFor="xmas-cur-pw">
                  CURRENT PASSWORD <span className="req">*</span>
                </label>
                <input
                  id="xmas-cur-pw"
                  type="password"
                  required
                  autoComplete="current-password"
                  placeholder="Enter your current password"
                  value={changePwForm.currentPassword}
                  onChange={(e) =>
                    setChangePwForm({ ...changePwForm, currentPassword: e.target.value })
                  }
                  className="field-input"
                />
              </div>

              <div className="field-card">
                <label htmlFor="xmas-new-pw">
                  NEW PASSWORD <span className="req">*</span>
                </label>
                <input
                  id="xmas-new-pw"
                  type="password"
                  required
                  minLength={4}
                  autoComplete="new-password"
                  placeholder="Choose a new password (min 4 chars)"
                  value={changePwForm.newPassword}
                  onChange={(e) =>
                    setChangePwForm({ ...changePwForm, newPassword: e.target.value })
                  }
                  className="field-input"
                />
              </div>

              <div className="field-card">
                <label htmlFor="xmas-confirm-pw">
                  CONFIRM NEW PASSWORD <span className="req">*</span>
                </label>
                <input
                  id="xmas-confirm-pw"
                  type="password"
                  required
                  minLength={4}
                  autoComplete="new-password"
                  placeholder="Re-enter your new password"
                  value={changePwForm.confirmPassword}
                  onChange={(e) =>
                    setChangePwForm({ ...changePwForm, confirmPassword: e.target.value })
                  }
                  className="field-input"
                />
              </div>

              <div className="admin-action-row" style={{ justifyContent: 'flex-end' }}>
                <button
                  type="button"
                  disabled={changePwBusy}
                  onClick={() => setChangePwOpen(false)}
                  className="secondary"
                >
                  Cancel
                </button>
                <button type="submit" disabled={changePwBusy} className="primary">
                  {changePwBusy ? 'Updating...' : 'Save New Password'}
                </button>
              </div>
            </form>
          </div>
        </div>
      ) : null}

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
