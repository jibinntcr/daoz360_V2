'use client';

import React, { useEffect, useState } from 'react';

const HUMOROUS_MESSAGES = [
  'Consulting the Department of Festive Affairs...',
  'Your surprise is currently under review...',
  'Waiting for one final approval...',
  'Checking whether all assignments have been evaluated...',
  'Searching across India for someone special...',
  'Good news! No committee meeting is required.',
  'Scheduling absolutely no additional meetings...',
  'Officially approved by the Department of Happiness.',
  'Your surprise has been approved without further clarification.',
  'A little patience... happiness is being wrapped!',
  'Adding an extra spoonful of festive magic...',
  'Your secret is safe with us.',
  'Happiness is being delivered...',
  'Unwrapping something wonderful...',
  'Almost there! The surprise is worth the wait.'
];

function pickRandomPair(): [string, string] {
  const firstIdx = Math.floor(Math.random() * HUMOROUS_MESSAGES.length);
  let secondIdx = Math.floor(Math.random() * (HUMOROUS_MESSAGES.length - 1));
  if (secondIdx >= firstIdx) secondIdx++;
  return [HUMOROUS_MESSAGES[firstIdx], HUMOROUS_MESSAGES[secondIdx]];
}

export function HumorousLoadingModal({
  open,
  reducedMotion
}: {
  open: boolean;
  reducedMotion: boolean;
}) {
  const [pair, setPair] = useState<[string, string]>(() => pickRandomPair());
  const [stepIdx, setStepIdx] = useState(0);

  useEffect(() => {
    if (!open) return;
    setPair(pickRandomPair());
    setStepIdx(0);
    if (reducedMotion) return;

    const timer = setTimeout(() => {
      setStepIdx(1);
    }, 1150);
    return () => clearTimeout(timer);
  }, [open, reducedMotion]);

  if (!open) return null;

  return (
    <div
      className="cinematic-backdrop"
      role="dialog"
      aria-modal="true"
      aria-live="polite"
      aria-label="Preparing your Secret Santa surprise"
    >
      {/* Decorative glowing lights */}
      <div className="cinematic-lights" aria-hidden="true">
        {Array.from({ length: 11 }, (_, i) => (
          <span
            key={i}
            className="fairy-bulb"
            style={{ animationDelay: `${i * 0.25}s` }}
          />
        ))}
      </div>

      <div className="loading-stage-card">
        <div className="loading-gift-orbit" aria-hidden="true">
          <span className="orbit-spark sp-a">✦</span>
          <span className="orbit-spark sp-b">✧</span>
          <span className="orbit-spark sp-c">❄</span>
          <svg
            viewBox="0 0 80 80"
            className="loading-svg-gift"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
          >
            <rect
              x="16"
              y="34"
              width="48"
              height="34"
              rx="5"
              fill="#C1273D"
              stroke="#F3D078"
              strokeWidth="2"
            />
            <rect x="35" y="34" width="10" height="34" fill="#E5BA5B" />
            <rect x="16" y="47" width="48" height="8" fill="#E5BA5B" opacity="0.9" />
            <g className="loading-svg-lid">
              <path
                d="M40 24C33 14 22 15 24 22C25 26 34 25 40 24Z"
                fill="#F3D078"
              />
              <path
                d="M40 24C47 14 58 15 56 22C55 26 46 25 40 24Z"
                fill="#F3D078"
              />
              <rect
                x="12"
                y="24"
                width="56"
                height="11"
                rx="3.5"
                fill="#D6364C"
                stroke="#F3D078"
                strokeWidth="2"
              />
              <rect x="35" y="24" width="10" height="11" fill="#F6D988" />
            </g>
          </svg>
        </div>

        <div className="loading-eyebrow">Secret Santa 2026</div>
        <p className="loading-humor-line">{pair[stepIdx]}</p>

        <div className="loading-dots" aria-hidden="true">
          <span className={stepIdx === 0 ? 'active' : ''} />
          <span className={stepIdx === 1 ? 'active' : ''} />
        </div>
      </div>
    </div>
  );
}
