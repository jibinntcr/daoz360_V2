'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';

export default function ChristmasRegisterPage() {
  const router = useRouter();
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setSuccess('');
    setSubmitting(true);

    try {
      const res = await fetch('/api/christmas/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, phone, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.message || 'Registration failed.');
        setSubmitting(false);
        return;
      }
      setSuccess(data.message || 'Registered successfully! Redirecting to login...');
      setTimeout(() => {
        router.push('/christmas/login');
      }, 1100);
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
          Operation Christmas Summit
        </div>

        <h1 style={{ fontSize: '1.65rem', fontWeight: 800, marginBottom: '8px' }}>
          Enlist as a Hero
        </h1>
        <p style={{ fontSize: '0.9rem', marginBottom: '24px' }}>
          Register your squad credentials. Once the Admin starts play, capture the mountain to unlock your Christmas Friend!
        </p>

        <form onSubmit={handleSubmit}>
          <div className="xmas-field">
            <label className="xmas-label" htmlFor="xmas-reg-name">
              Full Name
            </label>
            <input
              id="xmas-reg-name"
              className="xmas-input"
              type="text"
              placeholder="e.g. Alex Carter"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
              autoComplete="name"
            />
          </div>

          <div className="xmas-field">
            <label className="xmas-label" htmlFor="xmas-reg-phone">
              Phone Number
            </label>
            <input
              id="xmas-reg-phone"
              className="xmas-input"
              type="tel"
              placeholder="e.g. 9876543210"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              required
              autoComplete="tel"
            />
          </div>

          <div className="xmas-field">
            <label className="xmas-label" htmlFor="xmas-reg-password">
              Password
            </label>
            <input
              id="xmas-reg-password"
              className="xmas-input"
              type="password"
              placeholder="Minimum 4 characters"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              minLength={4}
              autoComplete="new-password"
            />
          </div>

          <button
            type="submit"
            className="xmas-btn xmas-btn-primary"
            disabled={submitting}
            style={{ marginTop: '6px' }}
          >
            {submitting ? 'Enlisting...' : 'Register for Battle'}
          </button>
        </form>

        {error && <div className="xmas-alert-error">{error}</div>}
        {success && <div className="xmas-alert-success">{success}</div>}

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
            Already registered?{' '}
            <Link href="/christmas/login" style={{ color: '#ff5a00', fontWeight: 700 }}>
              Login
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
