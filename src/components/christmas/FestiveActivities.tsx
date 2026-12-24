'use client';

import React, { useEffect, useState } from 'react';
import { playFestiveSound } from '@/lib/christmas/festiveAudio';

export type ActivityId =
  | 'hub'
  | 'wheel'
  | 'mystery_box'
  | 'gift_dash'
  | 'golden_envelope'
  | 'snow_globe'
  | 'memory_match';

function MandatorySkipBar({
  onSkip,
  onBackToHub,
  showBack
}: {
  onSkip: () => void;
  onBackToHub?: () => void;
  showBack?: boolean;
}) {
  return (
    <div className="skip-action-bar">
      {showBack && onBackToHub ? (
        <button type="button" onClick={onBackToHub} className="secondary">
          ← All Festive Activities
        </button>
      ) : (
        <span className="skip-reassurance">
          Activities are optional and purely for festive fun.
        </span>
      )}
      <button type="button" onClick={onSkip} className="skip-prominent-btn">
        🎁 Skip Games &amp; Reveal My Friend
      </button>
    </div>
  );
}

/* ============================================================================
 * GAME 1: THE MAGIC WHEEL
 * ============================================================================ */
function MagicWheelActivity({
  reducedMotion,
  soundEnabled,
  onUnlockReveal,
  onSkip,
  onBack
}: {
  reducedMotion: boolean;
  soundEnabled: boolean;
  onUnlockReveal: () => void;
  onSkip: () => void;
  onBack: () => void;
}) {
  const [spinning, setSpinning] = useState(false);
  const [unlocked, setUnlocked] = useState(false);
  const [degrees, setDegrees] = useState(0);

  const handleSpin = () => {
    if (spinning || unlocked) return;
    setSpinning(true);
    playFestiveSound('wheelTick', soundEnabled);

    const nextDeg = degrees + 1440 + Math.floor(Math.random() * 360);
    setDegrees(nextDeg);

    const duration = reducedMotion ? 350 : 3200;
    setTimeout(() => {
      setSpinning(false);
      setUnlocked(true);
      playFestiveSound('sparkle', soundEnabled);
      setTimeout(() => {
        onUnlockReveal();
      }, reducedMotion ? 500 : 1350);
    }, duration);
  };

  // 6 festive non-confidential symbols
  const segmentIcons = [
    { top: '20%', left: '67%', label: 'Gift', svg: '🎁' },
    { top: '50%', left: '84%', label: 'Star', svg: '★' },
    { top: '80%', left: '67%', label: 'Snowflake', svg: '❄' },
    { top: '80%', left: '33%', label: 'Bell', svg: '🔔' },
    { top: '50%', left: '16%', label: 'Ornament', svg: '✦' },
    { top: '20%', left: '33%', label: 'Ribbon', svg: '🎀' }
  ];

  return (
    <section className="card activity-stage-card">
      <div className="activity-header">
        <span className="small-title">Festive Activity 1</span>
        <h2>The Magic Wheel</h2>
        <p>
          Give the illuminated festive wheel a spin to unlock your mystery
          surprise.
        </p>
      </div>

      <div className="luxury-wheel-stage">
        <div
          className={`wheel-bezel ${spinning || unlocked ? 'illuminated' : ''}`}
        >
          {/* 12 decorative rim lights */}
          {Array.from({ length: 12 }, (_, idx) => {
            const angle = (idx * 30 * Math.PI) / 180;
            const x = 50 + 47 * Math.cos(angle);
            const y = 50 + 47 * Math.sin(angle);
            return (
              <span
                key={idx}
                className="wheel-rim-bulb"
                style={{
                  left: `${x}%`,
                  top: `${y}%`,
                  animationDelay: `${idx * 0.12}s`
                }}
              />
            );
          })}

          <div className="wheel-gold-pointer" aria-hidden="true" />

          <div
            className="luxury-wheel-disc"
            style={{
              transform: `rotate(${degrees}deg)`,
              transition:
                spinning && !reducedMotion
                  ? 'transform 3.15s cubic-bezier(0.15, 0.82, 0.22, 1)'
                  : 'none'
            }}
          >
            {segmentIcons.map((item, i) => (
              <span
                key={i}
                aria-hidden="true"
                className="luxury-wheel-symbol"
                style={{ top: item.top, left: item.left }}
              >
                {item.svg}
              </span>
            ))}
            <div className="luxury-wheel-hub">✦</div>
          </div>
        </div>

        {unlocked ? (
          <div className="wheel-unlocked-banner" role="status">
            <span className="sparkle-inline">✦</span> The wheel has found
            something special for you! <span className="sparkle-inline">✦</span>
          </div>
        ) : (
          <button
            type="button"
            disabled={spinning}
            onClick={handleSpin}
            className="gold-cta-btn"
          >
            {spinning ? 'Spinning the Magic Wheel...' : '✨ Spin the Magic Wheel'}
          </button>
        )}
      </div>

      <MandatorySkipBar showBack onBackToHub={onBack} onSkip={onSkip} />
    </section>
  );
}

