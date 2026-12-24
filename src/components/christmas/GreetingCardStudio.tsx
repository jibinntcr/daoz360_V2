'use client';

import React, { useState } from 'react';

interface GreetingTemplate {
  id: string;
  name: string;
  bgStart: string;
  bgEnd: string;
  borderOuter: string;
  borderInner: string;
  accentColor: string;
  titleColor: string;
  bodyColor: string;
  emblem: string;
}

const TEMPLATES: GreetingTemplate[] = [
  {
    id: 'midnight',
    name: 'Midnight Starlight',
    bgStart: '#0C2336',
    bgEnd: '#153B56',
    borderOuter: '#D4A853',
    borderInner: 'rgba(212, 168, 83, 0.42)',
    accentColor: '#F3D078',
    titleColor: '#FAF7F0',
    bodyColor: '#EAE4D7',
    emblem: '✦  ❄  ✦'
  },
  {
    id: 'crimson',
    name: 'Royal Festive Red',
    bgStart: '#8E1B2D',
    bgEnd: '#B8253B',
    borderOuter: '#F1C96B',
    borderInner: 'rgba(241, 201, 107, 0.45)',
    accentColor: '#F8DF9D',
    titleColor: '#FFFDF9',
    bodyColor: '#FCEEEB',
    emblem: '✧  🎀  ✧'
  },
  {
    id: 'evergreen',
    name: 'Evergreen Garden',
    bgStart: '#114A37',
    bgEnd: '#1B6B50',
    borderOuter: '#DFB65F',
    borderInner: 'rgba(223, 182, 95, 0.45)',
    accentColor: '#F4D58D',
    titleColor: '#FAF7F0',
    bodyColor: '#E6F2EC',
    emblem: '✦  🎁  ✦'
  },
  {
    id: 'ivory',
    name: 'Ivory & Gold Foil',
    bgStart: '#FDFBF5',
    bgEnd: '#F4ECE0',
    borderOuter: '#C6973F',
    borderInner: 'rgba(193, 39, 61, 0.28)',
    accentColor: '#B82438',
    titleColor: '#102C3D',
    bodyColor: '#2B4356',
    emblem: '✦  ✧  ✦'
  }
];

function wrapCanvasParagraphs(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  const paragraphs = text.split('\n');
  const lines: string[] = [];

  for (const para of paragraphs) {
    const trimmed = para.trim();
    if (!trimmed) {
      lines.push('');
      continue;
    }
    const words = trimmed.split(/\s+/);
    let currentLine = words[0] || '';

    for (let i = 1; i < words.length; i++) {
      const candidate = `${currentLine} ${words[i]}`;
      if (ctx.measureText(candidate).width <= maxWidth) {
        currentLine = candidate;
      } else {
        lines.push(currentLine);
        currentLine = words[i];
      }
    }
    lines.push(currentLine);
  }
  return lines;
}

