'use client';

import React, { useRef, useState } from 'react';
import { Check, Copy, Download, Upload } from 'lucide-react';
import { CATEGORIES, ToolDefinition } from '../types';

export const TOOLKIT_API_BASE =
  process.env.NEXT_PUBLIC_TOOLKIT_API_URL || '/omnipost-api/toolkit';

export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B';
  const units = ['B', 'KB', 'MB', 'GB'];
  let val = bytes;
  let idx = 0;
  while (val >= 1024 && idx < units.length - 1) {
    val /= 1024;
    idx += 1;
  }
  return `${val >= 10 || idx === 0 ? val.toFixed(0) : val.toFixed(1)} ${units[idx]}`;
}

export function downloadBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 4000);
}

export function downloadTextFile(text: string, filename: string, mime = 'text/plain;charset=utf-8'): void {
  downloadBlob(new Blob([text], { type: mime }), filename);
}

export async function postToolkitFile(
  endpoint: string,
  body: FormData | Record<string, unknown>,
  fallbackFilename: string
): Promise<{
  blob: Blob;
  filename: string;
  headers: Headers;
}> {
  const isForm = body instanceof FormData;
  const res = await fetch(`${TOOLKIT_API_BASE}${endpoint}`, {
    method: 'POST',
    headers: isForm ? undefined : { 'Content-Type': 'application/json' },
    body: isForm ? body : JSON.stringify(body),
  });

  if (!res.ok) {
    let detail = `Request failed (${res.status})`;
    try {
      const err = await res.json();
      if (err?.detail) detail = typeof err.detail === 'string' ? err.detail : JSON.stringify(err.detail);
    } catch {
      const txt = await res.text().catch(() => '');
      if (txt) detail = txt.slice(0, 200);
    }
    throw new Error(detail);
  }

  const disp = res.headers.get('Content-Disposition') || '';
  const match = disp.match(/filename="?([^"]+)"?/i);
  const filename = match?.[1] || fallbackFilename;
  const blob = await res.blob();
  return { blob, filename, headers: res.headers };
}

export async function postToolkitJson<T = unknown>(
  endpoint: string,
  body: FormData | Record<string, unknown>
): Promise<T> {
  const isForm = body instanceof FormData;
  const res = await fetch(`${TOOLKIT_API_BASE}${endpoint}`, {
    method: 'POST',
    headers: isForm ? undefined : { 'Content-Type': 'application/json' },
    body: isForm ? body : JSON.stringify(body),
  });

  if (!res.ok) {
    let detail = `Request failed (${res.status})`;
    try {
      const err = await res.json();
      if (err?.detail) detail = typeof err.detail === 'string' ? err.detail : JSON.stringify(err.detail);
    } catch {
      const txt = await res.text().catch(() => '');
      if (txt) detail = txt.slice(0, 200);
    }
    throw new Error(detail);
  }

  return (await res.json()) as T;
}

export function ToolHeader({ tool }: { tool: ToolDefinition }) {
  const cat = CATEGORIES.find((c) => c.id === tool.category);
  return (
    <div className="ptk-tool-header">
      <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 8 }}>
        <span className="ptk-badge">{cat?.name || tool.category}</span>
        <span
          style={{
            fontSize: '0.74rem',
            fontWeight: 700,
            color: '#52525B',
            background: '#FFFFFF',
            border: '1px solid #E7E7E5',
            borderRadius: 9999,
            padding: '4px 11px',
          }}
        >
          Engine: {tool.engine} &bull; Zero AI API
        </span>
      </div>
      <h1 className="ptk-tool-title">{tool.name}</h1>
      <p className="ptk-tool-desc">{tool.shortDesc}</p>
    </div>
  );
}

export function DropZone({
  accept,
  multiple = false,
  label,
  hint,
  onFiles,
}: {
  accept?: string;
  multiple?: boolean;
  label: string;
  hint?: string;
  onFiles: (files: File[]) => void;
}) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [dragOver, setDragOver] = useState(false);

  const handleList = (list: FileList | null) => {
    if (!list || list.length === 0) return;
    onFiles(Array.from(list));
  };

  return (
    <div
      className={`ptk-dropzone ${dragOver ? 'is-dragover' : ''}`}
      role="button"
      tabIndex={0}
      onClick={() => inputRef.current?.click()}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          inputRef.current?.click();
        }
      }}
      onDragOver={(e) => {
        e.preventDefault();
        setDragOver(true);
      }}
      onDragLeave={() => setDragOver(false)}
      onDrop={(e) => {
        e.preventDefault();
        setDragOver(false);
        handleList(e.dataTransfer.files);
      }}
    >
      <input
        ref={inputRef}
        type="file"
        accept={accept}
        multiple={multiple}
        style={{ display: 'none' }}
        onChange={(e) => {
          handleList(e.target.files);
          e.target.value = '';
        }}
      />
      <div className="ptk-dropzone-icon">
        <Upload size={22} />
      </div>
      <div style={{ fontFamily: 'Manrope, sans-serif', fontWeight: 700, fontSize: '0.95rem', color: '#171717' }}>
        {label}
      </div>
      {hint && (
        <div style={{ fontSize: '0.82rem', color: '#52525B', marginTop: 4 }}>
          {hint}
        </div>
      )}
    </div>
  );
}

export function CopyButton({
  text,
  label = 'Copy',
  onNotify,
}: {
  text: string;
  label?: string;
  onNotify?: (msg: string) => void;
}) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      onNotify?.('Copied to clipboard');
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      onNotify?.('Could not access clipboard');
    }
  };

  return (
    <button type="button" className="ptk-btn-secondary" onClick={handleCopy} disabled={!text}>
      {copied ? <Check size={15} /> : <Copy size={15} />}
      <span>{copied ? 'Copied' : label}</span>
    </button>
  );
}

export function DownloadTextButton({
  text,
  filename,
  label = 'Download',
  mime,
}: {
  text: string;
  filename: string;
  label?: string;
  mime?: string;
}) {
  return (
    <button
      type="button"
      className="ptk-btn-secondary"
      onClick={() => downloadTextFile(text, filename, mime)}
      disabled={!text}
    >
      <Download size={15} />
      <span>{label}</span>
    </button>
  );
}

export function playChime(): void {
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const ctx = new AudioCtx();
    const now = ctx.currentTime;
    [523.25, 659.25, 783.99].forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + idx * 0.14);
      gain.gain.setValueAtTime(0.001, now + idx * 0.14);
      gain.gain.exponentialRampToValueAtTime(0.18, now + idx * 0.14 + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.14 + 0.4);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + idx * 0.14);
      osc.stop(now + idx * 0.14 + 0.42);
    });
  } catch {
    // Audio playback optional
  }
}