/* ============================================================================
 * GAME 2: THE MYSTERY GIFT BOX (CROWN-JEWEL SHOWCASE)
 * ============================================================================ */
const FOUR_LUXURY_GIFTS = [
  {
    id: 0,
    title: 'Royal Crimson Velvet',
    boxGrad: ['#D13349', '#8E1929'],
    lidGrad: ['#E04359', '#A31F31'],
    ribbon: '#F2CA68',
    bow: '#F6D889'
  },
  {
    id: 1,
    title: 'Champagne Gold Satin',
    boxGrad: ['#F3D17C', '#B8862D'],
    lidGrad: ['#F9DE96', '#C8963B'],
    ribbon: '#B82438',
    bow: '#D13349'
  },
  {
    id: 2,
    title: 'Evergreen Emerald',
    boxGrad: ['#217A5C', '#114835'],
    lidGrad: ['#2A8E6C', '#165A43'],
    ribbon: '#F2CA68',
    bow: '#F6D889'
  },
  {
    id: 3,
    title: 'Midnight Sapphire',
    boxGrad: ['#1E4E70', '#0D2638'],
    lidGrad: ['#286086', '#12324A'],
    ribbon: '#F2CA68',
    bow: '#F6D889'
  }
];

function MysteryGiftBoxActivity({
  reducedMotion,
  soundEnabled,
  onUnlockReveal,
  onSkip,
  onBack
}: {
  reducedMotion: boolean;
  soundEnabled: boolean;
  onUnlockReveal: () => void;
  onSkip: () => void;
  onBack: () => void;
}) {
  const [chosenId, setChosenId] = useState<number | null>(null);
  const [phase, setPhase] = useState<'idle' | 'centring' | 'untying' | 'opened'>(
    'idle'
  );

  const handleChooseGift = (id: number) => {
    if (chosenId !== null) return;
    setChosenId(id);
    playFestiveSound('bell', soundEnabled);

    if (reducedMotion) {
      setPhase('opened');
      setTimeout(onUnlockReveal, 550);
      return;
    }

    setPhase('centring');
    setTimeout(() => {
      setPhase('untying');
      playFestiveSound('giftOpen', soundEnabled);
    }, 550);

    setTimeout(() => {
      setPhase('opened');
      playFestiveSound('sparkle', soundEnabled);
    }, 1250);

    setTimeout(() => {
      onUnlockReveal();
    }, 2350);
  };

  return (
    <section className="card activity-stage-card">
      <div className="activity-header">
        <span className="small-title">Festive Activity 2</span>
        <h2>The Mystery Gift Box</h2>
        <p className="featured-prompt">
          Four beautiful gifts. One wonderful surprise. Which one will you choose?
        </p>
      </div>

      <div
        className={`mystery-four-grid ${chosenId !== null ? 'has-selection' : ''}`}
      >
        {FOUR_LUXURY_GIFTS.map((g) => {
          const isChosen = chosenId === g.id;
          const isFaded = chosenId !== null && !isChosen;

          return (
            <button
              key={g.id}
              type="button"
              disabled={chosenId !== null}
              onClick={() => handleChooseGift(g.id)}
              className={`mystery-gift-card ${isChosen ? `chosen ${phase}` : ''} ${
                isFaded ? 'faded-out' : ''
              }`}
            >
              {isChosen && phase === 'opened' ? (
                <div className="mystery-golden-beam" aria-hidden="true">
                  <span>✦</span>
                  <span>✧</span>
                  <span>✦</span>
                </div>
              ) : null}

              <svg
                viewBox="0 0 120 120"
                className="mystery-gift-svg"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
              >
                <defs>
                  <linearGradient
                    id={`boxG_${g.id}`}
                    x1="20"
                    y1="52"
                    x2="100"
                    y2="106"
                    gradientUnits="userSpaceOnUse"
                  >
                    <stop stopColor={g.boxGrad[0]} />
                    <stop offset="1" stopColor={g.boxGrad[1]} />
                  </linearGradient>
                  <linearGradient
                    id={`lidG_${g.id}`}
                    x1="15"
                    y1="38"
                    x2="105"
                    y2="54"
                    gradientUnits="userSpaceOnUse"
                  >
                    <stop stopColor={g.lidGrad[0]} />
                    <stop offset="1" stopColor={g.lidGrad[1]} />
                  </linearGradient>
                </defs>

                {/* Gift Box Base */}
                <rect
                  x="22"
                  y="52"
                  width="76"
                  height="52"
                  rx="7"
                  fill={`url(#boxG_${g.id})`}
                  stroke="#F7E2A4"
                  strokeWidth="1.8"
                />
                {/* Ribbons */}
                <rect
                  x="53"
                  y="52"
                  width="14"
                  height="52"
                  fill={g.ribbon}
                  className="svg-ribbon-vert"
                />
                <rect
                  x="22"
                  y="72"
                  width="76"
                  height="12"
                  fill={g.ribbon}
                  opacity="0.92"
                />

                {/* Lid & Bow */}
                <g className="svg-gift-lid">
                  <path
                    d="M60 38C49 23 33 25 36 35C38 40 50 39 60 38Z"
                    fill={g.bow}
                    className="svg-gift-bow"
                  />
                  <path
                    d="M60 38C71 23 87 25 84 35C82 40 70 39 60 38Z"
                    fill={g.bow}
                    className="svg-gift-bow"
                  />
                  <circle cx="60" cy="37" r="4.2" fill="#FFF3C8" />
                  <rect
                    x="17"
                    y="38"
                    width="86"
                    height="16"
                    rx="4.5"
                    fill={`url(#lidG_${g.id})`}
                    stroke="#F7E2A4"
                    strokeWidth="1.8"
                  />
                  <rect x="53" y="38" width="14" height="16" fill={g.ribbon} />
                </g>
              </svg>

              <span className="mystery-gift-label">{g.title}</span>
            </button>
          );
        })}
      </div>

      <MandatorySkipBar showBack onBackToHub={onBack} onSkip={onSkip} />
    </section>
  );
}

