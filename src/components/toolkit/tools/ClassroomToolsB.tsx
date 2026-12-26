'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  Download,
  Loader2,
  Maximize2,
  Minimize2,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Trash2,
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

/* ==========================================================================
   30. Syllabus Template Builder (React Editor + Python PDF & DOCX Export)
   ========================================================================== */
export function SyllabusBuilderTool({ onNotify }: ToolProps) {
  const [courseCode, setCourseCode] = useState('CS305');
  const [courseTitle, setCourseTitle] = useState('Software Engineering & System Design');
  const [semester, setSemester] = useState('Fall 2026');
  const [credits, setCredits] = useState('4');
  const [instructor, setInstructor] = useState('Dr. Vikram Iyer');
  const [email, setEmail] = useState('viyer@university.edu');
  const [officeHours, setOfficeHours] = useState('Tue & Thu 2:00 PM – 4:00 PM (Room 312)');
  const [schedule, setSchedule] = useState('Mon / Wed / Fri • 10:00 AM – 11:00 AM');
  const [description, setDescription] = useState(
    'This course introduces architectural principles, iterative delivery, automated testing, and scalable system design through hands-on team projects.'
  );
  const [outcomesText, setOutcomesText] = useState(
    'Design modular software architectures using industry patterns\nCollaborate effectively using Git workflows and code reviews\nEvaluate performance, reliability, and security trade-offs'
  );
  const [grading, setGrading] = useState([
    { name: 'Quizzes & Labs', weight: 20 },
    { name: 'Midterm Exam', weight: 25 },
    { name: 'Team Capstone Project', weight: 30 },
    { name: 'Final Exam', weight: 25 },
  ]);
  const [weeks, setWeeks] = useState([
    { week: 'Week 1', topic: 'Requirements & Domain Modeling', readings: 'Ch. 1–2' },
    { week: 'Week 2', topic: 'Architecture Patterns & APIs', readings: 'Ch. 3 + Lab 1' },
    { week: 'Week 3', topic: 'Testing Strategies & CI/CD', readings: 'Ch. 4 + Quiz 1' },
    { week: 'Week 4', topic: 'Database Design & Transactions', readings: 'Ch. 5 + Milestone 1' },
  ]);
  const [policies, setPolicies] = useState(
    'Attendance: Regular attendance is expected. Notify the instructor in advance for excused absences.\nAcademic Integrity: All submitted code and reports must represent your own or your team’s original work.\nLate Work: 10% deduction per day up to 3 days unless prior accommodation is arranged.'
  );
  const [busy, setBusy] = useState<'pdf' | 'docx' | null>(null);
  const [error, setError] = useState('');

  const weightTotal = grading.reduce((s, g) => s + (Number(g.weight) || 0), 0);

  const markdown = useMemo(() => {
    const ocs = outcomesText.split('\n').map((s) => s.trim()).filter(Boolean);
    return `# ${courseCode}: ${courseTitle}\n\n- **Semester:** ${semester} | **Credits:** ${credits} | **Schedule:** ${schedule}\n- **Instructor:** ${instructor} (${email}) | **Office Hours:** ${officeHours}\n\n## Course Description\n${description}\n\n## Learning Outcomes\n${ocs.map((o) => `- ${o}`).join('\n')}\n\n## Grading Breakdown\n${grading.map((g) => `- ${g.name}: ${g.weight}%`).join('\n')}\n\n## Weekly Schedule\n| Week | Topic | Readings / Deliverables |\n| --- | --- | --- |\n${weeks.map((w) => `| ${w.week} | ${w.topic} | ${w.readings} |`).join('\n')}\n\n## Policies\n${policies}`;
  }, [courseCode, courseTitle, semester, credits, instructor, email, officeHours, schedule, description, outcomesText, grading, weeks, policies]);

  const handleExport = async (format: 'pdf' | 'docx') => {
    setBusy(format);
    setError('');
    try {
      const { blob, filename } = await postToolkitFile(
        '/syllabus',
        {
          format,
          courseCode,
          courseTitle,
          semester,
          credits,
          instructor,
          email,
          officeHours,
          schedule,
          description,
          outcomes: outcomesText.split('\n').map((s) => s.trim()).filter(Boolean),
          grading,
          weeks,
          policies,
        },
        `${courseCode}_syllabus.${format}`
      );
      downloadBlob(blob, filename);
      onNotify(`Syllabus exported as .${format.toUpperCase()}`);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Export failed');
    } finally {
      setBusy(null);
    }
  };

  return (
    <div className="ptk-card" style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <div className="ptk-grid-4">
        <div>
          <label className="ptk-label">Course Code</label>
          <input className="ptk-input" value={courseCode} onChange={(e) => setCourseCode(e.target.value)} />
        </div>
        <div style={{ gridColumn: 'span 2' }}>
          <label className="ptk-label">Course Title</label>
          <input className="ptk-input" value={courseTitle} onChange={(e) => setCourseTitle(e.target.value)} />
        </div>
        <div>
          <label className="ptk-label">Credits</label>
          <input className="ptk-input" value={credits} onChange={(e) => setCredits(e.target.value)} />
        </div>
        <div>
          <label className="ptk-label">Semester</label>
          <input className="ptk-input" value={semester} onChange={(e) => setSemester(e.target.value)} />
        </div>
        <div>
          <label className="ptk-label">Instructor</label>
          <input className="ptk-input" value={instructor} onChange={(e) => setInstructor(e.target.value)} />
        </div>
        <div>
          <label className="ptk-label">Instructor Email</label>
          <input className="ptk-input" value={email} onChange={(e) => setEmail(e.target.value)} />
        </div>
        <div>
          <label className="ptk-label">Office Hours</label>
          <input className="ptk-input" value={officeHours} onChange={(e) => setOfficeHours(e.target.value)} />
        </div>
      </div>

      <div>
        <label className="ptk-label">Class Schedule &amp; Room</label>
        <input className="ptk-input" value={schedule} onChange={(e) => setSchedule(e.target.value)} />
      </div>

      <div className="ptk-grid-2">
        <div>
          <label className="ptk-label">Course Description</label>
          <textarea className="ptk-textarea" rows={4} value={description} onChange={(e) => setDescription(e.target.value)} />
        </div>
        <div>
          <label className="ptk-label">Learning Outcomes (one per line)</label>
          <textarea className="ptk-textarea" rows={4} value={outcomesText} onChange={(e) => setOutcomesText(e.target.value)} />
        </div>
      </div>

      <div>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
          <span className="ptk-label" style={{ margin: 0 }}>
            Grading Breakdown (Total: <strong style={{ color: weightTotal === 100 ? '#059669' : '#DC2626' }}>{weightTotal}%</strong>)
          </span>
          <button type="button" className="ptk-btn-ghost" onClick={() => setGrading((p) => [...p, { name: 'New Component', weight: 10 }])}>
            <Plus size={14} /> Add
          </button>
        </div>
        <div className="ptk-grid-2">
          {grading.map((g, idx) => (
            <div key={idx} style={{ display: 'flex', gap: 6 }}>
              <input className="ptk-input" value={g.name} onChange={(e) => setGrading((p) => p.map((x, i) => (i === idx ? { ...x, name: e.target.value } : x)))} />
              <input type="number" className="ptk-input" style={{ width: 84 }} value={g.weight} onChange={(e) => setGrading((p) => p.map((x, i) => (i === idx ? { ...x, weight: Number(e.target.value) } : x)))} />
              <button type="button" className="ptk-btn-ghost ptk-btn-danger" onClick={() => setGrading((p) => p.filter((_, i) => i !== idx))}><Trash2 size={14} /></button>
            </div>
          ))}
        </div>
      </div>

      <div>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
          <span className="ptk-label" style={{ margin: 0 }}>Weekly Schedule ({weeks.length} weeks)</span>
          <button type="button" className="ptk-btn-ghost" onClick={() => setWeeks((p) => [...p, { week: `Week ${p.length + 1}`, topic: '', readings: '' }])}>
            <Plus size={14} /> Add Week
          </button>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          {weeks.map((w, idx) => (
            <div key={idx} style={{ display: 'grid', gridTemplateColumns: '100px 1fr 1fr 40px', gap: 8 }}>
              <input className="ptk-input" value={w.week} onChange={(e) => setWeeks((p) => p.map((x, i) => (i === idx ? { ...x, week: e.target.value } : x)))} />
              <input className="ptk-input" placeholder="Topic" value={w.topic} onChange={(e) => setWeeks((p) => p.map((x, i) => (i === idx ? { ...x, topic: e.target.value } : x)))} />
              <input className="ptk-input" placeholder="Readings / Deliverable" value={w.readings} onChange={(e) => setWeeks((p) => p.map((x, i) => (i === idx ? { ...x, readings: e.target.value } : x)))} />
              <button type="button" className="ptk-btn-ghost ptk-btn-danger" onClick={() => setWeeks((p) => p.filter((_, i) => i !== idx))}><Trash2 size={14} /></button>
            </div>
          ))}
        </div>
      </div>

      <div>
        <label className="ptk-label">Course Policies</label>
        <textarea className="ptk-textarea" rows={4} value={policies} onChange={(e) => setPolicies(e.target.value)} />
      </div>

      {error && <div className="ptk-alert-error">{error}</div>}

      <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
        <button type="button" className="ptk-btn-primary" onClick={() => handleExport('pdf')} disabled={busy !== null}>
          {busy === 'pdf' ? <Loader2 size={16} className="animate-spin" /> : <Download size={16} />}
          <span>Download Syllabus PDF</span>
        </button>
        <button type="button" className="ptk-btn-secondary" onClick={() => handleExport('docx')} disabled={busy !== null}>
          {busy === 'docx' ? <Loader2 size={16} className="animate-spin" /> : <Download size={16} />}
          <span>Download Word (.DOCX)</span>
        </button>
        <CopyButton text={markdown} label="Copy Markdown" onNotify={onNotify} />
      </div>
    </div>
  );
}

