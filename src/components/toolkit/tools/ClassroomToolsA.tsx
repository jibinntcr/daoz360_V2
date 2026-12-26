'use client';

import React, { useMemo, useState } from 'react';
import {
  Award,
  Download,
  Loader2,
  QrCode,
  RefreshCw,
  Shuffle,
  Sparkles,
  Users,
} from 'lucide-react';
import {
  CopyButton,
  DownloadTextButton,
  downloadBlob,
  playChime,
  postToolkitFile,
} from '../shared/ToolkitUI';

interface ToolProps {
  onNotify: (msg: string) => void;
}

const DEFAULT_ROSTER = `Aarav Sharma
Ananya Iyer
Diya Nair
Ishaan Verma
Kavya Reddy
Meera Menon
Rohan Kulkarni
Siddharth Rao
Tanvi Joshi
Vikram Desai
Zoya Khan
Pranav Gupta`;

function parseNames(raw: string): string[] {
  return raw
    .split(/[\r\n,]+/)
    .map((s) => s.trim())
    .filter(Boolean);
}

function shuffleArr<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

/* ==========================================================================
   24. Student Group Maker / Randomizer
   ========================================================================== */
export function GroupMakerTool({ onNotify }: ToolProps) {
  const [rosterText, setRosterText] = useState(DEFAULT_ROSTER);
  const [mode, setMode] = useState<'count' | 'size'>('count');
  const [value, setValue] = useState(4);
  const [prefix, setPrefix] = useState('Group');
  const [groups, setGroups] = useState<string[][]>([]);

  const students = useMemo(() => parseNames(rosterText), [rosterText]);

  const generate = () => {
    if (students.length === 0) return;
    const shuffled = shuffleArr(students);
    const numGroups =
      mode === 'count'
        ? Math.max(1, Math.min(shuffled.length, value))
        : Math.max(1, Math.ceil(shuffled.length / Math.max(1, value)));

    const buckets: string[][] = Array.from({ length: numGroups }, () => []);
    shuffled.forEach((student, idx) => {
      buckets[idx % numGroups].push(student);
    });
    setGroups(buckets);
    onNotify(`Created ${buckets.length} balanced randomized groups`);
  };

  const formattedText = groups
    .map((g, idx) => `${prefix} ${idx + 1} (${g.length}):\n${g.map((n, i) => `  ${i + 1}. ${n}`).join('\n')}`)
    .join('\n\n');

  const csvText = [
    'Group,Student Name',
    ...groups.flatMap((g, idx) => g.map((n) => `"${prefix} ${idx + 1}","${n.replace(/"/g, '""')}"`)),
  ].join('\n');

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <div className="ptk-card" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        <div>
          <label className="ptk-label">Student List ({students.length} students — one per line or comma-separated)</label>
          <textarea className="ptk-textarea" rows={6} value={rosterText} onChange={(e) => setRosterText(e.target.value)} />
        </div>

        <div className="ptk-grid-3">
          <div>
            <label className="ptk-label">Grouping Mode</label>
            <select className="ptk-select" value={mode} onChange={(e) => setMode(e.target.value as 'count' | 'size')}>
              <option value="count">Fixed Number of Groups</option>
              <option value="size">Target Students per Group</option>
            </select>
          </div>
          <div>
            <label className="ptk-label">{mode === 'count' ? 'Number of Groups' : 'Students per Group'}</label>
            <input type="number" min={1} max={100} className="ptk-input" value={value} onChange={(e) => setValue(Math.max(1, Number(e.target.value) || 1))} />
          </div>
          <div>
            <label className="ptk-label">Group Name Prefix</label>
            <input className="ptk-input" value={prefix} onChange={(e) => setPrefix(e.target.value)} />
          </div>
        </div>

        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <button type="button" className="ptk-btn-primary" onClick={generate} disabled={students.length === 0}>
            <Shuffle size={16} /> Generate Groups
          </button>
          {groups.length > 0 && (
            <>
              <CopyButton text={formattedText} label="Copy Groups" onNotify={onNotify} />
              <DownloadTextButton text={csvText} filename="student_groups.csv" label="Download CSV" mime="text/csv" />
            </>
          )}
        </div>
      </div>

      {groups.length > 0 && (
        <div className="ptk-grid-3">
          {groups.map((g, idx) => (
            <div key={idx} className="ptk-card ptk-card-hover" style={{ padding: 18 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
                <span style={{ fontFamily: 'Manrope, sans-serif', fontWeight: 800, fontSize: '0.98rem' }}>
                  {prefix} {idx + 1}
                </span>
                <span className="ptk-badge">{g.length} members</span>
              </div>
              <ol style={{ paddingLeft: 18, margin: 0, display: 'flex', flexDirection: 'column', gap: 5, fontSize: '0.88rem' }}>
                {g.map((name, i) => (
                  <li key={i}>{name}</li>
                ))}
              </ol>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

/* ==========================================================================
   25. Name Picker / Random Selector
   ========================================================================== */
export function NamePickerTool({ onNotify }: ToolProps) {
  const [rosterText, setRosterText] = useState(DEFAULT_ROSTER);
  const [noRepeat, setNoRepeat] = useState(true);
  const [soundOn, setSoundOn] = useState(true);
  const [pickedHistory, setPickedHistory] = useState<string[]>([]);
  const [spotlight, setSpotlight] = useState<string>('Ready to Pick');
  const [spinning, setSpinning] = useState(false);

  const allNames = useMemo(() => parseNames(rosterText), [rosterText]);
  const pool = useMemo(
    () => (noRepeat ? allNames.filter((n) => !pickedHistory.includes(n)) : allNames),
    [allNames, pickedHistory, noRepeat]
  );

  const handlePick = () => {
    if (pool.length === 0 || spinning) return;
    setSpinning(true);
    let ticks = 0;
    const winner = pool[Math.floor(Math.random() * pool.length)];
    const interval = window.setInterval(() => {
      setSpotlight(pool[Math.floor(Math.random() * pool.length)]);
      ticks += 1;
      if (ticks >= 16) {
        window.clearInterval(interval);
        setSpotlight(winner);
        setPickedHistory((prev) => [winner, ...prev]);
        setSpinning(false);
        if (soundOn) playChime();
        onNotify(`Selected: ${winner}`);
      }
    }, 65);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <div
        className="ptk-hero-banner"
        style={{ textAlign: 'center', marginBottom: 0, padding: '36px 24px' }}
      >
        <span className="ptk-badge" style={{ background: 'rgba(255,90,0,0.2)', color: '#FFB088', borderColor: 'rgba(255,90,0,0.4)' }}>
          {pool.length} remaining in pool &bull; {pickedHistory.length} picked
        </span>
        <div
          style={{
            fontFamily: 'Manrope, sans-serif',
            fontSize: 'clamp(1.8rem, 4.5vw, 3rem)',
            fontWeight: 800,
            margin: '18px 0 22px',
            color: spinning ? '#FFB000' : '#FFFFFF',
            letterSpacing: '-0.02em',
          }}
        >
          {spotlight}
        </div>
        <div style={{ display: 'flex', justifyContent: 'center', gap: 10, flexWrap: 'wrap' }}>
          <button type="button" className="ptk-btn-primary" onClick={handlePick} disabled={pool.length === 0 || spinning}>
            <Sparkles size={16} /> {spinning ? 'Selecting...' : 'Pick Random Student'}
          </button>
          <button
            type="button"
            className="ptk-btn-secondary"
            onClick={() => {
              setPickedHistory([]);
              setSpotlight('Pool Reset — Ready');
              onNotify('Selection pool reset');
            }}
          >
            <RefreshCw size={15} /> Reset Pool
          </button>
        </div>
      </div>

      <div className="ptk-grid-2">
        <div className="ptk-card" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <label className="ptk-label">Student Roster</label>
          <textarea className="ptk-textarea" rows={8} value={rosterText} onChange={(e) => setRosterText(e.target.value)} />
          <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap', fontSize: '0.86rem' }}>
            <label style={{ display: 'flex', alignItems: 'center', gap: 7, cursor: 'pointer' }}>
              <input type="checkbox" checked={noRepeat} onChange={(e) => setNoRepeat(e.target.checked)} />
              No Repeats Until Reset
            </label>
            <label style={{ display: 'flex', alignItems: 'center', gap: 7, cursor: 'pointer' }}>
              <input type="checkbox" checked={soundOn} onChange={(e) => setSoundOn(e.target.checked)} />
              Completion Chime
            </label>
          </div>
        </div>

        <div className="ptk-card" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span className="ptk-label" style={{ margin: 0 }}>Pick History ({pickedHistory.length})</span>
            <CopyButton text={pickedHistory.join('\n')} label="Copy History" onNotify={onNotify} />
          </div>
          {pickedHistory.length === 0 ? (
            <div style={{ color: '#52525B', fontSize: '0.88rem' }}>No students picked yet.</div>
          ) : (
            <ol style={{ paddingLeft: 20, margin: 0, display: 'flex', flexDirection: 'column', gap: 6, fontSize: '0.9rem' }}>
              {pickedHistory.map((n, idx) => (
                <li key={idx} style={{ fontWeight: idx === 0 ? 700 : 500, color: idx === 0 ? '#FF5A00' : '#171717' }}>
                  {n}
                </li>
              ))}
            </ol>
          )}
        </div>
      </div>
    </div>
  );
}

/* ==========================================================================
   26. Seating Chart Generator
   ========================================================================== */
export function SeatingChartTool({ onNotify }: ToolProps) {
  const [rosterText, setRosterText] = useState(DEFAULT_ROSTER);
  const [rows, setRows] = useState(3);
  const [cols, setCols] = useState(4);
  const [orderMode, setOrderMode] = useState<'random' | 'alpha' | 'exam'>('random');
  const [seats, setSeats] = useState<(string | null)[]>([]);
  const [selectedIdx, setSelectedIdx] = useState<number | null>(null);

  const generateSeats = () => {
    const names = parseNames(rosterText);
    const ordered =
      orderMode === 'alpha'
        ? [...names].sort((a, b) => a.localeCompare(b))
        : shuffleArr(names);
    const total = rows * cols;
    const grid: (string | null)[] = Array(total).fill(null);

    if (orderMode === 'exam') {
      let ptr = 0;
      for (let r = 0; r < rows; r += 1) {
        for (let c = 0; c < cols; c += 1) {
          if ((r + c) % 2 === 0 && ptr < ordered.length) {
            grid[r * cols + c] = ordered[ptr++];
          }
        }
      }
      // Place any overflow into remaining slots
      for (let i = 0; i < total && ptr < ordered.length; i += 1) {
        if (!grid[i]) grid[i] = ordered[ptr++];
      }
    } else {
      ordered.slice(0, total).forEach((n, i) => {
        grid[i] = n;
      });
    }
    setSeats(grid);
    setSelectedIdx(null);
    onNotify('Seating chart generated (click any two desks to swap)');
  };

  const handleSeatClick = (idx: number) => {
    if (selectedIdx === null) {
      setSelectedIdx(idx);
      return;
    }
    if (selectedIdx === idx) {
      setSelectedIdx(null);
      return;
    }
    setSeats((prev) => {
      const next = [...prev];
      [next[selectedIdx], next[idx]] = [next[idx], next[selectedIdx]];
      return next;
    });
    setSelectedIdx(null);
    onNotify('Swapped seats');
  };

  const csvOut = useMemo(() => {
    if (seats.length === 0) return '';
    const lines = ['Row,' + Array.from({ length: cols }, (_, c) => `Seat ${c + 1}`).join(',')];
    for (let r = 0; r < rows; r += 1) {
      const rowCells = [];
      for (let c = 0; c < cols; c += 1) {
        rowCells.push(`"${(seats[r * cols + c] || 'Empty').replace(/"/g, '""')}"`);
      }
      lines.push(`Row ${r + 1},${rowCells.join(',')}`);
    }
    return lines.join('\n');
  }, [seats, rows, cols]);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <div className="ptk-card" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        <div className="ptk-grid-3">
          <div>
            <label className="ptk-label">Rows</label>
            <input type="number" min={1} max={12} className="ptk-input" value={rows} onChange={(e) => setRows(Math.max(1, Math.min(12, Number(e.target.value) || 3)))} />
          </div>
          <div>
            <label className="ptk-label">Columns (Seats per Row)</label>
            <input type="number" min={1} max={10} className="ptk-input" value={cols} onChange={(e) => setCols(Math.max(1, Math.min(10, Number(e.target.value) || 4)))} />
          </div>
          <div>
            <label className="ptk-label">Seating Pattern</label>
            <select className="ptk-select" value={orderMode} onChange={(e) => setOrderMode(e.target.value as 'random' | 'alpha' | 'exam')}>
              <option value="random">Randomized</option>
              <option value="alpha">Alphabetical</option>
              <option value="exam">Exam Checkerboard Spacing</option>
            </select>
          </div>
        </div>

        <div>
          <label className="ptk-label">Student Roster</label>
          <textarea className="ptk-textarea" rows={4} value={rosterText} onChange={(e) => setRosterText(e.target.value)} />
        </div>

        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <button type="button" className="ptk-btn-primary" onClick={generateSeats}>
            <Users size={16} /> Generate Seating Chart
          </button>
          {seats.length > 0 && (
            <>
              <DownloadTextButton text={csvOut} filename="seating_chart.csv" label="Download CSV" mime="text/csv" />
              <button type="button" className="ptk-btn-secondary" onClick={() => window.print()}>Print Layout</button>
            </>
          )}
        </div>
      </div>

      {seats.length > 0 && (
        <div className="ptk-card" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div style={{ background: '#141415', color: '#FFFFFF', textAlign: 'center', padding: '10px 16px', borderRadius: 12, fontFamily: 'Manrope, sans-serif', fontWeight: 700, fontSize: '0.86rem' }}>
            FRONT OF CLASSROOM / LECTERN &amp; WHITEBOARD
          </div>
          <div style={{ overflowX: 'auto' }}>
            <div style={{ display: 'grid', gridTemplateColumns: `repeat(${cols}, minmax(120px, 1fr))`, gap: 10 }}>
              {seats.map((occupant, idx) => {
                const r = Math.floor(idx / cols) + 1;
                const c = (idx % cols) + 1;
                const isSel = selectedIdx === idx;
                return (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => handleSeatClick(idx)}
                    style={{
                      padding: '12px 10px',
                      borderRadius: 14,
                      border: isSel ? '2px solid #FF5A00' : '1px solid #E7E7E5',
                      background: isSel ? '#FFF4EB' : occupant ? '#FFFFFF' : '#F7F7F5',
                      cursor: 'pointer',
                      textAlign: 'left',
                    }}
                  >
                    <div style={{ fontSize: '0.7rem', fontWeight: 700, color: '#71717A' }}>R{r} &bull; S{c}</div>
                    <div style={{ fontFamily: 'Manrope, sans-serif', fontWeight: 700, fontSize: '0.86rem', color: occupant ? '#171717' : '#A1A1AA', marginTop: 4 }}>
                      {occupant || 'Empty Desk'}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
          <div style={{ fontSize: '0.8rem', color: '#52525B' }}>
            Tip: Click any desk, then click another desk to manually swap students.
          </div>
        </div>
      )}
    </div>
  );
}

/* ==========================================================================
   27. Attendance Sheet Generator (Interactive + Python PDF & Excel .xlsx)
   ========================================================================== */
export function AttendanceSheetTool({ onNotify }: ToolProps) {
  const [courseCode, setCourseCode] = useState('CS204');
  const [courseTitle, setCourseTitle] = useState('Algorithms & Data Structures');
  const [instructor, setInstructor] = useState('Prof. R. Krishnan');
  const [term, setTerm] = useState('Fall 2026');
  const [rosterText, setRosterText] = useState(DEFAULT_ROSTER);
  const [datesRaw, setDatesRaw] = useState('Oct 05, Oct 07, Oct 09, Oct 12, Oct 14, Oct 16');
  const [records, setRecords] = useState<Record<string, Record<string, string>>>({});
  const [busy, setBusy] = useState<'xlsx' | 'pdf' | null>(null);
  const [error, setError] = useState('');

  const students = useMemo(
    () => parseNames(rosterText).map((name, i) => ({ id: `S${String(i + 1).padStart(3, '0')}`, name })),
    [rosterText]
  );
  const dates = useMemo(() => datesRaw.split(',').map((d) => d.trim()).filter(Boolean), [datesRaw]);

  const cycleMark = (sid: string, dt: string) => {
    const order = ['', 'P', 'A', 'L'];
    setRecords((prev) => {
      const cur = prev[sid]?.[dt] || '';
      const nextVal = order[(order.indexOf(cur) + 1) % order.length];
      return { ...prev, [sid]: { ...(prev[sid] || {}), [dt]: nextVal } };
    });
  };

  const markAllPresent = (dt: string) => {
    setRecords((prev) => {
      const next = { ...prev };
      students.forEach((s) => {
        next[s.id] = { ...(next[s.id] || {}), [dt]: 'P' };
      });
      return next;
    });
  };

  const exportSheet = async (format: 'xlsx' | 'pdf') => {
    setBusy(format);
    setError('');
    try {
      const { blob, filename } = await postToolkitFile(
        '/attendance',
        { format, courseCode, courseTitle, instructor, term, students, dates, records },
        `attendance.${format}`
      );
      downloadBlob(blob, filename);
      onNotify(`Downloaded Attendance Sheet (.${format.toUpperCase()})`);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Export failed');
    } finally {
      setBusy(null);
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <div className="ptk-card" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        <div className="ptk-grid-4">
          <div>
            <label className="ptk-label">Course Code</label>
            <input className="ptk-input" value={courseCode} onChange={(e) => setCourseCode(e.target.value)} />
          </div>
          <div>
            <label className="ptk-label">Course Title</label>
            <input className="ptk-input" value={courseTitle} onChange={(e) => setCourseTitle(e.target.value)} />
          </div>
          <div>
            <label className="ptk-label">Instructor</label>
            <input className="ptk-input" value={instructor} onChange={(e) => setInstructor(e.target.value)} />
          </div>
          <div>
            <label className="ptk-label">Term / Month</label>
            <input className="ptk-input" value={term} onChange={(e) => setTerm(e.target.value)} />
          </div>
        </div>

        <div className="ptk-grid-2">
          <div>
            <label className="ptk-label">Session Dates (comma-separated)</label>
            <input className="ptk-input" value={datesRaw} onChange={(e) => setDatesRaw(e.target.value)} />
          </div>
          <div>
            <label className="ptk-label">Student Roster ({students.length} students)</label>
            <textarea className="ptk-textarea" rows={3} value={rosterText} onChange={(e) => setRosterText(e.target.value)} />
          </div>
        </div>

        {error && <div className="ptk-alert-error">{error}</div>}

        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <button type="button" className="ptk-btn-primary" onClick={() => exportSheet('xlsx')} disabled={busy !== null}>
            {busy === 'xlsx' ? <Loader2 size={16} className="animate-spin" /> : <Download size={16} />}
            <span>Download Excel (.XLSX)</span>
          </button>
          <button type="button" className="ptk-btn-secondary" onClick={() => exportSheet('pdf')} disabled={busy !== null}>
            {busy === 'pdf' ? <Loader2 size={16} className="animate-spin" /> : <Download size={16} />}
            <span>Download Printable PDF</span>
          </button>
        </div>
      </div>

      <div className="ptk-card" style={{ padding: 16 }}>
        <div style={{ fontSize: '0.82rem', color: '#52525B', marginBottom: 10 }}>
          Click cells to cycle <strong>P</strong> (Present) &rarr; <strong>A</strong> (Absent) &rarr; <strong>L</strong> (Late) &rarr; Blank. Click a date header to mark everyone Present.
        </div>
        <div className="ptk-table-wrap">
          <table className="ptk-table">
            <thead>
              <tr>
                <th>ID</th>
                <th>Student</th>
                {dates.map((dt) => (
                  <th key={dt} style={{ textAlign: 'center' }}>
                    <button type="button" className="ptk-btn-ghost" style={{ padding: '4px 8px', fontSize: '0.76rem' }} onClick={() => markAllPresent(dt)} title="Mark all Present">
                      {dt}
                    </button>
                  </th>
                ))}
                <th>Rate</th>
              </tr>
            </thead>
            <tbody>
              {students.map((st) => {
                const stRec = records[st.id] || {};
                const marked = dates.filter((d) => ['P', 'A', 'L'].includes(stRec[d] || ''));
                const present = dates.filter((d) => ['P', 'L'].includes(stRec[d] || ''));
                const pct = marked.length ? `${Math.round((present.length / marked.length) * 100)}%` : '—';
                return (
                  <tr key={st.id}>
                    <td style={{ fontWeight: 700, color: '#52525B' }}>{st.id}</td>
                    <td style={{ fontWeight: 600 }}>{st.name}</td>
                    {dates.map((dt) => {
                      const val = stRec[dt] || '';
                      const bg = val === 'P' ? '#DCFCE7' : val === 'A' ? '#FEE2E2' : val === 'L' ? '#FEF3C7' : '#F7F7F5';
                      const fg = val === 'P' ? '#166534' : val === 'A' ? '#991B1B' : val === 'L' ? '#92400E' : '#71717A';
                      return (
                        <td key={dt} style={{ textAlign: 'center' }}>
                          <button
                            type="button"
                            onClick={() => cycleMark(st.id, dt)}
                            style={{
                              width: 34,
                              height: 30,
                              borderRadius: 8,
                              border: '1px solid #E7E7E5',
                              background: bg,
                              color: fg,
                              fontWeight: 800,
                              cursor: 'pointer',
                            }}
                          >
                            {val || '·'}
                          </button>
                        </td>
                      );
                    })}
                    <td style={{ fontWeight: 800, color: '#FF5A00' }}>{pct}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

/* ==========================================================================
   28. Certificate Generator (Single or Bulk Class ZIP via Python ReportLab)
   ========================================================================== */
export function CertificateGeneratorTool({ onNotify }: ToolProps) {
  const [template, setTemplate] = useState<'daoz-orange' | 'academic-navy' | 'classic-emerald'>('daoz-orange');
  const [institution, setInstitution] = useState('DAOZ360 Academic Excellence');
  const [title, setTitle] = useState('Certificate of Achievement');
  const [subtitle, setSubtitle] = useState('This certificate is proudly presented to');
  const [recipientsRaw, setRecipientsRaw] = useState('Ananya Iyer');
  const [achievement, setAchievement] = useState(
    'for outstanding academic performance and active participation in the Applied Data Science Workshop 2026.'
  );
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [sig1Name, setSig1Name] = useState('Dr. Meera Nair');
  const [sig1Title, setSig1Title] = useState('Course Coordinator');
  const [sig2Name, setSig2Name] = useState('Prof. A. Deshmukh');
  const [sig2Title, setSig2Title] = useState('Dean of Academics');
  const [outputMode, setOutputMode] = useState<'single' | 'combined-pdf' | 'zip'>('single');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const recipients = useMemo(() => parseNames(recipientsRaw), [recipientsRaw]);
  const previewName = recipients[0] || 'Student Name';

  const accentColor = template === 'daoz-orange' ? '#FF5A00' : template === 'academic-navy' ? '#14213D' : '#123D32';

  const handleGenerate = async () => {
    setBusy(true);
    setError('');
    try {
      const { blob, filename } = await postToolkitFile(
        '/certificate',
        {
          template,
          institution,
          title,
          subtitle,
          recipients: recipients.length ? recipients : ['Student Name'],
          achievement,
          date,
          sig1Name,
          sig1Title,
          sig2Name,
          sig2Title,
          outputMode: recipients.length > 1 ? (outputMode === 'single' ? 'zip' : outputMode) : 'single',
        },
        recipients.length > 1 ? 'certificates.zip' : 'certificate.pdf'
      );
      downloadBlob(blob, filename);
      onNotify(`Generated ${recipients.length || 1} certificate(s)`);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Certificate generation failed');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      {/* Live visual preview */}
      <div
        className="ptk-card"
        style={{
          border: `4px solid ${accentColor}`,
          textAlign: 'center',
          padding: '28px 22px',
          background: '#FFFFFF',
        }}
      >
        <span className="ptk-badge" style={{ marginBottom: 10 }}>{institution}</span>
        <h2 style={{ fontFamily: 'Georgia, serif', fontSize: 'clamp(1.5rem, 3vw, 2.2rem)', color: '#171717', margin: '8px 0' }}>
          {title}
        </h2>
        <div style={{ fontSize: '0.9rem', color: '#52525B' }}>{subtitle}</div>
        <div style={{ fontFamily: 'Georgia, serif', fontStyle: 'italic', fontSize: 'clamp(1.7rem, 3.5vw, 2.5rem)', fontWeight: 700, color: accentColor, margin: '12px 0' }}>
          {previewName}
        </div>
        <p style={{ maxWidth: 560, margin: '0 auto 20px', fontSize: '0.9rem', color: '#3F3F46' }}>{achievement}</p>
        <div style={{ display: 'flex', justifyContent: 'space-around', alignItems: 'center', flexWrap: 'wrap', gap: 16, marginTop: 18, fontSize: '0.82rem' }}>
          <div>
            <div style={{ fontWeight: 700 }}>{sig1Name}</div>
            <div style={{ color: '#52525B' }}>{sig1Title}</div>
          </div>
          <span className="ptk-badge">{date}</span>
          <div>
            <div style={{ fontWeight: 700 }}>{sig2Name}</div>
            <div style={{ color: '#52525B' }}>{sig2Title}</div>
          </div>
        </div>
      </div>

      <div className="ptk-card" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        <div className="ptk-grid-3">
          <div>
            <label className="ptk-label">Template Theme</label>
            <select className="ptk-select" value={template} onChange={(e) => setTemplate(e.target.value as 'daoz-orange' | 'academic-navy' | 'classic-emerald')}>
              <option value="daoz-orange">DAOZ360 Signature Orange</option>
              <option value="academic-navy">Academic Navy &amp; Gold</option>
              <option value="classic-emerald">Classic Emerald &amp; Gold</option>
            </select>
          </div>
          <div>
            <label className="ptk-label">Institution / Department</label>
            <input className="ptk-input" value={institution} onChange={(e) => setInstitution(e.target.value)} />
          </div>
          <div>
            <label className="ptk-label">Certificate Date</label>
            <input type="date" className="ptk-input" value={date} onChange={(e) => setDate(e.target.value)} />
          </div>
        </div>

        <div className="ptk-grid-2">
          <div>
            <label className="ptk-label">Certificate Title</label>
            <input className="ptk-input" value={title} onChange={(e) => setTitle(e.target.value)} />
          </div>
          <div>
            <label className="ptk-label">Subtitle</label>
            <input className="ptk-input" value={subtitle} onChange={(e) => setSubtitle(e.target.value)} />
          </div>
        </div>

        <div>
          <label className="ptk-label">Recipient Name(s) — Enter 1 name or paste a whole class (1 per line for Batch Mode!)</label>
          <textarea className="ptk-textarea" rows={3} value={recipientsRaw} onChange={(e) => setRecipientsRaw(e.target.value)} />
        </div>

        <div>
          <label className="ptk-label">Achievement Statement</label>
          <textarea className="ptk-textarea" rows={2} value={achievement} onChange={(e) => setAchievement(e.target.value)} />
        </div>

        <div className="ptk-grid-4">
          <div>
            <label className="ptk-label">Signatory 1 Name</label>
            <input className="ptk-input" value={sig1Name} onChange={(e) => setSig1Name(e.target.value)} />
          </div>
          <div>
            <label className="ptk-label">Signatory 1 Title</label>
            <input className="ptk-input" value={sig1Title} onChange={(e) => setSig1Title(e.target.value)} />
          </div>
          <div>
            <label className="ptk-label">Signatory 2 Name</label>
            <input className="ptk-input" value={sig2Name} onChange={(e) => setSig2Name(e.target.value)} />
          </div>
          <div>
            <label className="ptk-label">Signatory 2 Title</label>
            <input className="ptk-input" value={sig2Title} onChange={(e) => setSig2Title(e.target.value)} />
          </div>
        </div>

        {recipients.length > 1 && (
          <div style={{ maxWidth: 320 }}>
            <label className="ptk-label">Batch Output Mode ({recipients.length} recipients)</label>
            <select className="ptk-select" value={outputMode === 'single' ? 'zip' : outputMode} onChange={(e) => setOutputMode(e.target.value as 'combined-pdf' | 'zip')}>
              <option value="zip">Individual PDFs in ZIP Archive</option>
              <option value="combined-pdf">Single Multi-Page PDF</option>
            </select>
          </div>
        )}

        {error && <div className="ptk-alert-error">{error}</div>}

        <div>
          <button type="button" className="ptk-btn-primary" onClick={handleGenerate} disabled={busy}>
            {busy ? <Loader2 size={16} className="animate-spin" /> : <Award size={16} />}
            <span>{busy ? 'Generating Vector PDF...' : recipients.length > 1 ? `Generate ${recipients.length} Certificates` : 'Download Certificate PDF'}</span>
          </button>
        </div>
      </div>
    </div>
  );
}

/* ==========================================================================
   29. QR Code Generator (Python qrcode PNG & SVG)
   ========================================================================== */
export function QrCodeGeneratorTool({ onNotify }: ToolProps) {
  const [data, setData] = useState('https://daoz360.ai/professors-toolkit');
  const [caption, setCaption] = useState('Scan for Lecture Slides');
  const [fgColor, setFgColor] = useState('#171717');
  const [bgColor, setBgColor] = useState('#FFFFFF');
  const [errorLevel, setErrorLevel] = useState('M');
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const buildQr = async (format: 'png' | 'svg', download: boolean) => {
    if (!data.trim()) return;
    setBusy(true);
    setError('');
    try {
      const { blob, filename } = await postToolkitFile(
        '/qr-code',
        { data, format, fgColor, bgColor, boxSize: 12, border: 3, errorLevel, caption },
        `qr.${format}`
      );
      if (download) {
        downloadBlob(blob, filename);
        onNotify(`Downloaded QR code (.${format.toUpperCase()})`);
      } else {
        if (previewUrl) URL.revokeObjectURL(previewUrl);
        setPreviewUrl(URL.createObjectURL(blob));
        onNotify('QR code generated');
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : 'QR generation failed');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="ptk-grid-2">
      <div className="ptk-card" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        <div>
          <label className="ptk-label">URL, Poll Link, Course Code, or Text</label>
          <textarea className="ptk-textarea" rows={3} value={data} onChange={(e) => setData(e.target.value)} />
        </div>
        <div>
          <label className="ptk-label">Bottom Caption Label (Optional, PNG only)</label>
          <input className="ptk-input" value={caption} onChange={(e) => setCaption(e.target.value)} />
        </div>
        <div className="ptk-grid-3">
          <div>
            <label className="ptk-label">Foreground</label>
            <input type="color" className="ptk-input" style={{ height: 42, padding: 4 }} value={fgColor} onChange={(e) => setFgColor(e.target.value)} />
          </div>
          <div>
            <label className="ptk-label">Background</label>
            <input type="color" className="ptk-input" style={{ height: 42, padding: 4 }} value={bgColor} onChange={(e) => setBgColor(e.target.value)} />
          </div>
          <div>
            <label className="ptk-label">Error Correction</label>
            <select className="ptk-select" value={errorLevel} onChange={(e) => setErrorLevel(e.target.value)}>
              <option value="L">Low (7%)</option>
              <option value="M">Medium (15%)</option>
              <option value="Q">Quartile (25%)</option>
              <option value="H">High (30%)</option>
            </select>
          </div>
        </div>

        {error && <div className="ptk-alert-error">{error}</div>}

        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <button type="button" className="ptk-btn-primary" onClick={() => buildQr('png', false)} disabled={busy}>
            {busy ? <Loader2 size={15} className="animate-spin" /> : <QrCode size={15} />}
            <span>Generate Preview</span>
          </button>
          <button type="button" className="ptk-btn-secondary" onClick={() => buildQr('png', true)} disabled={busy}>
            <Download size={15} /> PNG
          </button>
          <button type="button" className="ptk-btn-secondary" onClick={() => buildQr('svg', true)} disabled={busy}>
            <Download size={15} /> SVG
          </button>
        </div>
      </div>

      <div className="ptk-card" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: 280 }}>
        {previewUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={previewUrl} alt="Generated QR code" style={{ maxWidth: 260, width: '100%', borderRadius: 12, border: '1px solid #E7E7E5' }} />
        ) : (
          <div style={{ textAlign: 'center', color: '#52525B' }}>
            <QrCode size={52} color="#FF5A00" style={{ margin: '0 auto 10px' }} />
            <div style={{ fontWeight: 700 }}>Click &ldquo;Generate Preview&rdquo;</div>
            <div style={{ fontSize: '0.82rem', marginTop: 4 }}>Download crisp PNG or scalable SVG QR codes for slides and handouts.</div>
          </div>
        )}
      </div>
    </div>
  );
}
