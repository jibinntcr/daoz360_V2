import type { Metadata } from 'next';
import React from 'react';
import './christmas.css';

export const metadata: Metadata = {
  title: 'Secret Santa 2026 | DAOZ360',
  description:
    'Join Secret Santa 2026 — play festive mini-games and unwrap your confidential Christmas Friend.',
};

export default function ChristmasLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <div className="xmas-root">{children}</div>;
}
