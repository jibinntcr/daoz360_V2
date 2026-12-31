'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { AnimatedYearBadge } from '@/components/christmas/AnimatedYearBadge';

interface AnalyticsData {
  total_registered: number;
  active_players: number;
  deactivated_players: number;
  is_even_active: boolean;
  can_start_play?: boolean;
  played: number;
  not_played: number;
  pairings_count: number;
  gift_received: number;
  gift_not_received: number;
  gift_sent?: number;
  gift_not_sent?: number;
  game_started: boolean;
  puzzle_enabled?: boolean;
  started_at: string | null;
  logs_count: number;
}

interface AdminUserRow {
  id: string;
  name: string;
  phone: string;
  email: string;
  delivery_address: string;
  city: string;
  state: string;
  department: string;
  wishlist: string;
  is_active: boolean;
  has_played: boolean;
  friend_name: string | null;
  friend_phone: string | null;
  friend_email: string | null;
  paired_at: string | null;
  gift_received: boolean;
  gift_photo_url: string | null;
  gift_note: string;
  gift_received_at: string | null;
  gift_sent?: boolean;
  gift_sent_photo_url?: string | null;
  gift_sent_note?: string;
  gift_sent_at?: string | null;
  score?: number;
  puzzle_solved?: boolean;
  created_at: string;
}

interface PairingRow {
  hero: string;
  hero_phone: string;
  hero_email?: string;
  friend: string;
  friend_phone: string;
  friend_email?: string;
  friend_address?: string;
  is_mutual?: boolean;
  paired_at: string | null;
}

interface LogRow {
  id: string;
  user_name: string;
  action: string;
  details: string;
  timestamp: string;
}

