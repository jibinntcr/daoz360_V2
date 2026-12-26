'use client';

import React, { useMemo, useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { CopyButton, DownloadTextButton } from '../shared/ToolkitUI';

interface ToolProps {
  onNotify: (msg: string) => void;
}

/* ==========================================================================
   17. Citation Formatter (APA, MLA, Chicago, IEEE, Harvard + BibTeX)
   ========================================================================== */
export function CitationFormatterTool({ onNotify }: ToolProps) {
  const [sourceType, setSourceType] = useState<'journal' | 'book' | 'website' | 'conference'>('journal');
  const [authorsRaw, setAuthorsRaw] = useState('Ada Lovelace; Alan Turing');
  const [year, setYear] = useState('2025');
  const [title, setTitle] = useState('Practical Foundations of Computing Education');
  const [publication, setPublication] = useState('Journal of Academic Systems');
  const [volume, setVolume] = useState('18');
  const [issue, setIssue] = useState('4');
  const [pages, setPages] = useState('112-129');
  const [doiOrUrl, setDoiOrUrl] = useState('https://doi.org/10.1000/daoz360.2025');
  const [publisher, setPublisher] = useState('Academic Press');
  const [savedList, setSavedList] = useState<string[]>([]);

  const parsedAuthors = useMemo(() => {
    return authorsRaw
      .split(/[;\n]+/)
      .map((s) => s.trim())
      .filter(Boolean)
      .map((full) => {
        if (full.includes(',')) {
          const [last, first] = full.split(',').map((p) => p.trim());
          return { first: first || '', last: last || full };
        }
        const parts = full.split(/\s+/);
        const last = parts.pop() || full;
        return { first: parts.join(' '), last };
      });
  }, [authorsRaw]);

  const initials = (first: string) =>
    first
      .split(/\s+/)
      .filter(Boolean)
      .map((p) => `${p[0].toUpperCase()}.`)
      .join(' ');

  const citations = useMemo(() => {
    const aList = parsedAuthors.length ? parsedAuthors : [{ first: 'J.', last: 'Author' }];
    const yr = year.trim() || 'n.d.';
    const ttl = title.trim() || 'Untitled Work';
    const pub = publication.trim();
    const vol = volume.trim();
    const iss = issue.trim();
    const pgs = pages.trim();
    const link = doiOrUrl.trim();
    const pubHouse = publisher.trim();

    // APA 7th
    const apaAuthors = aList
      .map((a) => `${a.last}, ${initials(a.first)}`.trim())
      .reduce((acc, cur, idx, arr) => (idx === 0 ? cur : idx === arr.length - 1 ? `${acc}, & ${cur}` : `${acc}, ${cur}`), '');
    const apa =
      sourceType === 'book'
        ? `${apaAuthors} (${yr}). ${ttl}. ${pubHouse || pub}.${link ? ` ${link}` : ''}`
        : sourceType === 'website'
          ? `${apaAuthors} (${yr}). ${ttl}. ${pub || pubHouse}.${link ? ` ${link}` : ''}`
          : `${apaAuthors} (${yr}). ${ttl}. ${pub}${vol ? `, ${vol}` : ''}${iss ? `(${iss})` : ''}${pgs ? `, ${pgs}` : ''}.${link ? ` ${link}` : ''}`;

    // MLA 9th
    const mlaAuthors =
      aList.length === 1
        ? `${aList[0].last}, ${aList[0].first}`
        : aList.length === 2
          ? `${aList[0].last}, ${aList[0].first}, and ${aList[1].first} ${aList[1].last}`
          : `${aList[0].last}, ${aList[0].first}, et al.`;
    const mla =
      sourceType === 'book'
        ? `${mlaAuthors}. ${ttl}. ${pubHouse || pub}, ${yr}.`
        : `${mlaAuthors}. "${ttl}." ${pub}${vol ? `, vol. ${vol}` : ''}${iss ? `, no. ${iss}` : ''}, ${yr}${pgs ? `, pp. ${pgs}` : ''}.${link ? ` ${link}.` : ''}`;

    // Chicago 17th
    const chiAuthors =
      aList.length === 1
        ? `${aList[0].last}, ${aList[0].first}`
        : `${aList[0].last}, ${aList[0].first}, and ${aList.slice(1).map((a) => `${a.first} ${a.last}`).join(', ')}`;
    const chicago =
      sourceType === 'book'
        ? `${chiAuthors}. ${yr}. ${ttl}. ${pubHouse || pub}.`
        : `${chiAuthors}. ${yr}. "${ttl}." ${pub} ${vol}${iss ? ` (${iss})` : ''}${pgs ? `: ${pgs}` : ''}.${link ? ` ${link}.` : ''}`;

    // IEEE
    const ieeeAuthors = aList
      .map((a) => `${initials(a.first)} ${a.last}`.trim())
      .reduce((acc, cur, idx, arr) => (idx === 0 ? cur : idx === arr.length - 1 ? `${acc} and ${cur}` : `${acc}, ${cur}`), '');
    const ieee =
      sourceType === 'book'
        ? `[1] ${ieeeAuthors}, ${ttl}. ${pubHouse || pub}, ${yr}.`
        : `[1] ${ieeeAuthors}, "${ttl}," ${pub}${vol ? `, vol. ${vol}` : ''}${iss ? `, no. ${iss}` : ''}${pgs ? `, pp. ${pgs}` : ''}, ${yr}.${link ? ` [Online]. Available: ${link}` : ''}`;

    // Harvard
    const harvAuthors = aList
      .map((a) => `${a.last}, ${initials(a.first)}`.trim())
      .join(' and ');
    const harvard =
      sourceType === 'book'
        ? `${harvAuthors} (${yr}) ${ttl}. ${pubHouse || pub}.`
        : `${harvAuthors} (${yr}) '${ttl}', ${pub}${vol ? `, ${vol}` : ''}${iss ? `(${iss})` : ''}${pgs ? `, pp. ${pgs}` : ''}.${link ? ` Available at: ${link}.` : ''}`;

    // In-text
    const inText =
      aList.length === 1
        ? `(${aList[0].last}, ${yr})`
        : aList.length === 2
          ? `(${aList[0].last} & ${aList[1].last}, ${yr})`
          : `(${aList[0].last} et al., ${yr})`;

    // BibTeX
    const citeKey = `${aList[0].last.toLowerCase().replace(/[^a-z0-9]/g, '')}${yr}`;
    const entryType = sourceType === 'book' ? 'book' : sourceType === 'conference' ? 'inproceedings' : sourceType === 'website' ? 'misc' : 'article';
    const bibtex = `@${entryType}{${citeKey},\n  author  = {${aList.map((a) => `${a.last}, ${a.first}`).join(' and ')}},\n  title   = {${ttl}},\n  year    = {${yr}},\n  ${sourceType === 'book' ? `publisher = {${pubHouse || pub}}` : `journal = {${pub}}`}${vol ? `,\n  volume  = {${vol}}` : ''}${iss ? `,\n  number  = {${iss}}` : ''}${pgs ? `,\n  pages   = {${pgs}}` : ''}${link ? `,\n  url     = {${link}}` : ''}\n}`;

    return { APA: apa, MLA: mla, Chicago: chicago, IEEE: ieee, Harvard: harvard, inText, bibtex };
  }, [parsedAuthors, year, title, publication, volume, issue, pages, doiOrUrl, publisher, sourceType]);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <div className="ptk-card" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        <div className="ptk-tab-bar">
          {(['journal', 'book', 'conference', 'website'] as const).map((t) => (
            <button key={t} type="button" className={`ptk-tab ${sourceType === t ? 'is-active' : ''}`} onClick={() => setSourceType(t)}>
              {t === 'journal' ? 'Journal Article' : t === 'book' ? 'Book' : t === 'conference' ? 'Conference Paper' : 'Website'}
            </button>
          ))}
        </div>

        <div className="ptk-grid-2">
          <div>
            <label className="ptk-label">Authors (separate multiple with semicolon ;)</label>
            <input className="ptk-input" value={authorsRaw} onChange={(e) => setAuthorsRaw(e.target.value)} />
          </div>
          <div>
            <label className="ptk-label">Publication Year</label>
            <input className="ptk-input" value={year} onChange={(e) => setYear(e.target.value)} />
          </div>
          <div style={{ gridColumn: '1 / -1' }}>
            <label className="ptk-label">Title</label>
            <input className="ptk-input" value={title} onChange={(e) => setTitle(e.target.value)} />
          </div>
          <div>
            <label className="ptk-label">{sourceType === 'book' ? 'Publisher' : 'Journal / Conference / Site Name'}</label>
            <input
              className="ptk-input"
              value={sourceType === 'book' ? publisher : publication}
              onChange={(e) => (sourceType === 'book' ? setPublisher(e.target.value) : setPublication(e.target.value))}
            />
          </div>
          <div>
            <label className="ptk-label">DOI or URL</label>
            <input className="ptk-input" value={doiOrUrl} onChange={(e) => setDoiOrUrl(e.target.value)} />
          </div>
          {sourceType !== 'book' && sourceType !== 'website' && (
            <>
              <div className="ptk-grid-3" style={{ gridColumn: '1 / -1' }}>
                <div>
                  <label className="ptk-label">Volume</label>
                  <input className="ptk-input" value={volume} onChange={(e) => setVolume(e.target.value)} />
                </div>
                <div>
                  <label className="ptk-label">Issue / No.</label>
                  <input className="ptk-input" value={issue} onChange={(e) => setIssue(e.target.value)} />
                </div>
                <div>
                  <label className="ptk-label">Pages</label>
                  <input className="ptk-input" value={pages} onChange={(e) => setPages(e.target.value)} placeholder="e.g. 112-129" />
                </div>
              </div>
            </>
          )}
        </div>
      </div>

      <div className="ptk-card" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
          <h3 style={{ fontSize: '1.05rem', fontWeight: 800 }}>Formatted Citations</h3>
          <span className="ptk-badge">In-text: {citations.inText}</span>
        </div>

        {(['APA', 'MLA', 'Chicago', 'IEEE', 'Harvard'] as const).map((style) => (
          <div
            key={style}
            style={{
              background: '#F7F7F5',
              border: '1px solid #E7E7E5',
              borderRadius: 14,
              padding: 14,
              display: 'flex',
              flexDirection: 'column',
              gap: 8,
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
              <span className="ptk-badge">{style}</span>
              <div style={{ display: 'flex', gap: 6 }}>
                <CopyButton text={citations[style]} label="Copy" onNotify={onNotify} />
                <button
                  type="button"
                  className="ptk-btn-ghost"
                  onClick={() => {
                    setSavedList((p) => [...p, citations[style]]);
                    onNotify(`Added ${style} citation to bibliography`);
                  }}
                >
                  <Plus size={14} /> Add to List
                </button>
              </div>
            </div>
            <div style={{ fontSize: '0.9rem', lineHeight: 1.55, color: '#171717' }}>{citations[style]}</div>
          </div>
        ))}

        <div>
          <label className="ptk-label">BibTeX Entry</label>
          <textarea className="ptk-textarea" rows={6} readOnly value={citations.bibtex} style={{ fontFamily: 'monospace', fontSize: '0.82rem' }} />
          <div style={{ display: 'flex', gap: 8, marginTop: 8, flexWrap: 'wrap' }}>
            <CopyButton text={citations.bibtex} label="Copy BibTeX" onNotify={onNotify} />
            <DownloadTextButton text={citations.bibtex} filename="citation.bib" label="Download .BIB" />
          </div>
        </div>
      </div>

      {savedList.length > 0 && (
        <div className="ptk-card" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <h3 style={{ fontSize: '1rem', fontWeight: 800 }}>Saved Bibliography ({savedList.length})</h3>
            <button type="button" className="ptk-btn-ghost ptk-btn-danger" onClick={() => setSavedList([])}>Clear</button>
          </div>
          <textarea className="ptk-textarea" rows={5} readOnly value={savedList.join('\n\n')} />
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <CopyButton text={savedList.join('\n\n')} label="Copy Bibliography" onNotify={onNotify} />
            <DownloadTextButton text={savedList.join('\n\n')} filename="bibliography.txt" label="Download .TXT" />
          </div>
        </div>
      )}
    </div>
  );
}

/* ==========================================================================
   18. Reference List Sorter & Cleaner
   ========================================================================== */
export function ReferenceCleanerTool({ onNotify }: ToolProps) {
  const [input, setInput] = useState(
    `[3] Smith, J. (2022). Modern Pedagogy. Oxford Press.\n- Adams, K. (2021).   Data Literacy in Higher Ed. MIT Press.\n1. Patel, R. (2024). Classroom Assessment Tools. Springer.\nAdams, K. (2021). Data Literacy in Higher Ed. MIT Press.`
  );
  const [sortOrder, setSortOrder] = useState<'az' | 'za' | 'none'>('az');
  const [dedupe, setDedupe] = useState(true);
  const [stripPrefixes, setStripPrefixes] = useState(true);
  const [outputStyle, setOutputStyle] = useState<'plain' | 'numbered' | 'ieee'>('plain');

  const { cleaned, stats } = useMemo(() => {
    const rawLines = input
      .split(/\r?\n/)
      .map((l) => l.replace(/\s+/g, ' ').trim())
      .filter(Boolean);

    let items = rawLines.map((l) =>
      stripPrefixes ? l.replace(/^(\[\d+\]|\(\d+\)|\d+[.)]|[-*•])\s+/, '').trim() : l
    );

    const beforeCount = items.length;
    if (dedupe) {
      const seen = new Set<string>();
      items = items.filter((item) => {
        const key = item.toLowerCase().replace(/[^a-z0-9]/g, '');
        if (seen.has(key)) return false;
        seen.add(key);
        return true;
      });
    }

    if (sortOrder === 'az') items.sort((a, b) => a.localeCompare(b, undefined, { sensitivity: 'base' }));
    else if (sortOrder === 'za') items.sort((a, b) => b.localeCompare(a, undefined, { sensitivity: 'base' }));

    const formatted = items.map((item, idx) => {
      if (outputStyle === 'numbered') return `${idx + 1}. ${item}`;
      if (outputStyle === 'ieee') return `[${idx + 1}] ${item}`;
      return item;
    });

    return {
      cleaned: formatted.join('\n\n'),
      stats: { inputCount: beforeCount, outputCount: items.length, removed: beforeCount - items.length },
    };
  }, [input, sortOrder, dedupe, stripPrefixes, outputStyle]);

  return (
    <div className="ptk-card" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div>
        <label className="ptk-label">Raw Reference List (one reference per line)</label>
        <textarea className="ptk-textarea" rows={7} value={input} onChange={(e) => setInput(e.target.value)} />
      </div>

      <div className="ptk-grid-4">
        <div>
          <label className="ptk-label">Sort Order</label>
          <select className="ptk-select" value={sortOrder} onChange={(e) => setSortOrder(e.target.value as 'az' | 'za' | 'none')}>
            <option value="az">Alphabetical (A &rarr; Z)</option>
            <option value="za">Reverse (Z &rarr; A)</option>
            <option value="none">Keep Original Order</option>
          </select>
        </div>
        <div>
          <label className="ptk-label">Output Format</label>
          <select className="ptk-select" value={outputStyle} onChange={(e) => setOutputStyle(e.target.value as 'plain' | 'numbered' | 'ieee')}>
            <option value="plain">Plain (APA/Harvard)</option>
            <option value="numbered">Numbered (1. 2. 3.)</option>
            <option value="ieee">IEEE Brackets ([1] [2])</option>
          </select>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', fontSize: '0.86rem' }}>
          <label style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer' }}>
            <input type="checkbox" checked={dedupe} onChange={(e) => setDedupe(e.target.checked)} />
            Remove Duplicates
          </label>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', fontSize: '0.86rem' }}>
          <label style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer' }}>
            <input type="checkbox" checked={stripPrefixes} onChange={(e) => setStripPrefixes(e.target.checked)} />
            Strip Old Bullets / [1]
          </label>
        </div>
      </div>

      <div className="ptk-grid-3">
        <div className="ptk-stat-box">
          <div className="ptk-stat-val">{stats.inputCount}</div>
          <div className="ptk-stat-label">Input Entries</div>
        </div>
        <div className="ptk-stat-box">
          <div className="ptk-stat-val" style={{ color: '#FF5A00' }}>{stats.removed}</div>
          <div className="ptk-stat-label">Duplicates Removed</div>
        </div>
        <div className="ptk-stat-box">
          <div className="ptk-stat-val">{stats.outputCount}</div>
          <div className="ptk-stat-label">Clean References</div>
        </div>
      </div>

      <div>
        <label className="ptk-label">Cleaned Reference List</label>
        <textarea className="ptk-textarea" rows={7} readOnly value={cleaned} />
      </div>

      <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
        <CopyButton text={cleaned} label="Copy Clean List" onNotify={onNotify} />
        <DownloadTextButton text={cleaned} filename="cleaned_references.txt" label="Download .TXT" />
      </div>
    </div>
  );
}

/* ==========================================================================
   19. Word Counter + Character Count
   ========================================================================== */
const STOP_WORDS = new Set([
  'the', 'and', 'for', 'that', 'with', 'this', 'from', 'are', 'was', 'were', 'have', 'has', 'had', 'not', 'but', 'you', 'your', 'their', 'they', 'into', 'can', 'will', 'all', 'its', 'our', 'about', 'more', 'also',
]);

export function WordCounterTool({ onNotify }: ToolProps) {
  const [text, setText] = useState(
    'Academic writing demands clarity, precision, and structured argumentation. Professors often review abstracts, grant proposals, and lecture notes against strict word limits.'
  );
  const [wordGoal, setWordGoal] = useState(250);

  const metrics = useMemo(() => {
    const trimmed = text.trim();
    const wordsArr = trimmed ? trimmed.match(/\b[\w'-]+\b/g) || [] : [];
    const words = wordsArr.length;
    const charsWithSpaces = text.length;
    const charsNoSpaces = text.replace(/\s/g, '').length;
    const sentences = trimmed ? (trimmed.match(/[.!?]+(\s|$)/g) || []).length || 1 : 0;
    const paragraphs = trimmed ? trimmed.split(/\n\s*\n/).filter((p) => p.trim()).length : 0;
    const syllables = wordsArr.reduce((sum, w) => {
      const cleaned = w.toLowerCase().replace(/[^a-z]/g, '');
      const m = cleaned.match(/[aeiouy]{1,2}/g);
      return sum + Math.max(1, m ? m.length : 1);
    }, 0);
    const fkGrade =
      words > 0 && sentences > 0
        ? Math.max(0, 0.39 * (words / sentences) + 11.8 * (syllables / words) - 15.59)
        : 0;

    const freq: Record<string, number> = {};
    wordsArr.forEach((w) => {
      const k = w.toLowerCase();
      if (k.length >= 3 && !STOP_WORDS.has(k)) freq[k] = (freq[k] || 0) + 1;
    });
    const topWords = Object.entries(freq)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 8);

    return {
      words,
      charsWithSpaces,
      charsNoSpaces,
      sentences,
      paragraphs,
      doublePages: (words / 250).toFixed(1),
      readMin: Math.max(1, Math.ceil(words / 220)),
      speakMin: Math.max(1, Math.ceil(words / 130)),
      fkGrade: fkGrade.toFixed(1),
      topWords,
    };
  }, [text]);

  const progress = wordGoal > 0 ? Math.min(100, Math.round((metrics.words / wordGoal) * 100)) : 0;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <div className="ptk-grid-4">
        <div className="ptk-stat-box">
          <div className="ptk-stat-val" style={{ color: '#FF5A00' }}>{metrics.words.toLocaleString()}</div>
          <div className="ptk-stat-label">Words</div>
        </div>
        <div className="ptk-stat-box">
          <div className="ptk-stat-val">{metrics.charsWithSpaces.toLocaleString()}</div>
          <div className="ptk-stat-label">Characters (with spaces)</div>
        </div>
        <div className="ptk-stat-box">
          <div className="ptk-stat-val">{metrics.charsNoSpaces.toLocaleString()}</div>
          <div className="ptk-stat-label">Characters (no spaces)</div>
        </div>
        <div className="ptk-stat-box">
          <div className="ptk-stat-val">Grade {metrics.fkGrade}</div>
          <div className="ptk-stat-label">Flesch-Kincaid Level</div>
        </div>
      </div>

      <div className="ptk-card" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
          <span className="ptk-label" style={{ margin: 0 }}>Paste Essay, Abstract, or Lecture Script</span>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: '0.82rem' }}>
            <span>Target Word Limit:</span>
            <input
              type="number"
              className="ptk-input"
              style={{ width: 92, padding: '6px 10px' }}
              value={wordGoal}
              onChange={(e) => setWordGoal(Math.max(0, Number(e.target.value) || 0))}
            />
          </div>
        </div>

        <div style={{ height: 8, background: '#F0F0EE', borderRadius: 999, overflow: 'hidden' }}>
          <div style={{ width: `${progress}%`, height: '100%', background: metrics.words > wordGoal && wordGoal > 0 ? '#DC2626' : '#FF5A00', transition: 'width 0.2s ease' }} />
        </div>

        <textarea className="ptk-textarea" rows={10} value={text} onChange={(e) => setText(e.target.value)} placeholder="Start typing or paste text..." />

        <div className="ptk-grid-4">
          <div className="ptk-stat-box">
            <div className="ptk-stat-val" style={{ fontSize: '1.15rem' }}>{metrics.sentences} / {metrics.paragraphs}</div>
            <div className="ptk-stat-label">Sentences / Paragraphs</div>
          </div>
          <div className="ptk-stat-box">
            <div className="ptk-stat-val" style={{ fontSize: '1.15rem' }}>{metrics.doublePages} pp</div>
            <div className="ptk-stat-label">Double-Spaced Pages</div>
          </div>
          <div className="ptk-stat-box">
            <div className="ptk-stat-val" style={{ fontSize: '1.15rem' }}>~{metrics.readMin} min</div>
            <div className="ptk-stat-label">Reading Time</div>
          </div>
          <div className="ptk-stat-box">
            <div className="ptk-stat-val" style={{ fontSize: '1.15rem' }}>~{metrics.speakMin} min</div>
            <div className="ptk-stat-label">Lecture Speaking Time</div>
          </div>
        </div>

        {metrics.topWords.length > 0 && (
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center' }}>
            <span style={{ fontSize: '0.8rem', fontWeight: 700, color: '#52525B' }}>Top Keywords:</span>
            {metrics.topWords.map(([word, count]) => (
              <span key={word} className="ptk-badge">
                {word} ({count})
              </span>
            ))}
          </div>
        )}

        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <CopyButton text={text} label="Copy Text" onNotify={onNotify} />
          <button type="button" className="ptk-btn-secondary" onClick={() => setText('')}>Clear</button>
        </div>
      </div>
    </div>
  );
}

