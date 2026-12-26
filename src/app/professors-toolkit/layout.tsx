import type { Metadata, Viewport } from 'next';
import React from 'react';
import './toolkit.css';

const TITLE = 'Professors ToolKit — DAOZ360 Academic Utilities Platform';
const DESCRIPTION =
  '38 fast, practical, non-AI academic tools for lecturers and professors: Document Surgeon (PDF/Word/OCR), Academic Utilities, Classroom Tools, and File Converters powered by Python & React.';

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  themeColor: '#FF5A00',
};

export const metadata: Metadata = {
  metadataBase: new URL('https://daoz360.ai'),
  title: TITLE,
  description: DESCRIPTION,
  alternates: {
    canonical: 'https://daoz360.ai/professors-toolkit',
  },
  openGraph: {
    type: 'website',
    siteName: 'DAOZ360',
    url: 'https://daoz360.ai/professors-toolkit',
    title: TITLE,
    description: DESCRIPTION,
  },
};

export default function ProfessorsToolkitLayout({ children }: { children: React.ReactNode }) {
  return <div className="ptk-root">{children}</div>;
}
