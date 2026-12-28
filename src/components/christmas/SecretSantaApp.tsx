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
import { SocialPromoCardStudio } from '@/components/christmas/SocialPromoCardStudio';
import { SecretSantaPuzzleCard } from '@/components/christmas/SecretSantaPuzzleCard';
import { ScoreboardPanel } from '@/components/christmas/ScoreboardPanel';
import { AboutSection } from '@/components/christmas/AboutSection';
import { AnimatedYearBadge } from '@/components/christmas/AnimatedYearBadge';
import { LuxuryFooter } from '@/components/christmas/LuxuryFooter';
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
  giftSent: boolean;
  giftSentPhotoUrl: string | null;
  giftSentNote: string;
  giftSentAt: string | null;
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

function InvitationSideCard() {
  return (
    <aside className="ss-home-journey-card">
      <div className="ss-home-journey-media">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/about/confidential-envelope.webp"
          alt="Deep burgundy envelope sealed with a metallic champagne-gold wax stamp"
          loading="lazy"
        />
        <span className="ss-home-journey-badge">Confidential Gift Exchange</span>
      </div>
      <div className="ss-home-journey-body">
        <h3>One Secret Friend. One Thoughtful Surprise.</h3>
        <p className="ss-home-journey-lead">
          A warm, private gift exchange connecting colleagues across cities.
        </p>

        <div className="ss-home-journey-steps">
          <div className="ss-home-j-step">
            <span className="ss-home-j-num">01</span>
            <div>
              <strong>Across India</strong>
              <p>
                Match one-to-one with a colleague from another city and brighten their season with a
                thoughtful gift.
              </p>
            </div>
          </div>
          <div className="ss-home-j-step">
            <span className="ss-home-j-num">02</span>
            <div>
              <strong>Private &amp; Reliable</strong>
              <p>
                Your delivery address and gift hints are visible exclusively to your assigned Secret
                Santa.
              </p>
            </div>
          </div>
          <div className="ss-home-j-step">
            <span className="ss-home-j-num">03</span>
            <div>
              <strong>Quick 1-Minute Signup</strong>
              <p>
                Share your essentials first—upload a photo, play festive games, and share your social
                card anytime after signing in.
              </p>
            </div>
          </div>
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

  // Sent Christmas Gift Photo Upload State
  const [sentGiftDraftUrl, setSentGiftDraftUrl] = useState<string | null>(null);
  const [sentGiftNoteInput, setSentGiftNoteInput] = useState('');
  const [sentGiftEditing, setSentGiftEditing] = useState(false);
  const [sentGiftBusy, setSentGiftBusy] = useState(false);
  const [sentGiftError, setSentGiftError] = useState<string | null>(null);
  const [sentGiftLightboxOpen, setSentGiftLightboxOpen] = useState(false);
  const sentGiftFileInputRef = useRef<HTMLInputElement | null>(null);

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
          giftSent: Boolean(data.user.giftSent),
          giftSentPhotoUrl: data.user.giftSentPhotoUrl || null,
          giftSentNote: data.user.giftSentNote || '',
          giftSentAt: data.user.giftSentAt || null,
          score: typeof data.user.score === 'number' ? data.user.score : 0,
          puzzleSolved: Boolean(data.user.puzzleSolved),
        };
        setUser(loadedUser);
        setGiftNoteInput((prev) => (prev ? prev : loadedUser.giftNote));
        setSentGiftNoteInput((prev) => (prev ? prev : loadedUser.giftSentNote));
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

  const handleSelectSentGiftFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setSentGiftError(null);
    if (!file.type.startsWith('image/')) {
      setSentGiftError('Please select a valid image file (JPG, PNG, or WebP).');
      e.target.value = '';
      return;
    }
    if (file.size > 15 * 1024 * 1024) {
      setSentGiftError('Image file is too large (max 15 MB).');
      e.target.value = '';
      return;
    }
    try {
      const compressed = await resizeGiftPhotoToDataUrl(file);
      setSentGiftDraftUrl(compressed);
      setSentGiftEditing(true);
    } catch (err) {
      setSentGiftError(err instanceof Error ? err.message : 'Could not load image.');
    } finally {
      e.target.value = '';
    }
  };

  const handleSaveSentGiftPhoto = async (e: React.FormEvent) => {
    e.preventDefault();
    const photoToSave = sentGiftDraftUrl || user?.giftSentPhotoUrl;
    if (!photoToSave) {
      setSentGiftError('Please choose a photo of the Christmas gift you are sending first.');
      return;
    }
    setSentGiftBusy(true);
    setSentGiftError(null);
    try {
      const res = await fetch('/api/christmas/sent-gift', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...getAuthHeaders() },
        body: JSON.stringify({
          photoDataUrl: photoToSave,
          note: sentGiftNoteInput.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setSentGiftError(data.message || 'Could not upload sent gift photo.');
        return;
      }
      setUser((prev) =>
        prev
          ? {
              ...prev,
              giftSent: true,
              giftSentPhotoUrl: data.sentGift.giftSentPhotoUrl,
              giftSentNote: data.sentGift.giftSentNote || '',
              giftSentAt: data.sentGift.giftSentAt,
              score: typeof data.totalScore === 'number' ? data.totalScore : prev.score,
            }
          : prev
      );
      setScoreboardRefresh((v) => v + 1);
      setSentGiftDraftUrl(null);
      setSentGiftEditing(false);
      setSentGiftNoteInput(data.sentGift.giftSentNote || '');
      playFestiveSound('bell', soundEnabled);
      notify('📦 Sent gift photo uploaded! Marked as Gift Sent.');
    } catch {
      setSentGiftError('Network error while uploading photo. Please try again.');
    } finally {
      setSentGiftBusy(false);
    }
  };

  const handleRemoveSentGiftPhoto = async () => {
    setSentGiftBusy(true);
    setSentGiftError(null);
    try {
      const res = await fetch('/api/christmas/sent-gift', {
        method: 'DELETE',
        headers: getAuthHeaders(),
      });
      const data = await res.json();
      if (!res.ok) {
        setSentGiftError(data.message || 'Could not remove sent gift photo.');
        return;
      }
      setUser((prev) =>
        prev
          ? {
              ...prev,
              giftSent: false,
              giftSentPhotoUrl: null,
              giftSentNote: '',
              giftSentAt: null,
            }
          : prev
      );
      setSentGiftDraftUrl(null);
      setSentGiftNoteInput('');
      setSentGiftEditing(false);
      notify('Sent gift photo removed.');
    } catch {
      setSentGiftError('Network error while removing sent gift photo.');
    } finally {
      setSentGiftBusy(false);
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

      {/* LUXURY FLOATING CHAMPAGNE & EVERGREEN NAVBAR */}
      <div className="lux-hdr-outer">
        <div className="lux-hdr-card">
          <header className="lux-hdr-inner">
            <button
              type="button"
              onClick={navigateHome}
              className="lux-hdr-brand"
              style={{ border: 'none', background: 'none', padding: 0 }}
              aria-label="Go to Secret Santa 2026 Home"
            >
              <span className="lux-hdr-gift-stage" aria-hidden="true">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="/header/emerald-gift-3d.webp"
                  alt=""
                  className="lux-hdr-emerald-gift"
                />
                <span className="lux-hdr-gift-shadow" />
              </span>
              <span className="lux-hdr-brand-title">
                <span className="lux-hdr-brand-name">Secret Santa</span>
                <AnimatedYearBadge />
              </span>
            </button>

            {/* Desktop Luxury Pill Navigation */}
            <nav className="nav-3d-dock lux-hdr-pill-dock" aria-label="Secret Santa navigation">
              {!user ? (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      setPublicPage('home');
                      setAuthTab('register');
                    }}
                    className={`lux-hdr-pill ${publicPage === 'home' && authTab === 'register' ? 'is-active' : ''}`}
                  >
                    Home
                  </button>
                  <button
                    type="button"
                    onClick={() => setPublicPage('about')}
                    className={`lux-hdr-pill ${publicPage === 'about' ? 'is-active' : ''}`}
                  >
                    About
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setPublicPage('home');
                      setAuthTab('login');
                      setTimeout(() => {
                        document.getElementById('celebration-auth-card')?.scrollIntoView({ behavior: 'smooth' });
                      }, 80);
                    }}
                    className={`lux-hdr-pill ${publicPage === 'home' && authTab === 'login' ? 'is-active' : ''}`}
                  >
                    Member Login
                  </button>
                </>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={() => setView('overview')}
                    className={`lux-hdr-pill ${view === 'overview' ? 'is-active' : ''}`}
                  >
                    Dashboard
                  </button>
                  <button
                    type="button"
                    onClick={() => setView('games')}
                    className={`lux-hdr-pill ${view === 'games' ? 'is-active' : ''}`}
                  >
                    🎁 Games
                  </button>
                  <button
                    type="button"
                    onClick={() => setView('promo')}
                    className={`lux-hdr-pill ${view === 'promo' ? 'is-active' : ''}`}
                  >
                    🎨 Share Card
                  </button>
                  <button
                    type="button"
                    onClick={() => setView('scoreboard')}
                    className={`lux-hdr-pill ${view === 'scoreboard' ? 'is-active' : ''}`}
                  >
                    🏆 Score ({user.score})
                  </button>
                  <button
                    type="button"
                    onClick={() => setView('about')}
                    className={`lux-hdr-pill ${view === 'about' ? 'is-active' : ''}`}
                  >
                    About
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setChangePwError(null);
                      setChangePwOpen(true);
                    }}
                    className="lux-hdr-pill"
                  >
                    🔑 Password
                  </button>
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="lux-hdr-pill"
                    style={{ color: 'var(--crimson)' }}
                  >
                    Sign out
                  </button>
                </>
              )}
            </nav>

            {/* Right Controls */}
            <div className="header-right">
              {!user ? (
                <button
                  type="button"
                  onClick={() => {
                    setPublicPage('home');
                    setAuthTab('register');
                    setTimeout(() => {
                      document.getElementById('celebration-auth-card')?.scrollIntoView({ behavior: 'smooth' });
                    }, 80);
                  }}
                  className="lux-hdr-cta nav-3d-dock"
                  style={{ padding: '9px 16px' }}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src="/header/gold-gift-3d.webp"
                    alt=""
                    aria-hidden="true"
                    className="ss-home-btn-icon"
                  />
                  <span>Join the Celebration</span>
                </button>
              ) : (
                <>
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
                </>
              )}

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
                      setAuthTab('login');
                      setMobileMenuOpen(false);
                    }}
                    className={`nav-3d-item ${publicPage === 'home' && authTab === 'login' ? 'active' : ''}`}
                  >
                    Member Login
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setPublicPage('home');
                      setAuthTab('register');
                      setMobileMenuOpen(false);
                    }}
                    className={`nav-3d-item ${publicPage === 'home' && authTab === 'register' ? 'active' : ''}`}
                  >
                    🎁 Join the Celebration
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
                    Dashboard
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
              reducedMotion={reducedMotion}
              onJoinCelebration={() => {
                setPublicPage('home');
                setAuthTab('register');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              onBackToHome={() => {
                setPublicPage('home');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
            />
          ) : (
            <div className="ss-home-wrapper">
              {/* 1. LUXURY EDITORIAL HOME HERO */}
              <section className="ss-home-hero">
                <div className="ss-home-hero-glow" aria-hidden="true" />
                <div className="ss-home-hero-grid">
                  <div className="ss-home-hero-copy">
                    <div className="ss-home-eyebrow-row">
                      <span className="ss-home-gold-rule" aria-hidden="true" />
                      <span className="ss-home-eyebrow">Colleague Gift Exchange</span>
                    </div>

                    <h1>Secret Santa 2026</h1>
                    <p className="ss-home-subtitle">
                      Different Cities. Wonderful People. One Festive Surprise.
                    </p>
                    <p className="ss-home-desc">
                      This festive season, let a thoughtful surprise bring us a little closer.
                      Discover the joy of giving and create another memorable moment with your
                      colleagues.
                    </p>

                    <div className="ss-home-hero-actions">
                      <button
                        type="button"
                        className="ss-home-btn-gold"
                        onClick={() => {
                          setAuthTab('register');
                          setAuthError(null);
                          document
                            .getElementById('celebration-auth-card')
                            ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                        }}
                      >
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src="/header/gold-gift-3d.webp"
                          alt=""
                          aria-hidden="true"
                          className="ss-home-btn-icon"
                        />
                        <span>Join the Celebration</span>
                      </button>

                      <button
                        type="button"
                        className="ss-home-btn-glass"
                        onClick={() => {
                          setAuthTab('login');
                          setAuthError(null);
                          document
                            .getElementById('celebration-auth-card')
                            ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                        }}
                      >
                        Member Login
                      </button>
                    </div>
                  </div>

                  <div className="ss-home-hero-visual">
                    <div className="ss-home-hero-frame">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src="/about/hero-gifts.webp"
                        alt="Festive presents wrapped in deep emerald, rich burgundy, and warm ivory with champagne-gold satin bows"
                        loading="eager"
                      />
                      <div className="ss-home-hero-caption">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src="/header/emerald-gift-3d.webp"
                          alt=""
                          aria-hidden="true"
                          className="ss-home-caption-gift"
                        />
                        <div>
                          <strong>Registration Open for 2026</strong>
                          <span>Confidential 1-to-1 gift exchange across India</span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </section>

              {/* 2. REGISTRATION / MEMBER LOGIN & CELEBRATION JOURNEY */}
              <div className="ss-home-workspace">
                <section id="celebration-auth-card" className="ss-home-auth-card">
                  <div className="ss-home-auth-tabs" role="tablist">
                    <button
                      type="button"
                      role="tab"
                      aria-selected={authTab === 'register'}
                      className={`ss-home-auth-tab ${authTab === 'register' ? 'is-active' : ''}`}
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
                      className={`ss-home-auth-tab ${authTab === 'login' ? 'is-active' : ''}`}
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
                    <form onSubmit={handleRegister} className="ss-clean-form">
                      <div className="ss-home-form-head">
                        <h2>Join the Celebration</h2>
                        <p>
                          Create your Secret Santa 2026 account. Email ID, phone number, and
                          delivery address are required so your Secret Santa can reach you.
                        </p>
                      </div>

                      <div className="ss-home-field">
                        <label htmlFor="xmas-reg-name">
                          Full name <span className="req">*</span>
                        </label>
                        <input
                          id="xmas-reg-name"
                          type="text"
                          required
                          autoComplete="name"
                          placeholder="Dr. / Prof. Full Name"
                          value={regForm.name}
                          onChange={(e) => setRegForm({ ...regForm, name: e.target.value })}
                          className="ss-home-input"
                        />
                      </div>

                      <div className="ss-home-field">
                        <label htmlFor="xmas-reg-email">
                          Official email address <span className="req">*</span>
                        </label>
                        <input
                          id="xmas-reg-email"
                          type="email"
                          required
                          autoComplete="email"
                          placeholder="name@organization.org"
                          value={regForm.email}
                          onChange={(e) => setRegForm({ ...regForm, email: e.target.value })}
                          className="ss-home-input"
                        />
                      </div>

                      <div className="ss-home-field">
                        <label htmlFor="xmas-reg-phone">
                          Phone number <span className="req">*</span>
                        </label>
                        <input
                          id="xmas-reg-phone"
                          type="tel"
                          required
                          autoComplete="tel"
                          placeholder="e.g. +91 9876543210"
                          value={regForm.phone}
                          onChange={(e) => setRegForm({ ...regForm, phone: e.target.value })}
                          className="ss-home-input"
                        />
                      </div>

                      <div className="ss-home-field">
                        <label htmlFor="xmas-reg-address">
                          Delivery address (for gift) <span className="req">*</span>
                        </label>
                        <textarea
                          id="xmas-reg-address"
                          rows={2}
                          required
                          minLength={5}
                          autoComplete="street-address"
                          placeholder="Street address, building, city, state, and PIN code"
                          value={regForm.deliveryAddress}
                          onChange={(e) =>
                            setRegForm({ ...regForm, deliveryAddress: e.target.value })
                          }
                          className="ss-home-input"
                        />
                      </div>

                      <div className="ss-home-field">
                        <label htmlFor="xmas-reg-password">
                          Password <span className="req">*</span>
                        </label>
                        <input
                          id="xmas-reg-password"
                          type="password"
                          required
                          minLength={4}
                          autoComplete="new-password"
                          placeholder="Create a password (min 4 characters)"
                          value={regForm.password}
                          onChange={(e) => setRegForm({ ...regForm, password: e.target.value })}
                          className="ss-home-input"
                        />
                      </div>

                      <button type="submit" disabled={authBusy} className="ss-home-submit-btn">
                        {authBusy ? 'Creating Account...' : 'Complete Registration'}
                      </button>
                    </form>
                  ) : (
                    <form onSubmit={handleLogin} className="ss-clean-form">
                      <div className="ss-home-form-head">
                        <h2>Welcome Back</h2>
                        <p>
                          Your festive surprise awaits. Sign in with your registered{' '}
                          <strong>email address</strong> or <strong>phone number</strong> and
                          password.
                        </p>
                      </div>

                      <div className="ss-home-field">
                        <label htmlFor="xmas-login-phone">
                          Email address or phone number <span className="req">*</span>
                        </label>
                        <input
                          id="xmas-login-phone"
                          type="text"
                          required
                          autoComplete="username"
                          placeholder="name@organization.org or phone number"
                          value={loginForm.identifier}
                          onChange={(e) =>
                            setLoginForm({ ...loginForm, identifier: e.target.value })
                          }
                          className="ss-home-input"
                        />
                      </div>

                      <div className="ss-home-field">
                        <label htmlFor="xmas-login-password">
                          Password <span className="req">*</span>
                        </label>
                        <input
                          id="xmas-login-password"
                          type="password"
                          required
                          autoComplete="current-password"
                          placeholder="Enter your password"
                          value={loginForm.password}
                          onChange={(e) => setLoginForm({ ...loginForm, password: e.target.value })}
                          className="ss-home-input"
                        />
                      </div>

                      <button type="submit" disabled={authBusy} className="ss-home-submit-btn">
                        {authBusy ? 'Signing In...' : 'Sign In →'}
                      </button>
                    </form>
                  )}
                </section>

                <div className="ss-home-side-stack">
                  <InvitationSideCard />

                  <div className="ss-home-story-callout">
                    <div>
                      <span className="ss-home-callout-kicker">INSIDE THE EXCHANGE</span>
                      <strong>How it works &amp; gift ideas</strong>
                      <p>
                        Browse thoughtful gift inspiration, see the four simple steps, and meet the
                        organiser bringing us together.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setPublicPage('about');
                        window.scrollTo({ top: 0, behavior: 'smooth' });
                      }}
                      className="ss-home-callout-link"
                    >
                      Visit About Page →
                    </button>
                  </div>
                </div>
              </div>

              {/* 3. EDITORIAL VISUAL HIGHLIGHTS STRIP */}
              <section className="ss-home-highlights" aria-label="Celebration highlights">
                <article className="ss-home-highlight-card">
                  <div className="ss-home-highlight-photo">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src="/about/invitation-card.webp"
                      alt="Warm ivory gold-bordered invitation card beside a champagne satin ribbon"
                      loading="lazy"
                    />
                  </div>
                  <div className="ss-home-highlight-body">
                    <h3>Effortless &amp; Inclusive</h3>
                    <p>
                      Designed for colleagues across cities—register in moments and personalise your
                      gift hints at your own pace.
                    </p>
                  </div>
                </article>

                <article className="ss-home-highlight-card">
                  <div className="ss-home-highlight-photo">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src="/about/gift-hampers.webp"
                      alt="Woven festive hamper with emerald tea tins, shortbread biscuits, honey jar"
                      loading="lazy"
                    />
                  </div>
                  <div className="ss-home-highlight-body">
                    <h3>Thoughtful Gift Inspiration</h3>
                    <p>
                      From books, mugs and desk greenery to artisanal treats, it is the thought
                      behind the gesture that makes it memorable.
                    </p>
                  </div>
                </article>

                <article className="ss-home-highlight-card">
                  <div className="ss-home-highlight-photo">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src="/about/magical-reveal-box.webp"
                      alt="Opened emerald gift box emitting warm golden light and soft sparkles"
                      loading="lazy"
                    />
                  </div>
                  <div className="ss-home-highlight-body">
                    <h3>Memorable Gift Reveal</h3>
                    <p>
                      Enjoy light-hearted festive activities or skip straight to the gift reveal and
                      keepsake greeting card studio.
                    </p>
                  </div>
                </article>
              </section>
            </div>
          )
        ) : (
          /* ================= LOGGED-IN PLAYER WORKSPACE ================= */
          <>
            {view === 'about' ? (
              <AboutSection
                reducedMotion={reducedMotion}
                onJoinCelebration={() => {
                  setView('overview');
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                onBackToHome={() => {
                  setView('overview');
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
              />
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

                  <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
                  <aside className="card gift-upload-card">
                    <div className="heading-row" style={{ marginBottom: 6 }}>
                      <span className="small-title">Sending Gift Proof</span>
                      <span className={`status-pill ${user.giftSent ? 'green' : 'gold'}`}>
                        {user.giftSent ? '📦 Gift Sent ✓' : '⏳ Pending Dispatch'}
                      </span>
                    </div>
                    <h2 style={{ marginTop: 2 }}>My Sent Christmas Gift</h2>
                    <p style={{ color: 'var(--muted)', fontSize: 14, marginBottom: 14 }}>
                      {user.giftSent && !sentGiftEditing
                        ? 'Awesome! Your sent gift photo is saved and tracked for the Organizer report.'
                        : user.friend
                          ? `Sending your gift to ${user.friend.name}? Upload a photo of your packed gift, courier parcel, or dispatch slip below!`
                          : 'Sending your Secret Santa gift? Upload a photo of the wrapped present or courier dispatch receipt below!'}
                    </p>

                    {sentGiftError ? (
                      <div className="alert-error" role="alert">
                        {sentGiftError}
                      </div>
                    ) : null}

                    <input
                      ref={sentGiftFileInputRef}
                      type="file"
                      accept="image/*"
                      onChange={handleSelectSentGiftFile}
                      style={{ display: 'none' }}
                      aria-label="Upload sent Christmas gift photo"
                    />

                    {user.giftSent && user.giftSentPhotoUrl && !sentGiftEditing ? (
                      <div className="gift-saved-view">
                        <button
                          type="button"
                          className="gift-photo-frame"
                          onClick={() => setSentGiftLightboxOpen(true)}
                          title="Click to view full-size sent gift photo"
                        >
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={user.giftSentPhotoUrl}
                            alt="Christmas gift sent"
                            className="gift-photo-img"
                          />
                          <span className="gift-zoom-tag">🔍 View Full Photo</span>
                        </button>

                        {user.giftSentNote ? (
                          <div className="gift-note-box">
                            <strong>Dispatch / Note:</strong> {user.giftSentNote}
                          </div>
                        ) : null}

                        {user.giftSentAt ? (
                          <div className="gift-timestamp">
                            Uploaded on {new Date(user.giftSentAt).toLocaleString()}
                          </div>
                        ) : null}

                        <div className="admin-action-row" style={{ marginTop: 12 }}>
                          <button
                            type="button"
                            disabled={sentGiftBusy}
                            onClick={() => {
                              setSentGiftNoteInput(user.giftSentNote || '');
                              setSentGiftDraftUrl(null);
                              setSentGiftEditing(true);
                            }}
                            className="secondary btn-sm"
                          >
                            🔄 Change Photo / Note
                          </button>
                          <button
                            type="button"
                            disabled={sentGiftBusy}
                            onClick={handleRemoveSentGiftPhoto}
                            className="btn-danger-outline btn-sm"
                          >
                            Remove
                          </button>
                        </div>
                      </div>
                    ) : (
                      <form onSubmit={handleSaveSentGiftPhoto} className="form-stack">
                        {sentGiftDraftUrl || user.giftSentPhotoUrl ? (
                          <div className="gift-photo-frame static">
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                              src={sentGiftDraftUrl || user.giftSentPhotoUrl || ''}
                              alt="Selected sent Christmas gift preview"
                              className="gift-photo-img"
                            />
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => sentGiftFileInputRef.current?.click()}
                            className="gift-dropzone"
                          >
                            <span className="gift-drop-icon">📦</span>
                            <strong>Tap to Upload Sent Gift Photo</strong>
                            <span>Packed gift, parcel, or courier receipt · Auto-compressed</span>
                          </button>
                        )}

                        {sentGiftDraftUrl || user.giftSentPhotoUrl ? (
                          <button
                            type="button"
                            onClick={() => sentGiftFileInputRef.current?.click()}
                            className="secondary full"
                            disabled={sentGiftBusy}
                          >
                            📷 Choose Different Photo
                          </button>
                        ) : null}

                        <div className="field-card" style={{ padding: '10px 12px' }}>
                          <label htmlFor="xmas-sent-gift-note">
                            COURIER / DISPATCH NOTE <span style={{ color: 'var(--muted)', fontWeight: 400 }}>(Optional)</span>
                          </label>
                          <input
                            id="xmas-sent-gift-note"
                            type="text"
                            maxLength={240}
                            placeholder="e.g. Shipped via DTDC / BlueDart, Tracking #..."
                            value={sentGiftNoteInput}
                            onChange={(e) => setSentGiftNoteInput(e.target.value)}
                            className="field-input"
                          />
                        </div>

                        <div className="admin-action-row">
                          <button
                            type="submit"
                            disabled={sentGiftBusy || (!sentGiftDraftUrl && !user.giftSentPhotoUrl)}
                            className="primary"
                            style={{ flex: 1 }}
                          >
                            {sentGiftBusy
                              ? 'Uploading Sent Gift Photo...'
                              : user.giftSent
                                ? '💾 Save Changes'
                                : '📦 Upload & Confirm Gift Sent'}
                          </button>
                          {sentGiftEditing && user.giftSent ? (
                            <button
                              type="button"
                              disabled={sentGiftBusy}
                              onClick={() => {
                                setSentGiftEditing(false);
                                setSentGiftDraftUrl(null);
                                setSentGiftError(null);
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

      {/* Luxury Evergreen & Gold Footer */}
      <LuxuryFooter
        isLoggedIn={Boolean(user)}
        onNavigateHome={() => {
          setPublicPage('home');
          setAuthTab('register');
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        onNavigateAbout={() => {
          if (user) setView('about');
          else setPublicPage('about');
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        onNavigateJoin={() => {
          setPublicPage('home');
          setAuthTab('register');
          setTimeout(() => {
            document.getElementById('celebration-auth-card')?.scrollIntoView({ behavior: 'smooth' });
          }, 80);
        }}
        onNavigateLogin={() => {
          setPublicPage('home');
          setAuthTab('login');
          setTimeout(() => {
            document.getElementById('celebration-auth-card')?.scrollIntoView({ behavior: 'smooth' });
          }, 80);
        }}
        onNavigateDashboard={() => {
          setView('overview');
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        onNavigateGames={() => {
          setView('games');
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        onNavigateProfile={() => openProfileModal()}
      />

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

      {/* Full-size Sent Gift Photo Lightbox */}
      {sentGiftLightboxOpen && user?.giftSentPhotoUrl ? (
        <div
          className="cinematic-backdrop"
          role="dialog"
          aria-modal="true"
          onClick={() => setSentGiftLightboxOpen(false)}
        >
          <div
            className="modal-card-light gift-modal-card"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="heading-row" style={{ marginBottom: 12 }}>
              <div>
                <span className="small-title">My Sent Christmas Gift</span>
                <h2 style={{ margin: '2px 0 0' }}>📦 {user.name}</h2>
              </div>
              <button
                type="button"
                className="secondary btn-sm"
                onClick={() => setSentGiftLightboxOpen(false)}
              >
                ✕ Close
              </button>
            </div>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={user.giftSentPhotoUrl}
              alt="Christmas gift sent full view"
              className="gift-modal-img"
            />
            {user.giftSentNote ? (
              <div className="gift-note-box" style={{ marginTop: 12 }}>
                <strong>Dispatch / Note:</strong> {user.giftSentNote}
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