/* ============================================================================
 * GAME 3: SANTA'S GIFT DASH (RELAXED & ACCESSIBLE)
 * ============================================================================ */
const DASH_CHEERS = [
  'Wonderful!',
  'Nicely done!',
  'A little more magic!',
  'Almost there!',
  'You found them all!'
];

function GiftDashActivity({
  soundEnabled,
  onUnlockReveal,
  onSkip,
  onBack
}: {
  soundEnabled: boolean;
  onUnlockReveal: () => void;
  onSkip: () => void;
  onBack: () => void;
}) {
  const [caught, setCaught] = useState(0);
  const [target, setTarget] = useState(() => Math.floor(Math.random() * 9));
  const [feedback, setFeedback] = useState(
    'Tap the glowing wrapped gift at your own comfortable pace.'
  );

  useEffect(() => {
    if (caught >= 5) return;
    // Slow, comfortable 2.8s movement tailored for all ages
    const interval = setInterval(() => {
      setTarget((prev) => {
        let next = Math.floor(Math.random() * 9);
        if (next === prev) next = (prev + 2) % 9;
        return next;
      });
    }, 2800);
    return () => clearInterval(interval);
  }, [caught]);

  const handleTileClick = (idx: number) => {
    if (caught >= 5) return;
    if (idx !== target) return;

    const nextCount = caught + 1;
    setCaught(nextCount);
    setFeedback(DASH_CHEERS[nextCount - 1] || 'Wonderful!');

    if (nextCount >= 5) {
      playFestiveSound('celebration', soundEnabled);
      setTimeout(onUnlockReveal, 950);
    } else {
      playFestiveSound('bell', soundEnabled);
      setTarget((prev) => (prev + Math.floor(Math.random() * 8) + 1) % 9);
    }
  };

  return (
    <section className="card activity-stage-card">
      <div className="activity-header">
        <span className="small-title">Festive Activity 3</span>
        <h2>Santa&apos;s Gift Dash</h2>
        <p>
          Tap five glowing gifts across the snowy courtyard — no timer and no
          rush.
        </p>
      </div>

      <div className="dash-progress-card">
        <div className="statsline" style={{ margin: '0 0 8px' }}>
          <span>Gifts Collected</span>
          <b>{caught} / 5</b>
        </div>
        <div className="progress">
          <div style={{ width: `${(caught / 5) * 100}%` }} />
        </div>
      </div>

      <div className="senior-dash-grid" role="group" aria-label="Snowy gift grid">
        {Array.from({ length: 9 }, (_, i) => {
          const active = caught < 5 && i === target;
          return (
            <button
              key={i}
              type="button"
              onClick={() => handleTileClick(i)}
              aria-label={active ? 'Tap festive gift!' : `Snowy tile ${i + 1}`}
              className={`senior-dash-tile ${active ? 'active-gift' : ''}`}
            >
              {active ? (
                <span className="dash-gift-token">🎁</span>
              ) : i % 2 === 0 ? (
                <span className="dash-ambient-flake">❄</span>
              ) : (
                <span className="dash-ambient-flake">✦</span>
              )}
            </button>
          );
        })}
      </div>

      <p className="encouraging-toast" role="status">
        {feedback}
      </p>

      <MandatorySkipBar showBack onBackToHub={onBack} onSkip={onSkip} />
    </section>
  );
}

