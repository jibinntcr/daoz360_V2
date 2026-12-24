'use client';

import React, { useCallback, useEffect, useState } from 'react';

interface PuzzleClue {
  level: number;
  title: string;
  text: string;
}

interface PuzzleState {
  enabled: boolean;
  ready?: boolean;
  solved?: boolean;
  attempts?: number;
  maxAttempts?: number;
  cluesUnlocked?: number;
  totalClues?: number;
  clues?: PuzzleClue[];
  message?: string;
}

export function SecretSantaPuzzleCard({
  getAuthHeaders,
  onSolved,
  onNotify,
}: {
  getAuthHeaders: () => Record<string, string>;
  onSolved?: (newScore?: number) => void;
  onNotify?: (msg: string) => void;
}) {
  const [puzzle, setPuzzle] = useState<PuzzleState | null>(null);
  const [loading, setLoading] = useState(true);
  const [guess, setGuess] = useState('');
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const loadPuzzle = useCallback(async () => {
    try {
      const res = await fetch('/api/christmas/puzzle', {
        headers: getAuthHeaders(),
        cache: 'no-store',
      });
      if (!res.ok) return;
      const data = (await res.json()) as PuzzleState;
      setPuzzle(data);
    } catch {
      // ignore network hiccup
    } finally {
      setLoading(false);
    }
  }, [getAuthHeaders]);

  useEffect(() => {
    loadPuzzle();
  }, [loadPuzzle]);

  if (loading || !puzzle || !puzzle.enabled) {
    return null;
  }

  const attempts = puzzle.attempts ?? 0;
  const maxAttempts = puzzle.maxAttempts ?? 3;
  const remainingAttempts = Math.max(0, maxAttempts - attempts);
  const canUnlockMore =
    Boolean(puzzle.ready) &&
    !puzzle.solved &&
    (puzzle.cluesUnlocked ?? 1) < (puzzle.totalClues ?? 4);

  const handleUnlockClue = async () => {
    setBusy(true);
    setFeedback(null);
    try {
      const res = await fetch('/api/christmas/puzzle', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...getAuthHeaders() },
        body: JSON.stringify({ action: 'unlock_clue' }),
      });
      const data = await res.json();
      if (res.ok) {
        setPuzzle((prev) =>
          prev
            ? {
                ...prev,
                cluesUnlocked: data.cluesUnlocked,
                totalClues: data.totalClues,
                clues: data.clues,
              }
            : prev
        );
        onNotify?.(`🔎 Unlocked Clue #${data.cluesUnlocked}!`);
      }
    } catch {
      setFeedback({ type: 'error', text: 'Could not unlock next clue right now.' });
    } finally {
      setBusy(false);
    }
  };

  const handleSubmitGuess = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!guess.trim()) return;
    setBusy(true);
    setFeedback(null);
    try {
      const res = await fetch('/api/christmas/puzzle', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...getAuthHeaders() },
        body: JSON.stringify({ action: 'guess', guess: guess.trim() }),
      });
      const data = await res.json();
      if (!res.ok) {
        setFeedback({ type: 'error', text: data.message || 'Could not submit guess.' });
        return;
      }
      if (data.correct) {
        setFeedback({ type: 'success', text: data.message });
        setPuzzle((prev) =>
          prev ? { ...prev, solved: true, attempts: data.attempts } : prev
        );
        setGuess('');
        onSolved?.(data.totalScore);
        onNotify?.(data.message);
      } else {
        setFeedback({ type: 'error', text: data.message });
        setPuzzle((prev) =>
          prev ? { ...prev, attempts: data.attempts } : prev
        );
      }
    } catch {
      setFeedback({ type: 'error', text: 'Network error while checking guess.' });
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="card puzzle-mystery-card" style={{ marginTop: 22 }}>
      <div className="heading-row" style={{ marginBottom: 8 }}>
        <div>
          <span className="small-title">Admin-Unlocked Mystery Challenge · +50 Scoreboard Pts</span>
          <h2 style={{ marginTop: 2 }}>🧩 Who Is Your Secret Santa?</h2>
        </div>
        <span className={`status-pill ${puzzle.solved ? 'green' : 'gold'}`}>
          {puzzle.solved
            ? '🎉 Mystery Cracked!'
            : puzzle.ready
              ? `${remainingAttempts} Guess${remainingAttempts === 1 ? '' : 'es'} Left`
              : 'Waiting for Santa'}
        </span>
      </div>

      <p style={{ color: 'var(--muted)', fontSize: 14.5, marginBottom: 14 }}>
        You know who you&apos;re gifting — but who is gifting <strong>you</strong>? Decode these
        mystery clues about your unknown Secret Santa and submit your guess!
      </p>

      {!puzzle.ready ? (
        <div className="puzzle-wait-box">
          🎅 {puzzle.message || 'Your Secret Santa has not unwrapped yet — check back soon!'}
        </div>
      ) : (
        <>
          <div className="puzzle-clues-grid">
            {(puzzle.clues || []).map((c) => (
              <div key={c.level} className="puzzle-clue-item">
                <span className="puzzle-clue-badge">{c.title}</span>
                <p>{c.text}</p>
              </div>
            ))}
          </div>

          {canUnlockMore ? (
            <div style={{ marginTop: 12 }}>
              <button
                type="button"
                disabled={busy}
                onClick={handleUnlockClue}
                className="gold-outline-btn btn-sm"
              >
                🔎 Unlock Next Mystery Clue ({puzzle.cluesUnlocked}/{puzzle.totalClues})
              </button>
            </div>
          ) : null}

          {feedback ? (
            <div
              className={feedback.type === 'success' ? 'alert-success' : 'alert-error'}
              style={{ marginTop: 14 }}
              role="status"
            >
              {feedback.text}
            </div>
          ) : null}

          {puzzle.solved ? (
            <div className="puzzle-solved-banner">
              <strong>🏆 Congratulations, Detective!</strong> You successfully guessed your Secret
              Santa and earned <strong>+50 Scoreboard Points</strong>!
            </div>
          ) : remainingAttempts > 0 ? (
            <form onSubmit={handleSubmitGuess} className="puzzle-guess-form">
              <input
                type="text"
                value={guess}
                onChange={(e) => setGuess(e.target.value)}
                placeholder="Type your Secret Santa's name (e.g. First Name or Full Name)..."
                className="field-input"
                maxLength={80}
                required
              />
              <button type="submit" disabled={busy || guess.trim().length < 3} className="primary">
                {busy ? 'Checking...' : '🔍 Guess My Secret Santa'}
              </button>
            </form>
          ) : (
            <div className="puzzle-wait-box" style={{ marginTop: 14 }}>
              🎄 You used all {maxAttempts} guesses — keep the excitement alive until the grand
              holiday reveal!
            </div>
          )}
        </>
      )}
    </section>
  );
}