export default function ChristmasAdminPage() {
  const [checkingAuth, setCheckingAuth] = useState(true);
  const [isAuthed, setIsAuthed] = useState(false);

  // Admin Login Form State (right on /christmas/admin)
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [loginBusy, setLoginBusy] = useState(false);
  const [loginError, setLoginError] = useState<string | null>(null);

  // Console Data State
  const [analytics, setAnalytics] = useState<AnalyticsData | null>(null);
  const [users, setUsers] = useState<AdminUserRow[]>([]);
  const [pairings, setPairings] = useState<PairingRow[]>([]);
  const [logs, setLogs] = useState<LogRow[]>([]);
  const [search, setSearch] = useState('');
  const [pairSearch, setPairSearch] = useState('');
  const [giftFilter, setGiftFilter] = useState<'all' | 'received' | 'not_received' | 'sent' | 'not_sent'>('all');
  const [banner, setBanner] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [busyAction, setBusyAction] = useState(false);

  // Inline edit state
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState('');
  const [editEmail, setEditEmail] = useState('');
  const [editPhone, setEditPhone] = useState('');
  const [editAddress, setEditAddress] = useState('');
  const [editGiftReceived, setEditGiftReceived] = useState(false);
  const [togglingGiftId, setTogglingGiftId] = useState<string | null>(null);

  // Modal states
  const [resetTarget, setResetTarget] = useState<AdminUserRow | null>(null);
  const [resetPasswordVal, setResetPasswordVal] = useState('123456');
  const [deleteTarget, setDeleteTarget] = useState<AdminUserRow | null>(null);
  const [photoPreview, setPhotoPreview] = useState<{
    user: AdminUserRow;
    kind: 'received' | 'sent';
  } | null>(null);
  const [showLogs, setShowLogs] = useState(false);

  // Toast
  const [toastText, setToastText] = useState<string | null>(null);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const notify = useCallback((msg: string) => {
    setToastText(msg);
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => setToastText(null), 3200);
  }, []);

  const getAuthHeaders = useCallback((): Record<string, string> => {
    const token =
      typeof window !== 'undefined' ? window.localStorage.getItem('xmas_token') : null;
    return token ? { Authorization: `Bearer ${token}` } : {};
  }, []);

  const loadAll = useCallback(async () => {
    try {
      const headers = getAuthHeaders();
      const [aRes, uRes, pRes, lRes] = await Promise.all([
        fetch('/api/christmas/admin/analytics', { headers, cache: 'no-store' }),
        fetch('/api/christmas/admin/users', { headers, cache: 'no-store' }),
        fetch('/api/christmas/admin/pairings', { headers, cache: 'no-store' }),
        fetch('/api/christmas/admin/logs', { headers, cache: 'no-store' }),
      ]);

      if (aRes.status === 401 || aRes.status === 403) {
        setIsAuthed(false);
        setCheckingAuth(false);
        return;
      }

      const [aData, uData, pData, lData] = await Promise.all([
        aRes.json(),
        uRes.json(),
        pRes.json(),
        lRes.json(),
      ]);

      setAnalytics(aData);
      setUsers(Array.isArray(uData) ? uData : []);
      setPairings(Array.isArray(pData) ? pData : []);
      setLogs(Array.isArray(lData) ? lData : []);
      setIsAuthed(true);
      setCheckingAuth(false);
    } catch {
      setBanner({ type: 'error', text: 'Failed to load admin dashboard data.' });
      setCheckingAuth(false);
    }
  }, [getAuthHeaders]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const handleAdminLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError(null);
    setLoginBusy(true);
    try {
      const res = await fetch('/api/christmas/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          phone: username.trim(),
          password,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setLoginError(data.message || 'Invalid admin username or password.');
        return;
      }
      const isAdmin = Boolean(data.user?.isAdmin ?? data.is_admin);
      if (!isAdmin) {
        await fetch('/api/christmas/logout', { method: 'POST' });
        setLoginError('This portal is restricted to Admin accounts only.');
        return;
      }
      if (typeof window !== 'undefined' && data.token) {
        window.localStorage.setItem('xmas_token', data.token);
        window.localStorage.setItem('xmas_is_admin', 'true');
      }
      setPassword('');
      setIsAuthed(true);
      notify('Signed in to Organizer Console.');
      await loadAll();
    } catch {
      setLoginError('Network error. Please try again.');
    } finally {
      setLoginBusy(false);
    }
  };

  const handleAdminLogout = async () => {
    await fetch('/api/christmas/logout', { method: 'POST' });
    if (typeof window !== 'undefined') {
      window.localStorage.removeItem('xmas_token');
      window.localStorage.removeItem('xmas_is_admin');
    }
    setIsAuthed(false);
    setAnalytics(null);
    setUsers([]);
    setPairings([]);
    setLogs([]);
    notify('Signed out of Organizer Console.');
  };

  const handleTogglePlay = async (nextState: boolean) => {
    setBusyAction(true);
    setBanner(null);
    try {
      const res = await fetch('/api/christmas/admin/start-play', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...getAuthHeaders() },
        body: JSON.stringify({ gameStarted: nextState }),
      });
      const data = await res.json();
      if (!res.ok) {
        setBanner({ type: 'error', text: data.message || 'Could not update game status.' });
      } else {
        setBanner({ type: 'success', text: data.message });
        notify(data.message);
        await loadAll();
      }
    } catch {
      setBanner({ type: 'error', text: 'Network error while updating game status.' });
    }
    setBusyAction(false);
  };

  const handleTogglePuzzle = async (nextEnabled: boolean) => {
    setBusyAction(true);
    setBanner(null);
    try {
      const res = await fetch('/api/christmas/admin/puzzle-toggle', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...getAuthHeaders() },
        body: JSON.stringify({ puzzleEnabled: nextEnabled }),
      });
      const data = await res.json();
      if (!res.ok) {
        setBanner({ type: 'error', text: data.message || 'Could not update puzzle visibility.' });
      } else {
        setBanner({ type: 'success', text: data.message });
        notify(data.message);
        await loadAll();
      }
    } catch {
      setBanner({ type: 'error', text: 'Network error while toggling puzzle.' });
    }
    setBusyAction(false);
  };

  const handleSaveEdit = async (id: string) => {
    setBusyAction(true);
    setBanner(null);
    try {
      const res = await fetch(`/api/christmas/admin/users/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', ...getAuthHeaders() },
        body: JSON.stringify({
          name: editName,
          email: editEmail,
          phone: editPhone,
          deliveryAddress: editAddress,
          giftReceived: editGiftReceived,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setBanner({ type: 'error', text: data.message || 'Failed to update user.' });
      } else {
        setEditingId(null);
        setBanner({ type: 'success', text: data.message });
        notify('Player updated.');
        await loadAll();
      }
    } catch {
      setBanner({ type: 'error', text: 'Network error updating user.' });
    }
    setBusyAction(false);
  };

  const handleToggleGiftReceived = async (u: AdminUserRow, nextReceived: boolean) => {
    setTogglingGiftId(u.id);
    setBanner(null);
    // Optimistically update row so checkbox feels instant
    setUsers((prev) =>
      prev.map((row) =>
        row.id === u.id
          ? {
              ...row,
              gift_received: nextReceived,
              gift_received_at: nextReceived
                ? row.gift_received_at || new Date().toISOString()
                : null,
            }
          : row
      )
    );
    try {
      const res = await fetch(`/api/christmas/admin/users/${u.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', ...getAuthHeaders() },
        body: JSON.stringify({ giftReceived: nextReceived }),
      });
      const data = await res.json();
      if (!res.ok) {
        setBanner({ type: 'error', text: data.message || 'Failed to update gift status.' });
        await loadAll();
      } else {
        notify(data.message || (nextReceived ? 'Marked as Gift Received.' : 'Marked as Not Received.'));
        await loadAll();
      }
    } catch {
      setBanner({ type: 'error', text: 'Network error updating gift status.' });
      await loadAll();
    }
    setTogglingGiftId(null);
  };

  const handleToggleUserActive = async (u: AdminUserRow) => {
    setBusyAction(true);
    setBanner(null);
    try {
      const res = await fetch(`/api/christmas/admin/users/${u.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', ...getAuthHeaders() },
        body: JSON.stringify({ isActive: !u.is_active }),
      });
      const data = await res.json();
      if (!res.ok) {
        setBanner({ type: 'error', text: data.message || 'Failed to update player status.' });
      } else {
        setBanner({ type: 'success', text: data.message });
        notify(data.message);
        await loadAll();
      }
    } catch {
      setBanner({ type: 'error', text: 'Network error updating player status.' });
    }
    setBusyAction(false);
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setBusyAction(true);
    setBanner(null);
    try {
      const res = await fetch(`/api/christmas/admin/users/${deleteTarget.id}`, {
        method: 'DELETE',
        headers: getAuthHeaders(),
      });
      const data = await res.json();
      if (!res.ok) {
        setBanner({ type: 'error', text: data.message || 'Failed to delete user.' });
      } else {
        setBanner({ type: 'success', text: data.message });
        notify('Player deleted.');
        setDeleteTarget(null);
        await loadAll();
      }
    } catch {
      setBanner({ type: 'error', text: 'Network error deleting user.' });
    }
    setBusyAction(false);
  };

  const handleConfirmResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!resetTarget) return;
    setBusyAction(true);
    setBanner(null);
    try {
      const res = await fetch(`/api/christmas/admin/users/${resetTarget.id}/reset-password`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...getAuthHeaders() },
        body: JSON.stringify({ password: resetPasswordVal.trim() || '123456' }),
      });
      const data = await res.json();
      if (!res.ok) {
        setBanner({ type: 'error', text: data.message || 'Failed to reset password.' });
      } else {
        setBanner({ type: 'success', text: data.message });
        notify('Password reset complete.');
        setResetTarget(null);
        setResetPasswordVal('123456');
        await loadAll();
      }
    } catch {
      setBanner({ type: 'error', text: 'Network error resetting password.' });
    }
    setBusyAction(false);
  };

  const handleExportExcel = async (
    mode: 'all' | 'paired' | 'gift_received' | 'gift_not_received' | 'gift_sent' | 'gift_not_sent' = 'all',
    searchQuery?: string
  ) => {
    setBusyAction(true);
    setBanner(null);
    try {
      let urlPath = '/api/christmas/admin/export-excel';
      let filename = 'secret_santa_2026_all.xlsx';
      if (mode === 'paired') {
        const cleanQ = (searchQuery || '').trim();
        urlPath = cleanQ
          ? `/api/christmas/admin/export-excel?scope=paired&q=${encodeURIComponent(cleanQ)}`
          : '/api/christmas/admin/export-excel?scope=paired';
        filename = cleanQ
          ? 'secret_santa_2026_pairings_filtered.xlsx'
          : 'secret_santa_2026_pairings.xlsx';
      } else if (mode === 'gift_received') {
        urlPath = '/api/christmas/admin/export-excel?giftStatus=received';
        filename = 'secret_santa_2026_gifts_received.xlsx';
      } else if (mode === 'gift_not_received') {
        urlPath = '/api/christmas/admin/export-excel?giftStatus=not_received';
        filename = 'secret_santa_2026_gifts_not_received.xlsx';
      } else if (mode === 'gift_sent') {
        urlPath = '/api/christmas/admin/export-excel?giftStatus=sent';
        filename = 'secret_santa_2026_gifts_sent.xlsx';
      } else if (mode === 'gift_not_sent') {
        urlPath = '/api/christmas/admin/export-excel?giftStatus=not_sent';
        filename = 'secret_santa_2026_gifts_not_sent.xlsx';
      }

      const res = await fetch(urlPath, { headers: getAuthHeaders() });
      if (!res.ok) {
        setBanner({ type: 'error', text: 'Failed to export Excel workbook.' });
        setBusyAction(false);
        return;
      }
      const blob = await res.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(url);
      notify(`Exported ${filename}`);
    } catch {
      setBanner({ type: 'error', text: 'Network error while exporting Excel.' });
    }
    setBusyAction(false);
  };

  const giftReceivedCount = users.filter((u) => u.gift_received).length;
  const giftNotReceivedCount = users.length - giftReceivedCount;
  const giftSentCount = users.filter((u) => Boolean(u.gift_sent)).length;
  const giftNotSentCount = users.length - giftSentCount;

  const filteredUsers = users.filter((u) => {
    if (giftFilter === 'received' && !u.gift_received) return false;
    if (giftFilter === 'not_received' && u.gift_received) return false;
    if (giftFilter === 'sent' && !u.gift_sent) return false;
    if (giftFilter === 'not_sent' && u.gift_sent) return false;
    const q = search.trim().toLowerCase();
    if (!q) return true;
    const filteredPairings = pairings.filter((p) => {
    const q = pairSearch.trim().toLowerCase();
    if (!q) return true;
    return (
      p.hero.toLowerCase().includes(q) ||
      (p.hero_email || '').toLowerCase().includes(q) ||
      (p.hero_phone || '').toLowerCase().includes(q) ||
      p.friend.toLowerCase().includes(q) ||
      (p.friend_email || '').toLowerCase().includes(q) ||
      (p.friend_phone || '').toLowerCase().includes(q) ||
      (p.friend_address || '').toLowerCase().includes(q)
    );
  });

  return (
      u.name.toLowerCase().includes(q) ||
      (u.email || '').toLowerCase().includes(q) ||
      (u.phone || '').toLowerCase().includes(q) ||
      (u.delivery_address || '').toLowerCase().includes(q) ||
      (u.city || '').toLowerCase().includes(q) ||
      (u.state || '').toLowerCase().includes(q) ||
      (u.friend_name || '').toLowerCase().includes(q) ||
      (u.gift_note || '').toLowerCase().includes(q)
    );
  });

  const filteredPairings = pairings.filter((p) => {
    const q = pairSearch.trim().toLowerCase();
    if (!q) return true;
    return (
      p.hero.toLowerCase().includes(q) ||
      (p.hero_email || '').toLowerCase().includes(q) ||
      (p.hero_phone || '').toLowerCase().includes(q) ||
      p.friend.toLowerCase().includes(q) ||
      (p.friend_email || '').toLowerCase().includes(q) ||
      (p.friend_phone || '').toLowerCase().includes(q) ||
      (p.friend_address || '').toLowerCase().includes(q)
    );
  });

  return (
    <>
      {/* Luxury Floating Champagne & Evergreen Admin Header */}
      <div className="lux-hdr-outer">
        <div className="lux-hdr-card">
          <header className="lux-hdr-inner">
            <Link href="/secret-santa-2026" className="lux-hdr-brand" aria-label="Go to Secret Santa 2026 Home">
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
            </Link>

            <div className="admin-top-nav">
              <Link href="/secret-santa-2026" className="lux-hdr-pill" style={{ textDecoration: 'none' }}>
                ← Public Page
              </Link>
              {isAuthed ? (
                <button
                  type="button"
                  onClick={handleAdminLogout}
                  className="lux-hdr-pill"
                  style={{ color: 'var(--crimson)' }}
                >
                  Sign out
                </button>
              ) : null}
            </div>
          </header>
        </div>
      </div>

      <main>
        {checkingAuth ? (
          <section className="card" style={{ maxWidth: 460, margin: '48px auto 0', textAlign: 'center' }}>
            <span className="small-title">Organizer Console</span>
            <h2>Verifying Admin Session...</h2>
          </section>
        ) : !isAuthed ? (
          /* ================= DEDICATED ADMIN LOGIN ON /christmas/admin ================= */
          <section className="card" style={{ maxWidth: 460, margin: '48px auto 0' }}>
            <span className="small-title">Restricted Access</span>
            <h2>Organizer Login</h2>
            <p style={{ color: 'var(--muted)', marginBottom: 12 }}>
              Sign in to manage Secret Santa 2026 participants, start play, view pairings, and
              export Excel reports.
            </p>

            {loginError ? (
              <div className="alert-error" role="alert">
                {loginError}
              </div>
            ) : null}

            <form onSubmit={handleAdminLogin} className="form-stack">
              <div className="field-card">
                <label htmlFor="adm-username">
                  ADMIN USERNAME <span className="req">*</span>
                </label>
                <input
                  id="adm-username"
                  type="text"
                  required
                  autoComplete="username"
                  placeholder="admin"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  className="field-input"
                />
              </div>

              <div className="field-card">
                <label htmlFor="adm-password">
                  PASSWORD <span className="req">*</span>
                </label>
                <input
                  id="adm-password"
                  type="password"
                  required
                  autoComplete="current-password"
                  placeholder="Enter admin password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="field-input"
                />
              </div>

              <button type="submit" disabled={loginBusy} className="primary full">
                {loginBusy ? 'Signing In...' : 'Sign In to Organizer Console'}
              </button>
            </form>
          </section>
        ) : (
          /* ================= ORGANIZER CONSOLE DASHBOARD ================= */
          <>
            {/* Welcome / Control Header */}
            <section className="dash-welcome-bar">
              <div className="dash-welcome-user">
                <div className="dash-avatar-lg">🛡️</div>
                <div>
                  <h1>Organizer Console · Secret Santa 2026</h1>
                  <p>
                    {analytics?.game_started
                      ? 'Play is currently LIVE! Active players can play the festive games and unwrap their Christmas Friend.'
                      : 'Play is locked in standby. Odd or even groups (2+ active players) are supported — click START PLAY when ready.'}
                  </p>
                </div>
              </div>

              <div className="dash-welcome-actions">
                {analytics?.game_started ? (
                  <button
                    type="button"
                    disabled={busyAction}
                    onClick={() => handleTogglePlay(false)}
                    className="header-btn"
                  >
                    ⏸ Pause / Lock Play
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled={busyAction}
                    onClick={() => handleTogglePlay(true)}
                    className="btn-green-solid"
                  >
                    ▶ START PLAY
                  </button>
                )}
                {analytics?.puzzle_enabled ? (
                  <button
                    type="button"
                    disabled={busyAction}
                    onClick={() => handleTogglePuzzle(false)}
                    className="gold-cta-btn"
                    style={{ minHeight: 44, padding: '10px 16px', fontSize: 13.5 }}
                  >
                    🧩 Santa Puzzle: ON (Hide)
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled={busyAction}
                    onClick={() => handleTogglePuzzle(true)}
                    className="header-btn"
                  >
                    🔒 Enable Santa Puzzle
                  </button>
                )}
                <button
                  type="button"
                  disabled={busyAction}
                  onClick={() => loadAll()}
                  className="header-btn"
                >
                  🔄 Refresh
                </button>
              </div>
            </section>

            {banner ? (
              <div className={banner.type === 'error' ? 'alert-error' : 'alert-success'} role="status">
                {banner.text}
              </div>
            ) : null}

            {/* Analytics KPI Grid */}
            <div className="kpi-grid kpi-grid-4">
              <div className="kpi-card">
                <div className="kpi-top">
                  <span className="kpi-label">Active Players</span>
                  <span
                    className={`status-pill ${
                      (analytics?.can_start_play ?? (analytics?.active_players ?? 0) >= 2)
                        ? 'green'
                        : 'gold'
                    }`}
                  >
                    {(analytics?.can_start_play ?? (analytics?.active_players ?? 0) >= 2)
                      ? 'Ready ✓'
                      : 'Need 2+'}
                  </span>
                </div>
                <div className="kpi-value">
                  {analytics?.active_players ?? 0} Active / {analytics?.total_registered ?? 0} Total
                </div>
                <p className="kpi-sub">
                  {analytics?.deactivated_players ?? 0} deactivated · Odd &amp; even groups
                  supported (no mutual A↔B loops)
                </p>
              </div>

              <div className="kpi-card">
                <div className="kpi-top">
                  <span className="kpi-label">Unwrap Progress</span>
                  <span className="status-pill green">
                    {analytics?.pairings_count ?? 0} Paired
                  </span>
                </div>
                <div className="kpi-value">
                  {analytics?.played ?? 0} Played · {analytics?.not_played ?? 0} Waiting
                </div>
                <p className="kpi-sub">One chance only · Guaranteed zero self-matches</p>
              </div>

              <div className="kpi-card">
                <div className="kpi-top">
                  <span className="kpi-label">Christmas Gift Delivery</span>
                  <span
                    className={`status-pill ${
                      giftNotReceivedCount === 0 && users.length > 0 ? 'green' : 'gold'
                    }`}
                  >
                    {analytics?.gift_received ?? giftReceivedCount} / {analytics?.total_registered ?? users.length} Got Gift
                  </span>
                </div>
                <div className="kpi-value">
                  {analytics?.gift_received ?? giftReceivedCount} Received ·{' '}
                  {analytics?.gift_sent ?? giftSentCount} Sent
                </div>
                <p className="kpi-sub">
                  {analytics?.gift_not_received ?? giftNotReceivedCount} pending receipt · {analytics?.gift_not_sent ?? giftNotSentCount} pending dispatch
                </p>
              </div>

              <div className="kpi-card">
                <div className="kpi-top">
                  <span className="kpi-label">Excel Reports</span>
                  <span className={`status-pill ${analytics?.game_started ? 'green' : 'slate'}`}>
                    {analytics?.game_started ? 'LIVE' : 'LOCKED'}
                  </span>
                </div>
                <div className="admin-action-row" style={{ marginTop: 4 }}>
                  <button
                    type="button"
                    disabled={busyAction}
                    onClick={() => handleExportExcel('all')}
                    className="secondary btn-sm"
                  >
                    ⬇ All + Gifts
                  </button>
                  <button
                    type="button"
                    disabled={busyAction}
                    onClick={() => handleExportExcel('gift_received')}
                    className="secondary btn-sm"
                  >
                    ⬇ Got Gift
                  </button>
                  <button
                    type="button"
                    disabled={busyAction}
                    onClick={() => handleExportExcel('gift_not_received')}
                    className="secondary btn-sm"
                  >
                    ⬇ No Gift
                  </button>
                  <button
                    type="button"
                    disabled={busyAction}
                    onClick={() => handleExportExcel('paired')}
                    className="secondary btn-sm"
                  >
                    ⬇ Paired
                  </button>
                </div>
                <p className="kpi-sub">{analytics?.logs_count ?? 0} logged audit events</p>
              </div>
            </div>

            {/* Players Management Card */}
            <section className="card" style={{ marginTop: 20 }}>
              <div className="heading-row" style={{ marginBottom: 12 }}>
                <div>
                  <span className="small-title">Participant Roster &amp; Gift Tracking</span>
                  <h2>Registered Players ({filteredUsers.length})</h2>
                </div>
                <input
                  type="search"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search by name, email, phone, address..."
                  className="field-input admin-search-input"
                />
              </div>

              {/* Gift Status Filter Bar */}
              <div className="gift-filter-bar" role="group" aria-label="Filter by Christmas gift status">
                <button
                  type="button"
                  onClick={() => setGiftFilter('all')}
                  className={`gift-filter-pill ${giftFilter === 'all' ? 'active' : ''}`}
                >
                  All Participants ({users.length})
                </button>
                <button
                  type="button"
                  onClick={() => setGiftFilter('received')}
                  className={`gift-filter-pill ${giftFilter === 'received' ? 'active green' : ''}`}
                >
                  🎁 Gift Received ({giftReceivedCount})
                </button>
                <button
                  type="button"
                  onClick={() => setGiftFilter('not_received')}
                  className={`gift-filter-pill ${giftFilter === 'not_received' ? 'active crimson' : ''}`}
                >
                  ⏳ Did Not Get Gift ({giftNotReceivedCount})
                </button>
                <button
                  type="button"
                  onClick={() => setGiftFilter('sent')}
                  className={`gift-filter-pill ${giftFilter === 'sent' ? 'active green' : ''}`}
                >
                  📦 Gift Sent ({giftSentCount})
                </button>
                <button
                  type="button"
                  onClick={() => setGiftFilter('not_sent')}
                  className={`gift-filter-pill ${giftFilter === 'not_sent' ? 'active crimson' : ''}`}
                >
                  ⏳ Not Sent Yet ({giftNotSentCount})
                </button>
                <button
                  type="button"
                  disabled={busyAction}
                  onClick={() =>
                    handleExportExcel(
                      giftFilter === 'received'
                        ? 'gift_received'
                        : giftFilter === 'not_received'
                          ? 'gift_not_received'
                          : giftFilter === 'sent'
                            ? 'gift_sent'
                            : giftFilter === 'not_sent'
                              ? 'gift_not_sent'
                              : 'all'
                    )
                  }
                  className="gold-outline-btn btn-sm"
                  style={{ marginLeft: 'auto' }}
                >
                  ⬇ Export Filtered Excel
                </button>
              </div>

              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>Name</th>
                      <th>Email</th>
                      <th>Phone</th>
                      <th>Delivery Address</th>
                      <th>Status</th>
                      <th>Game</th>
                      <th>Christmas Friend</th>
                      <th>Christmas Gift</th>
                      <th>Score</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredUsers.length === 0 ? (
                      <tr>
                        <td colSpan={10} style={{ textAlign: 'center', color: 'var(--muted)', padding: 24 }}>
                          No participants match this filter.
                        </td>
                      </tr>
                    ) : (
                      filteredUsers.map((u) => {
                        const isEditing = editingId === u.id;
                        const filteredPairings = pairings.filter((p) => {
    const q = pairSearch.trim().toLowerCase();
    if (!q) return true;
    return (
      p.hero.toLowerCase().includes(q) ||
      (p.hero_email || '').toLowerCase().includes(q) ||
      (p.hero_phone || '').toLowerCase().includes(q) ||
      p.friend.toLowerCase().includes(q) ||
      (p.friend_email || '').toLowerCase().includes(q) ||
      (p.friend_phone || '').toLowerCase().includes(q) ||
      (p.friend_address || '').toLowerCase().includes(q)
    );
  });

  return (
                          <tr key={u.id}>
                            <td>
                              {isEditing ? (
                                <input
                                  type="text"
                                  value={editName}
                                  onChange={(e) => setEditName(e.target.value)}
                                  className="field-input"
                                  style={{ padding: '6px 10px', fontSize: 13.5, minWidth: 140 }}
                                />
                              ) : (
                                <strong>{u.name}</strong>
                              )}
                            </td>
                            <td>
                              {isEditing ? (
                                <input
                                  type="email"
                                  value={editEmail}
                                  onChange={(e) => setEditEmail(e.target.value)}
                                  className="field-input"
                                  style={{ padding: '6px 10px', fontSize: 13.5, minWidth: 180 }}
                                />
                              ) : (
                                u.email || <span style={{ color: 'var(--muted)' }}>—</span>
                              )}
                            </td>
                            <td>
                              {isEditing ? (
                                <input
                                  type="text"
                                  value={editPhone}
                                  onChange={(e) => setEditPhone(e.target.value)}
                                  className="field-input"
                                  style={{ padding: '6px 10px', fontSize: 13.5, minWidth: 120 }}
                                />
                              ) : (
                                u.phone || <span style={{ color: 'var(--muted)' }}>—</span>
                              )}
                            </td>
                            <td style={{ maxWidth: 240, whiteSpace: 'normal', fontSize: 13 }}>
                              {isEditing ? (
                                <input
                                  type="text"
                                  value={editAddress}
                                  onChange={(e) => setEditAddress(e.target.value)}
                                  className="field-input"
                                  style={{ padding: '6px 10px', fontSize: 13.5, minWidth: 200 }}
                                />
                              ) : u.delivery_address ? (
                                <span title={u.delivery_address}>
                                  {u.delivery_address.length > 58
                                    ? `${u.delivery_address.slice(0, 58)}…`
                                    : u.delivery_address}
                                </span>
                              ) : (
                                <span style={{ color: 'var(--muted)' }}>—</span>
                              )}
                            </td>
                            <td>
                              <span className={`status-pill ${u.is_active ? 'green' : 'slate'}`}>
                                {u.is_active ? 'Active' : 'Inactive'}
                              </span>
                            </td>
                            <td>
                              <span className={`status-pill ${u.has_played ? 'green' : 'gold'}`}>
                                {u.has_played ? 'Played' : 'Waiting'}
                              </span>
                            </td>
                            <td>
                              {u.friend_name ? (
                                <span>
                                  <strong>{u.friend_name}</strong>{' '}
                                  <span style={{ color: 'var(--muted)', fontSize: 12.5 }}>
                                    ({u.friend_phone})
                                  </span>
                                </span>
                              ) : (
                                <span style={{ color: 'var(--muted)' }}>—</span>
                              )}
                            </td>
                            <td>
                              <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                                <label
                                  style={{
                                    display: 'inline-flex',
                                    alignItems: 'center',
                                    gap: 8,
                                    cursor: togglingGiftId === u.id ? 'wait' : 'pointer',
                                    fontSize: 13,
                                    fontWeight: 600,
                                    userSelect: 'none',
                                  }}
                                >
                                  <input
                                    type="checkbox"
                                    checked={isEditing ? editGiftReceived : Boolean(u.gift_received)}
                                    disabled={togglingGiftId === u.id || (busyAction && !isEditing)}
                                    aria-label={`Gift received for ${u.name}`}
                                    onChange={(e) => {
                                      const checked = e.target.checked;
                                      if (isEditing) {
                                        setEditGiftReceived(checked);
                                      } else {
                                        void handleToggleGiftReceived(u, checked);
                                      }
                                    }}
                                    style={{
                                      width: 17,
                                      height: 17,
                                      accentColor: '#166534',
                                      cursor: 'pointer',
                                    }}
                                  />
                                  <span
                                    className={`status-pill ${
                                      (isEditing ? editGiftReceived : u.gift_received)
                                        ? 'green'
                                        : 'red'
                                    }`}
                                  >
                                    {(isEditing ? editGiftReceived : u.gift_received)
                                      ? '🎁 Received'
                                      : '⏳ Not Received'}
                                  </span>
                                </label>
                                {u.gift_photo_url ? (
                                  <div className="admin-action-row" style={{ gap: 6 }}>
                                    <button
                                      type="button"
                                      onClick={() => setPhotoPreview({ user: u, kind: 'received' })}
                                      className="secondary btn-sm"
                                    >
                                      📷 Recv Photo
                                    </button>
                                  </div>
                                ) : null}
                                {u.gift_sent ? (
                                  <div className="admin-action-row" style={{ gap: 6 }}>
                                    <span className="status-pill green">📦 Sent</span>
                                    {u.gift_sent_photo_url ? (
                                      <button
                                        type="button"
                                        onClick={() => setPhotoPreview({ user: u, kind: 'sent' })}
                                        className="secondary btn-sm"
                                      >
                                        📷 Sent Photo
                                      </button>
                                    ) : null}
                                  </div>
                                ) : (
                                  <span className="status-pill slate">⏳ Not Sent</span>
                                )}
                              </div>
                            </td>
                            <td>
                              <strong style={{ color: 'var(--midnight)' }}>
                                🏆 {u.score ?? 0}
                              </strong>
                            </td>
                            <td>
                              <div className="admin-action-row">
                                {isEditing ? (
                                  <>
                                    <button
                                      type="button"
                                      disabled={busyAction}
                                      onClick={() => handleSaveEdit(u.id)}
                                      className="primary btn-sm"
                                    >
                                      Save
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => setEditingId(null)}
                                      className="secondary btn-sm"
                                    >
                                      Cancel
                                    </button>
                                  </>
                                ) : (
                                  <>
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setEditingId(u.id);
                                        setEditName(u.name);
                                        setEditEmail(u.email || '');
                                        setEditPhone(u.phone || '');
                                        setEditAddress(u.delivery_address || '');
                                        setEditGiftReceived(Boolean(u.gift_received));
                                      }}
                                      className="secondary btn-sm"
                                    >
                                      Edit
                                    </button>
                                    <button
                                      type="button"
                                      disabled={busyAction}
                                      onClick={() => handleToggleUserActive(u)}
                                      className="btn-amber-outline btn-sm"
                                    >
                                      {u.is_active ? 'Deactivate' : 'Activate'}
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setResetTarget(u);
                                        setResetPasswordVal('123456');
                                      }}
                                      className="secondary btn-sm"
                                    >
                                      Reset PW
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => setDeleteTarget(u)}
                                      className="btn-danger-outline btn-sm"
                                    >
                                      Delete
                                    </button>
                                  </>
                                )}
                              </div>
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </section>

            {/* Christmas Friend Pairings Table */}
            <section className="card" style={{ marginTop: 20 }}>
              <div className="heading-row" style={{ marginBottom: 12 }}>
                <div>
                  <span className="small-title">Confidential Matches</span>
                  <h2>
                    Secret Santa Pairings ({filteredPairings.length}
                    {pairSearch.trim() ? ` of ${pairings.length}` : ''})
                  </h2>
                </div>
                <div className="admin-pairings-toolbar">
                  <input
                    type="search"
                    value={pairSearch}
                    onChange={(e) => setPairSearch(e.target.value)}
                    placeholder="Search player, friend, email, phone..."
                    className="field-input admin-search-input"
                    aria-label="Search Secret Santa pairings"
                  />
                  <button
                    type="button"
                    disabled={busyAction || pairings.length === 0}
                    onClick={() => handleExportExcel('paired', pairSearch)}
                    className="primary btn-sm"
                  >
                    ⬇ {pairSearch.trim() ? 'Download Filtered Pairings' : 'Download Pairings (.xlsx)'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowLogs((v) => !v)}
                    className="secondary btn-sm"
                  >
                    {showLogs ? 'Hide Logs' : `Activity Logs (${logs.length})`}
                  </button>
                </div>
              </div>

              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>Player</th>
                      <th>Player Contact</th>
                      <th>→ Assigned Friend</th>
                      <th>Friend Contact</th>
                      <th>Friend Address</th>
                      <th>Paired At</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredPairings.length === 0 ? (
                      <tr>
                        <td colSpan={6} style={{ textAlign: 'center', color: 'var(--muted)', padding: 20 }}>
                          {pairings.length === 0
                            ? 'No pairings completed yet.'
                            : 'No pairings match your search filter.'}
                        </td>
                      </tr>
                    ) : (
                      filteredPairings.map((p, idx) => (
                        <tr key={idx}>
                          <td>
                            <strong>{p.hero}</strong>
                          </td>
                          <td>{p.hero_email || p.hero_phone || '—'}</td>
                          <td>
                            <strong style={{ color: 'var(--crimson)' }}>🎄 {p.friend}</strong>
                          </td>
                          <td>{p.friend_email || p.friend_phone || '—'}</td>
                          <td style={{ maxWidth: 220, whiteSpace: 'normal', fontSize: 12.5 }}>
                            {p.friend_address ? (
                              <span title={p.friend_address}>
                                {p.friend_address.length > 52
                                  ? `${p.friend_address.slice(0, 52)}…`
                                  : p.friend_address}
                              </span>
                            ) : (
                              <span style={{ color: 'var(--muted)' }}>—</span>
                            )}
                          </td>
                          <td style={{ color: 'var(--muted)', fontSize: 13 }}>
                            {p.paired_at ? new Date(p.paired_at).toLocaleString() : '—'}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </section>

            {/* Collapsible Activity Logs */}
            {showLogs ? (
              <section className="card" style={{ marginTop: 20 }}>
                <span className="small-title">Audit Trail</span>
                <h2 style={{ marginBottom: 12 }}>Recent Activity Logs ({logs.length})</h2>
                <div className="table-wrap">
                  <table>
                    <thead>
                      <tr>
                        <th>Time</th>
                        <th>User</th>
                        <th>Action</th>
                        <th>Details</th>
                      </tr>
                    </thead>
                    <tbody>
                      {logs.map((l) => (
                        <tr key={l.id}>
                          <td style={{ whiteSpace: 'nowrap', fontSize: 12.5, color: 'var(--muted)' }}>
                            {new Date(l.timestamp).toLocaleString()}
                          </td>
                          <td>
                            <strong>{l.user_name}</strong>
                          </td>
                          <td>
                            <span className="status-pill slate">{l.action}</span>
                          </td>
                          <td style={{ fontSize: 13.5 }}>{l.details}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>
            ) : null}
          </>
        )}
      </main>

      {/* Footer */}
      <footer>
        <div>
          <strong>Secret Santa 2026</strong> · Organizer Console
        </div>
        <div>
          <Link href="/secret-santa-2026" style={{ color: 'var(--muted)', textDecoration: 'none' }}>
            ← Back to Public Secret Santa 2026 Page
          </Link>
        </div>
      </footer>

      {/* Reset Password Modal */}
      {resetTarget ? (
        <div className="cinematic-backdrop" role="dialog" aria-modal="true">
          <div className="modal-card-light">
            <span className="small-title">Reset Player Password</span>
            <h2 style={{ marginBottom: 8 }}>{resetTarget.name}</h2>
            <p style={{ color: 'var(--muted)', fontSize: 14, marginBottom: 14 }}>
              Set a new temporary password for <strong>{resetTarget.phone}</strong>.
            </p>
            <form onSubmit={handleConfirmResetPassword} className="form-stack">
              <div className="field-card">
                <label htmlFor="reset-pw-input">NEW PASSWORD</label>
                <input
                  id="reset-pw-input"
                  type="text"
                  required
                  value={resetPasswordVal}
                  onChange={(e) => setResetPasswordVal(e.target.value)}
                  className="field-input"
                />
              </div>
              <div className="admin-action-row" style={{ justifyContent: 'flex-end' }}>
                <button
                  type="button"
                  onClick={() => setResetTarget(null)}
                  className="secondary"
                >
                  Cancel
                </button>
                <button type="submit" disabled={busyAction} className="primary">
                  {busyAction ? 'Saving...' : 'Confirm Reset'}
                </button>
              </div>
            </form>
          </div>
        </div>
      ) : null}

      {/* Delete Player Modal */}
      {deleteTarget ? (
        <div className="cinematic-backdrop" role="dialog" aria-modal="true">
          <div className="modal-card-light">
            <span className="small-title">Confirm Removal</span>
            <h2 style={{ marginBottom: 8 }}>Delete {deleteTarget.name}?</h2>
            <p style={{ color: 'var(--muted)', fontSize: 14, marginBottom: 18 }}>
              This will permanently remove <strong>{deleteTarget.phone}</strong> from Secret Santa
              2026.
            </p>
            <div className="admin-action-row" style={{ justifyContent: 'flex-end' }}>
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="secondary"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={busyAction}
                onClick={handleConfirmDelete}
                className="primary"
              >
                {busyAction ? 'Deleting...' : 'Delete Player'}
              </button>
            </div>
          </div>
        </div>
      ) : null}

      {/* Gift Photo Preview Modal (Received or Sent) */}
      {photoPreview &&
      (photoPreview.kind === 'sent'
        ? photoPreview.user.gift_sent_photo_url
        : photoPreview.user.gift_photo_url) ? (
        <div
          className="cinematic-backdrop"
          role="dialog"
          aria-modal="true"
          onClick={() => setPhotoPreview(null)}
        >
          <div
            className="modal-card-light gift-modal-card"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="heading-row" style={{ marginBottom: 12 }}>
              <div>
                <span className="small-title">
                  {photoPreview.kind === 'sent'
                    ? 'Christmas Gift Sent / Dispatch Proof'
                    : 'Christmas Gift Received Proof'}
                </span>
                <h2 style={{ margin: '2px 0 0' }}>
                  {photoPreview.kind === 'sent' ? '📦' : '🎁'} {photoPreview.user.name}{' '}
                  <span style={{ fontSize: 14, color: 'var(--muted)', fontWeight: 500 }}>
                    ({photoPreview.user.phone || photoPreview.user.email})
                  </span>
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setPhotoPreview(null)}
                className="secondary btn-sm"
              >
                ✕ Close
              </button>
            </div>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={
                (photoPreview.kind === 'sent'
                  ? photoPreview.user.gift_sent_photo_url
                  : photoPreview.user.gift_photo_url) || ''
              }
              alt={`Christmas gift ${photoPreview.kind} by ${photoPreview.user.name}`}
              className="gift-modal-img"
            />
            {(photoPreview.kind === 'sent'
              ? photoPreview.user.gift_sent_note
              : photoPreview.user.gift_note) ? (
              <div className="gift-note-box" style={{ marginTop: 12 }}>
                <strong>
                  {photoPreview.kind === 'sent' ? 'Dispatch / Courier Note:' : 'Participant Note:'}
                </strong>{' '}
                {photoPreview.kind === 'sent'
                  ? photoPreview.user.gift_sent_note
                  : photoPreview.user.gift_note}
              </div>
            ) : null}
            {(photoPreview.kind === 'sent'
              ? photoPreview.user.gift_sent_at
              : photoPreview.user.gift_received_at) ? (
              <div className="gift-timestamp" style={{ marginTop: 8 }}>
                Uploaded on{' '}
                {new Date(
                  (photoPreview.kind === 'sent'
                    ? photoPreview.user.gift_sent_at
                    : photoPreview.user.gift_received_at) || ''
                ).toLocaleString()}
              </div>
            ) : null}
          </div>
        </div>
      ) : null}

      {toastText ? (
        <div id="toast" role="status" aria-live="polite">
          {toastText}
        </div>
      ) : null}
    </>
  );
}