/* ============================================================================
 * GAME 4: THE GOLDEN ENVELOPE
 * ============================================================================ */
const ENVELOPES = [
  { id: 0, label: 'Royal Crimson Seal', tone: 'env-crimson' },
  { id: 1, label: 'Midnight Starlight Seal', tone: 'env-midnight' },
  { id: 2, label: 'Evergreen Velvet Seal', tone: 'env-evergreen' },
  { id: 3, label: 'Champagne Ivory Seal', tone: 'env-ivory' }
];

function GoldenEnvelopeActivity({
  reducedMotion,
  soundEnabled,
  onUnlockReveal,
  onSkip,
  onBack
}: {
  reducedMotion: boolean;
  soundEnabled: boolean;
  onUnlockReveal: () => void;
  onSkip: () => void;
  onBack: () => void;
}) {
  const [picked, setPicked] = useState<number | null>(null);
  const [step, setStep] = useState<'sealed' | 'unsealing' | 'card_rising'>(
    'sealed'
  );

  const handlePickEnvelope = (id: number) => {
    if (picked !== null) return;
    setPicked(id);
    playFestiveSound('bell', soundEnabled);

    if (reducedMotion) {
      setStep('card_rising');
      setTimeout(onUnlockReveal, 550);
      return;
    }

    setStep('unsealing');
    setTimeout(() => {
      setStep('card_rising');
      playFestiveSound('sparkle', soundEnabled);
    }, 800);

    setTimeout(() => {
      onUnlockReveal();
    }, 2150);
  };

  return (
    <section className="card activity-stage-card">
      <div className="activity-header">
        <span className="small-title">Festive Activity 4</span>
        <h2>The Golden Envelope</h2>
        <p className="featured-prompt">
          A wonderful surprise is hidden inside. Pick your lucky envelope.
        </p>
      </div>

      <div className={`envelope-grid ${picked !== null ? 'has-picked' : ''}`}>
        {ENVELOPES.map((env) => {
          const isPicked = picked === env.id;
          const isHidden = picked !== null && !isPicked;

          return (
            <button
              key={env.id}
              type="button"
              disabled={picked !== null}
              onClick={() => handlePickEnvelope(env.id)}
              className={`luxury-envelope ${env.tone} ${
                isPicked ? `picked ${step}` : ''
              } ${isHidden ? 'faded-out' : ''}`}
            >
              <div className="envelope-pocket">
                <div className="envelope-rising-card">
                  <span>✦ Secret Santa 2026 ✦</span>
                  <strong>Your Special Friend Awaits</strong>
                </div>
                <div className="envelope-flap" />
                <div className="wax-seal">✦</div>
              </div>
              <span className="envelope-caption">{env.label}</span>
            </button>
          );
        })}
      </div>

      <MandatorySkipBar showBack onBackToHub={onBack} onSkip={onSkip} />
    </section>
  );
}

