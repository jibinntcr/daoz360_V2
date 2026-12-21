'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';

interface AnalyticsData {
  total_registered: number;
  active_players: number;
  deactivated_players: number;
  is_even_active: boolean;
  played: number;
  not_played: number;
  pairings_count: number;
  game_started: boolean;
  started_at: string | null;
  logs_count: number;
}

interface AdminUserRow {
  id: string;
  name: string;
  phone: string;
  is_active: boolean;
  has_played: boolean;
  friend_name: string | null;
  friend_phone: string | null;
  paired_at: string | null;
  created_at: string;
}

interface PairingRow {
  hero: string;
  hero_phone: string;
  friend: string;
  friend_phone: string;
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
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [analytics, setAnalytics] = useState<AnalyticsData | null>(null);
  const [users, setUsers] = useState<AdminUserRow[]>([]);
  const [pairings, setPairings] = useState<PairingRow[]>([]);
  const [logs, setLogs] = useState<LogRow[]>([]);
  const [search, setSearch] = useState('');
  const [banner, setBanner] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [busyAction, setBusyAction] = useState(false);

  // Inline edit state
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState('');
  const [editPhone, setEditPhone] = useState('');

  // Modal states
  const [resetTarget, setResetTarget] = useState<AdminUserRow | null>(null);
  const [resetPasswordVal, setResetPasswordVal] = useState('123456');
  const [deleteTarget, setDeleteTarget] = useState<AdminUserRow | null>(null);
  const [showLogs, setShowLogs] = useState(false);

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
        router.push('/christmas/login');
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
      setLoading(false);
    } catch {
      setBanner({ type: 'error', text: 'Failed to load admin dashboard data.' });
      setLoading(false);
    }
  }, [getAuthHeaders, router]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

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
        await loadAll();
      }
    } catch {
      setBanner({ type: 'error', text: 'Network error while updating game status.' });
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
        body: JSON.stringify({ name: editName, phone: editPhone }),
      });
      const data = await res.json();
      if (!res.ok) {
        setBanner({ type: 'error', text: data.message || 'Failed to update user.' });
      } else {
        setEditingId(null);
        setBanner({ type: 'success', text: data.message });
        await loadAll();
      }
    } catch {
      setBanner({ type: 'error', text: 'Network error updating user.' });
    }
    setBusyAction(false);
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
        setResetTarget(null);
        setResetPasswordVal('123456');
        await loadAll();
      }
    } catch {
      setBanner({ type: 'error', text: 'Network error resetting password.' });
    }
    setBusyAction(false);
  };

  const handleExportExcel = async (scope: 'all' | 'paired' = 'all') => {
    setBusyAction(true);
    setBanner(null);
    try {
      const urlPath =
        scope === 'paired'
          ? '/api/christmas/admin/export-excel?scope=paired'
          : '/api/christmas/admin/export-excel';
      const filename =
        scope === 'paired' ? 'christmas_paired_candidates.xlsx' : 'christmas_friends.xlsx';

      const res = await fetch(urlPath, {
        headers: getAuthHeaders(),
      });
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
      setBanner({ type: 'success', text: `Downloaded ${filename}!` });
      await loadAll();
    } catch {
      setBanner({ type: 'error', text: 'Error downloading Excel file.' });
    }
    setBusyAction(false);
  };

  const handleLogout = async () => {
    await fetch('/api/christmas/logout', { method: 'POST' });
    if (typeof window !== 'undefined') {
      window.localStorage.removeItem('xmas_token');
      window.localStorage.removeItem('xmas_is_admin');
    }
    router.push('/christmas/login');
  };

  const filteredUsers = users.filter((u) => {
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    return u.name.toLowerCase().includes(q) || u.phone.toLowerCase().includes(q);
  });

  if (loading) {
    return (
      <div className="xmas-auth-page">
        <h2 style={{ zIndex: 2 }}>Loading Christmas Admin Command...</h2>
      </div>
    );
  }

  return (
    <div className="xmas-admin-shell">
      <header className="xmas-admin-header">
        <div
          className="xmas-admin-container"
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '12px',
            paddingTop: '16px',
            paddingBottom: '16px',
          }}
        >
          <div>
            <div className="xmas-badge" style={{ marginBottom: '4px' }}>
              <span className="xmas-badge-dot" />
              Admin Command Center
            </div>
            <h1 style={{ fontSize: '1.35rem', fontWeight: 800 }}>
              Christmas Friend Selector Dashboard
            </h1>
          </div>

          <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', alignItems: 'center' }}>
            <Link
              href="/christmas/register"
              className="xmas-btn xmas-btn-ghost"
              style={{ padding: '8px 14px', fontSize: '0.84rem', textDecoration: 'none' }}
            >
              Registration Page
            </Link>
            <button
              type="button"
              className="xmas-btn xmas-btn-ghost"
              style={{ padding: '8px 14px', fontSize: '0.84rem' }}
              onClick={loadAll}
              disabled={busyAction}
            >
              ↻ Refresh
            </button>
            <button
              type="button"
              className="xmas-btn xmas-btn-danger"
              style={{ padding: '8px 14px', fontSize: '0.84rem' }}
              onClick={handleLogout}
            >
              Logout
            </button>
          </div>
        </div>
      </header>

      <main className="xmas-admin-container">
        {banner && (
          <div
            className={banner.type === 'success' ? 'xmas-alert-success' : 'xmas-alert-error'}
            style={{
              marginTop: '20px',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
            }}
          >
            <span>{banner.text}</span>
            <button
              type="button"
              onClick={() => setBanner(null)}
              style={{ color: 'inherit', fontWeight: 700, padding: '0 6px' }}
            >
              ✕
            </button>
          </div>
        )}

        {/* 1. Analytics Cards */}
        {analytics && (
          <section className="xmas-stat-grid" aria-label="Game Analytics">
            <div className="xmas-stat-card">
              <div style={{ fontSize: '0.78rem', color: '#a1a1aa', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
                Active Players (Even Required)
              </div>
              <div style={{ display: 'flex', alignItems: 'baseline', gap: '10px', marginTop: '6px' }}>
                <span
                  style={{
                    fontSize: '2.1rem',
                    fontWeight: 800,
                    color: analytics.is_even_active ? '#22c55e' : '#ffb000',
                  }}
                >
                  {analytics.active_players}
                </span>
                <span style={{ fontSize: '0.8rem', color: '#a1a1aa' }}>
                  / {analytics.total_registered} registered
                  {analytics.deactivated_players > 0
                    ? ` (${analytics.deactivated_players} deactivated)`
                    : ''}
                </span>
              </div>
              <div
                style={{
                  fontSize: '0.74rem',
                  marginTop: '4px',
                  color: analytics.is_even_active ? '#86efac' : '#fca5a5',
                }}
              >
                {analytics.active_players < 2
                  ? 'Need at least 2 active players'
                  : analytics.active_players % 2 === 0
                    ? '✓ Even count — Ready to start'
                    : '⚠ Odd count — Deactivate 1 player'}
              </div>
            </div>

            <div className="xmas-stat-card">
              <div style={{ fontSize: '0.78rem', color: '#a1a1aa', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
                Played (Paired)
              </div>
              <div style={{ fontSize: '2.1rem', fontWeight: 800, color: '#22c55e', marginTop: '6px' }}>
                {analytics.played}
              </div>
            </div>

            <div className="xmas-stat-card">
              <div style={{ fontSize: '0.78rem', color: '#a1a1aa', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
                Not Played Yet
              </div>
              <div style={{ fontSize: '2.1rem', fontWeight: 800, color: '#ffb000', marginTop: '6px' }}>
                {analytics.not_played}
              </div>
            </div>

            <div className="xmas-stat-card">
              <div style={{ fontSize: '0.78rem', color: '#a1a1aa', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
                Game Status
              </div>
              <div
                style={{
                  fontSize: '1.45rem',
                  fontWeight: 800,
                  marginTop: '10px',
                  color: analytics.game_started ? '#22c55e' : '#f87171',
                }}
              >
                {analytics.game_started ? '● STARTED' : '○ NOT STARTED'}
              </div>
              {analytics.started_at && (
                <div style={{ fontSize: '0.74rem', color: '#71717a', marginTop: '4px' }}>
                  Opened: {new Date(analytics.started_at).toLocaleString()}
                </div>
              )}
            </div>
          </section>
        )}

        {/* 2. Big START PLAY & Export Action Bar */}
        <section
          className="xmas-panel"
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '16px',
            borderColor: analytics?.game_started
              ? 'rgba(34, 197, 94, 0.4)'
              : 'rgba(255, 90, 0, 0.45)',
          }}
        >
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap', alignItems: 'center' }}>
              <button
                type="button"
                className="xmas-btn xmas-btn-green"
                style={{ padding: '16px 28px', fontSize: '1.05rem', letterSpacing: '0.02em' }}
                onClick={() => handleTogglePlay(true)}
                disabled={
                  busyAction ||
                  Boolean(analytics?.game_started) ||
                  !analytics?.is_even_active
                }
              >
                {analytics?.game_started
                  ? '✓ GAME STARTED — Open for All Active Players'
                  : '▶ START PLAY (Open Game for Active Players)'}
              </button>

              {analytics?.game_started && (
                <button
                  type="button"
                  className="xmas-btn xmas-btn-ghost"
                  style={{ padding: '12px 16px', fontSize: '0.85rem' }}
                  onClick={() => handleTogglePlay(false)}
                  disabled={busyAction}
                >
                  Pause Entry
                </button>
              )}
            </div>

            {analytics && !analytics.game_started && !analytics.is_even_active && (
              <div style={{ fontSize: '0.84rem', color: '#fcd34d', fontWeight: 600 }}>
                ⚠{' '}
                {analytics.active_players < 2
                  ? `At least 2 active players are required to start (currently ${analytics.active_players}).`
                  : `Odd number of active players (${analytics.active_players}). Only even numbers participate — deactivate 1 player below or wait for 1 more registration.`}
              </div>
            )}
          </div>

          <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
            <button
              type="button"
              className="xmas-btn xmas-btn-blue"
              onClick={() => handleExportExcel('all')}
              disabled={busyAction}
            >
              ⬇ Export All Data (.xlsx)
            </button>
            <button
              type="button"
              className="xmas-btn xmas-btn-ghost"
              onClick={() => setShowLogs((prev) => !prev)}
            >
              {showLogs ? 'Hide Activity Logs' : `Activity Logs (${logs.length})`}
            </button>
          </div>
        </section>

        {/* 3. User Management Table */}
        <section className="xmas-panel">
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: '12px',
              marginBottom: '18px',
            }}
          >
            <div>
              <h2 style={{ fontSize: '1.2rem', fontWeight: 800 }}>Registered Users</h2>
              <p style={{ fontSize: '0.84rem', marginTop: '2px' }}>
                Edit player name/phone, reset password, or remove accounts.
              </p>
            </div>
            <input
              className="xmas-input"
              style={{ maxWidth: '280px', padding: '9px 12px' }}
              placeholder="Search name or phone..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <div className="xmas-table-wrap">
            <table className="xmas-table">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Phone</th>
                  <th>Status</th>
                  <th>Christmas Friend</th>
                  <th>Registered</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredUsers.length === 0 ? (
                  <tr>
                    <td colSpan={6} style={{ textAlign: 'center', color: '#71717a', padding: '28px' }}>
                      No registered players yet.
                    </td>
                  </tr>
                ) : (
                  filteredUsers.map((u) => (
                    <tr key={u.id} style={{ opacity: u.is_active ? 1 : 0.6 }}>
                      <td>
                        {editingId === u.id ? (
                          <input
                            className="xmas-input"
                            style={{ padding: '7px 10px', minWidth: '150px' }}
                            value={editName}
                            onChange={(e) => setEditName(e.target.value)}
                          />
                        ) : (
                          <div>
                            <strong style={{ color: '#ffffff' }}>{u.name}</strong>
                            {!u.is_active && (
                              <span
                                style={{
                                  marginLeft: '8px',
                                  padding: '2px 7px',
                                  borderRadius: '9999px',
                                  fontSize: '0.68rem',
                                  fontWeight: 700,
                                  background: 'rgba(239, 68, 68, 0.18)',
                                  color: '#fca5a5',
                                }}
                              >
                                Deactivated
                              </span>
                            )}
                          </div>
                        )}
                      </td>
                      <td>
                        {editingId === u.id ? (
                          <input
                            className="xmas-input"
                            style={{ padding: '7px 10px', minWidth: '130px' }}
                            value={editPhone}
                            onChange={(e) => setEditPhone(e.target.value)}
                          />
                        ) : (
                          u.phone
                        )}
                      </td>
                      <td>
                        <span
                          style={{
                            display: 'inline-block',
                            padding: '3px 10px',
                            borderRadius: '9999px',
                            fontSize: '0.75rem',
                            fontWeight: 700,
                            background: u.has_played
                              ? 'rgba(34, 197, 94, 0.16)'
                              : 'rgba(255, 176, 0, 0.14)',
                            color: u.has_played ? '#86efac' : '#fcd34d',
                          }}
                        >
                          {u.has_played ? 'Played' : 'Not Played'}
                        </span>
                      </td>
                      <td>
                        {u.friend_name ? (
                          <span>
                            <strong style={{ color: '#ff5a00' }}>{u.friend_name}</strong>{' '}
                            <span style={{ color: '#71717a', fontSize: '0.8rem' }}>
                              ({u.friend_phone})
                            </span>
                          </span>
                        ) : (
                          <span style={{ color: '#52525b' }}>—</span>
                        )}
                      </td>
                      <td style={{ fontSize: '0.8rem', color: '#a1a1aa' }}>
                        {new Date(u.created_at).toLocaleString()}
                      </td>
                      <td>
                        <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                          {editingId === u.id ? (
                            <>
                              <button
                                type="button"
                                className="xmas-btn xmas-btn-green"
                                style={{ padding: '6px 12px', fontSize: '0.78rem' }}
                                onClick={() => handleSaveEdit(u.id)}
                                disabled={busyAction}
                              >
                                Save
                              </button>
                              <button
                                type="button"
                                className="xmas-btn xmas-btn-ghost"
                                style={{ padding: '6px 12px', fontSize: '0.78rem' }}
                                onClick={() => setEditingId(null)}
                              >
                                Cancel
                              </button>
                            </>
                          ) : (
                            <>
                              <button
                                type="button"
                                className="xmas-btn xmas-btn-ghost"
                                style={{
                                  padding: '6px 11px',
                                  fontSize: '0.78rem',
                                  borderColor: u.is_active ? '#52525b' : '#16a34a',
                                  color: u.is_active ? '#fcd34d' : '#86efac',
                                }}
                                onClick={() => handleToggleUserActive(u)}
                                disabled={busyAction || u.has_played}
                                title={
                                  u.has_played
                                    ? 'Already played'
                                    : u.is_active
                                      ? 'Deactivate player to keep an even player count'
                                      : 'Re-activate player for this round'
                                }
                              >
                                {u.is_active ? 'Deactivate' : 'Activate'}
                              </button>
                              <button
                                type="button"
                                className="xmas-btn xmas-btn-ghost"
                                style={{ padding: '6px 11px', fontSize: '0.78rem' }}
                                onClick={() => {
                                  setEditingId(u.id);
                                  setEditName(u.name);
                                  setEditPhone(u.phone);
                                }}
                              >
                                Edit
                              </button>
                              <button
                                type="button"
                                className="xmas-btn xmas-btn-amber"
                                style={{ padding: '6px 11px', fontSize: '0.78rem' }}
                                onClick={() => {
                                  setResetTarget(u);
                                  setResetPasswordVal('123456');
                                }}
                              >
                                Reset Pass
                              </button>
                              <button
                                type="button"
                                className="xmas-btn xmas-btn-danger"
                                style={{ padding: '6px 11px', fontSize: '0.78rem' }}
                                onClick={() => setDeleteTarget(u)}
                              >
                                Delete
                              </button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </section>

        {/* 4. Christmas Friend Pairings */}
        <section className="xmas-panel">
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: '12px',
              marginBottom: '16px',
            }}
          >
            <div>
              <h2 style={{ fontSize: '1.2rem', fontWeight: 800, marginBottom: '4px' }}>
                Christmas Friend Pairings ({pairings.length})
              </h2>
              <p style={{ fontSize: '0.84rem' }}>
                All completed Hero + Christmas Friend matches recorded in the database.
              </p>
            </div>

            <button
              type="button"
              className="xmas-btn xmas-btn-blue"
              style={{ padding: '9px 16px', fontSize: '0.84rem' }}
              onClick={() => handleExportExcel('paired')}
              disabled={busyAction || pairings.length === 0}
              title={
                pairings.length === 0
                  ? 'No paired candidates to export yet'
                  : 'Download Excel (.xlsx) of paired candidates only'
              }
            >
              ⬇ Export Paired Candidates (.xlsx)
            </button>
          </div>

          {pairings.length === 0 ? (
            <p style={{ color: '#71717a', padding: '12px 0' }}>
              No pairings yet. Pairings will appear here once players capture the mountain.
            </p>
          ) : (
            <div className="xmas-table-wrap">
              <table className="xmas-table">
                <thead>
                  <tr>
                    <th>#</th>
                    <th>Hero</th>
                    <th>Hero Phone</th>
                    <th>Christmas Friend</th>
                    <th>Friend Phone</th>
                    <th>Type</th>
                    <th>Paired At</th>
                  </tr>
                </thead>
                <tbody>
                  {pairings.map((p, idx) => (
                    <tr key={`${p.hero_phone}-${p.friend_phone}`}>
                      <td>{idx + 1}</td>
                      <td>
                        <strong style={{ color: '#ffffff' }}>{p.hero}</strong>
                      </td>
                      <td>{p.hero_phone}</td>
                      <td>
                        <strong style={{ color: '#ff5a00' }}>🎄 {p.friend}</strong>
                      </td>
                      <td>{p.friend_phone}</td>
                      <td>
                        {p.is_mutual ? (
                          <span
                            style={{
                              display: 'inline-block',
                              padding: '2px 9px',
                              borderRadius: '9999px',
                              fontSize: '0.72rem',
                              fontWeight: 700,
                              background: 'rgba(255, 176, 0, 0.16)',
                              color: '#ffb000',
                              border: '1px solid rgba(255, 176, 0, 0.4)',
                            }}
                          >
                            ↔ Mutual
                          </span>
                        ) : (
                          <span style={{ fontSize: '0.76rem', color: '#a1a1aa' }}>→ Secret</span>
                        )}
                      </td>
                      <td style={{ fontSize: '0.8rem', color: '#a1a1aa' }}>
                        {p.paired_at ? new Date(p.paired_at).toLocaleString() : '—'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {/* 5. Database Activity Logs */}
        {showLogs && (
          <section className="xmas-panel">
            <h2 style={{ fontSize: '1.2rem', fontWeight: 800, marginBottom: '4px' }}>
              Database Activity Logs
            </h2>
            <p style={{ fontSize: '0.84rem', marginBottom: '16px' }}>
              Immutable record of registrations, logins, game starts, pairings, and admin actions.
            </p>
            <div className="xmas-table-wrap">
              <table className="xmas-table">
                <thead>
                  <tr>
                    <th>Timestamp</th>
                    <th>Action</th>
                    <th>Actor</th>
                    <th>Details</th>
                  </tr>
                </thead>
                <tbody>
                  {logs.map((l) => (
                    <tr key={l.id}>
                      <td style={{ fontSize: '0.78rem', color: '#a1a1aa', whiteSpace: 'nowrap' }}>
                        {new Date(l.timestamp).toLocaleString()}
                      </td>
                      <td>
                        <code
                          style={{
                            padding: '2px 8px',
                            borderRadius: '6px',
                            background: '#22222a',
                            color: '#ffb000',
                            fontSize: '0.78rem',
                          }}
                        >
                          {l.action}
                        </code>
                      </td>
                      <td>{l.user_name}</td>
                      <td style={{ color: '#d4d4d8' }}>{l.details}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        )}
      </main>

      {/* Reset Password Modal */}
      {resetTarget && (
        <div className="xmas-modal-backdrop" onClick={() => setResetTarget(null)}>
          <div className="xmas-modal-card" onClick={(e) => e.stopPropagation()}>
            <h3 style={{ fontSize: '1.15rem', fontWeight: 800, marginBottom: '8px' }}>
              Reset Password for {resetTarget.name}
            </h3>
            <p style={{ fontSize: '0.85rem', marginBottom: '16px' }}>
              Phone: <strong>{resetTarget.phone}</strong>. Leave default or enter a new password (min 4 characters).
            </p>
            <form onSubmit={handleConfirmResetPassword}>
              <div className="xmas-field">
                <label className="xmas-label" htmlFor="xmas-reset-pw">
                  New Password
                </label>
                <input
                  id="xmas-reset-pw"
                  className="xmas-input"
                  type="text"
                  value={resetPasswordVal}
                  onChange={(e) => setResetPasswordVal(e.target.value)}
                  minLength={4}
                  required
                />
              </div>
              <div style={{ display: 'flex', gap: '10px', justifyContent: 'flex-end' }}>
                <button
                  type="button"
                  className="xmas-btn xmas-btn-ghost"
                  onClick={() => setResetTarget(null)}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="xmas-btn xmas-btn-amber"
                  disabled={busyAction}
                >
                  Confirm Reset
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete User Confirmation Modal */}
      {deleteTarget && (
        <div className="xmas-modal-backdrop" onClick={() => setDeleteTarget(null)}>
          <div className="xmas-modal-card" onClick={(e) => e.stopPropagation()}>
            <h3 style={{ fontSize: '1.15rem', fontWeight: 800, marginBottom: '8px', color: '#f87171' }}>
              Delete Player?
            </h3>
            <p style={{ fontSize: '0.88rem', marginBottom: '18px' }}>
              Are you sure you want to permanently delete <strong>{deleteTarget.name}</strong> (
              {deleteTarget.phone})?
              {deleteTarget.friend_name
                ? ` Their paired partner (${deleteTarget.friend_name}) will be unlinked so they can be paired again.`
                : ''}
            </p>
            <div style={{ display: 'flex', gap: '10px', justifyContent: 'flex-end' }}>
              <button
                type="button"
                className="xmas-btn xmas-btn-ghost"
                onClick={() => setDeleteTarget(null)}
              >
                Cancel
              </button>
              <button
                type="button"
                className="xmas-btn xmas-btn-danger"
                onClick={handleConfirmDelete}
                disabled={busyAction}
              >
                Delete Permanently
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
