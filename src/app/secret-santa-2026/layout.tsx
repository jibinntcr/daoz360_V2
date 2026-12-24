import type { Metadata } from 'next';
import React from 'react';
import '../christmas/christmas.css';

export const metadata: Metadata = {
  title: 'Secret Santa 2026',
  description:
    'Join Secret Santa 2026 — play festive mini-games, unwrap your secret friend, solve the Secret Santa mystery puzzle, climb the scoreboard, and share your festive social card.',
};

export default function SecretSanta2026Layout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <div className="xmas-root">{children}</div>;
}