/* ============================================================================
 * GAME 5: THE MAGIC SNOW GLOBE
 * ============================================================================ */
function MagicSnowGlobeActivity({
  reducedMotion,
  soundEnabled,
  onUnlockReveal,
  onSkip,
  onBack
}: {
  reducedMotion: boolean;
  soundEnabled: boolean;
  onUnlockReveal: () => void;
  onSkip: () => void;
  onBack: () => void;
}) {
  const [activated, setActivated] = useState(false);
  const [giftEmerged, setGiftEmerged] = useState(false);

  const handleTapGlobe = () => {
    if (activated) return;
    setActivated(true);
    playFestiveSound('sparkle', soundEnabled);

    if (reducedMotion) {
      setGiftEmerged(true);
      setTimeout(onUnlockReveal, 550);
      return;
    }

    setTimeout(() => {
      setGiftEmerged(true);
      playFestiveSound('giftOpen', soundEnabled);
    }, 1000);

    setTimeout(() => {
      onUnlockReveal();
    }, 2300);
  };

  return (
    <section className="card activity-stage-card">
      <div className="activity-header">
        <span className="small-title">Festive Activity 5</span>
        <h2>The Magic Snow Globe</h2>
        <p className="featured-prompt">
          Tap the snow globe to discover your surprise.
        </p>
      </div>

      <div className="snow-globe-stage">
        <button
          type="button"
          onClick={handleTapGlobe}
          disabled={activated}
          aria-label="Tap the magic snow globe to swirl snowflakes and reveal your surprise"
          className={`snow-globe-btn ${activated ? 'swirling' : ''} ${
            giftEmerged ? 'gift-emerged' : ''
          }`}
        >
          <div className="globe-glass-dome">
            {/* Swirling snowflakes inside globe */}
            {Array.from({ length: 18 }, (_, idx) => (
              <span
                key={idx}
                className="globe-inner-flake"
                style={{
                  left: `${12 + ((idx * 23) % 76)}%`,
                  top: `${14 + ((idx * 17) % 64)}%`,
                  animationDelay: `${(idx % 6) * 0.14}s`
                }}
              >
                {idx % 3 === 0 ? '✦' : '❄'}
              </span>
            ))}

            {/* Miniature winter village SVG */}
            <svg
              viewBox="0 0 200 180"
              className="globe-village-svg"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
            >
              {/* Festive String Lights */}
              <path
                d="M35 55 Q100 72 165 55"
                stroke="#F5D57E"
                strokeWidth="1.2"
                strokeDasharray="3 3"
              />
              {[50, 75, 100, 125, 150].map((cx, i) => (
                <circle
                  key={i}
                  cx={cx}
                  cy={i === 2 ? 64 : i === 1 || i === 3 ? 62 : 58}
                  r="3.2"
                  className="globe-string-bulb"
                  fill="#FFE084"
                />
              ))}

              {/* Left Evergreen Tree */}
              <polygon points="55,78 34,132 76,132" fill="#17634B" />
              <polygon points="55,64 39,108 71,108" fill="#1F7D5F" />
              {/* Right Evergreen Tree */}
              <polygon points="145,78 124,132 166,132" fill="#17634B" />
              <polygon points="145,64 129,108 161,108" fill="#1F7D5F" />

              {/* Snowy Ground */}
              <ellipse cx="100" cy="146" rx="88" ry="26" fill="#FAF7F0" />

              {/* Tiny Wrapped Presents */}
              <rect x="74" y="122" width="18" height="16" rx="2" fill="#C1273D" />
              <rect x="81" y="122" width="4" height="16" fill="#F2CA68" />
              <rect x="108" y="124" width="16" height="14" rx="2" fill="#D4A853" />
              <rect x="114" y="124" width="4" height="14" fill="#C1273D" />
            </svg>

            {/* Emerging Golden Center Mystery Gift */}
            <div className="globe-center-gift" aria-hidden="true">
              🎁
            </div>
          </div>

          <div className="globe-pedestal">
            <span>SECRET SANTA 2026</span>
          </div>
        </button>

        <p className="encouraging-toast" role="status">
          {giftEmerged
            ? 'A golden mystery gift has emerged from the snowfall!'
            : activated
              ? 'Snowflakes swirl and golden starlight gathers...'
              : 'Click or tap anywhere on the crystal globe'}
        </p>
      </div>

      <MandatorySkipBar showBack onBackToHub={onBack} onSkip={onSkip} />
    </section>
  );
}

