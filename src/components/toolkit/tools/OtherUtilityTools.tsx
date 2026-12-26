'use client';

import React, { useMemo, useState } from 'react';
import { Download, Loader2, RefreshCw } from 'lucide-react';
import {
  CopyButton,
  DownloadTextButton,
  DropZone,
  downloadBlob,
  formatBytes,
  postToolkitFile,
} from '../shared/ToolkitUI';

interface ToolProps {
  onNotify: (msg: string) => void;
}

/* ==========================================================================
   35. Image Compressor / Resizer (Python Pillow)
   ========================================================================== */
export function ImageCompressorTool({ onNotify }: ToolProps) {
  const [files, setFiles] = useState<File[]>([]);
  const [maxWidth, setMaxWidth] = useState(1600);
  const [maxHeight, setMaxHeight] = useState(1600);
  const [outputFormat, setOutputFormat] = useState<'jpeg' | 'webp' | 'png'>('jpeg');
  const [quality, setQuality] = useState(80);
  const [stats, setStats] = useState<{ orig: number; compressed: number; pct: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const handleCompress = async () => {
    if (files.length === 0) return;
    setBusy(true);
    setError('');
    setStats(null);
    try {
      const fd = new FormData();
      files.forEach((f) => fd.append('files', f));
      fd.append('max_width', String(maxWidth));
      fd.append('max_height', String(maxHeight));
      fd.append('output_format', outputFormat);
      fd.append('quality', String(quality));
      const { blob, filename, headers } = await postToolkitFile('/compress-images', fd, 'compressed.jpg');
      const orig = Number(headers.get('X-Original-Size') || files.reduce((s, f) => s + f.size, 0));
      const compressed = Number(headers.get('X-Compressed-Size') || blob.size);
      const pct = headers.get('X-Savings-Percent') || '0';
      setStats({ orig, compressed, pct });
      downloadBlob(blob, filename);
      onNotify(`Optimized ${files.length} image(s) (${pct}% saved)`);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Image compression failed');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="ptk-card" style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <DropZone
        accept="image/png,image/jpeg,image/webp,image/bmp"
        multiple
        label={files.length ? `${files.length} image(s) selected (${formatBytes(files.reduce((s, f) => s + f.size, 0))})` : 'Upload 1 or more images to resize & compress'}
        hint="Uses Python Pillow Lanczos resampling for sharp lecture slides & handouts."
        onFiles={(incoming) => {
          setFiles(incoming);
          setStats(null);
        }}
      />

      <div className="ptk-grid-4">
        <div>
          <label className="ptk-label">Max Width (px)</label>
          <input type="number" className="ptk-input" value={maxWidth} onChange={(e) => setMaxWidth(Math.max(100, Number(e.target.value) || 1600))} />
        </div>
        <div>
          <label className="ptk-label">Max Height (px)</label>
          <input type="number" className="ptk-input" value={maxHeight} onChange={(e) => setMaxHeight(Math.max(100, Number(e.target.value) || 1600))} />
        </div>
        <div>
          <label className="ptk-label">Output Format</label>
          <select className="ptk-select" value={outputFormat} onChange={(e) => setOutputFormat(e.target.value as 'jpeg' | 'webp' | 'png')}>
            <option value="jpeg">JPEG (.jpg)</option>
            <option value="webp">WebP (.webp)</option>
            <option value="png">PNG (.png)</option>
          </select>
        </div>
        <div>
          <label className="ptk-label">Quality ({quality}%)</label>
          <input type="range" min={15} max={100} value={quality} onChange={(e) => setQuality(Number(e.target.value))} style={{ width: '100%', accentColor: '#FF5A00', marginTop: 10 }} />
        </div>
      </div>

      {stats && (
        <div className="ptk-alert-success">
          Original: <strong>{formatBytes(stats.orig)}</strong> &rarr; Optimized: <strong>{formatBytes(stats.compressed)}</strong> ({stats.pct}% smaller)
        </div>
      )}
      {error && <div className="ptk-alert-error">{error}</div>}

      <div style={{ display: 'flex', gap: 10 }}>
        <button type="button" className="ptk-btn-primary" onClick={handleCompress} disabled={files.length === 0 || busy}>
          {busy ? <Loader2 size={16} className="animate-spin" /> : <Download size={16} />}
          <span>{busy ? 'Optimizing...' : files.length > 1 ? 'Compress & Download ZIP' : 'Compress & Download Image'}</span>
        </button>
      </div>
    </div>
  );
}

/* ==========================================================================
   37. Basic File Format Converters (Python Data, Text & Image Converter)
   ========================================================================== */
export function FileFormatConvertersTool({ onNotify }: ToolProps) {
  const [file, setFile] = useState<File | null>(null);
  const [targetFormat, setTargetFormat] = useState('json');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const ext = useMemo(() => {
    if (!file || !file.name.includes('.')) return '';
    return file.name.split('.').pop()?.toLowerCase() || '';
  }, [file]);

  const targetOptions = useMemo(() => {
    if (['png', 'jpg', 'jpeg', 'webp', 'bmp', 'gif', 'ico'].includes(ext)) {
      return [
        { value: 'png', label: 'PNG Image (.png)' },
        { value: 'jpg', label: 'JPEG Image (.jpg)' },
        { value: 'webp', label: 'WebP Image (.webp)' },
        { value: 'bmp', label: 'Bitmap (.bmp)' },
        { value: 'ico', label: 'Favicon (.ico)' },
      ];
    }
    if (['csv', 'tsv', 'json', 'xlsx'].includes(ext)) {
      return [
        { value: 'csv', label: 'CSV Spreadsheet (.csv)' },
        { value: 'xlsx', label: 'Excel Workbook (.xlsx)' },
        { value: 'json', label: 'JSON Data (.json)' },
        { value: 'tsv', label: 'Tab-Separated (.tsv)' },
        { value: 'md', label: 'Markdown Table (.md)' },
        { value: 'html', label: 'HTML Table (.html)' },
      ];
    }
    return [
      { value: 'pdf', label: 'PDF Document (.pdf)' },
      { value: 'html', label: 'HTML Page (.html)' },
      { value: 'txt', label: 'Plain Text (.txt)' },
      { value: 'json', label: 'JSON (.json)' },
      { value: 'csv', label: 'CSV (.csv)' },
      { value: 'xlsx', label: 'Excel (.xlsx)' },
      { value: 'png', label: 'PNG (.png)' },
      { value: 'jpg', label: 'JPEG (.jpg)' },
      { value: 'webp', label: 'WebP (.webp)' },
    ];
  }, [ext]);

  const handleFile = (incoming: File[]) => {
    const picked = incoming[0] || null;
    setFile(picked);
    setError('');
    if (picked) {
      const e = picked.name.split('.').pop()?.toLowerCase() || '';
      if (['png', 'jpg', 'jpeg', 'bmp'].includes(e)) setTargetFormat('webp');
      else if (e === 'webp') setTargetFormat('png');
      else if (e === 'csv') setTargetFormat('xlsx');
      else if (e === 'xlsx') setTargetFormat('csv');
      else if (e === 'json') setTargetFormat('csv');
      else setTargetFormat('pdf');
    }
  };

  const handleConvert = async () => {
    if (!file) return;
    setBusy(true);
    setError('');
    try {
      const fd = new FormData();
      fd.append('file', file);
      fd.append('target_format', targetFormat);
      const { blob, filename } = await postToolkitFile('/convert-format', fd, `converted.${targetFormat}`);
      downloadBlob(blob, filename);
      onNotify(`Converted ${file.name} -> ${filename}`);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Format conversion failed');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="ptk-card" style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <DropZone
        accept=".csv,.tsv,.json,.xlsx,.md,.html,.htm,.txt,.docx,.png,.jpg,.jpeg,.webp,.bmp"
        label={file ? `${file.name} (${formatBytes(file.size)})` : 'Upload CSV, XLSX, JSON, TSV, Markdown, HTML, TXT, or Images'}
        hint="Supports Data (CSV/XLSX/JSON/TSV/MD/HTML), Text/Docs (MD/HTML/TXT/DOCX -> PDF), and Image (PNG/JPG/WebP/BMP/ICO) conversions."
        onFiles={handleFile}
      />

      <div style={{ maxWidth: 360 }}>
        <label className="ptk-label">Convert To Format</label>
        <select className="ptk-select" value={targetFormat} onChange={(e) => setTargetFormat(e.target.value)}>
          {targetOptions.map((opt) => (
            <option key={opt.value} value={opt.value}>{opt.label}</option>
          ))}
        </select>
      </div>

      {error && <div className="ptk-alert-error">{error}</div>}

      <div>
        <button type="button" className="ptk-btn-primary" onClick={handleConvert} disabled={!file || busy}>
          {busy ? <Loader2 size={16} className="animate-spin" /> : <RefreshCw size={16} />}
          <span>{busy ? 'Converting...' : `Convert to .${targetFormat.toUpperCase()} & Download`}</span>
        </button>
      </div>
    </div>
  );
}

/* ==========================================================================
   38. Simple Form / Template Fillers (Smart {{Placeholder}} + Python PDF/DOCX)
   ========================================================================== */
const PRESET_TEMPLATES: Record<string, { title: string; body: string }> = {
  recommendation: {
    title: 'Letter of Recommendation',
    body: `Date: {{Date}}\n\nTo the Admissions / Selection Committee,\n\nI am pleased to strongly recommend {{Student Name}} for {{Target Program}} at {{Institution}}. I have taught {{Student Name}} in {{Course Name}} during {{Semester}}, where they ranked among the top students in the cohort.\n\nThroughout the course, {{Student Name}} consistently demonstrated strong analytical ability, intellectual curiosity, and reliable teamwork. In particular, their work on {{Notable Project}} stood out for its clarity and rigor.\n\nPlease feel free to contact me at {{Professor Email}} should you require any additional information.\n\nSincerely,\n{{Professor Name}}\n{{Professor Title}}\n{{Department}}`,
  },
  invigilation: {
    title: 'Exam Invigilation Duty Notice',
    body: `EXAMINATION INVIGILATION DUTY NOTICE\nDate: {{Date}}\n\nDear {{Faculty Name}},\n\nYou have been assigned invigilation duty for the upcoming {{Exam Name}} examination:\n\n- Course: {{Course Code}} — {{Course Title}}\n- Exam Date & Time: {{Exam Date}} | {{Exam Time}}\n- Hall / Room Number: {{Room Number}}\n- Reporting Time: {{Reporting Time}}\n\nPlease collect the sealed question paper packet from the Examination Cell 20 minutes prior to commencement.\n\nRegards,\n{{Coordinator Name}}\nExamination Coordinator`,
  },
  progress: {
    title: 'Academic Progress Notice',
    body: `STUDENT ACADEMIC PROGRESS NOTICE\nDate: {{Date}}\n\nStudent: {{Student Name}} (ID: {{Student ID}})\nCourse: {{Course Code}} — {{Course Title}}\n\nDear {{Student Name}},\n\nThis note is to check in regarding your recent progress in {{Course Code}}. Specifically, we noticed: {{Observation}}.\n\nRecommended Next Steps:\n1. {{Action Step 1}}\n2. Meet during office hours ({{Office Hours}}) before {{Follow-up Date}}.\n\nWe are here to support your success in this course.\n\nWarm regards,\n{{Professor Name}}`,
  },
  guest: {
    title: 'Guest Lecture Invitation',
    body: `INVITATION FOR GUEST LECTURE\nDate: {{Date}}\n\nDear {{Speaker Name}},\n\nOn behalf of the {{Department}} at {{University}}, I warmly invite you to deliver a guest lecture on "{{Lecture Topic}}" for our {{Course Name}} students.\n\n- Proposed Date & Time: {{Event Date}} at {{Event Time}}\n- Mode / Venue: {{Venue or Link}}\n- Audience: {{Audience Size}} undergraduate/postgraduate students\n\nYour industry and research insights would be immensely valuable to our students. Kindly let us know your availability.\n\nBest regards,\n{{Professor Name}}\n{{Professor Email}}`,
  },
};

export function FormTemplateFillersTool({ onNotify }: ToolProps) {
  const [presetKey, setPresetKey] = useState('recommendation');
  const [docTitle, setDocTitle] = useState(PRESET_TEMPLATES.recommendation.title);
  const [template, setTemplate] = useState(PRESET_TEMPLATES.recommendation.body);
  const [values, setValues] = useState<Record<string, string>>({
    Date: new Date().toISOString().slice(0, 10),
    'Student Name': 'Ananya Iyer',
    'Target Program': 'M.S. in Computer Science',
    Institution: 'Global Institute of Technology',
    'Course Name': 'CS305 Software Engineering',
    Semester: 'Fall 2026',
    'Notable Project': 'Distributed Academic Scheduler',
    'Professor Name': 'Dr. Vikram Iyer',
    'Professor Title': 'Associate Professor',
    Department: 'Department of Computer Science',
    'Professor Email': 'viyer@university.edu',
  });
  const [busy, setBusy] = useState<'pdf' | 'docx' | null>(null);
  const [error, setError] = useState('');

  const placeholders = useMemo(() => {
    const matches = template.match(/\{\{([^}]+)\}\}/g) || [];
    const seen = new Set<string>();
    const list: string[] = [];
    matches.forEach((m) => {
      const k = m.slice(2, -2).trim();
      if (k && !seen.has(k)) {
        seen.add(k);
        list.push(k);
      }
    });
    return list;
  }, [template]);

  const rendered = useMemo(() => {
    return template.replace(/\{\{([^}]+)\}\}/g, (_, rawKey: string) => {
      const k = rawKey.trim();
      return values[k] !== undefined && values[k] !== '' ? values[k] : `[${k}]`;
    });
  }, [template, values]);

  const applyPreset = (key: string) => {
    setPresetKey(key);
    const p = PRESET_TEMPLATES[key];
    if (p) {
      setDocTitle(p.title);
      setTemplate(p.body);
    }
  };

  const handleExport = async (format: 'pdf' | 'docx') => {
    setBusy(format);
    setError('');
    try {
      const { blob, filename } = await postToolkitFile(
        '/template-export',
        { title: docTitle, format, documents: [{ name: docTitle, content: rendered }] },
        `filled_form.${format}`
      );
      downloadBlob(blob, filename);
      onNotify(`Exported filled template as .${format.toUpperCase()}`);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Export failed');
    } finally {
      setBusy(null);
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <div className="ptk-card" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        <div className="ptk-tab-bar">
          {Object.entries(PRESET_TEMPLATES).map(([k, item]) => (
            <button key={k} type="button" className={`ptk-tab ${presetKey === k ? 'is-active' : ''}`} onClick={() => applyPreset(k)}>
              {item.title}
            </button>
          ))}
        </div>

        <div className="ptk-grid-2">
          <div>
            <label className="ptk-label">Document Title</label>
            <input className="ptk-input" value={docTitle} onChange={(e) => setDocTitle(e.target.value)} />
          </div>
          <div style={{ display: 'flex', alignItems: 'flex-end', fontSize: '0.82rem', color: '#52525B' }}>
            Detected <strong style={{ margin: '0 4px', color: '#FF5A00' }}>{placeholders.length}</strong> smart {'{{placeholder}}'} fields automatically.
          </div>
        </div>

        <div className="ptk-grid-3">
          {placeholders.map((key) => (
            <div key={key}>
              <label className="ptk-label">{key}</label>
              <input
                className="ptk-input"
                value={values[key] || ''}
                onChange={(e) => setValues((p) => ({ ...p, [key]: e.target.value }))}
                placeholder={`Enter ${key}`}
              />
            </div>
          ))}
        </div>

        <details>
          <summary style={{ cursor: 'pointer', fontFamily: 'Manrope, sans-serif', fontWeight: 700, fontSize: '0.86rem', color: '#B93D00' }}>
            Edit Raw Template Text (add your own {'{{Field Name}}'} tokens)
          </summary>
          <textarea
            className="ptk-textarea"
            rows={8}
            style={{ marginTop: 10, fontFamily: 'monospace', fontSize: '0.82rem' }}
            value={template}
            onChange={(e) => setTemplate(e.target.value)}
          />
        </details>
      </div>

      <div className="ptk-card" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        <h3 style={{ fontSize: '1.02rem', fontWeight: 800 }}>Live Filled Preview</h3>
        <pre
          style={{
            whiteSpace: 'pre-wrap',
            fontFamily: 'Inter, sans-serif',
            fontSize: '0.9rem',
            lineHeight: 1.65,
            background: '#F7F7F5',
            border: '1px solid #E7E7E5',
            borderRadius: 14,
            padding: 18,
            margin: 0,
          }}
        >
          {rendered}
        </pre>

        {error && <div className="ptk-alert-error">{error}</div>}

        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <button type="button" className="ptk-btn-primary" onClick={() => handleExport('pdf')} disabled={busy !== null}>
            {busy === 'pdf' ? <Loader2 size={16} className="animate-spin" /> : <Download size={16} />}
            <span>Download PDF</span>
          </button>
          <button type="button" className="ptk-btn-secondary" onClick={() => handleExport('docx')} disabled={busy !== null}>
            {busy === 'docx' ? <Loader2 size={16} className="animate-spin" /> : <Download size={16} />}
            <span>Download Word (.DOCX)</span>
          </button>
          <CopyButton text={rendered} label="Copy Text" onNotify={onNotify} />
          <DownloadTextButton text={rendered} filename="filled_document.txt" label="Download .TXT" />
        </div>
      </div>
    </div>
  );
}
