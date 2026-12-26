'use client';

import React, { useState } from 'react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Download,
  FileText,
  Loader2,
  Lock,
  RotateCcw,
  RotateCw,
  Trash2,
  Unlock,
} from 'lucide-react';
import {
  DropZone,
  downloadBlob,
  formatBytes,
  postToolkitFile,
  postToolkitJson,
} from '../shared/ToolkitUI';

interface ToolProps {
  onNotify: (msg: string) => void;
}

/* ==========================================================================
   3. Merge PDFs
   ========================================================================== */
export function MergePdfsTool({ onNotify }: ToolProps) {
  const [files, setFiles] = useState<File[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const addFiles = (incoming: File[]) => {
    const pdfs = incoming.filter((f) => f.name.toLowerCase().endsWith('.pdf'));
    setFiles((prev) => [...prev, ...pdfs]);
    setError('');
  };

  const move = (idx: number, dir: -1 | 1) => {
    setFiles((prev) => {
      const next = [...prev];
      const target = idx + dir;
      if (target < 0 || target >= next.length) return prev;
      [next[idx], next[target]] = [next[target], next[idx]];
      return next;
    });
  };

  const handleMerge = async () => {
    if (files.length < 2) {
      setError('Please upload at least 2 PDF files.');
      return;
    }
    setBusy(true);
    setError('');
    try {
      const fd = new FormData();
      files.forEach((f) => fd.append('files', f));
      const { blob, filename } = await postToolkitFile('/merge-pdfs', fd, 'merged.pdf');
      downloadBlob(blob, filename);
      onNotify(`Merged ${files.length} PDFs successfully`);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to merge PDFs');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="ptk-card" style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <DropZone
        accept=".pdf,application/pdf"
        multiple
        label="Drop PDF files here or click to browse"
        hint="Upload 2 or more PDFs, reorder them below, then click Merge."
        onFiles={addFiles}
      />

      {files.length > 0 && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span className="ptk-label" style={{ margin: 0 }}>
              Merge Order ({files.length} files &bull; {formatBytes(files.reduce((s, f) => s + f.size, 0))})
            </span>
            <button type="button" className="ptk-btn-ghost ptk-btn-danger" onClick={() => setFiles([])}>
              Clear All
            </button>
          </div>
          {files.map((file, idx) => (
            <div key={`${file.name}-${idx}`} className="ptk-file-row">
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
                <span className="ptk-badge" style={{ padding: '2px 9px' }}>#{idx + 1}</span>
                <FileText size={16} color="#FF5A00" />
                <span style={{ fontWeight: 600, fontSize: '0.88rem', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  {file.name}
                </span>
                <span style={{ fontSize: '0.78rem', color: '#52525B', flexShrink: 0 }}>({formatBytes(file.size)})</span>
              </div>
              <div style={{ display: 'flex', gap: 4, flexShrink: 0 }}>
                <button type="button" className="ptk-btn-ghost" onClick={() => move(idx, -1)} disabled={idx === 0} aria-label="Move up">
                  <ArrowUp size={14} />
                </button>
                <button type="button" className="ptk-btn-ghost" onClick={() => move(idx, 1)} disabled={idx === files.length - 1} aria-label="Move down">
                  <ArrowDown size={14} />
                </button>
                <button
                  type="button"
                  className="ptk-btn-ghost ptk-btn-danger"
                  onClick={() => setFiles((p) => p.filter((_, i) => i !== idx))}
                  aria-label="Remove file"
                >
                  <Trash2 size={14} />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {error && <div className="ptk-alert-error">{error}</div>}

      <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
        <button type="button" className="ptk-btn-primary" onClick={handleMerge} disabled={busy || files.length < 2}>
          {busy ? <Loader2 size={16} className="animate-spin" /> : <Download size={16} />}
          <span>{busy ? 'Merging PDFs...' : 'Merge & Download PDF'}</span>
        </button>
      </div>
    </div>
  );
}

/* ==========================================================================
   4. Split PDF / Extract Pages
   ========================================================================== */
export function SplitPdfTool({ onNotify }: ToolProps) {
  const [file, setFile] = useState<File | null>(null);
  const [pageCount, setPageCount] = useState<number | null>(null);
  const [mode, setMode] = useState<'extract' | 'split'>('extract');
  const [ranges, setRanges] = useState('1-2');
  const [everyN, setEveryN] = useState(1);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const handleFile = async (incoming: File[]) => {
    const f = incoming[0];
    if (!f) return;
    setFile(f);
    setError('');
    try {
      const fd = new FormData();
      fd.append('file', f);
      fd.append('thumbnails', 'false');
      const info = await postToolkitJson<{ pageCount: number }>('/inspect-pdf', fd);
      setPageCount(info.pageCount);
      setRanges(info.pageCount > 1 ? `1-${Math.min(2, info.pageCount)}` : '1');
    } catch (e) {
      setPageCount(null);
      setError(e instanceof Error ? e.message : 'Could not inspect PDF');
    }
  };

  const handleRun = async () => {
    if (!file) return;
    setBusy(true);
    setError('');
    try {
      const fd = new FormData();
      fd.append('file', file);
      fd.append('mode', mode);
      fd.append('ranges', ranges);
      fd.append('every_n', String(everyN));
      const { blob, filename } = await postToolkitFile(
        '/split-pdf',
        fd,
        mode === 'extract' ? 'extracted_pages.pdf' : 'split_pdfs.zip'
      );
      downloadBlob(blob, filename);
      onNotify(mode === 'extract' ? 'Extracted pages downloaded' : 'Split PDF archive downloaded');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Split failed');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="ptk-card" style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <DropZone
        accept=".pdf,application/pdf"
        label={file ? `${file.name} (${formatBytes(file.size)})` : 'Upload a PDF to split or extract pages'}
        hint={pageCount ? `Detected ${pageCount} page${pageCount === 1 ? '' : 's'}` : 'Supports custom page ranges (e.g. 1-3, 5, 8) or splitting every N pages.'}
        onFiles={handleFile}
      />

      <div className="ptk-tab-bar">
        <button type="button" className={`ptk-tab ${mode === 'extract' ? 'is-active' : ''}`} onClick={() => setMode('extract')}>
          Extract Custom Pages (Single PDF)
        </button>
        <button type="button" className={`ptk-tab ${mode === 'split' ? 'is-active' : ''}`} onClick={() => setMode('split')}>
          Split Every N Pages (ZIP Archive)
        </button>
      </div>

      {mode === 'extract' ? (
        <div>
          <label className="ptk-label" htmlFor="ptk-split-range">
            Page Ranges {pageCount ? `(1 to ${pageCount})` : ''}
          </label>
          <input
            id="ptk-split-range"
            className="ptk-input"
            value={ranges}
            onChange={(e) => setRanges(e.target.value)}
            placeholder="e.g. 1-3, 5, 8-10"
          />
        </div>
      ) : (
        <div>
          <label className="ptk-label" htmlFor="ptk-split-n">Pages per split PDF</label>
          <input
            id="ptk-split-n"
            type="number"
            min={1}
            max={pageCount || 100}
            className="ptk-input"
            value={everyN}
            onChange={(e) => setEveryN(Math.max(1, Number(e.target.value) || 1))}
          />
        </div>
      )}

      {error && <div className="ptk-alert-error">{error}</div>}

      <div>
        <button type="button" className="ptk-btn-primary" onClick={handleRun} disabled={!file || busy}>
          {busy ? <Loader2 size={16} className="animate-spin" /> : <Download size={16} />}
          <span>{busy ? 'Processing...' : mode === 'extract' ? 'Extract & Download PDF' : 'Split & Download ZIP'}</span>
        </button>
      </div>
    </div>
  );
}

/* ==========================================================================
   5. Compress PDF
   ========================================================================== */
export function CompressPdfTool({ onNotify }: ToolProps) {
  const [file, setFile] = useState<File | null>(null);
  const [level, setLevel] = useState<'lossless' | 'balanced' | 'compact'>('balanced');
  const [stats, setStats] = useState<{ orig: number; compressed: number; pct: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const handleCompress = async () => {
    if (!file) return;
    setBusy(true);
    setError('');
    setStats(null);
    try {
      const fd = new FormData();
      fd.append('file', file);
      fd.append('level', level);
      const { blob, filename, headers } = await postToolkitFile('/compress-pdf', fd, 'compressed.pdf');
      const orig = Number(headers.get('X-Original-Size') || file.size);
      const compressed = Number(headers.get('X-Compressed-Size') || blob.size);
      const pct = headers.get('X-Savings-Percent') || '0';
      setStats({ orig, compressed, pct });
      downloadBlob(blob, filename);
      onNotify(`Compressed PDF downloaded (${pct}% smaller)`);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Compression failed');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="ptk-card" style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <DropZone
        accept=".pdf,application/pdf"
        label={file ? `${file.name} (${formatBytes(file.size)})` : 'Upload PDF to compress'}
        hint="Choose lossless stream cleanup or high-efficiency image downsampling."
        onFiles={(f) => {
          setFile(f[0] || null);
          setStats(null);
          setError('');
        }}
      />

      <div className="ptk-grid-3">
        {(
          [
            { id: 'lossless', title: 'Lossless Clean', desc: 'Keeps crisp selectable vector text & strips unused PDF objects.' },
            { id: 'balanced', title: 'Balanced (120 DPI)', desc: 'Best for scanned lecture notes & slide decks.' },
            { id: 'compact', title: 'Compact (88 DPI)', desc: 'Maximum size reduction for LMS upload limits.' },
          ] as const
        ).map((opt) => (
          <button
            key={opt.id}
            type="button"
            onClick={() => setLevel(opt.id)}
            style={{
              textAlign: 'left',
              padding: 16,
              borderRadius: 16,
              border: level === opt.id ? '2px solid #FF5A00' : '1px solid #E7E7E5',
              background: level === opt.id ? '#FFF4EB' : '#FFFFFF',
              cursor: 'pointer',
            }}
          >
            <div style={{ fontFamily: 'Manrope, sans-serif', fontWeight: 700, fontSize: '0.92rem', color: '#171717' }}>
              {opt.title}
            </div>
            <div style={{ fontSize: '0.8rem', color: '#52525B', marginTop: 4 }}>{opt.desc}</div>
          </button>
        ))}
      </div>

      {stats && (
        <div className="ptk-alert-success">
          Original: <strong>{formatBytes(stats.orig)}</strong> &rarr; Compressed: <strong>{formatBytes(stats.compressed)}</strong> ({stats.pct}% saved)
        </div>
      )}
      {error && <div className="ptk-alert-error">{error}</div>}

      <div>
        <button type="button" className="ptk-btn-primary" onClick={handleCompress} disabled={!file || busy}>
          {busy ? <Loader2 size={16} className="animate-spin" /> : <Download size={16} />}
          <span>{busy ? 'Compressing...' : 'Compress & Download PDF'}</span>
        </button>
      </div>
    </div>
  );
}

/* ==========================================================================
   6. Rotate & Reorder Pages
   ========================================================================== */
interface PageTile {
  page: number;
  rotate: number;
  thumbnail: string | null;
}

export function RotateReorderPdfTool({ onNotify }: ToolProps) {
  const [file, setFile] = useState<File | null>(null);
  const [tiles, setTiles] = useState<PageTile[]>([]);
  const [loadingThumbs, setLoadingThumbs] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const handleFile = async (incoming: File[]) => {
    const f = incoming[0];
    if (!f) return;
    setFile(f);
    setError('');
    setLoadingThumbs(true);
    try {
      const fd = new FormData();
      fd.append('file', f);
      fd.append('thumbnails', 'true');
      const data = await postToolkitJson<{
        pages: Array<{ page: number; thumbnail: string | null }>;
      }>('/inspect-pdf', fd);
      setTiles(data.pages.map((p) => ({ page: p.page, rotate: 0, thumbnail: p.thumbnail })));
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not inspect PDF pages');
      setTiles([]);
    } finally {
      setLoadingThumbs(false);
    }
  };

  const rotatePage = (idx: number, delta: number) => {
    setTiles((prev) =>
      prev.map((t, i) => (i === idx ? { ...t, rotate: (t.rotate + delta + 360) % 360 } : t))
    );
  };

  const moveTile = (idx: number, dir: -1 | 1) => {
    setTiles((prev) => {
      const next = [...prev];
      const target = idx + dir;
      if (target < 0 || target >= next.length) return prev;
      [next[idx], next[target]] = [next[target], next[idx]];
      return next;
    });
  };

  const handleExport = async () => {
    if (!file || tiles.length === 0) return;
    setBusy(true);
    setError('');
    try {
      const fd = new FormData();
      fd.append('file', file);
      fd.append('operations', JSON.stringify(tiles.map((t) => ({ page: t.page, rotate: t.rotate }))));
      const { blob, filename } = await postToolkitFile('/rotate-reorder-pdf', fd, 'reordered.pdf');
      downloadBlob(blob, filename);
      onNotify('Reordered & rotated PDF downloaded');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Export failed');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="ptk-card" style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <DropZone
        accept=".pdf,application/pdf"
        label={file ? `${file.name} (${tiles.length} pages)` : 'Upload a PDF to rotate, reorder, or remove pages'}
        hint="Preview page thumbnails, rotate, reorder, or remove pages before saving."
        onFiles={handleFile}
      />

      {loadingThumbs && (
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, color: '#52525B', fontSize: '0.88rem' }}>
          <Loader2 size={16} className="animate-spin" /> Rendering page thumbnails...
        </div>
      )}

      {tiles.length > 0 && (
        <>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <button
              type="button"
              className="ptk-btn-secondary"
              onClick={() => setTiles((p) => p.map((t) => ({ ...t, rotate: (t.rotate + 90) % 360 })))}
            >
              <RotateCw size={14} /> Rotate All 90&deg; CW
            </button>
            <button
              type="button"
              className="ptk-btn-secondary"
              onClick={() => setTiles((p) => [...p].reverse())}
            >
              Reverse Order
            </button>
          </div>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fill, minmax(165px, 1fr))',
              gap: 14,
            }}
          >
            {tiles.map((tile, idx) => (
              <div
                key={`${tile.page}-${idx}`}
                style={{
                  border: '1px solid #E7E7E5',
                  borderRadius: 16,
                  padding: 10,
                  background: '#F7F7F5',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 8,
                }}
              >
                <div
                  style={{
                    height: 170,
                    background: '#FFFFFF',
                    borderRadius: 10,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    overflow: 'hidden',
                    border: '1px solid #E7E7E5',
                  }}
                >
                  {tile.thumbnail ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={tile.thumbnail}
                      alt={`Page ${tile.page}`}
                      style={{
                        maxWidth: '92%',
                        maxHeight: '92%',
                        transform: `rotate(${tile.rotate}deg)`,
                        transition: 'transform 0.2s ease',
                      }}
                    />
                  ) : (
                    <span style={{ fontWeight: 700, color: '#52525B' }}>Page {tile.page}</span>
                  )}
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.76rem', fontWeight: 700 }}>
                  <span>Orig P.{tile.page}</span>
                  <span style={{ color: '#FF5A00' }}>{tile.rotate}&deg;</span>
                </div>
                <div style={{ display: 'flex', gap: 4, justifyContent: 'space-between' }}>
                  <button type="button" className="ptk-btn-ghost" style={{ padding: '5px 7px' }} onClick={() => moveTile(idx, -1)} disabled={idx === 0} title="Move Left">
                    <ArrowLeft size={13} />
                  </button>
                  <button type="button" className="ptk-btn-ghost" style={{ padding: '5px 7px' }} onClick={() => rotatePage(idx, -90)} title="Rotate Left">
                    <RotateCcw size={13} />
                  </button>
                  <button type="button" className="ptk-btn-ghost" style={{ padding: '5px 7px' }} onClick={() => rotatePage(idx, 90)} title="Rotate Right">
                    <RotateCw size={13} />
                  </button>
                  <button type="button" className="ptk-btn-ghost" style={{ padding: '5px 7px' }} onClick={() => moveTile(idx, 1)} disabled={idx === tiles.length - 1} title="Move Right">
                    <ArrowRight size={13} />
                  </button>
                  <button
                    type="button"
                    className="ptk-btn-ghost ptk-btn-danger"
                    style={{ padding: '5px 7px' }}
                    onClick={() => setTiles((p) => p.filter((_, i) => i !== idx))}
                    disabled={tiles.length <= 1}
                    title="Delete Page"
                  >
                    <Trash2 size={13} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </>
      )}

      {error && <div className="ptk-alert-error">{error}</div>}

      <div>
        <button type="button" className="ptk-btn-primary" onClick={handleExport} disabled={!file || tiles.length === 0 || busy}>
          {busy ? <Loader2 size={16} className="animate-spin" /> : <Download size={16} />}
          <span>{busy ? 'Saving PDF...' : 'Save & Download PDF'}</span>
        </button>
      </div>
    </div>
  );
}

/* ==========================================================================
   7. Add Page Numbers
   ========================================================================== */
export function AddPageNumbersTool({ onNotify }: ToolProps) {
  const [file, setFile] = useState<File | null>(null);
  const [position, setPosition] = useState('bottom-center');
  const [fmt, setFmt] = useState('Page {n} of {total}');
  const [startPage, setStartPage] = useState(1);
  const [startNumber, setStartNumber] = useState(1);
  const [fontSize, setFontSize] = useState(10);
  const [colorHex, setColorHex] = useState('#52525B');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const handleRun = async () => {
    if (!file) return;
    setBusy(true);
    setError('');
    try {
      const fd = new FormData();
      fd.append('file', file);
      fd.append('position', position);
      fd.append('fmt', fmt);
      fd.append('start_page', String(startPage));
      fd.append('start_number', String(startNumber));
      fd.append('font_size', String(fontSize));
      fd.append('color_hex', colorHex);
      const { blob, filename } = await postToolkitFile('/add-page-numbers', fd, 'numbered.pdf');
      downloadBlob(blob, filename);
      onNotify('Page numbers added successfully');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to add page numbers');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="ptk-card" style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <DropZone
        accept=".pdf,application/pdf"
        label={file ? `${file.name} (${formatBytes(file.size)})` : 'Upload a PDF to stamp page numbers'}
        onFiles={(f) => setFile(f[0] || null)}
      />

      <div className="ptk-grid-3">
        <div>
          <label className="ptk-label">Position</label>
          <select className="ptk-select" value={position} onChange={(e) => setPosition(e.target.value)}>
            <option value="bottom-center">Bottom Center</option>
            <option value="bottom-right">Bottom Right</option>
            <option value="bottom-left">Bottom Left</option>
            <option value="top-center">Top Center</option>
            <option value="top-right">Top Right</option>
            <option value="top-left">Top Left</option>
          </select>
        </div>
        <div>
          <label className="ptk-label">Format (use {'{n}'} &amp; {'{total}'})</label>
          <input className="ptk-input" value={fmt} onChange={(e) => setFmt(e.target.value)} />
        </div>
        <div>
          <label className="ptk-label">Font Size (pt)</label>
          <input type="number" className="ptk-input" min={7} max={28} value={fontSize} onChange={(e) => setFontSize(Number(e.target.value) || 10)} />
        </div>
        <div>
          <label className="ptk-label">Skip Pages Before</label>
          <input type="number" className="ptk-input" min={1} value={startPage} onChange={(e) => setStartPage(Math.max(1, Number(e.target.value) || 1))} />
        </div>
        <div>
          <label className="ptk-label">Starting Number</label>
          <input type="number" className="ptk-input" min={0} value={startNumber} onChange={(e) => setStartNumber(Number(e.target.value) || 1)} />
        </div>
        <div>
          <label className="ptk-label">Text Color</label>
          <input type="color" className="ptk-input" style={{ height: 42, padding: 4 }} value={colorHex} onChange={(e) => setColorHex(e.target.value)} />
        </div>
      </div>

      {error && <div className="ptk-alert-error">{error}</div>}

      <div>
        <button type="button" className="ptk-btn-primary" onClick={handleRun} disabled={!file || busy}>
          {busy ? <Loader2 size={16} className="animate-spin" /> : <Download size={16} />}
          <span>{busy ? 'Stamping...' : 'Add Page Numbers & Download'}</span>
        </button>
      </div>
    </div>
  );
}

/* ==========================================================================
   8. Add Header, Footer, or Watermark
   ========================================================================== */
export function HeaderFooterWatermarkTool({ onNotify }: ToolProps) {
  const [file, setFile] = useState<File | null>(null);
  const [headerText, setHeaderText] = useState('CS301 • Lecture Handout');
  const [footerText, setFooterText] = useState('Department of Computer Science — For Classroom Use Only');
  const [watermarkText, setWatermarkText] = useState('CONFIDENTIAL');
  const [opacity, setOpacity] = useState(0.15);
  const [angle, setAngle] = useState(40);
  const [size, setSize] = useState(52);
  const [colorHex, setColorHex] = useState('#FF5A00');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const handleRun = async () => {
    if (!file) return;
    setBusy(true);
    setError('');
    try {
      const fd = new FormData();
      fd.append('file', file);
      fd.append('header_text', headerText);
      fd.append('footer_text', footerText);
      fd.append('watermark_text', watermarkText);
      fd.append('opacity', String(opacity));
      fd.append('angle', String(angle));
      fd.append('watermark_size', String(size));
      fd.append('color_hex', colorHex);
      const { blob, filename } = await postToolkitFile('/header-footer-watermark', fd, 'stamped.pdf');
      downloadBlob(blob, filename);
      onNotify('Header / Footer / Watermark applied');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Operation failed');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="ptk-card" style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <DropZone
        accept=".pdf,application/pdf"
        label={file ? `${file.name} (${formatBytes(file.size)})` : 'Upload PDF to add header, footer, or watermark'}
        hint="Leave any field blank to omit that element."
        onFiles={(f) => setFile(f[0] || null)}
      />

      <div className="ptk-grid-2">
        <div>
          <label className="ptk-label">Header Text (optional)</label>
          <input className="ptk-input" value={headerText} onChange={(e) => setHeaderText(e.target.value)} placeholder="Course title / institution" />
        </div>
        <div>
          <label className="ptk-label">Footer Text (optional)</label>
          <input className="ptk-input" value={footerText} onChange={(e) => setFooterText(e.target.value)} placeholder="Copyright / semester note" />
        </div>
      </div>

      <div className="ptk-grid-4">
        <div>
          <label className="ptk-label">Watermark Text</label>
          <input className="ptk-input" value={watermarkText} onChange={(e) => setWatermarkText(e.target.value)} placeholder="DRAFT / EXAM KEY" />
        </div>
        <div>
          <label className="ptk-label">Opacity ({Math.round(opacity * 100)}%)</label>
          <input type="range" min={0.05} max={0.6} step={0.05} value={opacity} onChange={(e) => setOpacity(Number(e.target.value))} style={{ width: '100%', accentColor: '#FF5A00', marginTop: 10 }} />
        </div>
        <div>
          <label className="ptk-label">Angle ({angle}&deg;) / Size</label>
          <div style={{ display: 'flex', gap: 6 }}>
            <input type="number" className="ptk-input" value={angle} onChange={(e) => setAngle(Number(e.target.value) || 0)} title="Angle" />
            <input type="number" className="ptk-input" value={size} onChange={(e) => setSize(Number(e.target.value) || 48)} title="Font size" />
          </div>
        </div>
        <div>
          <label className="ptk-label">Watermark Color</label>
          <input type="color" className="ptk-input" style={{ height: 42, padding: 4 }} value={colorHex} onChange={(e) => setColorHex(e.target.value)} />
        </div>
      </div>

      {error && <div className="ptk-alert-error">{error}</div>}

      <div>
        <button type="button" className="ptk-btn-primary" onClick={handleRun} disabled={!file || busy}>
          {busy ? <Loader2 size={16} className="animate-spin" /> : <Download size={16} />}
          <span>{busy ? 'Applying...' : 'Apply & Download PDF'}</span>
        </button>
      </div>
    </div>
  );
}

/* ==========================================================================
   9. Password Protect PDF
   ========================================================================== */
export function ProtectPdfTool({ onNotify }: ToolProps) {
  const [file, setFile] = useState<File | null>(null);
  const [userPassword, setUserPassword] = useState('');
  const [ownerPassword, setOwnerPassword] = useState('');
  const [allowPrint, setAllowPrint] = useState(true);
  const [allowCopy, setAllowCopy] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const handleProtect = async () => {
    if (!file || !userPassword) {
      setError('Upload a PDF and enter a password.');
      return;
    }
    setBusy(true);
    setError('');
    try {
      const fd = new FormData();
      fd.append('file', file);
      fd.append('user_password', userPassword);
      fd.append('owner_password', ownerPassword);
      fd.append('allow_print', String(allowPrint));
      fd.append('allow_copy', String(allowCopy));
      const { blob, filename } = await postToolkitFile('/protect-pdf', fd, 'protected.pdf');
      downloadBlob(blob, filename);
      onNotify('PDF encrypted with AES-256 password protection');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Encryption failed');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="ptk-card" style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <DropZone
        accept=".pdf,application/pdf"
        label={file ? `${file.name} (${formatBytes(file.size)})` : 'Upload PDF to password-protect'}
        hint="Uses AES-256 encryption — ideal for exam papers and answer keys."
        onFiles={(f) => setFile(f[0] || null)}
      />

      <div className="ptk-grid-2">
        <div>
          <label className="ptk-label">Open Password (Required)</label>
          <input
            type="password"
            autoComplete="new-password"
            className="ptk-input"
            value={userPassword}
            onChange={(e) => setUserPassword(e.target.value)}
            placeholder="Password required to open PDF"
          />
        </div>
        <div>
          <label className="ptk-label">Owner / Permissions Password (Optional)</label>
          <input
            type="password"
            autoComplete="new-password"
            className="ptk-input"
            value={ownerPassword}
            onChange={(e) => setOwnerPassword(e.target.value)}
            placeholder="Defaults to Open Password"
          />
        </div>
      </div>

      <div style={{ display: 'flex', gap: 20, flexWrap: 'wrap', fontSize: '0.88rem' }}>
        <label style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer' }}>
          <input type="checkbox" checked={allowPrint} onChange={(e) => setAllowPrint(e.target.checked)} />
          Allow Printing
        </label>
        <label style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer' }}>
          <input type="checkbox" checked={allowCopy} onChange={(e) => setAllowCopy(e.target.checked)} />
          Allow Copying Text
        </label>
      </div>

      {error && <div className="ptk-alert-error">{error}</div>}

      <div>
        <button type="button" className="ptk-btn-primary" onClick={handleProtect} disabled={!file || !userPassword || busy}>
          {busy ? <Loader2 size={16} className="animate-spin" /> : <Lock size={16} />}
          <span>{busy ? 'Encrypting...' : 'Lock & Download Protected PDF'}</span>
        </button>
      </div>
    </div>
  );
}

/* ==========================================================================
   10. Unlock PDF
   ========================================================================== */
export function UnlockPdfTool({ onNotify }: ToolProps) {
  const [file, setFile] = useState<File | null>(null);
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const handleUnlock = async () => {
    if (!file) return;
    setBusy(true);
    setError('');
    try {
      const fd = new FormData();
      fd.append('file', file);
      fd.append('password', password);
      const { blob, filename } = await postToolkitFile('/unlock-pdf', fd, 'unlocked.pdf');
      downloadBlob(blob, filename);
      onNotify('PDF unlocked and downloaded');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Unlock failed');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="ptk-card" style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <DropZone
        accept=".pdf,application/pdf"
        label={file ? `${file.name} (${formatBytes(file.size)})` : 'Upload password-protected PDF'}
        hint="Enter the document password to save an unlocked copy."
        onFiles={(f) => setFile(f[0] || null)}
      />

      <div>
        <label className="ptk-label">Document Password</label>
        <input
          type="password"
          autoComplete="new-password"
          className="ptk-input"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="Enter current PDF password"
        />
      </div>

      {error && <div className="ptk-alert-error">{error}</div>}

      <div>
        <button type="button" className="ptk-btn-primary" onClick={handleUnlock} disabled={!file || busy}>
          {busy ? <Loader2 size={16} className="animate-spin" /> : <Unlock size={16} />}
          <span>{busy ? 'Unlocking...' : 'Unlock & Download PDF'}</span>
        </button>
      </div>
    </div>
  );
}

/* ==========================================================================
   16. PDF Page Size Converter
   ========================================================================== */
export function PdfPageSizeTool({ onNotify }: ToolProps) {
  const [file, setFile] = useState<File | null>(null);
  const [currentDims, setCurrentDims] = useState<string>('');
  const [targetSize, setTargetSize] = useState('A4');
  const [scaleMode, setScaleMode] = useState('fit');
  const [orientation, setOrientation] = useState('keep');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const handleFile = async (incoming: File[]) => {
    const f = incoming[0];
    if (!f) return;
    setFile(f);
    setError('');
    try {
      const fd = new FormData();
      fd.append('file', f);
      fd.append('thumbnails', 'false');
      const info = await postToolkitJson<{
        pageCount: number;
        pages: Array<{ widthMm: number; heightMm: number }>;
      }>('/inspect-pdf', fd);
      const first = info.pages[0];
      if (first) {
        setCurrentDims(`${info.pageCount} pages • Page 1: ${first.widthMm} × ${first.heightMm} mm`);
      }
    } catch {
      setCurrentDims('');
    }
  };

  const handleConvert = async () => {
    if (!file) return;
    setBusy(true);
    setError('');
    try {
      const fd = new FormData();
      fd.append('file', file);
      fd.append('target_size', targetSize);
      fd.append('scale_mode', scaleMode);
      fd.append('orientation', orientation);
      const { blob, filename } = await postToolkitFile('/pdf-page-size', fd, `resized_${targetSize}.pdf`);
      downloadBlob(blob, filename);
      onNotify(`Converted PDF pages to ${targetSize}`);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Resize failed');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="ptk-card" style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <DropZone
        accept=".pdf,application/pdf"
        label={file ? `${file.name} (${formatBytes(file.size)})` : 'Upload PDF to convert page size'}
        hint={currentDims || 'Standardize mixed-size handouts to A4, US Letter, Legal, A3, A5, or B5.'}
        onFiles={handleFile}
      />

      <div className="ptk-grid-3">
        <div>
          <label className="ptk-label">Target Paper Size</label>
          <select className="ptk-select" value={targetSize} onChange={(e) => setTargetSize(e.target.value)}>
            <option value="A4">A4 (210 &times; 297 mm)</option>
            <option value="LETTER">US Letter (8.5 &times; 11 in)</option>
            <option value="LEGAL">US Legal (8.5 &times; 14 in)</option>
            <option value="A3">A3 (297 &times; 420 mm)</option>
            <option value="A5">A5 (148 &times; 210 mm)</option>
            <option value="B5">B5 (176 &times; 250 mm)</option>
          </select>
        </div>
        <div>
          <label className="ptk-label">Scaling Mode</label>
          <select className="ptk-select" value={scaleMode} onChange={(e) => setScaleMode(e.target.value)}>
            <option value="fit">Fit Proportionally (Recommended)</option>
            <option value="center">Center Without Scaling</option>
            <option value="stretch">Stretch to Fill</option>
          </select>
        </div>
        <div>
          <label className="ptk-label">Orientation</label>
          <select className="ptk-select" value={orientation} onChange={(e) => setOrientation(e.target.value)}>
            <option value="keep">Keep Each Page&apos;s Orientation</option>
            <option value="portrait">Force Portrait</option>
            <option value="landscape">Force Landscape</option>
          </select>
        </div>
      </div>

      {error && <div className="ptk-alert-error">{error}</div>}

      <div>
        <button type="button" className="ptk-btn-primary" onClick={handleConvert} disabled={!file || busy}>
          {busy ? <Loader2 size={16} className="animate-spin" /> : <Download size={16} />}
          <span>{busy ? 'Converting...' : `Convert to ${targetSize} & Download`}</span>
        </button>
      </div>
    </div>
  );
}