/* ============================================================================
 * GAME 6: THE FESTIVE MEMORY MATCH (6 LARGE CARDS)
 * ============================================================================ */
const MEMORY_PAIRS = [
  { id: 0, name: 'Wrapped Present', icon: '🎁' },
  { id: 1, name: 'Golden Star', icon: '★' },
  { id: 2, name: 'Festive Bell', icon: '🔔' }
];

function createSixCardDeck() {
  const cards = [...MEMORY_PAIRS, ...MEMORY_PAIRS].map((item, idx) => ({
    uid: idx,
    ...item
  }));
  for (let i = cards.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [cards[i], cards[j]] = [cards[j], cards[i]];
  }
  return cards;
}

function FestiveMemoryActivity({
  soundEnabled,
  onUnlockReveal,
  onSkip,
  onBack
}: {
  soundEnabled: boolean;
  onUnlockReveal: () => void;
  onSkip: () => void;
  onBack: () => void;
}) {
  const [cards, setCards] = useState(createSixCardDeck);
  const [openIndices, setOpenIndices] = useState<number[]>([]);
  const [matchedIds, setMatchedIds] = useState<number[]>([]);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState(
    'Turn over any two cards to match three festive pairs.'
  );

  const handleRestart = () => {
    setCards(createSixCardDeck());
    setOpenIndices([]);
    setMatchedIds([]);
    setBusy(false);
    setNote('Fresh cards dealt — enjoy at your own pace!');
  };

  const handleCardTap = (idx: number) => {
    if (busy || openIndices.includes(idx) || matchedIds.includes(cards[idx].id)) {
      return;
    }

    playFestiveSound('wheelTick', soundEnabled);
    const nextOpen = [...openIndices, idx];
    setOpenIndices(nextOpen);

    if (nextOpen.length === 2) {
      setBusy(true);
      const a = cards[nextOpen[0]];
      const b = cards[nextOpen[1]];

      if (a.id === b.id) {
        const nextMatched = [...matchedIds, a.id];
        setTimeout(() => {
          setMatchedIds(nextMatched);
          setOpenIndices([]);
          setBusy(false);

          if (nextMatched.length === 3) {
            setNote('Splendid! All three festive pairs matched!');
            playFestiveSound('celebration', soundEnabled);
            setTimeout(onUnlockReveal, 950);
          } else {
            playFestiveSound('bell', soundEnabled);
            setNote(
              nextMatched.length === 1
                ? 'Wonderful match! Two festive pairs remain.'
                : 'Nicely done! Just one final pair left.'
            );
          }
        }, 420);
      } else {
        setNote('Take another look — try matching the symbols!');
        setTimeout(() => {
          setOpenIndices([]);
          setBusy(false);
        }, 820);
      }
    }
  };

  return (
    <section className="card activity-stage-card">
      <div className="heading-row">
        <div className="activity-header" style={{ marginBottom: 0 }}>
          <span className="small-title">Festive Activity 6</span>
          <h2>The Festive Memory Match</h2>
        </div>
        <button type="button" onClick={handleRestart} className="secondary">
          ↻ Restart Cards
        </button>
      </div>

      <p style={{ marginTop: 6 }}>
        Match three pairs of festive symbols across six large cards — no timer and
        no penalties.
      </p>

      <div className="six-card-memory-grid">
        {cards.map((card, idx) => {
          const isMatched = matchedIds.includes(card.id);
          const isFlipped = isMatched || openIndices.includes(idx);

          return (
            <button
              key={card.uid}
              type="button"
              disabled={isMatched}
              onClick={() => handleCardTap(idx)}
              aria-label={
                isFlipped ? card.name : `Festive card ${idx + 1}, face down`
              }
              className={`large-memory-card ${isFlipped ? 'flipped' : ''} ${
                isMatched ? 'matched' : ''
              }`}
            >
              {isFlipped ? (
                <span className="mem-symbol">{card.icon}</span>
              ) : (
                <span className="mem-crest">✦</span>
              )}
              {isMatched ? <span className="checkmark">✓</span> : null}
            </button>
          );
        })}
      </div>

      <p className="encouraging-toast" role="status">
        {note}
      </p>

      <MandatorySkipBar showBack onBackToHub={onBack} onSkip={onSkip} />
    </section>
  );
}