/* ==========================================================================
   20. Table of Contents Generator
   ========================================================================== */
export function TocGeneratorTool({ onNotify }: ToolProps) {
  const [outline, setOutline] = useState(
    `# 1. Introduction | 1\n## 1.1 Course Objectives | 2\n## 1.2 Prerequisites | 4\n# 2. Core Algorithms | 7\n## 2.1 Divide and Conquer | 8\n### 2.1.1 Recurrence Relations | 11\n## 2.2 Dynamic Programming | 16\n# 3. Assessment & Projects | 24`
  );
  const [format, setFormat] = useState<'dotted' | 'markdown' | 'html' | 'latex'>('dotted');

  const output = useMemo(() => {
    const items = outline
      .split(/\r?\n/)
      .map((raw) => raw.trim())
      .filter(Boolean)
      .map((line) => {
        const m = line.match(/^(#+)\s*(.*)$/);
        const level = m ? Math.min(4, m[1].length) : 1;
        const body = m ? m[2] : line;
        const [titlePart, pagePart] = body.split('|').map((s) => s.trim());
        const slug = titlePart.toLowerCase().replace(/[^a-z0-9\s-]/g, '').replace(/\s+/g, '-');
        return { level, title: titlePart, page: pagePart || '', slug };
      });

    if (format === 'markdown') {
      return items
        .map((it) => `${'  '.repeat(it.level - 1)}- [${it.title}](#${it.slug})${it.page ? ` (p. ${it.page})` : ''}`)
        .join('\n');
    }
    if (format === 'html') {
      const lis = items
        .map((it) => `  <li style="margin-left:${(it.level - 1) * 18}px"><a href="#${it.slug}">${it.title}</a>${it.page ? ` <span>p. ${it.page}</span>` : ''}</li>`)
        .join('\n');
      return `<nav aria-label="Table of Contents">\n  <h2>Table of Contents</h2>\n  <ul>\n${lis}\n  </ul>\n</nav>`;
    }
    if (format === 'latex') {
      const cmds = ['\\section', '\\subsection', '\\subsubsection', '\\paragraph'];
      return items.map((it) => `${cmds[it.level - 1] || '\\section'}{${it.title}}`).join('\n');
    }

    // Dotted leader plain text
    return items
      .map((it) => {
        const indent = '  '.repeat(it.level - 1);
        const left = `${indent}${it.title}`;
        if (!it.page) return left;
        const dots = '.'.repeat(Math.max(3, 56 - left.length - it.page.length));
        return `${left} ${dots} ${it.page}`;
      })
      .join('\n');
  }, [outline, format]);

  return (
    <div className="ptk-card" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div>
        <label className="ptk-label">Headings (use #, ##, ### and optional &quot;| page number&quot;)</label>
        <textarea className="ptk-textarea" rows={8} value={outline} onChange={(e) => setOutline(e.target.value)} style={{ fontFamily: 'monospace', fontSize: '0.84rem' }} />
      </div>

      <div className="ptk-tab-bar">
        <button type="button" className={`ptk-tab ${format === 'dotted' ? 'is-active' : ''}`} onClick={() => setFormat('dotted')}>Dotted Text TOC</button>
        <button type="button" className={`ptk-tab ${format === 'markdown' ? 'is-active' : ''}`} onClick={() => setFormat('markdown')}>Markdown Links</button>
        <button type="button" className={`ptk-tab ${format === 'html' ? 'is-active' : ''}`} onClick={() => setFormat('html')}>HTML &lt;nav&gt;</button>
        <button type="button" className={`ptk-tab ${format === 'latex' ? 'is-active' : ''}`} onClick={() => setFormat('latex')}>LaTeX Outline</button>
      </div>

      <textarea className="ptk-textarea" rows={9} readOnly value={output} style={{ fontFamily: 'monospace', fontSize: '0.84rem' }} />

      <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
        <CopyButton text={output} label="Copy TOC" onNotify={onNotify} />
        <DownloadTextButton text={output} filename={`toc.${format === 'html' ? 'html' : format === 'latex' ? 'tex' : format === 'markdown' ? 'md' : 'txt'}`} label="Download TOC" />
      </div>
    </div>
  );
}

/* ==========================================================================
   21. Grade Calculator
   ========================================================================== */
function getLetter(pct: number, scheme: 'us' | 'india') {
  if (scheme === 'india') {
    if (pct >= 90) return { letter: 'O (Outstanding)', gp: '10.0' };
    if (pct >= 80) return { letter: 'A+ (Excellent)', gp: '9.0' };
    if (pct >= 70) return { letter: 'A (Very Good)', gp: '8.0' };
    if (pct >= 60) return { letter: 'B+ (Good)', gp: '7.0' };
    if (pct >= 50) return { letter: 'B (Average)', gp: '6.0' };
    if (pct >= 40) return { letter: 'C / P (Pass)', gp: '5.0' };
    return { letter: 'F (Fail)', gp: '0.0' };
  }
  if (pct >= 93) return { letter: 'A', gp: '4.0' };
  if (pct >= 90) return { letter: 'A-', gp: '3.7' };
  if (pct >= 87) return { letter: 'B+', gp: '3.3' };
  if (pct >= 83) return { letter: 'B', gp: '3.0' };
  if (pct >= 80) return { letter: 'B-', gp: '2.7' };
  if (pct >= 77) return { letter: 'C+', gp: '2.3' };
  if (pct >= 73) return { letter: 'C', gp: '2.0' };
  if (pct >= 70) return { letter: 'C-', gp: '1.7' };
  if (pct >= 60) return { letter: 'D', gp: '1.0' };
  return { letter: 'F', gp: '0.0' };
}

export function GradeCalculatorTool({ onNotify }: ToolProps) {
  const [scheme, setScheme] = useState<'us' | 'india'>('us');
  const [rows, setRows] = useState([
    { name: 'Quiz 1', earned: 18, total: 20 },
    { name: 'Midterm Exam', earned: 42, total: 50 },
    { name: 'Lab Assignment', earned: 28, total: 30 },
  ]);

  const totalEarned = rows.reduce((s, r) => s + (Number(r.earned) || 0), 0);
  const totalMax = rows.reduce((s, r) => s + (Number(r.total) || 0), 0);
  const pct = totalMax > 0 ? (totalEarned / totalMax) * 100 : 0;
  const grade = getLetter(pct, scheme);

  const summaryText = `Grade Summary (${scheme === 'us' ? 'US 4.0' : 'India 10-Point'})\n${rows
    .map((r) => `- ${r.name}: ${r.earned}/${r.total} (${r.total > 0 ? ((r.earned / r.total) * 100).toFixed(1) : 0}%)`)
    .join('\n')}\nTotal: ${totalEarned}/${totalMax} = ${pct.toFixed(2)}% -> ${grade.letter} (${grade.gp})`;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <div className="ptk-grid-3">
        <div className="ptk-stat-box">
          <div className="ptk-stat-val" style={{ color: '#FF5A00' }}>{pct.toFixed(2)}%</div>
          <div className="ptk-stat-label">Overall Percentage</div>
        </div>
        <div className="ptk-stat-box">
          <div className="ptk-stat-val">{grade.letter}</div>
          <div className="ptk-stat-label">Letter Grade</div>
        </div>
        <div className="ptk-stat-box">
          <div className="ptk-stat-val">{totalEarned} / {totalMax}</div>
          <div className="ptk-stat-label">Total Points Earned</div>
        </div>
      </div>

      <div className="ptk-card" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
          <div className="ptk-tab-bar">
            <button type="button" className={`ptk-tab ${scheme === 'us' ? 'is-active' : ''}`} onClick={() => setScheme('us')}>US Letter Scale (4.0)</button>
            <button type="button" className={`ptk-tab ${scheme === 'india' ? 'is-active' : ''}`} onClick={() => setScheme('india')}>Indian 10-Point Scale</button>
          </div>
          <button
            type="button"
            className="ptk-btn-secondary"
            onClick={() => setRows((p) => [...p, { name: `Assessment ${p.length + 1}`, earned: 0, total: 100 }])}
          >
            <Plus size={14} /> Add Assessment
          </button>
        </div>

        <div className="ptk-table-wrap">
          <table className="ptk-table">
            <thead>
              <tr>
                <th>Assessment</th>
                <th>Points Earned</th>
                <th>Total Possible</th>
                <th>Score %</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r, idx) => (
                <tr key={idx}>
                  <td>
                    <input
                      className="ptk-input"
                      value={r.name}
                      onChange={(e) => setRows((p) => p.map((x, i) => (i === idx ? { ...x, name: e.target.value } : x)))}
                    />
                  </td>
                  <td>
                    <input
                      type="number"
                      className="ptk-input"
                      value={r.earned}
                      onChange={(e) => setRows((p) => p.map((x, i) => (i === idx ? { ...x, earned: Number(e.target.value) } : x)))}
                    />
                  </td>
                  <td>
                    <input
                      type="number"
                      className="ptk-input"
                      value={r.total}
                      onChange={(e) => setRows((p) => p.map((x, i) => (i === idx ? { ...x, total: Number(e.target.value) } : x)))}
                    />
                  </td>
                  <td style={{ fontWeight: 700 }}>{r.total > 0 ? `${((r.earned / r.total) * 100).toFixed(1)}%` : '—'}</td>
                  <td>
                    <button
                      type="button"
                      className="ptk-btn-ghost ptk-btn-danger"
                      onClick={() => setRows((p) => p.filter((_, i) => i !== idx))}
                      disabled={rows.length <= 1}
                    >
                      <Trash2 size={14} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <CopyButton text={summaryText} label="Copy Summary" onNotify={onNotify} />
          <DownloadTextButton text={summaryText} filename="grade_summary.txt" label="Download Report" />
        </div>
      </div>
    </div>
  );
}

/* ==========================================================================
   22. Weighted Grade Calculator
   ========================================================================== */
export function WeightedGradeCalculatorTool({ onNotify }: ToolProps) {
  const [rows, setRows] = useState([
    { name: 'Quizzes & Participation', score: 92, weight: 15 },
    { name: 'Lab Assignments', score: 88, weight: 25 },
    { name: 'Midterm Exam', score: 81, weight: 25 },
    { name: 'Final Exam', score: 86, weight: 35 },
  ]);
  const [targetGrade, setTargetGrade] = useState(90);

  const totalWeight = rows.reduce((s, r) => s + (Number(r.weight) || 0), 0);
  const weightedSum = rows.reduce((s, r) => s + ((Number(r.score) || 0) * (Number(r.weight) || 0)) / 100, 0);
  const normalizedAvg = totalWeight > 0 ? (weightedSum / totalWeight) * 100 : 0;
  const remainingWeight = Math.max(0, 100 - totalWeight);
  const neededOnRemaining = remainingWeight > 0 ? ((targetGrade - weightedSum) / remainingWeight) * 100 : null;
  const letter = getLetter(normalizedAvg, 'us');

  const csv = [
    'Component,Score %,Weight %,Weighted Contribution',
    ...rows.map((r) => `"${r.name}",${r.score},${r.weight},${((r.score * r.weight) / 100).toFixed(2)}`),
    `TOTAL,${normalizedAvg.toFixed(2)},${totalWeight},${weightedSum.toFixed(2)}`,
  ].join('\n');

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <div className="ptk-grid-3">
        <div className="ptk-stat-box">
          <div className="ptk-stat-val" style={{ color: '#FF5A00' }}>{normalizedAvg.toFixed(2)}%</div>
          <div className="ptk-stat-label">Weighted Grade ({letter.letter})</div>
        </div>
        <div className="ptk-stat-box">
          <div className="ptk-stat-val" style={{ color: totalWeight === 100 ? '#059669' : '#B93D00' }}>{totalWeight}%</div>
          <div className="ptk-stat-label">Total Weight Assigned</div>
        </div>
        <div className="ptk-stat-box">
          <div className="ptk-stat-val">
            {neededOnRemaining !== null ? `${neededOnRemaining.toFixed(1)}%` : `${weightedSum.toFixed(2)}`}
          </div>
          <div className="ptk-stat-label">
            {neededOnRemaining !== null ? `Needed on remaining ${remainingWeight}% for ${targetGrade}%` : 'Weighted Points / 100'}
          </div>
        </div>
      </div>

      <div className="ptk-card" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: '0.86rem' }}>
            <span>Target Final Grade (%):</span>
            <input
              type="number"
              className="ptk-input"
              style={{ width: 84, padding: '6px 10px' }}
              value={targetGrade}
              onChange={(e) => setTargetGrade(Number(e.target.value) || 0)}
            />
          </div>
          <button
            type="button"
            className="ptk-btn-secondary"
            onClick={() => setRows((p) => [...p, { name: `Category ${p.length + 1}`, score: 85, weight: 10 }])}
          >
            <Plus size={14} /> Add Category
          </button>
        </div>

        <div className="ptk-table-wrap">
          <table className="ptk-table">
            <thead>
              <tr>
                <th>Category</th>
                <th>Score (%)</th>
                <th>Weight (%)</th>
                <th>Contribution</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r, idx) => (
                <tr key={idx}>
                  <td>
                    <input className="ptk-input" value={r.name} onChange={(e) => setRows((p) => p.map((x, i) => (i === idx ? { ...x, name: e.target.value } : x)))} />
                  </td>
                  <td>
                    <input type="number" className="ptk-input" value={r.score} onChange={(e) => setRows((p) => p.map((x, i) => (i === idx ? { ...x, score: Number(e.target.value) } : x)))} />
                  </td>
                  <td>
                    <input type="number" className="ptk-input" value={r.weight} onChange={(e) => setRows((p) => p.map((x, i) => (i === idx ? { ...x, weight: Number(e.target.value) } : x)))} />
                  </td>
                  <td style={{ fontWeight: 700, color: '#B93D00' }}>{((r.score * r.weight) / 100).toFixed(2)}%</td>
                  <td>
                    <button type="button" className="ptk-btn-ghost ptk-btn-danger" onClick={() => setRows((p) => p.filter((_, i) => i !== idx))} disabled={rows.length <= 1}>
                      <Trash2 size={14} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <CopyButton text={csv} label="Copy CSV" onNotify={onNotify} />
          <DownloadTextButton text={csv} filename="weighted_grades.csv" label="Download CSV" mime="text/csv" />
        </div>
      </div>
    </div>
  );
}

