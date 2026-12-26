'use client';

import React, { useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Download,
  FileText,
  Image as ImageIcon,
  Loader2,
  ScanText,
  Trash2,
} from 'lucide-react';
import {
  CopyButton,
  DownloadTextButton,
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
   1. Word / Docs -> PDF
   ========================================================================== */
export function WordToPdfTool({ onNotify }: ToolProps) {
  const [file, setFile] = useState<File | null>(null);
  const [pageSize, setPageSize] = useState('A4');
  const [marginMm, setMarginMm] = useState(20);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const handleConvert = async () => {
    if (!file) return;
    setBusy(true);
    setError('');
    try {
      const fd = new FormData();
      fd.append('file', file);
      fd.append('page_size', pageSize);
      fd.append('margin_mm', String(marginMm));
      const { blob, filename } = await postToolkitFile('/word-to-pdf', fd, 'converted.pdf');
      downloadBlob(blob, filename);
      onNotify('Document converted to PDF');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Conversion failed');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="ptk-card" style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <DropZone
        accept=".docx,.md,.txt,.html,.htm"
        label={file ? `${file.name} (${formatBytes(file.size)})` : 'Upload .docx, .md, .html, or .txt document'}
        hint="Preserves headings, bold/italic styles, lists, and tables via Python python-docx + ReportLab."
        onFiles={(f) => setFile(f[0] || null)}
      />

      <div className="ptk-grid-2">
        <div>
          <label className="ptk-label">Page Size</label>
          <select className="ptk-select" value={pageSize} onChange={(e) => setPageSize(e.target.value)}>
            <option value="A4">A4</option>
            <option value="LETTER">US Letter</option>
            <option value="LEGAL">US Legal</option>
          </select>
        </div>
        <div>
          <label className="ptk-label">Page Margin (mm)</label>
          <input type="number" className="ptk-input" min={8} max={45} value={marginMm} onChange={(e) => setMarginMm(Number(e.target.value) || 20)} />
        </div>
      </div>

      {error && <div className="ptk-alert-error">{error}</div>}

      <div>
        <button type="button" className="ptk-btn-primary" onClick={handleConvert} disabled={!file || busy}>
          {busy ? <Loader2 size={16} className="animate-spin" /> : <Download size={16} />}
          <span>{busy ? 'Converting to PDF...' : 'Convert & Download PDF'}</span>
        </button>
      </div>
    </div>
  );
}

/* ==========================================================================
   2. PDF -> Word / Text
   ========================================================================== */
export function PdfToWordTool({ onNotify }: ToolProps) {
  const [file, setFile] = useState<File | null>(null);
  const [outputFormat, setOutputFormat] = useState<'docx' | 'txt'>('docx');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const handleConvert = async () => {
    if (!file) return;
    setBusy(true);
    setError('');
    try {
      const fd = new FormData();
      fd.append('file', file);
      fd.append('output_format', outputFormat);
      const { blob, filename } = await postToolkitFile(
        '/pdf-to-word',
        fd,
        outputFormat === 'docx' ? 'converted.docx' : 'converted.txt'
      );
      downloadBlob(blob, filename);
      onNotify(`Converted PDF to .${outputFormat.toUpperCase()}`);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Conversion failed');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="ptk-card" style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <DropZone
        accept=".pdf,application/pdf"
        label={file ? `${file.name} (${formatBytes(file.size)})` : 'Upload a PDF to convert to Word (.docx) or Plain Text'}
        hint="Extracts page-by-page paragraphs cleanly into Microsoft Word (.docx) or .txt."
        onFiles={(f) => setFile(f[0] || null)}
      />

      <div className="ptk-tab-bar">
        <button type="button" className={`ptk-tab ${outputFormat === 'docx' ? 'is-active' : ''}`} onClick={() => setOutputFormat('docx')}>
          Microsoft Word (.docx)
        </button>
        <button type="button" className={`ptk-tab ${outputFormat === 'txt' ? 'is-active' : ''}`} onClick={() => setOutputFormat('txt')}>
          Plain Text (.txt)
        </button>
      </div>

      {error && <div className="ptk-alert-error">{error}</div>}

      <div>
        <button type="button" className="ptk-btn-primary" onClick={handleConvert} disabled={!file || busy}>
          {busy ? <Loader2 size={16} className="animate-spin" /> : <Download size={16} />}
          <span>{busy ? 'Converting...' : `Convert & Download .${outputFormat.toUpperCase()}`}</span>
        </button>
      </div>
    </div>
  );
}

/* ==========================================================================
   11 & 36. Images -> PDF / Combine Multiple Images into One PDF
   ========================================================================== */
export function ImagesToPdfTool({
  onNotify,
  defaultLayout = '1-per-page',
}: ToolProps & { defaultLayout?: '1-per-page' | '2-up' | '4-up' }) {
  const [files, setFiles] = useState<File[]>([]);
  const [pageSize, setPageSize] = useState('A4');
  const [orientation, setOrientation] = useState('portrait');
  const [layout, setLayout] = useState<'1-per-page' | '2-up' | '4-up'>(defaultLayout);
  const [marginMm, setMarginMm] = useState(12);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const move = (idx: number, dir: -1 | 1) => {
    setFiles((prev) => {
      const next = [...prev];
      const t = idx + dir;
      if (t < 0 || t >= next.length) return prev;
      [next[idx], next[t]] = [next[t], next[idx]];
      return next;
    });
  };

  const handleBuild = async () => {
    if (files.length === 0) return;
    setBusy(true);
    setError('');
    try {
      const fd = new FormData();
      files.forEach((f) => fd.append('files', f));
      fd.append('page_size', pageSize);
      fd.append('orientation', orientation);
      fd.append('margin_mm', String(marginMm));
      fd.append('layout', layout);
      const { blob, filename } = await postToolkitFile('/images-to-pdf', fd, 'images_combined.pdf');
      downloadBlob(blob, filename);
      onNotify(`Combined ${files.length} image(s) into PDF`);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'PDF creation failed');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="ptk-card" style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <DropZone
        accept="image/png,image/jpeg,image/webp,image/bmp"
        multiple
        label="Drop images (JPG, PNG, WebP) or click to upload"
        hint="Reorder slides or whiteboard snapshots and choose 1-per-page, 2-up, or 4-up handout layouts."
        onFiles={(incoming) => setFiles((p) => [...p, ...incoming])}
      />

      <div className="ptk-grid-4">
        <div>
          <label className="ptk-label">Page Size</label>
          <select className="ptk-select" value={pageSize} onChange={(e) => setPageSize(e.target.value)}>
            <option value="A4">A4</option>
            <option value="LETTER">US Letter</option>
            <option value="FIT">Fit Exact Image Size</option>
          </select>
        </div>
        <div>
          <label className="ptk-label">Orientation</label>
          <select className="ptk-select" value={orientation} onChange={(e) => setOrientation(e.target.value)}>
            <option value="portrait">Portrait</option>
            <option value="landscape">Landscape</option>
          </select>
        </div>
        <div>
          <label className="ptk-label">Images Per Page</label>
          <select className="ptk-select" value={layout} onChange={(e) => setLayout(e.target.value as '1-per-page' | '2-up' | '4-up')}>
            <option value="1-per-page">1 per Page</option>
            <option value="2-up">2-Up Handout</option>
            <option value="4-up">4-Up Contact Sheet</option>
          </select>
        </div>
        <div>
          <label className="ptk-label">Margin (mm)</label>
          <input type="number" className="ptk-input" min={0} max={35} value={marginMm} onChange={(e) => setMarginMm(Number(e.target.value) || 0)} />
        </div>
      </div>

      {files.length > 0 && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          {files.map((f, idx) => (
            <div key={`${f.name}-${idx}`} className="ptk-file-row">
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
                <span className="ptk-badge" style={{ padding: '2px 9px' }}>#{idx + 1}</span>
                <ImageIcon size={16} color="#FF5A00" />
                <span style={{ fontWeight: 600, fontSize: '0.86rem', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{f.name}</span>
                <span style={{ fontSize: '0.78rem', color: '#52525B' }}>({formatBytes(f.size)})</span>
              </div>
              <div style={{ display: 'flex', gap: 4 }}>
                <button type="button" className="ptk-btn-ghost" onClick={() => move(idx, -1)} disabled={idx === 0}><ArrowUp size={14} /></button>
                <button type="button" className="ptk-btn-ghost" onClick={() => move(idx, 1)} disabled={idx === files.length - 1}><ArrowDown size={14} /></button>
                <button type="button" className="ptk-btn-ghost ptk-btn-danger" onClick={() => setFiles((p) => p.filter((_, i) => i !== idx))}><Trash2 size={14} /></button>
              </div>
            </div>
          ))}
        </div>
      )}

      {error && <div className="ptk-alert-error">{error}</div>}

      <div>
        <button type="button" className="ptk-btn-primary" onClick={handleBuild} disabled={files.length === 0 || busy}>
          {busy ? <Loader2 size={16} className="animate-spin" /> : <Download size={16} />}
          <span>{busy ? 'Building PDF...' : `Create PDF (${files.length} image${files.length === 1 ? '' : 's'})`}</span>
        </button>
      </div>
    </div>
  );
}

/* ==========================================================================
   12. PDF -> Images
   ========================================================================== */
export function PdfToImagesTool({ onNotify }: ToolProps) {
  const [file, setFile] = useState<File | null>(null);
  const [imgFormat, setImgFormat] = useState<'png' | 'jpeg'>('png');
  const [dpi, setDpi] = useState(150);
  const [pagesRange, setPagesRange] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const handleExport = async () => {
    if (!file) return;
    setBusy(true);
    setError('');
    try {
      const fd = new FormData();
      fd.append('file', file);
      fd.append('img_format', imgFormat);
      fd.append('dpi', String(dpi));
      fd.append('pages_range', pagesRange);
      const { blob, filename, headers } = await postToolkitFile('/pdf-to-images', fd, 'pdf_images.zip');
      const count = headers.get('X-Page-Count') || 'all';
      downloadBlob(blob, filename);
      onNotify(`Exported ${count} page image(s)`);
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
        label={file ? `${file.name} (${formatBytes(file.size)})` : 'Upload PDF to render as high-res PNG or JPEG images'}
        onFiles={(f) => setFile(f[0] || null)}
      />

      <div className="ptk-grid-3">
        <div>
          <label className="ptk-label">Image Format</label>
          <select className="ptk-select" value={imgFormat} onChange={(e) => setImgFormat(e.target.value as 'png' | 'jpeg')}>
            <option value="png">PNG (Lossless / Crisp Text)</option>
            <option value="jpeg">JPEG (Smaller Files)</option>
          </select>
        </div>
        <div>
          <label className="ptk-label">Resolution (DPI)</label>
          <select className="ptk-select" value={dpi} onChange={(e) => setDpi(Number(e.target.value))}>
            <option value={100}>100 DPI (Web Preview)</option>
            <option value={150}>150 DPI (Standard Slides)</option>
            <option value={220}>220 DPI (High Quality)</option>
            <option value={300}>300 DPI (Print Quality)</option>
          </select>
        </div>
        <div>
          <label className="ptk-label">Pages (blank = All)</label>
          <input className="ptk-input" value={pagesRange} onChange={(e) => setPagesRange(e.target.value)} placeholder="e.g. 1-3, 5" />
        </div>
      </div>

      {error && <div className="ptk-alert-error">{error}</div>}

      <div>
        <button type="button" className="ptk-btn-primary" onClick={handleExport} disabled={!file || busy}>
          {busy ? <Loader2 size={16} className="animate-spin" /> : <Download size={16} />}
          <span>{busy ? 'Rendering Images...' : 'Render & Download Images'}</span>
        </button>
      </div>
    </div>
  );
}

/* ==========================================================================
   13. OCR (Traditional, Local Python CPU — Zero Generative AI)
   ========================================================================== */
export function OcrTraditionalTool({ onNotify }: ToolProps) {
  const [file, setFile] = useState<File | null>(null);
  const [maxPages, setMaxPages] = useState(5);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState<{
    text: string;
    pagesProcessed: number;
    totalPages: number;
    averageConfidence: number;
    wordCount: number;
  } | null>(null);

  const handleOcr = async () => {
    if (!file) return;
    setBusy(true);
    setError('');
    try {
      const fd = new FormData();
      fd.append('file', file);
      fd.append('max_pages', String(maxPages));
      const data = await postToolkitJson<{
        text: string;
        pagesProcessed: number;
        totalPages: number;
        averageConfidence: number;
        wordCount: number;
      }>('/ocr', fd);
      setResult(data);
      onNotify(`OCR complete (${data.wordCount} words recognized)`);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'OCR failed');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="ptk-card" style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <DropZone
        accept="image/png,image/jpeg,image/webp,.pdf,application/pdf"
        label={file ? `${file.name} (${formatBytes(file.size)})` : 'Upload a scanned image (PNG/JPG/WebP) or scanned PDF'}
        hint="Runs traditional local optical character recognition in Python (RapidOCR ONNX) — zero AI API calls."
        onFiles={(f) => {
          setFile(f[0] || null);
          setResult(null);
        }}
      />

      <div style={{ maxWidth: 260 }}>
        <label className="ptk-label">Max PDF Pages to Scan</label>
        <input type="number" className="ptk-input" min={1} max={20} value={maxPages} onChange={(e) => setMaxPages(Math.max(1, Math.min(20, Number(e.target.value) || 5)))} />
      </div>

      {error && <div className="ptk-alert-error">{error}</div>}

      <div>
        <button type="button" className="ptk-btn-primary" onClick={handleOcr} disabled={!file || busy}>
          {busy ? <Loader2 size={16} className="animate-spin" /> : <ScanText size={16} />}
          <span>{busy ? 'Running Traditional OCR...' : 'Run OCR Extraction'}</span>
        </button>
      </div>

      {result && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14, borderTop: '1px solid #E7E7E5', paddingTop: 18 }}>
          <div className="ptk-grid-3">
            <div className="ptk-stat-box">
              <div className="ptk-stat-val">{result.wordCount}</div>
              <div className="ptk-stat-label">Words Recognized</div>
            </div>
            <div className="ptk-stat-box">
              <div className="ptk-stat-val">{result.averageConfidence}%</div>
              <div className="ptk-stat-label">Avg. OCR Confidence</div>
            </div>
            <div className="ptk-stat-box">
              <div className="ptk-stat-val">{result.pagesProcessed}/{result.totalPages}</div>
              <div className="ptk-stat-label">Pages Scanned</div>
            </div>
          </div>

          <textarea
            className="ptk-textarea"
            rows={10}
            value={result.text}
            onChange={(e) => setResult({ ...result, text: e.target.value })}
          />

          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            <CopyButton text={result.text} label="Copy Recognized Text" onNotify={onNotify} />
            <DownloadTextButton text={result.text} filename="ocr_output.txt" label="Download .TXT" />
          </div>
        </div>
      )}
    </div>
  );
}

/* ==========================================================================
   14. Extract Text from PDF
   ========================================================================== */
export function ExtractPdfTextTool({ onNotify }: ToolProps) {
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [result, setResult] = useState<{
    pageCount: number;
    wordCount: number;
    charCount: number;
    text: string;
  } | null>(null);

  const handleExtract = async (incoming?: File) => {
    const target = incoming || file;
    if (!target) return;
    setBusy(true);
    setError('');
    try {
      const fd = new FormData();
      fd.append('file', target);
      const data = await postToolkitJson<{
        pageCount: number;
        wordCount: number;
        charCount: number;
        text: string;
      }>('/extract-text', fd);
      setResult(data);
      onNotify(`Extracted ${data.wordCount} words across ${data.pageCount} pages`);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Extraction failed');
    } finally {
      setBusy(false);
    }
  };

  const matchCount = useMemo(() => {
    if (!result || !search.trim()) return 0;
    const escaped = search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    return (result.text.match(new RegExp(escaped, 'gi')) || []).length;
  }, [result, search]);

  return (
    <div className="ptk-card" style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <DropZone
        accept=".pdf,application/pdf"
        label={file ? `${file.name} (${formatBytes(file.size)})` : 'Upload PDF to extract all embedded text'}
        onFiles={(f) => {
          const picked = f[0] || null;
          setFile(picked);
          if (picked) handleExtract(picked);
        }}
      />

      {busy && (
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, color: '#52525B' }}>
          <Loader2 size={16} className="animate-spin" /> Extracting text via Python PyMuPDF...
        </div>
      )}
      {error && <div className="ptk-alert-error">{error}</div>}

      {result && (
        <>
          <div className="ptk-grid-3">
            <div className="ptk-stat-box">
              <div className="ptk-stat-val">{result.pageCount}</div>
              <div className="ptk-stat-label">Pages</div>
            </div>
            <div className="ptk-stat-box">
              <div className="ptk-stat-val">{result.wordCount.toLocaleString()}</div>
              <div className="ptk-stat-label">Words</div>
            </div>
            <div className="ptk-stat-box">
              <div className="ptk-stat-val">{result.charCount.toLocaleString()}</div>
              <div className="ptk-stat-label">Characters</div>
            </div>
          </div>

          <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
            <input
              className="ptk-input"
              style={{ maxWidth: 320 }}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search inside extracted text..."
            />
            {search.trim() && <span className="ptk-badge">{matchCount} match{matchCount === 1 ? '' : 'es'}</span>}
          </div>

          <textarea className="ptk-textarea" rows={12} readOnly value={result.text} />

          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            <CopyButton text={result.text} label="Copy All Text" onNotify={onNotify} />
            <DownloadTextButton text={result.text} filename="extracted_text.txt" label="Download .TXT" />
          </div>
        </>
      )}
    </div>
  );
}

