'use client';

import React, { useEffect, useState } from 'react';
import { playFestiveSound } from '@/lib/christmas/festiveAudio';

export interface RevealedFriendDetails {
  id?: string;
  name: string;
  phone: string;
  email?: string;
  deliveryAddress?: string;
  city?: string;
  state?: string;
  department?: string;
  wishlist?: string;
  photoUrl?: string;
}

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

const CONFETTI_PIECES = Array.from({ length: 28 }, (_, i) => ({
  id: i,
  left: `${4 + ((i * 19) % 92)}%`,
  delay: `${(i % 7) * 0.12}s`,
  color: ['#D4A853', '#C1273D', '#17634B', '#F6D988', '#FAF7F0'][i % 5],
}));

export function CinematicRevealOverlay({
  open,
  friend,
  instantMode,
  reducedMotion,
  soundEnabled,
  onCopyDetails,
  onOpenGreetingCard,
  onClose,
}: {
  open: boolean;
  friend: RevealedFriendDetails | null;
  instantMode: boolean;
  reducedMotion: boolean;
  soundEnabled: boolean;
  onCopyDetails: (friend: RevealedFriendDetails) => void;
  onOpenGreetingCard: () => void;
  onClose: () => void;
}) {
  const [scene, setScene] = useState<1 | 2 | 3 | 4>(4);

  useEffect(() => {
    if (!open || !friend) return;
    if (instantMode || reducedMotion) {
      setScene(4);
      playFestiveSound('celebration', soundEnabled);
      return;
    }

    setScene(1);
    playFestiveSound('bell', soundEnabled);

    const t1 = setTimeout(() => {
      setScene(2);
      playFestiveSound('sparkle', soundEnabled);
    }, 1500);

    return () => clearTimeout(t1);
  }, [open, friend, instantMode, reducedMotion, soundEnabled]);

  const handleUnwrapGoldenBox = () => {
    if (scene !== 2) return;
    setScene(3);
    playFestiveSound('giftOpen', soundEnabled);

    setTimeout(() => {
      setScene(4);
      playFestiveSound('celebration', soundEnabled);
    }, 1350);
  };

  if (!open || !friend) return null;

  return (
    <div
      className="cinematic-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="Your Christmas Friend Reveal"
    >
      <div className="cinematic-lights" aria-hidden="true">
        {Array.from({ length: 13 }, (_, i) => (
          <span
            key={i}
            className="fairy-bulb"
            style={{ animationDelay: `${i * 0.22}s` }}
          />
        ))}
      </div>

      {/* SCENE 1: ANTICIPATION */}
      {scene === 1 ? (
        <div className="cinematic-scene-box fade-rise">
          <div className="scene-sparkles" aria-hidden="true">
            ✦ &nbsp; ❄ &nbsp; ✦
          </div>
          <h2 className="anticipation-heading">
            Something wonderful is about to happen...
          </h2>
          <p className="anticipation-sub">Secret Santa 2026</p>
        </div>
      ) : null}

      {/* SCENE 2 & 3: THE GOLDEN SURPRISE & UNWRAPPING */}
      {scene === 2 || scene === 3 ? (
        <div className="cinematic-scene-box fade-rise">
          {scene === 3 ? (
            <div className="golden-radiance-burst" aria-hidden="true" />
          ) : null}

          <div className="golden-box-stage">
            <button
              type="button"
              onClick={handleUnwrapGoldenBox}
              disabled={scene === 3}
              aria-label="Unwrap your golden Secret Santa gift box"
              className={`golden-box-btn ${scene === 3 ? 'unwrapping' : ''}`}
            >
              <span className="particle p-1">✦</span>
              <span className="particle p-2">✧</span>
              <span className="particle p-3">❄</span>
              <span className="particle p-4">✦</span>

              <svg
                viewBox="0 0 140 140"
                className="cinematic-gift-svg"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
              >
                <circle
                  cx="70"
                  cy="78"
                  r="54"
                  fill="url(#auraGold)"
                  opacity="0.45"
                />
                <rect
                  x="26"
                  y="60"
                  width="88"
                  height="60"
                  rx="8"
                  fill="url(#goldBody)"
                  stroke="#FFF3C4"
                  strokeWidth="2.5"
                />
                <rect x="62" y="60" width="16" height="60" fill="#B82438" />
                <rect x="26" y="83" width="88" height="14" fill="#B82438" />

                <g className="cinematic-lid-group">
                  <path
                    d="M70 43C57 26 38 28 42 40C44 46 59 45 70 43Z"
                    fill="#C1273D"
                    stroke="#FCE29C"
                    strokeWidth="1.5"
                  />
                  <path
                    d="M70 43C83 26 102 28 98 40C96 46 81 45 70 43Z"
                    fill="#C1273D"
                    stroke="#FCE29C"
                    strokeWidth="1.5"
                  />
                  <circle cx="70" cy="42" r="5" fill="#F8DE91" />
                  <rect
                    x="20"
                    y="43"
                    width="100"
                    height="19"
                    rx="5"
                    fill="url(#goldLid)"
                    stroke="#FFF3C4"
                    strokeWidth="2.5"
                  />
                  <rect x="62" y="43" width="16" height="19" fill="#D42F45" />
                </g>

                <defs>
                  <radialGradient
                    id="auraGold"
                    cx="0"
                    cy="0"
                    r="1"
                    gradientUnits="userSpaceOnUse"
                    gradientTransform="translate(70 78) scale(56)"
                  >
                    <stop stopColor="#FFE9A6" />
                    <stop offset="1" stopColor="#D4A853" stopOpacity="0" />
                  </radialGradient>
                  <linearGradient
                    id="goldBody"
                    x1="26"
                    y1="60"
                    x2="114"
                    y2="120"
                    gradientUnits="userSpaceOnUse"
                  >
                    <stop stopColor="#F5D37E" />
                    <stop offset="1" stopColor="#BD8B2E" />
                  </linearGradient>
                  <linearGradient
                    id="goldLid"
                    x1="20"
                    y1="43"
                    x2="120"
                    y2="62"
                    gradientUnits="userSpaceOnUse"
                  >
                    <stop stopColor="#FCE196" />
                    <stop offset="1" stopColor="#C9983A" />
                  </linearGradient>
                </defs>
              </svg>
            </button>
          </div>

          <h2 className="anticipation-heading" style={{ marginTop: 14 }}>
            {scene === 3
              ? 'Unwrapping your festive surprise...'
              : 'Your golden mystery gift has arrived'}
          </h2>

          {scene === 2 ? (
            <button
              type="button"
              onClick={handleUnwrapGoldenBox}
              className="gold-cta-btn"
            >
              ✨ Tap to Unwrap Your Surprise
            </button>
          ) : null}
        </div>
      ) : null}

      {/* SCENE 4: THE GRAND REVEAL & CELEBRATION */}
      {scene === 4 ? (
        <div className="grand-reveal-modal fade-rise">
          {!reducedMotion ? (
            <div className="confetti-layer" aria-hidden="true">
              {CONFETTI_PIECES.map((c) => (
                <span
                  key={c.id}
                  className="confetti-dot"
                  style={{
                    left: c.left,
                    animationDelay: c.delay,
                    backgroundColor: c.color,
                  }}
                />
              ))}
            </div>
          ) : null}

          <div className="grand-reveal-header">
            <div className="grand-eyebrow">THE MOMENT YOU&apos;VE BEEN WAITING FOR</div>
            <div className="grand-lead">Your Christmas Friend Is...</div>

            {friend.photoUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={friend.photoUrl}
                alt={friend.name}
                className="grand-avatar"
              />
            ) : (
              <div className="grand-avatar">{getInitials(friend.name)}</div>
            )}
            <h1 className="grand-friend-name">{friend.name}</h1>
            <div className="grand-friend-loc">
              {[friend.email ? `✉ ${friend.email}` : '', friend.phone ? `📞 ${friend.phone}` : '']
                .filter(Boolean)
                .join('  ·  ')}
            </div>
          </div>

          <div className="grand-reveal-body">
            <div className="grand-details-grid">
              <div className="grand-detail-card">
                <span className="detail-label">Assigned Christmas Friend</span>
                <p>
                  <strong>Name:</strong> {friend.name}
                  {friend.email ? (
                    <>
                      <br />
                      <strong>Email:</strong> {friend.email}
                    </>
                  ) : null}
                  {friend.phone ? (
                    <>
                      <br />
                      <strong>Phone:</strong> {friend.phone}
                    </>
                  ) : null}
                  {friend.department ? (
                    <>
                      <br />
                      <strong>Department:</strong> {friend.department}
                    </>
                  ) : null}
                </p>
              </div>

              <div className="grand-detail-card">
                <span className="detail-label">Delivery Address &amp; Wishlist</span>
                <p>
                  {friend.deliveryAddress ? (
                    <>
                      <strong>Address:</strong> {friend.deliveryAddress}
                      {friend.city || friend.state
                        ? ` (${[friend.city, friend.state].filter(Boolean).join(', ')})`
                        : ''}
                    </>
                  ) : (
                    <span>
                      Your confidential Secret Santa pairing has been locked in and recorded. Keep
                      the identity a surprise until gift exchange day!
                    </span>
                  )}
                  {friend.wishlist ? (
                    <>
                      <br />
                      <strong>Wishlist:</strong> {friend.wishlist}
                    </>
                  ) : null}
                </p>
              </div>
            </div>

            <div className="celebration-message-box">
              <h3>Congratulations! A wonderful Christmas surprise awaits.</h3>
              <p>
                A little kindness and a thoughtful gift can make this holiday season truly
                unforgettable. Merry Christmas!
              </p>
            </div>

            <div className="grand-actions">
              <button
                type="button"
                onClick={() => onCopyDetails(friend)}
                className="primary"
              >
                📋 Copy Friend Details
              </button>

              <button
                type="button"
                onClick={onOpenGreetingCard}
                className="gold-outline-btn"
              >
                💌 Create a Greeting Card
              </button>

              {!reducedMotion ? (
                <button
                  type="button"
                  onClick={() => setScene(1)}
                  className="secondary"
                >
                  ✨ Replay Reveal Animation
                </button>
              ) : null}

              <button type="button" onClick={onClose} className="secondary">
                Return to Dashboard
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
