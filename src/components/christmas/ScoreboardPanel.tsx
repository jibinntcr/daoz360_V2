'use client';

import React, { useCallback, useEffect, useState } from 'react';

interface ActivityChecklistItem {
  key: string;
  label: string;
  points: number;
  icon: string;
  category: string;
  earned: boolean;
}

interface LeaderboardEntry {
  rank: number;
  name: string;
  city: string;
  department: string;
  score: number;
  completedCount: number;
  isMe: boolean;
}

export interface LeaderboardPayload {
  myScore: number;
  myRank: number | null;
  totalPlayers: number;
  maxPossibleScore: number;
  activities: ActivityChecklistItem[];
  leaderboard: LeaderboardEntry[];
}

export function ScoreboardPanel({
  getAuthHeaders,
  refreshTrigger,
  onNavigateGames,
  onNavigatePromoCard,
  onNavigateOverview,
}: {
  getAuthHeaders: () => Record<string, string>;
  refreshTrigger: number;
  onNavigateGames: () => void;
  onNavigatePromoCard: () => void;
  onNavigateOverview: () => void;
}) {
  const [data, setData] = useState<LeaderboardPayload | null>(null);
  const [loading, setLoading] = useState(true);

  const loadLeaderboard = useCallback(async () => {
    try {
      const res = await fetch('/api/christmas/leaderboard', {
        headers: getAuthHeaders(),
        cache: 'no-store',
      });
      if (!res.ok) return;
      const json = (await res.json()) as LeaderboardPayload;
      setData(json);
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  }, [getAuthHeaders]);

  useEffect(() => {
    loadLeaderboard();
  }, [loadLeaderboard, refreshTrigger]);

  if (loading) {
    return (
      <section className="card" style={{ textAlign: 'center', padding: 36 }}>
        <span className="small-title">Secret Santa 2026 Scoreboard</span>
        <h2>Loading Leaderboard &amp; Activity Points...</h2>
      </section>
    );
  }

  if (!data) return null;

  const earnedCount = data.activities.filter((a) => a.earned).length;
  const pct =
    data.maxPossibleScore > 0
      ? Math.min(100, Math.round((data.myScore / data.maxPossibleScore) * 100))
      : 0;

  return (
    <div className="scoreboard-stack">
      {/* Personal Score Summary Hero */}
      <section className="card scoreboard-hero-card">
        <div className="heading-row">
          <div>
            <span className="small-title">Your Secret Santa 2026 Scoreboard</span>
            <h2>🏆 {data.myScore} Festive Points</h2>
            <p style={{ margin: '4px 0 0', color: 'var(--muted)', fontSize: 14.5 }}>
              Earn points by playing festive games, designing social share &amp; greeting cards,
              securing your password, uploading your gift photo, and solving the mystery puzzle!
            </p>
          </div>
          <div className="scoreboard-rank-pill">
            <span>YOUR RANK</span>
            <strong>{data.myRank ? `#${data.myRank}` : '—'}</strong>
            <small>of {data.totalPlayers} players</small>
          </div>
        </div>

        <div className="scoreboard-progress-wrap">
          <div className="scoreboard-progress-meta">
            <span>
              <strong>{earnedCount}</strong> of <strong>{data.activities.length}</strong> activities
              completed
            </span>
            <span>
              <strong>{data.myScore}</strong> / {data.maxPossibleScore} pts ({pct}%)
            </span>
          </div>
          <div className="scoreboard-progress-bar">
            <div className="scoreboard-progress-fill" style={{ width: `${pct}%` }} />
          </div>
        </div>

        <div className="admin-action-row" style={{ marginTop: 14 }}>
          <button type="button" onClick={onNavigateGames} className="primary btn-sm">
            🎁 Play Festive Games (+20 pts each)
          </button>
          <button type="button" onClick={onNavigatePromoCard} className="gold-outline-btn btn-sm">
            🎨 Create Social Share Card (+25 pts)
          </button>
          <button type="button" onClick={onNavigateOverview} className="secondary btn-sm">
            ← Back to Overview
          </button>
        </div>
      </section>

      <div className="scoreboard-two-col">
        {/* Left: Activity Points Checklist */}
        <section className="card">
          <span className="small-title">Activity Milestones</span>
          <h2 style={{ marginBottom: 12 }}>How to Earn Points</h2>
          <div className="activity-checklist">
            {data.activities.map((item) => (
              <div
                key={item.key}
                className={`activity-check-row ${item.earned ? 'earned' : ''}`}
              >
                <div className="activity-check-left">
                  <span className="activity-check-icon">{item.icon}</span>
                  <div>
                    <strong>{item.label}</strong>
                    <span className="activity-check-cat">{item.category}</span>
                  </div>
                </div>
                <span className={`status-pill ${item.earned ? 'green' : 'gold'}`}>
                  {item.earned ? `✓ +${item.points} pts` : `+${item.points} pts`}
                </span>
              </div>
            ))}
          </div>
        </section>

        {/* Right: Live Leaderboard */}
        <section className="card">
          <div className="heading-row" style={{ marginBottom: 12 }}>
            <div>
              <span className="small-title">Top Celebrants</span>
              <h2>Live Leaderboard</h2>
            </div>
            <button type="button" onClick={loadLeaderboard} className="secondary btn-sm">
              🔄 Refresh
            </button>
          </div>

          <div className="table-wrap" style={{ maxHeight: 520 }}>
            <table>
              <thead>
                <tr>
                  <th>Rank</th>
                  <th>Participant</th>
                  <th>Activities</th>
                  <th>Score</th>
                </tr>
              </thead>
              <tbody>
                {data.leaderboard.map((row) => (
                  <tr
                    key={`${row.rank}-${row.name}`}
                    className={row.isMe ? 'leaderboard-me-row' : ''}
                  >
                    <td>
                      <strong>
                        {row.rank === 1
                          ? '🥇 1'
                          : row.rank === 2
                            ? '🥈 2'
                            : row.rank === 3
                              ? '🥉 3'
                              : `#${row.rank}`}
                      </strong>
                    </td>
                    <td>
                      <strong>{row.name}</strong>
                      {row.isMe ? (
                        <span className="status-pill gold" style={{ marginLeft: 8 }}>
                          You
                        </span>
                      ) : null}
                      {row.city || row.department ? (
                        <div style={{ fontSize: 12, color: 'var(--muted)' }}>
                          {[row.department, row.city].filter(Boolean).join(' · ')}
                        </div>
                      ) : null}
                    </td>
                    <td>{row.completedCount}</td>
                    <td>
                      <strong style={{ color: 'var(--evergreen)' }}>{row.score} pts</strong>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </div>
  );
}