/* ==========================================================================
   15. Bulk File Renamer
   ========================================================================== */
export function BulkRenamerTool({ onNotify }: ToolProps) {
  const [files, setFiles] = useState<File[]>([]);
  const [prefix, setPrefix] = useState('CS101_');
  const [suffix, setSuffix] = useState('');
  const [findText, setFindText] = useState(' ');
  const [replaceText, setReplaceText] = useState('_');
  const [useRegex, setUseRegex] = useState(false);
  const [numbering, setNumbering] = useState(true);
  const [startNum, setStartNum] = useState(1);
  const [padWidth, setPadWidth] = useState(3);
  const [caseMode, setCaseMode] = useState('keep');
  const [addDate, setAddDate] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const preview = useMemo(() => {
    const today = new Date().toISOString().slice(0, 10);
    return files.map((f, idx) => {
      const dot = f.name.lastIndexOf('.');
      const stem = dot > 0 ? f.name.slice(0, dot) : f.name;
      const ext = dot > 0 ? f.name.slice(dot) : '';
      let next = stem;
      if (findText) {
        try {
          next = useRegex ? next.replace(new RegExp(findText, 'g'), replaceText) : next.split(findText).join(replaceText);
        } catch {
          // ignore live regex error while typing
        }
      }
      if (caseMode === 'lower') next = next.toLowerCase();
      else if (caseMode === 'upper') next = next.toUpperCase();
      else if (caseMode === 'kebab') next = next.trim().replace(/[\s_]+/g, '-').toLowerCase();
      else if (caseMode === 'snake') next = next.trim().replace(/[\s-]+/g, '_').toLowerCase();
      else if (caseMode === 'title') next = next.replace(/\b\w/g, (m) => m.toUpperCase());

      const num = numbering ? String(startNum + idx).padStart(padWidth, '0') : '';
      const out = `${prefix}${addDate ? `${today}_` : ''}${next}${suffix}${num}${ext}`;
      return { original: f.name, renamed: out };
    });
  }, [files, prefix, suffix, findText, replaceText, useRegex, numbering, startNum, padWidth, caseMode, addDate]);

  const handleDownloadZip = async () => {
    if (files.length === 0) return;
    setBusy(true);
    setError('');
    try {
      const fd = new FormData();
      files.forEach((f) => fd.append('files', f));
      fd.append('prefix', prefix);
      fd.append('suffix', suffix);
      fd.append('find_text', findText);
      fd.append('replace_text', replaceText);
      fd.append('use_regex', String(useRegex));
      fd.append('numbering', String(numbering));
      fd.append('start_num', String(startNum));
      fd.append('pad_width', String(padWidth));
      fd.append('case_mode', caseMode);
      fd.append('add_date', String(addDate));
      const { blob, filename } = await postToolkitFile('/bulk-rename', fd, 'renamed_files.zip');
      downloadBlob(blob, filename);
      onNotify(`Downloaded ZIP with ${files.length} renamed files`);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Bulk rename failed');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="ptk-card" style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <DropZone
        multiple
        label={files.length ? `${files.length} files queued for renaming` : 'Drop multiple student submissions or lecture files'}
        hint="Preview the exact new filenames live, then download all renamed files in one ZIP."
        onFiles={(incoming) => setFiles((p) => [...p, ...incoming])}
      />

      <div className="ptk-grid-4">
        <div>
          <label className="ptk-label">Prefix</label>
          <input className="ptk-input" value={prefix} onChange={(e) => setPrefix(e.target.value)} />
        </div>
        <div>
          <label className="ptk-label">Suffix</label>
          <input className="ptk-input" value={suffix} onChange={(e) => setSuffix(e.target.value)} />
        </div>
        <div>
          <label className="ptk-label">Find Text</label>
          <input className="ptk-input" value={findText} onChange={(e) => setFindText(e.target.value)} />
        </div>
        <div>
          <label className="ptk-label">Replace With</label>
          <input className="ptk-input" value={replaceText} onChange={(e) => setReplaceText(e.target.value)} />
        </div>
        <div>
          <label className="ptk-label">Case Transform</label>
          <select className="ptk-select" value={caseMode} onChange={(e) => setCaseMode(e.target.value)}>
            <option value="keep">Keep Original</option>
            <option value="lower">lowercase</option>
            <option value="upper">UPPERCASE</option>
            <option value="kebab">kebab-case</option>
            <option value="snake">snake_case</option>
            <option value="title">Title Case</option>
          </select>
        </div>
        <div>
          <label className="ptk-label">Start # / Padding</label>
          <div style={{ display: 'flex', gap: 6 }}>
            <input type="number" className="ptk-input" value={startNum} onChange={(e) => setStartNum(Number(e.target.value) || 1)} />
            <input type="number" className="ptk-input" min={1} max={6} value={padWidth} onChange={(e) => setPadWidth(Math.max(1, Number(e.target.value) || 3))} />
          </div>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'center', gap: 6, fontSize: '0.84rem' }}>
          <label style={{ display: 'flex', alignItems: 'center', gap: 7, cursor: 'pointer' }}>
            <input type="checkbox" checked={numbering} onChange={(e) => setNumbering(e.target.checked)} />
            Append Sequence #
          </label>
          <label style={{ display: 'flex', alignItems: 'center', gap: 7, cursor: 'pointer' }}>
            <input type="checkbox" checked={addDate} onChange={(e) => setAddDate(e.target.checked)} />
            Add Today&apos;s Date
          </label>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', fontSize: '0.84rem' }}>
          <label style={{ display: 'flex', alignItems: 'center', gap: 7, cursor: 'pointer' }}>
            <input type="checkbox" checked={useRegex} onChange={(e) => setUseRegex(e.target.checked)} />
            Use Regex in Find
          </label>
        </div>
      </div>

      {preview.length > 0 && (
        <div className="ptk-table-wrap">
          <table className="ptk-table">
            <thead>
              <tr>
                <th>Original Filename</th>
                <th>New Filename (Preview)</th>
              </tr>
            </thead>
            <tbody>
              {preview.map((row, idx) => (
                <tr key={idx}>
                  <td style={{ color: '#52525B' }}>
                    <FileText size={13} style={{ display: 'inline', marginRight: 6 }} />
                    {row.original}
                  </td>
                  <td style={{ fontWeight: 700, color: '#B93D00' }}>{row.renamed}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {error && <div className="ptk-alert-error">{error}</div>}

      <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
        <button type="button" className="ptk-btn-primary" onClick={handleDownloadZip} disabled={files.length === 0 || busy}>
          {busy ? <Loader2 size={16} className="animate-spin" /> : <Download size={16} />}
          <span>{busy ? 'Packaging ZIP...' : 'Rename & Download ZIP'}</span>
        </button>
        {files.length > 0 && (
          <button type="button" className="ptk-btn-secondary" onClick={() => setFiles([])}>
            Clear Files
          </button>
        )}
      </div>
    </div>
  );
}