/* ==========================================================================
   23. GPA / CGPA Calculator (4.0 & 10.0 Scales)
   ========================================================================== */
const US_GRADES: Record<string, number> = {
  'A+': 4.0, A: 4.0, 'A-': 3.7, 'B+': 3.3, B: 3.0, 'B-': 2.7, 'C+': 2.3, C: 2.0, 'C-': 1.7, 'D+': 1.3, D: 1.0, F: 0.0,
};
const INDIA_GRADES: Record<string, number> = {
  'O (10)': 10, 'A+ (9)': 9, 'A (8)': 8, 'B+ (7)': 7, 'B (6)': 6, 'C (5)': 5, 'P (4)': 4, 'F (0)': 0,
};

export function GpaCalculatorTool({ onNotify }: ToolProps) {
  const [scale, setScale] = useState<'4' | '10'>('4');
  const [priorGpa, setPriorGpa] = useState('');
  const [priorCredits, setPriorCredits] = useState('');
  const [courses, setCourses] = useState([
    { name: 'Data Structures', credits: 4, grade: 'A' },
    { name: 'Linear Algebra', credits: 3, grade: 'A-' },
    { name: 'Operating Systems', credits: 4, grade: 'B+' },
  ]);

  const gradeTable = scale === '4' ? US_GRADES : INDIA_GRADES;
  const gradeKeys = Object.keys(gradeTable);

  const switchScale = (next: '4' | '10') => {
    setScale(next);
    const defaultG = next === '4' ? 'A' : 'A+ (9)';
    setCourses((p) => p.map((c) => ({ ...c, grade: defaultG })));
  };

  const termCredits = courses.reduce((s, c) => s + (Number(c.credits) || 0), 0);
  const termPoints = courses.reduce((s, c) => s + (Number(c.credits) || 0) * (gradeTable[c.grade] ?? 0), 0);
  const termGpa = termCredits > 0 ? termPoints / termCredits : 0;

  const prevC = Number(priorCredits) || 0;
  const prevG = Number(priorGpa) || 0;
  const totalCredits = termCredits + prevC;
  const cgpa = totalCredits > 0 ? (termPoints + prevC * prevG) / totalCredits : 0;

  const transcript = [
    `GPA Transcript (${scale}.0 Scale)`,
    ...courses.map((c) => `${c.name} | ${c.credits} cr | ${c.grade} (${gradeTable[c.grade] ?? 0})`),
    `Semester GPA: ${termGpa.toFixed(2)} (${termCredits} credits)`,
    `Cumulative CGPA: ${cgpa.toFixed(2)} (${totalCredits} total credits)`,
  ].join('\n');

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <div className="ptk-grid-3">
        <div className="ptk-stat-box">
          <div className="ptk-stat-val" style={{ color: '#FF5A00' }}>{termGpa.toFixed(2)} / {scale}.0</div>
          <div className="ptk-stat-label">Semester GPA</div>
        </div>
        <div className="ptk-stat-box">
          <div className="ptk-stat-val">{cgpa.toFixed(2)} / {scale}.0</div>
          <div className="ptk-stat-label">Cumulative CGPA</div>
        </div>
        <div className="ptk-stat-box">
          <div className="ptk-stat-val">{totalCredits}</div>
          <div className="ptk-stat-label">Total Credits</div>
        </div>
      </div>

      <div className="ptk-card" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
          <div className="ptk-tab-bar">
            <button type="button" className={`ptk-tab ${scale === '4' ? 'is-active' : ''}`} onClick={() => switchScale('4')}>4.0 Scale (US)</button>
            <button type="button" className={`ptk-tab ${scale === '10' ? 'is-active' : ''}`} onClick={() => switchScale('10')}>10.0 CGPA Scale (India)</button>
          </div>
          <button
            type="button"
            className="ptk-btn-secondary"
            onClick={() => setCourses((p) => [...p, { name: `Course ${p.length + 1}`, credits: 3, grade: gradeKeys[0] }])}
          >
            <Plus size={14} /> Add Course
          </button>
        </div>

        <div className="ptk-grid-2">
          <div>
            <label className="ptk-label">Prior Cumulative GPA (Optional)</label>
            <input type="number" step="0.01" className="ptk-input" value={priorGpa} onChange={(e) => setPriorGpa(e.target.value)} placeholder={`e.g. ${scale === '4' ? '3.55' : '8.40'}`} />
          </div>
          <div>
            <label className="ptk-label">Prior Completed Credits (Optional)</label>
            <input type="number" className="ptk-input" value={priorCredits} onChange={(e) => setPriorCredits(e.target.value)} placeholder="e.g. 45" />
          </div>
        </div>

        <div className="ptk-table-wrap">
          <table className="ptk-table">
            <thead>
              <tr>
                <th>Course Name</th>
                <th>Credits</th>
                <th>Grade</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {courses.map((c, idx) => (
                <tr key={idx}>
                  <td>
                    <input className="ptk-input" value={c.name} onChange={(e) => setCourses((p) => p.map((x, i) => (i === idx ? { ...x, name: e.target.value } : x)))} />
                  </td>
                  <td style={{ width: 110 }}>
                    <input type="number" min={0.5} step={0.5} className="ptk-input" value={c.credits} onChange={(e) => setCourses((p) => p.map((x, i) => (i === idx ? { ...x, credits: Number(e.target.value) } : x)))} />
                  </td>
                  <td style={{ width: 150 }}>
                    <select className="ptk-select" value={c.grade} onChange={(e) => setCourses((p) => p.map((x, i) => (i === idx ? { ...x, grade: e.target.value } : x)))}>
                      {gradeKeys.map((gk) => (
                        <option key={gk} value={gk}>{gk}</option>
                      ))}
                    </select>
                  </td>
                  <td style={{ width: 52 }}>
                    <button type="button" className="ptk-btn-ghost ptk-btn-danger" onClick={() => setCourses((p) => p.filter((_, i) => i !== idx))} disabled={courses.length <= 1}>
                      <Trash2 size={14} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <CopyButton text={transcript} label="Copy Transcript" onNotify={onNotify} />
          <DownloadTextButton text={transcript} filename="gpa_transcript.txt" label="Download .TXT" />
        </div>
      </div>
    </div>
  );
}
