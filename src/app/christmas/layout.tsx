import type { Metadata } from 'next';
import React from 'react';
import './christmas.css';

export const metadata: Metadata = {
  title: 'Christmas Friend Selector | DAOZ360',
  description:
    'War-themed Mountain Capture Christmas Friend Selector game with live admin orchestration on DAOZ360.',
};

export default function ChristmasLayout({ children }: { children: React.ReactNode }) {
  return <div className="xmas-root">{children}</div>;
}