/* ============================================================================
 * ACTIVITY SELECTION HUB
 * ============================================================================ */
const ACTIVITY_CARDS: Array<{
  id: Exclude<ActivityId, 'hub'>;
  title: string;
  subtitle: string;
  timeTag: string;
  accentClass: string;
  icon: string;
}> = [
  {
    id: 'mystery_box',
    title: 'The Mystery Gift Box',
    subtitle:
      'Choose from four beautifully wrapped presents and watch its golden ribbon untie.',
    timeTag: '~8 seconds · Most Popular',
    accentClass: 'accent-crimson',
    icon: '🎁'
  },
  {
    id: 'wheel',
    title: 'The Magic Wheel',
    subtitle:
      'Give the illuminated festive wheel a spin to unlock your mystery surprise.',
    timeTag: '~6 seconds · Classic Spin',
    accentClass: 'accent-midnight',
    icon: '🎡'
  },
  {
    id: 'golden_envelope',
    title: 'The Golden Envelope',
    subtitle:
      'Unseal a golden wax crest and draw an embossed festive invitation card.',
    timeTag: '~6 seconds · Calm & Elegant',
    accentClass: 'accent-gold',
    icon: '✉️'
  },
  {
    id: 'snow_globe',
    title: 'The Magic Snow Globe',
    subtitle:
      'Tap the crystal winter globe to swirl snowflakes and awaken a golden gift.',
    timeTag: '~7 seconds · Magical Tap',
    accentClass: 'accent-evergreen',
    icon: '❄️'
  },
  {
    id: 'gift_dash',
    title: "Santa's Gift Dash",
    subtitle:
      'Collect five glowing gifts across a peaceful snowy courtyard at your own pace.',
    timeTag: '~15 seconds · Gentle Tap',
    accentClass: 'accent-crimson',
    icon: '🌟'
  },
  {
    id: 'memory_match',
    title: 'The Festive Memory Match',
    subtitle:
      'Turn over six large festive cards to match three celebratory pairs.',
    timeTag: '~15 seconds · Relaxed Puzzle',
    accentClass: 'accent-midnight',
    icon: '🔔'
  }
];

