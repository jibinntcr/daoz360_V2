'use client';

import React, { useRef, useState } from 'react';

type CardFormatId = 'square' | 'story' | 'landscape';

interface PromoTheme {
  id: string;
  name: string;
  bgStart: string;
  bgMid: string;
  bgEnd: string;
  accent: string;
  accentSoft: string;
  titleColor: string;
  bodyColor: string;
  badgeBg: string;
  badgeText: string;
}

const PROMO_THEMES: PromoTheme[] = [
  {
    id: 'midnight',
    name: 'Midnight Gold',
    bgStart: '#081828',
    bgMid: '#0F2940',
    bgEnd: '#184463',
    accent: '#F2CF7C',
    accentSoft: 'rgba(242, 207, 124, 0.22)',
    titleColor: '#FFFDF7',
    bodyColor: '#E3EDF7',
    badgeBg: 'rgba(242, 207, 124, 0.16)',
    badgeText: '#F8DF9D',
  },
  {
    id: 'crimson',
    name: 'Royal Crimson',
    bgStart: '#5E0E1D',
    bgMid: '#8F192E',
    bgEnd: '#BE263B',
    accent: '#F7D98B',
    accentSoft: 'rgba(247, 217, 139, 0.22)',
    titleColor: '#FFFDF9',
    bodyColor: '#FCECEE',
    badgeBg: 'rgba(255, 245, 220, 0.16)',
    badgeText: '#FDE8B2',
  },
  {
    id: 'evergreen',
    name: 'Evergreen Pine',
    bgStart: '#0A2E22',
    bgMid: '#134D3A',
    bgEnd: '#1D7055',
    accent: '#F0CB73',
    accentSoft: 'rgba(240, 203, 115, 0.22)',
    titleColor: '#FAF7F0',
    bodyColor: '#E5F5EE',
    badgeBg: 'rgba(240, 203, 115, 0.16)',
    badgeText: '#F8DE9A',
  },
  {
    id: 'daoz',
    name: 'DAOZ360 Sunset',
    bgStart: '#23130A',
    bgMid: '#8C2D00',
    bgEnd: '#FF5A00',
    accent: '#FFD37A',
    accentSoft: 'rgba(255, 211, 122, 0.24)',
    titleColor: '#FFF9F5',
    bodyColor: '#FFEFE4',
    badgeBg: 'rgba(255, 249, 245, 0.16)',
    badgeText: '#FFE4A8',
  },
];

const CARD_FORMATS: Record<
  CardFormatId,
  { label: string; tag: string; width: number; height: number; aspectCss: string }
> = {
  square: {
    label: 'Square Post',
    tag: 'Instagram · LinkedIn · FB',
    width: 1080,
    height: 1080,
    aspectCss: '1 / 1',
  },
  story: {
    label: 'Story / Status',
    tag: 'IG Story · WhatsApp',
    width: 1080,
    height: 1500,
    aspectCss: '1080 / 1500',
  },
  landscape: {
    label: 'Wide Banner',
    tag: 'X (Twitter) · LinkedIn',
    width: 1200,
    height: 675,
    aspectCss: '16 / 9',
  },
};

const QUOTE_PRESETS = [
  "I'm officially participating in Secret Santa 2026! Spreading holiday joy & surprise gifts!",
  'Counting down to unwrap my secret Christmas Friend & share festive cheer!',
  'One friend, one thoughtful surprise — celebrating Secret Santa 2026 with DAOZ360!',
  'Holiday magic, festive games & secret gifts — join Secret Santa 2026!',
];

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