/* ==========================================================================
   31. Assignment / Deadline Tracker (LocalStorage + CSV & .ICS Export)
   ========================================================================== */
interface DeadlineItem {
  id: string;
  course: string;
  title: string;
  dueDate: string;
  weight: string;
  status: 'Upcoming' | 'In Progress' | 'Grading' | 'Completed';
}

const DEADLINES_KEY = 'daoz360_ptk_deadlines_v1';

export function AssignmentTrackerTool({ onNotify }: ToolProps) {
  const [items, setItems] = useState<DeadlineItem[]>(() => {
    if (typeof window !== 'undefined') {
      try {
        const raw = window.localStorage.getItem(DEADLINES_KEY);
        if (raw) return JSON.parse(raw);
      } catch {
        // ignore
      }
    }
    return [
      { id: '1', course: 'CS204', title: 'Grade Midterm Exam Scripts', dueDate: '2026-12-30', weight: '25%', status: 'Grading' },
      { id: '2', course: 'CS305', title: 'Publish Capstone Rubric', dueDate: '2027-01-04', weight: '30%', status: 'Upcoming' },
    ];
  });
  const [course, setCourse] = useState('CS204');
  const [title, setTitle] = useState('');
  const [dueDate, setDueDate] = useState(new Date(Date.now() + 5 * 86400000).toISOString().slice(0, 10));
  const [weight, setWeight] = useState('15%');
  const [filterCourse, setFilterCourse] = useState('ALL');

  useEffect(() => {
    try {
      window.localStorage.setItem(DEADLINES_KEY, JSON.stringify(items));
    } catch {
      // ignore
    }
  }, [items]);

  const addItem = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    setItems((p) => [...p, { id: String(Date.now()), course: course.trim() || 'General', title: title.trim(), dueDate, weight, status: 'Upcoming' }]);
    setTitle('');
    onNotify('Deadline added');
  };

  const courses = Array.from(new Set(items.map((i) => i.course)));
  const visible = items
    .filter((i) => filterCourse === 'ALL' || i.course === filterCourse)
    .sort((a, b) => a.dueDate.localeCompare(b.dueDate));

  const icsText = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//DAOZ360//Professors ToolKit//EN',
    ...visible.flatMap((it) => {
      const dt = it.dueDate.replace(/-/g, '');
      return [
        'BEGIN:VEVENT',
        `UID:${it.id}@daoz360.ai`,
        `DTSTART;VALUE=DATE:${dt}`,
        `SUMMARY:[${it.course}] ${it.title}`,
        `DESCRIPTION:Status: ${it.status} | Weight: ${it.weight}`,
        'END:VEVENT',
      ];
    }),
    'END:VCALENDAR',
  ].join('\r\n');

  const csvText = [
    'Course,Title,Due Date,Weight,Status',
    ...visible.map((i) => `"${i.course}","${i.title}",${i.dueDate},"${i.weight}","${i.status}"`),
  ].join('\n');

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <form className="ptk-card" onSubmit={addItem} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        <div className="ptk-grid-4">
          <div>
            <label className="ptk-label">Course</label>
            <input className="ptk-input" value={course} onChange={(e) => setCourse(e.target.value)} />
          </div>
          <div style={{ gridColumn: 'span 2' }}>
            <label className="ptk-label">Assignment / Deliverable</label>
            <input className="ptk-input" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Lab 4 Submission Review" required />
          </div>
          <div>
            <label className="ptk-label">Due Date</label>
            <input type="date" className="ptk-input" value={dueDate} onChange={(e) => setDueDate(e.target.value)} />
          </div>
        </div>
        <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
          <input className="ptk-input" style={{ width: 140 }} value={weight} onChange={(e) => setWeight(e.target.value)} placeholder="Weight e.g. 15%" />
          <button type="submit" className="ptk-btn-primary">
            <Plus size={16} /> Add Deadline
          </button>
          <DownloadTextButton text={icsText} filename="academic_deadlines.ics" label="Export Calendar (.ICS)" mime="text/calendar" />
          <DownloadTextButton text={csvText} filename="deadlines.csv" label="Export CSV" mime="text/csv" />
        </div>
      </form>

      <div className="ptk-card" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
          <span className="ptk-label" style={{ margin: 0 }}>Deadlines ({visible.length})</span>
          <select className="ptk-select" style={{ width: 180 }} value={filterCourse} onChange={(e) => setFilterCourse(e.target.value)}>
            <option value="ALL">All Courses</option>
            {courses.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
        </div>

        <div className="ptk-table-wrap">
          <table className="ptk-table">
            <thead>
              <tr>
                <th>Course</th>
                <th>Task / Assignment</th>
                <th>Due Date</th>
                <th>Weight</th>
                <th>Status</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {visible.map((it) => {
                const days = Math.ceil((new Date(it.dueDate).getTime() - Date.now()) / 86400000);
                return (
                  <tr key={it.id}>
                    <td><span className="ptk-badge">{it.course}</span></td>
                    <td style={{ fontWeight: 600 }}>{it.title}</td>
                    <td>
                      <div style={{ fontWeight: 600 }}>{it.dueDate}</div>
                      <div style={{ fontSize: '0.74rem', color: days < 0 ? '#DC2626' : '#52525B' }}>
                        {days < 0 ? `${Math.abs(days)}d overdue` : days === 0 ? 'Due today' : `In ${days}d`}
                      </div>
                    </td>
                    <td>{it.weight}</td>
                    <td>
                      <select
                        className="ptk-select"
                        style={{ padding: '6px 10px', width: 135 }}
                        value={it.status}
                        onChange={(e) =>
                          setItems((p) =>
                            p.map((x) => (x.id === it.id ? { ...x, status: e.target.value as DeadlineItem['status'] } : x))
                          )
                        }
                      >
                        <option value="Upcoming">Upcoming</option>
                        <option value="In Progress">In Progress</option>
                        <option value="Grading">Grading</option>
                        <option value="Completed">Completed</option>
                      </select>
                    </td>
                    <td>
                      <button type="button" className="ptk-btn-ghost ptk-btn-danger" onClick={() => setItems((p) => p.filter((x) => x.id !== it.id))}>
                        <Trash2 size={14} />
                      </button>
                    </td>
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
   32. Reading List Organizer
   ========================================================================== */
interface ReadingItem {
  id: string;
  week: string;
  title: string;
  author: string;
  category: 'Required' | 'Recommended' | 'Optional';
  link: string;
  done: boolean;
}

const READING_KEY = 'daoz360_ptk_readings_v1';

export function ReadingListTool({ onNotify }: ToolProps) {
  const [items, setItems] = useState<ReadingItem[]>(() => {
    if (typeof window !== 'undefined') {
      try {
        const raw = window.localStorage.getItem(READING_KEY);
        if (raw) return JSON.parse(raw);
      } catch {
        // ignore
      }
    }
    return [
      { id: '1', week: 'Week 1', title: 'Introduction to Algorithms (Ch. 1–3)', author: 'Cormen et al.', category: 'Required', link: '', done: false },
      { id: '2', week: 'Week 2', title: 'Designing Data-Intensive Applications (Ch. 1)', author: 'Martin Kleppmann', category: 'Recommended', link: '', done: false },
    ];
  });
  const [week, setWeek] = useState('Week 3');
  const [title, setTitle] = useState('');
  const [author, setAuthor] = useState('');
  const [category, setCategory] = useState<ReadingItem['category']>('Required');
  const [link, setLink] = useState('');
  const [filterCat, setFilterCat] = useState('ALL');

  useEffect(() => {
    try {
      window.localStorage.setItem(READING_KEY, JSON.stringify(items));
    } catch {
      // ignore
    }
  }, [items]);

  const addReading = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    setItems((p) => [...p, { id: String(Date.now()), week, title: title.trim(), author: author.trim(), category, link: link.trim(), done: false }]);
    setTitle('');
    setAuthor('');
    setLink('');
    onNotify('Added to reading list');
  };

  const visible = items.filter((i) => filterCat === 'ALL' || i.category === filterCat);
  const mdOut = visible
    .map((r) => `- **${r.week}** [${r.category}]: *${r.title}* — ${r.author || 'Staff'}${r.link ? ` (${r.link})` : ''}`)
    .join('\n');

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <form className="ptk-card" onSubmit={addReading} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        <div className="ptk-grid-4">
          <div>
            <label className="ptk-label">Week / Module</label>
            <input className="ptk-input" value={week} onChange={(e) => setWeek(e.target.value)} />
          </div>
          <div style={{ gridColumn: 'span 2' }}>
            <label className="ptk-label">Reading Title</label>
            <input className="ptk-input" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Book chapter, journal paper, or video" required />
          </div>
          <div>
            <label className="ptk-label">Priority</label>
            <select className="ptk-select" value={category} onChange={(e) => setCategory(e.target.value as ReadingItem['category'])}>
              <option value="Required">Required</option>
              <option value="Recommended">Recommended</option>
              <option value="Optional">Optional</option>
            </select>
          </div>
          <div>
            <label className="ptk-label">Author(s)</label>
            <input className="ptk-input" value={author} onChange={(e) => setAuthor(e.target.value)} />
          </div>
          <div style={{ gridColumn: 'span 3' }}>
            <label className="ptk-label">URL / DOI (Optional)</label>
            <input className="ptk-input" value={link} onChange={(e) => setLink(e.target.value)} placeholder="https://..." />
          </div>
        </div>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <button type="submit" className="ptk-btn-primary"><Plus size={16} /> Add Reading</button>
          <CopyButton text={mdOut} label="Copy Syllabus List" onNotify={onNotify} />
          <DownloadTextButton text={mdOut} filename="reading_list.md" label="Download .MD" />
        </div>
      </form>

      <div className="ptk-card" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <div className="ptk-tab-bar">
          {['ALL', 'Required', 'Recommended', 'Optional'].map((c) => (
            <button key={c} type="button" className={`ptk-tab ${filterCat === c ? 'is-active' : ''}`} onClick={() => setFilterCat(c)}>
              {c === 'ALL' ? `All (${items.length})` : c}
            </button>
          ))}
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          {visible.map((r) => (
            <div key={r.id} className="ptk-file-row" style={{ opacity: r.done ? 0.65 : 1 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
                <input
                  type="checkbox"
                  checked={r.done}
                  onChange={() => setItems((p) => p.map((x) => (x.id === r.id ? { ...x, done: !x.done } : x)))}
                />
                <span className="ptk-badge">{r.week}</span>
                <div style={{ minWidth: 0 }}>
                  <div style={{ fontWeight: 700, textDecoration: r.done ? 'line-through' : 'none' }}>{r.title}</div>
                  <div style={{ fontSize: '0.8rem', color: '#52525B' }}>
                    {r.author || 'Instructor Reading'} &bull; {r.category}
                    {r.link && (
                      <>
                        {' • '}
                        <a href={r.link} target="_blank" rel="noreferrer" style={{ color: '#FF5A00', fontWeight: 600 }}>Open Link</a>
                      </>
                    )}
                  </div>
                </div>
              </div>
              <button type="button" className="ptk-btn-ghost ptk-btn-danger" onClick={() => setItems((p) => p.filter((x) => x.id !== r.id))}>
                <Trash2 size={14} />
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

/* ==========================================================================
   33. Grading Timer / Pomodoro
   ========================================================================== */
export function GradingTimerTool({ onNotify }: ToolProps) {
  const [workMin, setWorkMin] = useState(25);
  const [breakMin, setBreakMin] = useState(5);
  const [phase, setPhase] = useState<'work' | 'break'>('work');
  const [secondsLeft, setSecondsLeft] = useState(25 * 60);
  const [running, setRunning] = useState(false);
  const [elapsedWorkSec, setElapsedWorkSec] = useState(0);
  const [papersGraded, setPapersGraded] = useState(0);
  const [totalPapers, setTotalPapers] = useState(40);

  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => {
      if (phase === 'work') setElapsedWorkSec((e) => e + 1);
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          playChime();
          const nextPhase = phase === 'work' ? 'break' : 'work';
          setPhase(nextPhase);
          onNotify(nextPhase === 'break' ? 'Focus block done — take a short break!' : 'Break over — back to grading!');
          return (nextPhase === 'work' ? workMin : breakMin) * 60;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [running, phase, workMin, breakMin, onNotify]);

  const applyPreset = (w: number, b: number) => {
    setRunning(false);
    setWorkMin(w);
    setBreakMin(b);
    setPhase('work');
    setSecondsLeft(w * 60);
  };

  const mm = String(Math.floor(secondsLeft / 60)).padStart(2, '0');
  const ss = String(secondsLeft % 60).padStart(2, '0');
  const totalDur = (phase === 'work' ? workMin : breakMin) * 60;
  const pct = totalDur > 0 ? Math.round(((totalDur - secondsLeft) / totalDur) * 100) : 0;
  const avgSecPerPaper = papersGraded > 0 ? elapsedWorkSec / papersGraded : 0;
  const remainingPapers = Math.max(0, totalPapers - papersGraded);
  const etaMin = avgSecPerPaper > 0 ? Math.ceil((remainingPapers * avgSecPerPaper) / 60) : null;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <div className="ptk-grid-2">
        <div className="ptk-card" style={{ textAlign: 'center', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 16 }}>
          <div className="ptk-tab-bar">
            <button type="button" className={`ptk-tab ${workMin === 25 ? 'is-active' : ''}`} onClick={() => applyPreset(25, 5)}>Classic 25/5</button>
            <button type="button" className={`ptk-tab ${workMin === 50 ? 'is-active' : ''}`} onClick={() => applyPreset(50, 10)}>Deep 50/10</button>
            <button type="button" className={`ptk-tab ${workMin === 15 ? 'is-active' : ''}`} onClick={() => applyPreset(15, 3)}>Sprint 15/3</button>
          </div>

          <span className="ptk-badge">{phase === 'work' ? 'GRADING FOCUS SESSION' : 'SHORT BREAK'}</span>

          <div
            style={{
              width: 210,
              height: 210,
              borderRadius: '50%',
              background: `conic-gradient(#FF5A00 ${pct}%, #F0F0EE ${pct}%)`,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <div
              style={{
                width: 182,
                height: 182,
                borderRadius: '50%',
                background: '#FFFFFF',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <div style={{ fontFamily: 'Manrope, sans-serif', fontSize: '2.7rem', fontWeight: 800, letterSpacing: '-0.03em' }}>
                {mm}:{ss}
              </div>
              <div style={{ fontSize: '0.78rem', color: '#52525B' }}>{pct}% complete</div>
            </div>
          </div>

          <div style={{ display: 'flex', gap: 10 }}>
            <button type="button" className="ptk-btn-primary" onClick={() => setRunning((r) => !r)}>
              {running ? <Pause size={16} /> : <Play size={16} />}
              <span>{running ? 'Pause' : 'Start Timer'}</span>
            </button>
            <button
              type="button"
              className="ptk-btn-secondary"
              onClick={() => {
                setRunning(false);
                setSecondsLeft((phase === 'work' ? workMin : breakMin) * 60);
              }}
            >
              <RotateCcw size={15} /> Reset
            </button>
          </div>
        </div>

        <div className="ptk-card" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <h3 style={{ fontSize: '1.05rem', fontWeight: 800 }}>Grading Batch &amp; Pace Tracker</h3>
          <div>
            <label className="ptk-label">Total Papers / Submissions to Grade</label>
            <input type="number" min={1} className="ptk-input" value={totalPapers} onChange={(e) => setTotalPapers(Math.max(1, Number(e.target.value) || 1))} />
          </div>

          <div className="ptk-grid-2">
            <div className="ptk-stat-box">
              <div className="ptk-stat-val" style={{ color: '#FF5A00' }}>{papersGraded} / {totalPapers}</div>
              <div className="ptk-stat-label">Papers Graded</div>
            </div>
            <div className="ptk-stat-box">
              <div className="ptk-stat-val">{etaMin !== null ? `~${etaMin} min` : '—'}</div>
              <div className="ptk-stat-label">Estimated Time Left</div>
            </div>
          </div>

          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            <button type="button" className="ptk-btn-primary" onClick={() => setPapersGraded((c) => c + 1)}>
              <CheckCircle2 size={16} /> +1 Paper Graded
            </button>
            <button type="button" className="ptk-btn-secondary" onClick={() => { setPapersGraded(0); setElapsedWorkSec(0); }}>
              Reset Counter
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ==========================================================================
   34. Exam Timer (Fullscreen Classroom Projector Mode)
   ========================================================================== */
export function ExamTimerTool({ onNotify }: ToolProps) {
  const [examTitle, setExamTitle] = useState('Midterm Examination — CS204');
  const [instructions, setInstructions] = useState('No electronic devices permitted. Write your Roll Number on every answer booklet.');
  const [durationMin, setDurationMin] = useState(90);
  const [secondsLeft, setSecondsLeft] = useState(90 * 60);
  const [running, setRunning] = useState(false);
  const [darkBoard, setDarkBoard] = useState(true);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [nowClock, setNowClock] = useState('');
  const boardRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const updateClock = () => setNowClock(new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }));
    updateClock();
    const id = window.setInterval(updateClock, 1000);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev === 15 * 60) playChime();
        if (prev === 5 * 60) playChime();
        if (prev <= 1) {
          playChime();
          setRunning(false);
          onNotify('Exam time is up!');
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [running, onNotify]);

  useEffect(() => {
    const onFs = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onFs);
    return () => document.removeEventListener('fullscreenchange', onFs);
  }, []);

  const toggleFullscreen = async () => {
    try {
      if (!document.fullscreenElement && boardRef.current) {
        await boardRef.current.requestFullscreen();
      } else if (document.fullscreenElement) {
        await document.exitFullscreen();
      }
    } catch {
      onNotify('Fullscreen not supported in this browser view');
    }
  };

  const setPreset = (mins: number) => {
    setRunning(false);
    setDurationMin(mins);
    setSecondsLeft(mins * 60);
  };

  const hrs = Math.floor(secondsLeft / 3600);
  const mins = Math.floor((secondsLeft % 3600) / 60);
  const secs = secondsLeft % 60;
  const formatted = `${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  const isWarning = secondsLeft <= 15 * 60 && secondsLeft > 5 * 60;
  const isCritical = secondsLeft <= 5 * 60;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <div
        ref={boardRef}
        style={{
          background: darkBoard ? '#141415' : '#FFFFFF',
          color: darkBoard ? '#FFFFFF' : '#171717',
          border: `2px solid ${isCritical ? '#DC2626' : isWarning ? '#F59E0B' : '#FF5A00'}`,
          borderRadius: isFullscreen ? 0 : 24,
          padding: isFullscreen ? '48px 36px' : '32px 24px',
          textAlign: 'center',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'center',
          gap: 16,
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
          <span className="ptk-badge" style={{ background: isCritical ? '#FEE2E2' : '#FFF4EB', color: isCritical ? '#DC2626' : '#FF5A00' }}>
            {secondsLeft === 0 ? 'TIME UP — PENS DOWN' : isCritical ? 'FINAL 5 MINUTES' : isWarning ? '15 MINUTES WARNING' : 'EXAM IN PROGRESS'}
          </span>
          <span style={{ fontFamily: 'Manrope, sans-serif', fontWeight: 700, fontSize: '1rem', opacity: 0.8 }}>
            Current Time: {nowClock}
          </span>
        </div>

        <h2 style={{ color: darkBoard ? '#FFFFFF' : '#171717', fontSize: 'clamp(1.3rem, 3vw, 2rem)', margin: 0 }}>
          {examTitle}
        </h2>

        <div
          style={{
            fontFamily: 'Manrope, sans-serif',
            fontSize: isFullscreen ? 'clamp(4.5rem, 13vw, 9rem)' : 'clamp(3rem, 9vw, 5.5rem)',
            fontWeight: 800,
            letterSpacing: '0.02em',
            color: isCritical ? '#EF4444' : isWarning ? '#F59E0B' : '#FF5A00',
            lineHeight: 1.05,
          }}
        >
          {formatted}
        </div>

        <p style={{ margin: '0 auto', maxWidth: 680, color: darkBoard ? '#D4D4D8' : '#52525B', fontSize: '0.96rem' }}>
          {instructions}
        </p>

        <div style={{ display: 'flex', justifyContent: 'center', gap: 10, flexWrap: 'wrap', marginTop: 8 }}>
          <button type="button" className="ptk-btn-primary" onClick={() => setRunning((r) => !r)}>
            {running ? <Pause size={16} /> : <Play size={16} />}
            <span>{running ? 'Pause Exam' : 'Start Exam'}</span>
          </button>
          <button type="button" className="ptk-btn-secondary" onClick={() => setSecondsLeft((s) => s + 300)}>
            +5 Min
          </button>
          <button type="button" className="ptk-btn-secondary" onClick={() => { setRunning(false); setSecondsLeft(durationMin * 60); }}>
            <RotateCcw size={15} /> Reset
          </button>
          <button type="button" className="ptk-btn-secondary" onClick={() => setDarkBoard((d) => !d)}>
            {darkBoard ? 'Light Board' : 'Dark Board'}
          </button>
          <button type="button" className="ptk-btn-secondary" onClick={toggleFullscreen}>
            {isFullscreen ? <Minimize2 size={15} /> : <Maximize2 size={15} />}
            <span>{isFullscreen ? 'Exit Fullscreen' : 'Projector Fullscreen'}</span>
          </button>
        </div>
      </div>

      <div className="ptk-card" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          {[30, 60, 90, 120, 180].map((m) => (
            <button key={m} type="button" className={durationMin === m ? 'ptk-btn-primary' : 'ptk-btn-secondary'} onClick={() => setPreset(m)}>
              {m} min
            </button>
          ))}
        </div>
        <div className="ptk-grid-3">
          <div>
            <label className="ptk-label">Custom Duration (Minutes)</label>
            <input
              type="number"
              min={1}
              max={480}
              className="ptk-input"
              value={durationMin}
              onChange={(e) => setPreset(Math.max(1, Number(e.target.value) || 60))}
            />
          </div>
          <div style={{ gridColumn: 'span 2' }}>
            <label className="ptk-label">Exam Title</label>
            <input className="ptk-input" value={examTitle} onChange={(e) => setExamTitle(e.target.value)} />
          </div>
        </div>
        <div>
          <label className="ptk-label">Projector Instructions Banner</label>
          <input className="ptk-input" value={instructions} onChange={(e) => setInstructions(e.target.value)} />
        </div>
      </div>
    </div>
  );
}