export function FestiveActivities({
  firstName,
  hasRevealedFriend,
  reducedMotion,
  soundEnabled,
  onTriggerReveal,
  onViewFriendInstant,
  onOpenGreetingCard,
  onActivityComplete,
}: {
  firstName: string;
  hasRevealedFriend: boolean;
  reducedMotion: boolean;
  soundEnabled: boolean;
  onTriggerReveal: () => void;
  onViewFriendInstant: () => void;
  onOpenGreetingCard: () => void;
  onActivityComplete?: (activityId: Exclude<ActivityId, 'hub'>) => void;
}) {
  const [active, setActive] = useState<ActivityId>('hub');

  const handleComplete = (activityId: Exclude<ActivityId, 'hub'>) => {
    onActivityComplete?.(activityId);
    onTriggerReveal();
  };

  if (active === 'wheel') {
    return (
      <MagicWheelActivity
        reducedMotion={reducedMotion}
        soundEnabled={soundEnabled}
        onUnlockReveal={() => handleComplete('wheel')}
        onSkip={onTriggerReveal}
        onBack={() => setActive('hub')}
      />
    );
  }

  if (active === 'mystery_box') {
    return (
      <MysteryGiftBoxActivity
        reducedMotion={reducedMotion}
        soundEnabled={soundEnabled}
        onUnlockReveal={() => handleComplete('mystery_box')}
        onSkip={onTriggerReveal}
        onBack={() => setActive('hub')}
      />
    );
  }

  if (active === 'gift_dash') {
    return (
      <GiftDashActivity
        soundEnabled={soundEnabled}
        onUnlockReveal={() => handleComplete('gift_dash')}
        onSkip={onTriggerReveal}
        onBack={() => setActive('hub')}
      />
    );
  }

  if (active === 'golden_envelope') {
    return (
      <GoldenEnvelopeActivity
        reducedMotion={reducedMotion}
        soundEnabled={soundEnabled}
        onUnlockReveal={() => handleComplete('golden_envelope')}
        onSkip={onTriggerReveal}
        onBack={() => setActive('hub')}
      />
    );
  }

  if (active === 'snow_globe') {
    return (
      <MagicSnowGlobeActivity
        reducedMotion={reducedMotion}
        soundEnabled={soundEnabled}
        onUnlockReveal={() => handleComplete('snow_globe')}
        onSkip={onTriggerReveal}
        onBack={() => setActive('hub')}
      />
    );
  }

  if (active === 'memory_match') {
    return (
      <FestiveMemoryActivity
        soundEnabled={soundEnabled}
        onUnlockReveal={() => handleComplete('memory_match')}
        onSkip={onTriggerReveal}
        onBack={() => setActive('hub')}
      />
    );
  }

  return (
    <section className="card hub-invitation-card">
      {/* Instant Access Strip when Friend is Already Revealed */}
      {hasRevealedFriend ? (
        <div className="already-revealed-strip">
          <div>
            <strong>🎁 You have discovered your Secret Santa friend!</strong>
            <span>
              View their delivery address &amp; preferences anytime without
              replaying any game.
            </span>
          </div>
          <div className="already-revealed-btns">
            <button
              type="button"
              onClick={onViewFriendInstant}
              className="primary"
            >
              View My Friend Again
            </button>
            <button
              type="button"
              onClick={onOpenGreetingCard}
              className="gold-outline-btn"
            >
              💌 Create a Greeting Card
            </button>
          </div>
        </div>
      ) : null}

      <div className="hub-greeting-header">
        <div>
          <span className="small-title">Optional Festive Games</span>
          <h2>Hello, {firstName}!</h2>
          <p className="hub-question">
            Pick a quick 10-second festive activity to unwrap your match, or skip
            straight to your reveal.
          </p>
        </div>
        <button
          type="button"
          onClick={onTriggerReveal}
          className="skip-prominent-btn"
        >
          🎁 Skip Games &amp; Reveal My Friend
        </button>
      </div>

      <div className="six-activities-grid">
        {ACTIVITY_CARDS.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setActive(item.id)}
            className={`activity-invite-card ${item.accentClass}`}
          >
            <div className="activity-card-top">
              <span className="activity-emblem" aria-hidden="true">
                {item.icon}
              </span>
              <span className="activity-time-pill">{item.timeTag}</span>
            </div>
            <h3>{item.title}</h3>
            <p>{item.subtitle}</p>
            <span className="activity-cta-row">Begin Experience →</span>
          </button>
        ))}
      </div>

      <MandatorySkipBar showBack={false} onSkip={onTriggerReveal} />
    </section>
  );
}