function wrapLines(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string[] {
  const words = text.trim().split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let cur = '';
  for (const w of words) {
    const test = cur ? `${cur} ${w}` : w;
    if (ctx.measureText(test).width <= maxWidth) {
      cur = test;
    } else {
      if (cur) lines.push(cur);
      cur = w;
    }
  }
  if (cur) lines.push(cur);
  return lines;
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

export function SocialPromoCardStudio({
  userName,
  userTagline,
  userScore,
  onCardGenerated,
  onNotify,
}: {
  userName: string;
  userTagline?: string;
  userScore?: number;
  onCardGenerated?: () => void;
  onNotify?: (msg: string) => void;
}) {
  const [themeId, setThemeId] = useState<string>('midnight');
  const [formatId, setFormatId] = useState<CardFormatId>('square');
  const [displayName, setDisplayName] = useState(userName || 'Secret Santa Player');
  const [tagline, setTagline] = useState(userTagline || 'Secret Santa 2026 Participant');
  const [caption, setCaption] = useState(QUOTE_PRESETS[0]);
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);
  const [rendering, setRendering] = useState(false);
  const avatarInputRef = useRef<HTMLInputElement | null>(null);

  const theme = PROMO_THEMES.find((t) => t.id === themeId) || PROMO_THEMES[0];
  const format = CARD_FORMATS[formatId];

  const handleSelectAvatar = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      onNotify?.('Please select a valid JPG, PNG, or WebP photo.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => setAvatarUrl(String(reader.result || ''));
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const renderCardBlob = async (): Promise<Blob> => {
    const { width: W, height: H } = format;
    const canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas unavailable');

    // Rich diagonal festive gradient background
    const grad = ctx.createLinearGradient(0, 0, W, H);
    grad.addColorStop(0, theme.bgStart);
    grad.addColorStop(0.55, theme.bgMid);
    grad.addColorStop(1, theme.bgEnd);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);

    // Subtle radial golden ambient glow behind center crest
    const rad = ctx.createRadialGradient(W * 0.5, H * 0.36, 20, W * 0.5, H * 0.36, Math.min(W, H) * 0.52);
    rad.addColorStop(0, theme.accentSoft);
    rad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = rad;
    ctx.fillRect(0, 0, W, H);

    // Decorative subtle snowflakes & sparkles
    const sparkles = [
      [0.12, 0.14, '✦', 28],
      [0.86, 0.16, '❄', 32],
      [0.18, 0.84, '❄', 26],
      [0.84, 0.82, '✦', 30],
      [0.09, 0.5, '✧', 22],
      [0.91, 0.48, '✧', 22],
      [0.28, 0.11, '❄', 18],
      [0.74, 0.12, '✦', 20],
    ] as const;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (const [rx, ry, glyph, sz] of sparkles) {
      ctx.save();
      ctx.globalAlpha = 0.42;
      ctx.fillStyle = theme.accent;
      ctx.font = `${sz}px Georgia, serif`;
      ctx.fillText(glyph, W * rx, H * ry);
      ctx.restore();
    }

    // Outer & inner luxury gold double frame
    const pad = Math.round(Math.min(W, H) * 0.045);
    ctx.strokeStyle = theme.accent;
    ctx.lineWidth = 4;
    drawRoundedRect(ctx, pad, pad, W - pad * 2, H - pad * 2, 28);
    ctx.stroke();

    ctx.save();
    ctx.globalAlpha = 0.4;
    ctx.lineWidth = 1.5;
    drawRoundedRect(ctx, pad + 14, pad + 14, W - (pad + 14) * 2, H - (pad + 14) * 2, 20);
    ctx.stroke();
    ctx.restore();

    const isLandscape = formatId === 'landscape';
    const centerX = W / 2;

    // Top Festive Pill Badge
    const pillY = isLandscape ? pad + 56 : pad + 78;
    const pillW = isLandscape ? 430 : 470;
    const pillH = 46;
    ctx.fillStyle = theme.badgeBg;
    drawRoundedRect(ctx, centerX - pillW / 2, pillY - pillH / 2, pillW, pillH, 999);
    ctx.fill();
    ctx.strokeStyle = theme.accent;
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.fillStyle = theme.badgeText;
    ctx.font = '700 20px "Segoe UI", Inter, sans-serif';
    ctx.fillText('🎄  SECRET SANTA 2026 · OFFICIAL PARTICIPANT  🎁', centerX, pillY + 1);

    // Avatar / Monogram Crest
    const avatarR = isLandscape ? 62 : formatId === 'story' ? 105 : 88;
    const avatarY = isLandscape ? pillY + 104 : formatId === 'story' ? pillY + 190 : pillY + 150;

    ctx.save();
    ctx.beginPath();
    ctx.arc(centerX, avatarY, avatarR + 7, 0, Math.PI * 2);
    ctx.fillStyle = theme.accent;
    ctx.fill();

    ctx.beginPath();
    ctx.arc(centerX, avatarY, avatarR, 0, Math.PI * 2);
    ctx.clip();

    if (avatarUrl) {
      await new Promise<void>((resolve) => {
        const img = new Image();
        img.onload = () => {
          const scale = Math.max((avatarR * 2) / img.width, (avatarR * 2) / img.height);
          const dw = img.width * scale;
          const dh = img.height * scale;
          ctx.drawImage(img, centerX - dw / 2, avatarY - dh / 2, dw, dh);
          resolve();
        };
        img.onerror = () => resolve();
        img.src = avatarUrl;
      });
    } else {
      ctx.fillStyle = theme.bgStart;
      ctx.fillRect(centerX - avatarR, avatarY - avatarR, avatarR * 2, avatarR * 2);
      ctx.fillStyle = theme.accent;
      ctx.font = `700 ${Math.round(avatarR * 0.72)}px Georgia, serif`;
      ctx.fillText(getInitials(displayName), centerX, avatarY + 4);
    }
    ctx.restore();

    // Name & Tagline
    const nameY = avatarY + avatarR + (isLandscape ? 48 : 66);
    ctx.fillStyle = theme.titleColor;
    ctx.font = `700 ${isLandscape ? 44 : 56}px Georgia, serif`;
    ctx.fillText(displayName.trim() || userName, centerX, nameY);

    const tagY = nameY + (isLandscape ? 36 : 44);
    ctx.fillStyle = theme.accent;
    ctx.font = `600 ${isLandscape ? 21 : 25}px "Segoe UI", Inter, sans-serif`;
    ctx.fillText(tagline.trim() || 'Secret Santa 2026 Participant', centerX, tagY);

    // Ornamental divider
    const divY = tagY + (isLandscape ? 28 : 42);
    ctx.save();
    ctx.strokeStyle = theme.accent;
    ctx.globalAlpha = 0.55;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(centerX - 160, divY);
    ctx.lineTo(centerX + 160, divY);
    ctx.stroke();
    ctx.restore();

    // Festive Quote
    ctx.fillStyle = theme.bodyColor;
    const quoteFontSize = isLandscape ? 25 : formatId === 'story' ? 36 : 31;
    ctx.font = `italic 500 ${quoteFontSize}px Georgia, serif`;
    const quoteLines = wrapLines(ctx, `"${caption.trim()}"`, W - pad * 2 - 140).slice(0, 4);
    const lineH = quoteFontSize * 1.48;
    const quoteStartY = divY + (isLandscape ? 42 : formatId === 'story' ? 88 : 62);
    quoteLines.forEach((line, idx) => {
      ctx.fillText(line, centerX, quoteStartY + idx * lineH);
    });

    // Optional Score Badge if user has earned points
    if (typeof userScore === 'number' && userScore > 0 && !isLandscape) {
      const scoreY = quoteStartY + quoteLines.length * lineH + (formatId === 'story' ? 76 : 42);
      const sw = 320;
      const sh = 44;
      ctx.fillStyle = theme.badgeBg;
      drawRoundedRect(ctx, centerX - sw / 2, scoreY - sh / 2, sw, sh, 999);
      ctx.fill();
      ctx.fillStyle = theme.accent;
      ctx.font = '700 20px "Segoe UI", Inter, sans-serif';
      ctx.fillText(`🏆 Festive Score: ${userScore} pts`, centerX, scoreY + 1);
    }

    // Bottom DAOZ360 Promotional Footer Strip
    const footerH = isLandscape ? 78 : 104;
    const footerY = H - pad - footerH - 18;
    const footerW = W - (pad + 36) * 2;
    ctx.fillStyle = 'rgba(0, 0, 0, 0.28)';
    drawRoundedRect(ctx, pad + 36, footerY, footerW, footerH, 18);
    ctx.fill();
    ctx.strokeStyle = theme.accentSoft;
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.fillStyle = theme.titleColor;
    ctx.font = `700 ${isLandscape ? 21 : 26}px "Segoe UI", Inter, sans-serif`;
    ctx.fillText(
      'PLAY SECRET SANTA 2026 ON DAOZ360',
      centerX,
      footerY + footerH * 0.36
    );
    ctx.fillStyle = theme.accent;
    ctx.font = `600 ${isLandscape ? 18 : 22}px "Segoe UI", Inter, sans-serif`;
    ctx.fillText(
      'daoz360.ai/secret-santa-2026  ·  Play Festive Games · Unwrap Your Friend',
      centerX,
      footerY + footerH * 0.72
    );

    return new Promise<Blob>((resolve, reject) => {
      canvas.toBlob((blob) => {
        if (blob) resolve(blob);
        else reject(new Error('Could not export card image'));
      }, 'image/png');
    });
  };

  const handleDownload = async () => {
    setRendering(true);
    try {
      const blob = await renderCardBlob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `secret-santa-2026-${formatId}-card.png`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      onCardGenerated?.();
      onNotify?.('🎨 Promo card downloaded! Ready to post on social media!');
    } catch {
      onNotify?.('Could not generate card image right now.');
    } finally {
      setRendering(false);
    }
  };

  const shareText = `${caption.trim()} 🎄🎁 Join Secret Santa 2026 on DAOZ360! https://daoz360.ai/secret-santa-2026`;

  const handleNativeShare = async () => {
    setRendering(true);
    try {
      const blob = await renderCardBlob();
      const file = new File([blob], `secret-santa-2026-${formatId}.png`, { type: 'image/png' });
      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({
          title: 'Secret Santa 2026 · DAOZ360',
          text: shareText,
          files: [file],
        });
        onCardGenerated?.();
        onNotify?.('🎉 Shared your Secret Santa 2026 card!');
      } else {
        // Fallback: download PNG + copy caption
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `secret-santa-2026-${formatId}-card.png`;
        document.body.appendChild(a);
        a.click();
        a.remove();
        URL.revokeObjectURL(url);
        navigator.clipboard?.writeText(shareText);
        onCardGenerated?.();
        onNotify?.('Card downloaded & caption copied — paste into Instagram, WhatsApp, or LinkedIn!');
      }
    } catch {
      // User dismissed share sheet
    } finally {
      setRendering(false);
    }
  };

  return (
    <section className="card promo-studio-card">
      <div className="heading-row" style={{ marginBottom: 14 }}>
        <div>
          <span className="small-title">Social Media Card Generator · +25 Scoreboard Pts</span>
          <h2>🎨 Share Your Secret Santa 2026 Card</h2>
          <p style={{ margin: '4px 0 0', color: 'var(--muted)', fontSize: 14.5 }}>
            Design a festive badge announcing you&apos;re playing <strong>Secret Santa 2026</strong>{' '}
            and share it on Instagram, WhatsApp, LinkedIn, or X to invite friends!
          </p>
        </div>
      </div>

      <div className="promo-studio-grid">
        {/* LIVE PREVIEW STAGE */}
        <div className="promo-preview-col">
          <div
            className="promo-live-card"
            style={{
              aspectRatio: format.aspectCss,
              background: `linear-gradient(135deg, ${theme.bgStart} 0%, ${theme.bgMid} 55%, ${theme.bgEnd} 100%)`,
              borderColor: theme.accent,
            }}
          >
            <div className="promo-live-inner" style={{ borderColor: theme.accentSoft }}>
              <span
                className="promo-live-pill"
                style={{
                  background: theme.badgeBg,
                  color: theme.badgeText,
                  borderColor: theme.accent,
                }}
              >
                🎄 SECRET SANTA 2026 · PARTICIPANT 🎁
              </span>

              <div
                className="promo-live-avatar"
                style={{
                  borderColor: theme.accent,
                  background: theme.bgStart,
                  color: theme.accent,
                }}
              >
                {avatarUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={avatarUrl} alt={displayName} />
                ) : (
                  <span>{getInitials(displayName)}</span>
                )}
              </div>

              <h3 className="promo-live-name" style={{ color: theme.titleColor }}>
                {displayName.trim() || userName}
              </h3>
              <div className="promo-live-tag" style={{ color: theme.accent }}>
                {tagline.trim() || 'Secret Santa 2026 Participant'}
              </div>

              <div className="promo-live-divider" style={{ background: theme.accent }} />

              <p className="promo-live-quote" style={{ color: theme.bodyColor }}>
                &ldquo;{caption.trim()}&rdquo;
              </p>

              {typeof userScore === 'number' && userScore > 0 ? (
                <span
                  className="promo-live-score"
                  style={{ background: theme.badgeBg, color: theme.accent }}
                >
                  🏆 Festive Score: {userScore} pts
                </span>
              ) : null}

              <div className="promo-live-footer" style={{ borderColor: theme.accentSoft }}>
                <strong style={{ color: theme.titleColor }}>PLAY SECRET SANTA 2026 ON DAOZ360</strong>
                <span style={{ color: theme.accent }}>daoz360.ai/secret-santa-2026</span>
              </div>
            </div>
          </div>
        </div>

        {/* CUSTOMIZATION CONTROLS */}
        <div className="form-stack">
          <div className="field-card">
            <label>1. CHOOSE FORMAT</label>
            <div className="promo-chip-row">
              {(Object.keys(CARD_FORMATS) as CardFormatId[]).map((fid) => (
                <button
                  key={fid}
                  type="button"
                  onClick={() => setFormatId(fid)}
                  className={`gift-filter-pill ${formatId === fid ? 'active' : ''}`}
                >
                  {CARD_FORMATS[fid].label}
                </button>
              ))}
            </div>
            <span className="field-note">Best for: {format.tag} ({format.width}×{format.height}px PNG)</span>
          </div>

          <div className="field-card">
            <label>2. CHOOSE FESTIVE THEME</label>
            <div className="promo-chip-row">
              {PROMO_THEMES.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setThemeId(t.id)}
                  className={`gift-filter-pill ${themeId === t.id ? 'active' : ''}`}
                >
                  <span
                    className="theme-dot"
                    style={{ background: `linear-gradient(135deg, ${t.bgMid}, ${t.accent})` }}
                  />
                  {t.name}
                </button>
              ))}
            </div>
          </div>

          <div className="form-two-col">
            <div className="field-card">
              <label htmlFor="promo-name">YOUR DISPLAY NAME</label>
              <input
                id="promo-name"
                type="text"
                maxLength={50}
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                className="field-input"
              />
            </div>

            <div className="field-card">
              <label htmlFor="promo-tagline">CITY / DEPARTMENT</label>
              <input
                id="promo-tagline"
                type="text"
                maxLength={60}
                value={tagline}
                onChange={(e) => setTagline(e.target.value)}
                className="field-input"
              />
            </div>
          </div>

          <div className="field-card">
            <label htmlFor="promo-caption">FESTIVE CAPTION</label>
            <textarea
              id="promo-caption"
              rows={2}
              maxLength={150}
              value={caption}
              onChange={(e) => setCaption(e.target.value)}
              className="field-input"
            />
            <div className="promo-chip-row" style={{ marginTop: 8 }}>
              {QUOTE_PRESETS.map((preset, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setCaption(preset)}
                  className="secondary btn-sm"
                >
                  Preset {idx + 1}
                </button>
              ))}
            </div>
          </div>

          <div className="field-card">
            <label>OPTIONAL SELFIE / PROFILE PHOTO</label>
            <input
              ref={avatarInputRef}
              type="file"
              accept="image/*"
              onChange={handleSelectAvatar}
              style={{ display: 'none' }}
            />
            <div className="admin-action-row">
              <button
                type="button"
                onClick={() => avatarInputRef.current?.click()}
                className="secondary btn-sm"
              >
                📷 {avatarUrl ? 'Change Photo' : 'Add Your Photo'}
              </button>
              {avatarUrl ? (
                <button
                  type="button"
                  onClick={() => setAvatarUrl(null)}
                  className="btn-danger-outline btn-sm"
                >
                  Use Initials
                </button>
              ) : null}
            </div>
          </div>

          {/* DOWNLOAD & SOCIAL SHARE BUTTONS */}
          <div className="admin-action-row" style={{ gap: 10 }}>
            <button
              type="button"
              disabled={rendering}
              onClick={handleDownload}
              className="primary"
              style={{ flex: 1 }}
            >
              {rendering ? 'Rendering HD Card...' : '⬇ Download HD Card (PNG)'}
            </button>
            <button
              type="button"
              disabled={rendering}
              onClick={handleNativeShare}
              className="gold-cta-btn"
              style={{ flex: 1 }}
            >
              📤 Share on Social Media
            </button>
          </div>

          <div className="promo-social-links">
            <a
              href={`https://wa.me/?text=${encodeURIComponent(shareText)}`}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => onCardGenerated?.()}
              className="secondary btn-sm"
              style={{ textDecoration: 'none' }}
            >
              💬 WhatsApp
            </a>
            <a
              href={`https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent('https://daoz360.ai/secret-santa-2026')}`}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => onCardGenerated?.()}
              className="secondary btn-sm"
              style={{ textDecoration: 'none' }}
            >
              💼 LinkedIn
            </a>
            <a
              href={`https://twitter.com/intent/tweet?text=${encodeURIComponent(shareText)}`}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => onCardGenerated?.()}
              className="secondary btn-sm"
              style={{ textDecoration: 'none' }}
            >
              𝕏 Post on X
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}
