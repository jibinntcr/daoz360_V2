'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';

interface ActiveSessionUser {
  name: string;
  phone: string;
  isAdmin: boolean;
  hasPlayed: boolean;
  friend: { name: string; phone: string } | null;
}

export default function ChristmasLoginPage() {
  const router = useRouter();
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const [error, setError] = useState('');
  const [activeUser, setActiveUser] = useState<ActiveSessionUser | null>(null);
  const [alreadyPaired, setAlreadyPaired] = useState<{
    userName: string;
    friend: { name: string; phone: string } | null;
  } | null>(null);

  useEffect(() => {
    let cancelled = false;
    async function checkSession() {
      try {
        const token =
          typeof window !== 'undefined' ? window.localStorage.getItem('xmas_token') : null;
        const res = await fetch('/api/christmas/me', {
          headers: token ? { Authorization: `Bearer ${token}` } : {},
          cache: 'no-store',
        });
        if (!res.ok || cancelled) return;
        const data = await res.json();
        if (data?.user && !cancelled) {
          setActiveUser({
            name: data.user.name,
            phone: data.user.phone,
            isAdmin: Boolean(data.user.isAdmin),
            hasPlayed: Boolean(data.user.hasPlayed),
            friend: data.user.friend || null,
          });
        }
      } catch {
        // ignore
      }
    }
    checkSession();
    return () => {
      cancelled = true;
    };
  }, []);

  async function handleLogout() {
    setLoggingOut(true);
    setError('');
    try {
      await fetch('/api/christmas/logout', { method: 'POST' });
    } catch {
      // ignore network error on logout
    }
    if (typeof window !== 'undefined') {
      window.localStorage.removeItem('xmas_token');
      window.localStorage.removeItem('xmas_is_admin');
    }
    setActiveUser(null);
    setAlreadyPaired(null);
    setPhone('');
    setPassword('');
    setLoggingOut(false);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setAlreadyPaired(null);
    setSubmitting(true);

    try {
      const res = await fetch('/api/christmas/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.message || 'Invalid credentials.');
        setSubmitting(false);
        return;
      }

      if (typeof window !== 'undefined' && data.token) {
        window.localStorage.setItem('xmas_token', data.token);
        window.localStorage.setItem('xmas_is_admin', String(Boolean(data.user?.isAdmin)));
      }

      if (data.user?.isAdmin) {
        router.push('/christmas/admin');
        return;
      }

      if (data.user?.hasPlayed) {
        setActiveUser({
          name: data.user.name,
          phone: data.user.phone,
          isAdmin: false,
          hasPlayed: true,
          friend: data.user.friend || null,
        });
        setAlreadyPaired({
          userName: data.user.name,
          friend: data.user.friend || null,
        });
        setSubmitting(false);
        return;
      }

      router.push('/christmas/game');
    } catch {
      setError('Network error. Please try again.');
      setSubmitting(false);
    }
  }

  return (
    <div className="xmas-auth-page">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/christmas/mountain.jpg" alt="" className="xmas-auth-bg-img" />

      <div className="xmas-auth-card">
        <div className="xmas-badge">
          <span className="xmas-badge-dot" />
          Christmas Friend Selector
        </div>

        <h1 style={{ fontSize: '1.65rem', fontWeight: 800, marginBottom: '8px' }}>
          Command Login
        </h1>
        <p style={{ fontSize: '0.9rem', marginBottom: '20px' }}>
          Sign in with your registered phone number to join the Mountain Capture mission.
        </p>

        {activeUser && !alreadyPaired && (
          <div
            style={{
              marginBottom: '18px',
              padding: '12px 14px',
              borderRadius: '12px',
              background: 'rgba(255, 255, 255, 0.04)',
              border: '1px solid #27272a',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '10px',
              flexWrap: 'wrap',
              fontSize: '0.84rem',
            }}
          >
            <span style={{ color: '#d4d4d8' }}>
              Signed in as <strong style={{ color: '#ffffff' }}>{activeUser.name}</strong>
            </span>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <Link
                href={activeUser.isAdmin ? '/christmas/admin' : '/christmas/game'}
                style={{ color: '#ff5a00', fontWeight: 700, textDecoration: 'none' }}
              >
                Continue →
              </Link>
              <button
                type="button"
                className="xmas-btn xmas-btn-danger"
                style={{ padding: '5px 10px', fontSize: '0.75rem' }}
                onClick={handleLogout}
                disabled={loggingOut}
              >
                {loggingOut ? '...' : 'Logout'}
              </button>
            </div>
          </div>
        )}

        {alreadyPaired ? (
          <div
            style={{
              padding: '20px',
              borderRadius: '14px',
              background: 'rgba(255, 90, 0, 0.1)',
              border: '1px solid rgba(255, 176, 0, 0.45)',
              textAlign: 'center',
            }}
          >
            <div style={{ fontSize: '0.8rem', textTransform: 'uppercase', letterSpacing: '0.08em', color: '#ffb000', fontWeight: 700, marginBottom: '8px' }}>
              Mission Already Completed (One Chance Only)
            </div>
            <p style={{ color: '#e4e4e7', fontSize: '0.95rem', marginBottom: '12px' }}>
              Welcome back, <strong>{alreadyPaired.userName}</strong>! You have already captured the mountain and cannot play again.
            </p>
            {alreadyPaired.friend && (
              <div
                style={{
                  background: '#09090b',
                  borderRadius: '12px',
                  padding: '14px',
                  border: '1px solid #27272a',
                  marginBottom: '14px',
                }}
              >
                <div style={{ fontSize: '0.75rem', color: '#a1a1aa', marginBottom: '4px' }}>
                  Your Christmas Friend
                </div>
                <div style={{ fontSize: '1.35rem', fontWeight: 800, color: '#ff5a00' }}>
                  {alreadyPaired.friend.name}
                </div>
                <div style={{ fontSize: '0.9rem', color: '#d4d4d8', marginTop: '2px' }}>
                  Phone: {alreadyPaired.friend.phone}
                </div>
              </div>
            )}
            <button
              type="button"
              className="xmas-btn xmas-btn-danger"
              style={{ width: '100%' }}
              onClick={handleLogout}
              disabled={loggingOut}
            >
              {loggingOut ? 'Logging out...' : 'Logout'}
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit}>
            <div className="xmas-field">
              <label className="xmas-label" htmlFor="xmas-login-phone">
                Phone Number
              </label>
              <input
                id="xmas-login-phone"
                className="xmas-input"
                type="text"
                placeholder="Enter your phone number"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                required
                autoComplete="username"
              />
            </div>

            <div className="xmas-field">
              <label className="xmas-label" htmlFor="xmas-login-password">
                Password
              </label>
              <input
                id="xmas-login-password"
                className="xmas-input"
                type="password"
                placeholder="Enter your password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                autoComplete="current-password"
              />
            </div>

            <button
              type="submit"
              className="xmas-btn xmas-btn-primary"
              disabled={submitting}
              style={{ marginTop: '6px' }}
            >
              {submitting ? 'Authenticating...' : 'Enter Command'}
            </button>
          </form>
        )}

        {error && <div className="xmas-alert-error">{error}</div>}

        <div
          style={{
            marginTop: '22px',
            paddingTop: '18px',
            borderTop: '1px solid #27272a',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            fontSize: '0.85rem',
            color: '#a1a1aa',
          }}
        >
          <span>
            New here?{' '}
            <Link href="/christmas/register" style={{ color: '#ff5a00', fontWeight: 700 }}>
              Register
            </Link>
          </span>
          <Link href="/" style={{ color: '#71717a', fontSize: '0.8rem' }}>
            ← daoz360.ai
          </Link>
        </div>
      </div>
    </div>
  );
}