export function GreetingCardStudio({
  open,
  friendName,
  onClose,
  onCardDownloaded,
}: {
  open: boolean;
  friendName: string;
  onClose: () => void;
  onCardDownloaded?: () => void;
}) {
  const [selectedId, setSelectedId] = useState<string>('midnight');
  const [salutation, setSalutation] = useState<string>(
    friendName ? `Dear ${friendName},` : 'Dear Friend,'
  );
  const [message, setMessage] = useState<string>(
    'Some friendships begin with a conversation. Others begin with a little surprise.\n\nWishing you happiness, laughter and wonderful memories.'
  );
  const [signOff, setSignOff] = useState<string>(
    'With warm festive wishes from your Secret Santa'
  );

  if (!open) return null;

  const tpl = TEMPLATES.find((t) => t.id === selectedId) || TEMPLATES[0];

  const handleDownloadCard = () => {
    const canvas = document.createElement('canvas');
    canvas.width = 1200;
    canvas.height = 840;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Background Gradient
    const grad = ctx.createLinearGradient(0, 0, 1200, 840);
    grad.addColorStop(0, tpl.bgStart);
    grad.addColorStop(1, tpl.bgEnd);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 1200, 840);

    // Outer & Inner Decorative Borders
    ctx.strokeStyle = tpl.borderOuter;
    ctx.lineWidth = 5;
    ctx.strokeRect(42, 42, 1116, 756);

    ctx.strokeStyle = tpl.borderInner;
    ctx.lineWidth = 2;
    ctx.strokeRect(62, 62, 1076, 716);

    // Corner Stars
    ctx.fillStyle = tpl.accentColor;
    ctx.font = '28px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('✦', 84, 96);
    ctx.fillText('✦', 1116, 96);
    ctx.fillText('✦', 84, 756);
    ctx.fillText('✦', 1116, 756);

    // Top Emblem & Event Header
    ctx.font = 'bold 20px Arial, sans-serif';
    ctx.fillStyle = tpl.accentColor;
    ctx.fillText('SECRET SANTA 2026', 600, 145);

    // Salutation
    ctx.font = 'italic 38px Georgia, serif';
    ctx.fillStyle = tpl.titleColor;
    ctx.fillText(salutation.slice(0, 60), 600, 235);

    // Divider
    ctx.strokeStyle = tpl.borderOuter;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(460, 265);
    ctx.lineTo(740, 265);
    ctx.stroke();

    // Body Message
    ctx.font = '28px Georgia, serif';
    ctx.fillStyle = tpl.bodyColor;
    const wrapped = wrapCanvasParagraphs(ctx, message, 880).slice(0, 9);
    let y = 340;
    for (const line of wrapped) {
      if (line === '') {
        y += 22;
      } else {
        ctx.fillText(line, 600, y);
        y += 42;
      }
    }

    // Sign-off (anonymous by default)
    ctx.font = 'italic 25px Georgia, serif';
    ctx.fillStyle = tpl.accentColor;
    ctx.fillText(signOff.slice(0, 75), 600, 665);

    // Footer Tagline
    ctx.font = '600 17px Arial, sans-serif';
    ctx.fillStyle = tpl.bodyColor;
    ctx.fillText(
      'Different Cities. Wonderful People. One Festive Surprise.',
      600,
      728
    );

    const link = document.createElement('a');
    link.download = 'Secret-Santa-2026-Greeting-Card.png';
    link.href = canvas.toDataURL('image/png');
    link.click();
    onCardDownloaded?.();
  };

  return (
    <div
      className="cinematic-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="Create a personalized greeting card"
    >
      <div className="greeting-studio-modal">
        <div className="heading-row" style={{ marginBottom: 14 }}>
          <div>
            <span className="small-title">Personalized Keepsake</span>
            <h2 style={{ margin: '4px 0 0' }}>Create a Festive Greeting Card</h2>
          </div>
          <button type="button" onClick={onClose} className="secondary">
            ✕ Close
          </button>
        </div>

        <p style={{ marginBottom: 16, fontSize: 15 }}>
          Choose a festive design and personalize your message. Your identity stays
          completely secret unless you choose to write your name, and nothing is
          sent automatically.
        </p>

        {/* Template Selector */}
        <div className="template-pills" role="radiogroup" aria-label="Card templates">
          {TEMPLATES.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setSelectedId(t.id)}
              className={`template-pill ${selectedId === t.id ? 'selected' : ''}`}
            >
              <span
                className="template-swatch"
                style={{
                  background: `linear-gradient(135deg, ${t.bgStart}, ${t.bgEnd})`,
                  borderColor: t.borderOuter
                }}
              />
              <span>{t.name}</span>
            </button>
          ))}
        </div>

        <div className="greeting-studio-grid">
          {/* Live Visual Preview */}
          <div
            className="greeting-live-preview"
            style={{
              background: `linear-gradient(135deg, ${tpl.bgStart}, ${tpl.bgEnd})`,
              borderColor: tpl.borderOuter
            }}
          >
            <div
              className="greeting-live-inner"
              style={{ borderColor: tpl.borderInner }}
            >
              <div
                className="greeting-live-eyebrow"
                style={{ color: tpl.accentColor }}
              >
                SECRET SANTA 2026
              </div>
              <h3 style={{ color: tpl.titleColor }}>{salutation}</h3>
              <div
                className="greeting-live-rule"
                style={{ backgroundColor: tpl.borderOuter }}
              />
              <p
                className="greeting-live-body"
                style={{ color: tpl.bodyColor }}
              >
                {message}
              </p>
              <div
                className="greeting-live-signoff"
                style={{ color: tpl.accentColor }}
              >
                {signOff}
              </div>
              <div
                className="greeting-live-footer"
                style={{ color: tpl.bodyColor }}
              >
                Different Cities. Wonderful People. One Festive Surprise.
              </div>
            </div>
          </div>

          {/* Editor Controls */}
          <div className="form-stack">
            <div className="field-card">
              <label htmlFor="gc-salutation">Greeting Line</label>
              <input
                id="gc-salutation"
                className="field-input"
                type="text"
                maxLength={60}
                value={salutation}
                onChange={(e) => setSalutation(e.target.value)}
              />
            </div>

            <div className="field-card">
              <label htmlFor="gc-body">Your Festive Message</label>
              <textarea
                id="gc-body"
                className="field-input"
                rows={4}
                maxLength={420}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
              />
            </div>

            <div className="field-card">
              <label htmlFor="gc-signoff">
                Anonymous Sign-Off
                <span className="field-note">
                  Kept anonymous by default so the surprise stays alive!
                </span>
              </label>
              <input
                id="gc-signoff"
                className="field-input"
                type="text"
                maxLength={75}
                value={signOff}
                onChange={(e) => setSignOff(e.target.value)}
              />
            </div>

            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
              <button
                type="button"
                onClick={handleDownloadCard}
                className="primary"
                style={{ flex: 1 }}
              >
                ⬇ Download Greeting Card (PNG)
              </button>
              <button type="button" onClick={onClose} className="secondary">
                Done
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
