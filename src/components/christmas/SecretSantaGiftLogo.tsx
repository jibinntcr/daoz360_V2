'use client';

import React from 'react';

export function SecretSantaGiftLogo() {
  return (
    <div className="gift-logo" aria-hidden="true">
      <span className="logo-spark s1">✦</span>
      <span className="logo-spark s2">✶</span>
      <svg viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg">
        <rect
          x="5"
          y="14"
          width="22"
          height="14"
          rx="2.5"
          fill="url(#boxRed)"
          stroke="#FCE5A2"
          strokeWidth="1"
        />
        <rect x="13.8" y="14" width="4.4" height="14" fill="#F4C95D" />
        <rect
          x="5"
          y="19.2"
          width="22"
          height="3.2"
          fill="#F4C95D"
          opacity="0.9"
        />
        <g className="lid-group">
          <path
            d="M16 10.5C13.5 6.8 9.2 6.8 9.5 9.6C9.8 11.4 13.4 11.2 16 10.5Z"
            fill="#F6D069"
            stroke="#FFF4CC"
            strokeWidth="0.8"
          />
          <path
            d="M16 10.5C18.5 6.8 22.8 6.8 22.5 9.6C22.2 11.4 18.6 11.2 16 10.5Z"
            fill="#F6D069"
            stroke="#FFF4CC"
            strokeWidth="0.8"
          />
          <circle cx="16" cy="10.2" r="1.7" fill="#FFE8A3" />
          <rect
            x="3.5"
            y="10.5"
            width="25"
            height="4.2"
            rx="1.6"
            fill="url(#lidRed)"
            stroke="#FCE5A2"
            strokeWidth="1"
          />
          <rect x="13.8" y="10.5" width="4.4" height="4.2" fill="#FFE083" />
        </g>
        <defs>
          <linearGradient
            id="boxRed"
            x1="5"
            y1="14"
            x2="27"
            y2="28"
            gradientUnits="userSpaceOnUse"
          >
            <stop stopColor="#E34C58" />
            <stop offset="1" stopColor="#A6222E" />
          </linearGradient>
          <linearGradient
            id="lidRed"
            x1="3.5"
            y1="10.5"
            x2="28.5"
            y2="14.7"
            gradientUnits="userSpaceOnUse"
          >
            <stop stopColor="#EE5C67" />
            <stop offset="1" stopColor="#B82937" />
          </linearGradient>
        </defs>
      </svg>
    </div>
  );
}
