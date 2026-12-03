'use client';

import React, { useMemo, useState } from 'react';

interface ContentCalendarViewProps {
  drafts: any[];
  accounts: any[];
  calendarSlots: any[];
  bestTimeRecommendations: any[];
  onRunAction: (payload: Record<string, any>, successMsg?: string) => Promise<any>;
  onOpenInComposer: (draft: any) => void;
}

const DAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

const STATUS_STYLES: Record<string, { bg: string; fg: string; dot: string; label: string }> = {
  scheduled: { bg: '#FFF4EC', fg: '#0369A1', dot: '#0284C7', label: 'Scheduled' },
  published: { bg: '#DCFCE7', fg: '#166534', dot: '#16A34A', label: 'Published' },
  in_review: { bg: '#FEF3C7', fg: '#92400E', dot: '#D97706', label: 'In Review' },
  draft: { bg: '#F4F4F5', fg: '#52525B', dot: '#71717A', label: 'Draft' },
};

const PLATFORM_SHORT: Record<string, string> = {
  facebook: 'FB',
  instagram: 'IG',
  threads: 'TH',
  youtube: 'YT',
  tiktok: 'TT',
  pinterest: 'PI',
  linkedin: 'in',
  linkedin_page: 'in',
  google_business: 'GB',
  x: 'X',
  bluesky: 'BS',
  telegram: 'TG',
};

function toDateKey(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export default function ContentCalendarView({
  drafts,
  accounts,
  calendarSlots,
  bestTimeRecommendations,
  onRunAction,
  onOpenInComposer,
}: ContentCalendarViewProps) {
  const now = new Date();
  const [viewMode, setViewMode] = useState<'month' | 'week' | 'list'>('month');
  const [currentMonth, setCurrentMonth] = useState<Date>(new Date(now.getFullYear(), now.getMonth(), 1));
  const [statusFilter, setStatusFilter] = useState<string>('all');

  // Schedule Modal state
  const [scheduleModalOpen, setScheduleModalOpen] = useState(false);
  const [newPostDate, setNewPostDate] = useState<string>(toDateKey(now));
  const [newPostTime, setNewPostTime] = useState<string>('10:00');
  const [newPostTitle, setNewPostTitle] = useState<string>('');
  const [newPostContent, setNewPostContent] = useState<string>('');
  const [newPostCampaign, setNewPostCampaign] = useState<string>('General');
  const [newPostStatus, setNewPostStatus] = useState<'scheduled' | 'draft'>('scheduled');
  const [selectedAccountIds, setSelectedAccountIds] = useState<string[]>(() =>
    accounts.filter((a) => a.healthState === 'connected').slice(0, 2).map((a) => a._id)
  );
  const [savingPost, setSavingPost] = useState(false);

  // Selected post detail / reschedule modal
  const [selectedPost, setSelectedPost] = useState<any | null>(null);
  const [rescheduleDate, setRescheduleDate] = useState<string>(toDateKey(now));
  const [rescheduleTime, setRescheduleTime] = useState<string>('10:00');

  // New Recurring Slot form
  const [addingSlot, setAddingSlot] = useState(false);
  const [slotDay, setSlotDay] = useState<number>(2);
  const [slotTime, setSlotTime] = useState<string>('10:00');
  const [slotLabel, setSlotLabel] = useState<string>('Weekly Brand Post');

  const accountMap = useMemo(() => {
    const map = new Map<string, any>();
    for (const a of accounts) map.set(a._id, a);
    return map;
  }, [accounts]);

  const filteredDrafts = useMemo(() => {
    return (drafts || []).filter((d) => {
      if (statusFilter !== 'all' && d.status !== statusFilter) return false;
      return true;
    });
  }, [drafts, statusFilter]);

  // Group drafts by YYYY-MM-DD (using scheduledAtUtc or fallback to createdAt/updatedAt)
  const postsByDate = useMemo(() => {
    const map: Record<string, any[]> = {};
    for (const d of filteredDrafts) {
      const rawDate = d.scheduledAtUtc || d.updatedAt || d.createdAt;
      const dt = rawDate ? new Date(rawDate) : new Date();
      const key = toDateKey(dt);
      if (!map[key]) map[key] = [];
      map[key].push(d);
    }
    return map;
  }, [filteredDrafts]);

  // Build Month Grid cells (35 or 42 days)
  const monthCells = useMemo(() => {
    const year = currentMonth.getFullYear();
    const month = currentMonth.getMonth();
    const firstDayOfWeek = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const totalCells = firstDayOfWeek + daysInMonth > 35 ? 42 : 35;

    const cells: Array<{ date: Date; inMonth: boolean; key: string }> = [];
    for (let i = 0; i < totalCells; i++) {
      const dt = new Date(year, month, i - firstDayOfWeek + 1);
      cells.push({
        date: dt,
        inMonth: dt.getMonth() === month,
        key: toDateKey(dt),
      });
    }
    return cells;
  }, [currentMonth]);

  // Build Week View cells (current week around today or start of currentMonth)
  const weekCells = useMemo(() => {
    const base =
      currentMonth.getMonth() === now.getMonth() && currentMonth.getFullYear() === now.getFullYear()
        ? now
        : currentMonth;
    const startOfWeek = new Date(base);
    startOfWeek.setDate(base.getDate() - base.getDay());
    return Array.from({ length: 7 }, (_, i) => {
      const dt = new Date(startOfWeek);
      dt.setDate(startOfWeek.getDate() + i);
      return { date: dt, key: toDateKey(dt) };
    });
  }, [currentMonth]);

  const todayKey = toDateKey(now);

  function openScheduleForDate(dateKey: string, defaultTime?: string) {
    setNewPostDate(dateKey);
    if (defaultTime) setNewPostTime(defaultTime);
    setNewPostTitle('');
    setNewPostContent('');
    setNewPostStatus('scheduled');
    if (selectedAccountIds.length === 0 && accounts.length > 0) {
      setSelectedAccountIds(accounts.slice(0, 2).map((a) => a._id));
    }
    setScheduleModalOpen(true);
  }

  function openPostDetail(post: any) {
    setSelectedPost(post);
    const dt = post.scheduledAtUtc ? new Date(post.scheduledAtUtc) : new Date();
    setRescheduleDate(toDateKey(dt));
    setRescheduleTime(
      `${String(dt.getHours()).padStart(2, '0')}:${String(dt.getMinutes()).padStart(2, '0')}`
    );
  }

  async function handleQuickSchedule(e: React.FormEvent) {
    e.preventDefault();
    if (!newPostTitle.trim() && !newPostContent.trim()) return;
    setSavingPost(true);
    const iso = new Date(`${newPostDate}T${newPostTime}:00`).toISOString();
    await onRunAction(
      {
        action: 'quick_schedule_post',
        title: newPostTitle.trim() || newPostContent.trim().slice(0, 48),
        content: newPostContent.trim() || newPostTitle.trim(),
        campaign: newPostCampaign.trim() || 'General',
        status: newPostStatus,
        scheduledAtIso: iso,
        timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || 'Asia/Kolkata',
        targetAccountIds: selectedAccountIds,
      },
      newPostStatus === 'scheduled'
        ? `Scheduled post for ${newPostDate} at ${newPostTime}`
        : `Saved draft on ${newPostDate}`
    );
    setSavingPost(false);
    setScheduleModalOpen(false);
  }

  async function handleReschedule(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedPost) return;
    const iso = new Date(`${rescheduleDate}T${rescheduleTime}:00`).toISOString();
    await onRunAction(
      {
        action: 'reschedule_draft',
        draftId: selectedPost._id,
        scheduledAtIso: iso,
        status: 'scheduled',
      },
      `Rescheduled "${selectedPost.title}" to ${rescheduleDate} at ${rescheduleTime}`
    );
    setSelectedPost(null);
  }

  const borderCol = '#F2E5DC';
  const bgCard = '#FFFFFF';
  const bgMain = '#FFF9F5';
  const textMain = '#18181B';
  const textMuted = '#52525B';

  const scheduledCount = drafts.filter((d) => d.status === 'scheduled').length;
  const publishedCount = drafts.filter((d) => d.status === 'published').length;
  const draftCount = drafts.filter((d) => d.status === 'draft' || d.status === 'in_review').length;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '22px' }}>
      {/* Top Heading + Primary CTA */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '14px' }}>
        <div>
          <h1 style={{ fontSize: '24px', fontWeight: 800, margin: '0 0 4px', fontFamily: 'Manrope, Inter, sans-serif' }}>
            Content Calendar
          </h1>
          <p style={{ fontSize: '14px', color: textMuted, margin: 0 }}>
            Plan, schedule, and organize your social posts across all connected platforms. Click any day to add a post.
          </p>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
          <div style={{ display: 'flex', gap: '6px', fontSize: '12px', fontWeight: 700 }}>
            <span style={{ padding: '6px 10px', borderRadius: '999px', background: '#FFF4EC', color: '#0369A1' }}>
              {scheduledCount} Scheduled
            </span>
            <span style={{ padding: '6px 10px', borderRadius: '999px', background: '#DCFCE7', color: '#166534' }}>
              {publishedCount} Published
            </span>
            <span style={{ padding: '6px 10px', borderRadius: '999px', background: '#F4F4F5', color: '#52525B' }}>
              {draftCount} Drafts
            </span>
          </div>
          <button
            type="button"
            onClick={() => openScheduleForDate(todayKey)}
            className="btn-primary"
            style={{ padding: '9px 16px', fontSize: '13px' }}
          >
            <span>+ Schedule Post</span>
          </button>
        </div>
      </div>

      {/* Calendar Controls Bar */}
      <div
        style={{
          background: bgCard,
          border: `1px solid ${borderCol}`,
          borderRadius: '16px',
          padding: '14px 18px',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '12px',
        }}
      >
        {/* Month / Navigation */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <button
            type="button"
            onClick={() =>
              setCurrentMonth(new Date(currentMonth.getFullYear(), currentMonth.getMonth() - 1, 1))
            }
            style={{ padding: '6px 11px', borderRadius: '8px', border: `1px solid ${borderCol}`, background: bgMain, color: textMain, fontWeight: 700, cursor: 'pointer' }}
            aria-label="Previous Month"
          >
            &lsaquo;
          </button>
          <span style={{ fontSize: '16px', fontWeight: 800, minWidth: '150px', textAlign: 'center' }}>
            {MONTH_NAMES[currentMonth.getMonth()]} {currentMonth.getFullYear()}
          </span>
          <button
            type="button"
            onClick={() =>
              setCurrentMonth(new Date(currentMonth.getFullYear(), currentMonth.getMonth() + 1, 1))
            }
            style={{ padding: '6px 11px', borderRadius: '8px', border: `1px solid ${borderCol}`, background: bgMain, color: textMain, fontWeight: 700, cursor: 'pointer' }}
            aria-label="Next Month"
          >
            &rsaquo;
          </button>
          <button
            type="button"
            onClick={() => setCurrentMonth(new Date(now.getFullYear(), now.getMonth(), 1))}
            style={{ padding: '6px 12px', borderRadius: '8px', border: `1px solid ${borderCol}`, background: bgCard, color: textMuted, fontSize: '12px', fontWeight: 600, cursor: 'pointer', marginLeft: '4px' }}
          >
            Today
          </button>
        </div>

        {/* Status Filters + View Mode */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
          <div style={{ display: 'flex', gap: '4px', flexWrap: 'wrap' }}>
            {[
              { id: 'all', label: 'All' },
              { id: 'scheduled', label: 'Scheduled' },
              { id: 'published', label: 'Published' },
              { id: 'in_review', label: 'In Review' },
              { id: 'draft', label: 'Drafts' },
            ].map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setStatusFilter(f.id)}
                style={{
                  padding: '5px 11px',
                  borderRadius: '999px',
                  border: `1px solid ${statusFilter === f.id ? '#0284C7' : borderCol}`,
                  background: statusFilter === f.id ? '#FFF4EC' : bgCard,
                  color: statusFilter === f.id ? '#0369A1' : textMuted,
                  fontSize: '12px',
                  fontWeight: 700,
                  cursor: 'pointer',
                }}
              >
                {f.label}
              </button>
            ))}
          </div>

          <div style={{ display: 'inline-flex', background: bgMain, border: `1px solid ${borderCol}`, borderRadius: '10px', padding: '3px' }}>
            {(['month', 'week', 'list'] as const).map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => setViewMode(m)}
                style={{
                  padding: '5px 12px',
                  borderRadius: '7px',
                  border: 'none',
                  background: viewMode === m ? '#0284C7' : 'transparent',
                  color: viewMode === m ? '#FFFFFF' : textMuted,
                  fontSize: '12px',
                  fontWeight: 700,
                  cursor: 'pointer',
                  textTransform: 'capitalize',
                }}
              >
                {m}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* MONTH GRID VIEW */}
      {viewMode === 'month' && (
        <div style={{ background: bgCard, border: `1px solid ${borderCol}`, borderRadius: '18px', overflow: 'hidden' }}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', background: '#FFF4EC', borderBottom: `1px solid ${borderCol}` }}>
            {DAY_NAMES.map((day) => (
              <div
                key={day}
                style={{
                  padding: '10px 12px',
                  fontSize: '12px',
                  fontWeight: 800,
                  color: '#0369A1',
                  textTransform: 'uppercase',
                  letterSpacing: '0.04em',
                }}
              >
                {day}
              </div>
            ))}
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)' }}>
            {monthCells.map((cell, idx) => {
              const dayPosts = postsByDate[cell.key] || [];
              const isToday = cell.key === todayKey;
              return (
                <div
                  key={cell.key}
                  style={{
                    minHeight: '116px',
                    padding: '8px',
                    borderRight: (idx + 1) % 7 === 0 ? 'none' : `1px solid ${borderCol}`,
                    borderBottom: `1px solid ${borderCol}`,
                    background: cell.inMonth ? bgCard : '#FCFAF8',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '6px',
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span
                      style={{
                        width: '24px',
                        height: '24px',
                        borderRadius: '999px',
                        display: 'inline-flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontSize: '12px',
                        fontWeight: isToday ? 800 : 600,
                        background: isToday ? '#0284C7' : 'transparent',
                        color: isToday ? '#FFFFFF' : cell.inMonth ? textMain : '#A1A1AA',
                      }}
                    >
                      {cell.date.getDate()}
                    </span>
                    <button
                      type="button"
                      onClick={() => openScheduleForDate(cell.key)}
                      title={`Schedule a post on ${cell.key}`}
                      style={{
                        width: '22px',
                        height: '22px',
                        borderRadius: '6px',
                        border: `1px solid ${borderCol}`,
                        background: bgMain,
                        color: '#0369A1',
                        fontSize: '14px',
                        fontWeight: 700,
                        lineHeight: 1,
                        cursor: 'pointer',
                        display: 'inline-flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                    >
                      +
                    </button>
                  </div>

                  <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                    {dayPosts.slice(0, 3).map((post: any) => {
                      const st = STATUS_STYLES[post.status] || STATUS_STYLES.draft;
                      const dt = post.scheduledAtUtc ? new Date(post.scheduledAtUtc) : null;
                      const timeStr = dt
                        ? dt.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
                        : 'Draft';
                      const firstAcc = accountMap.get((post.targetAccountIds || [])[0]);
                      const badge = firstAcc ? PLATFORM_SHORT[firstAcc.provider] || 'SO' : 'PO';

                      return (
                        <button
                          key={post._id}
                          type="button"
                          onClick={() => openPostDetail(post)}
                          style={{
                            textAlign: 'left',
                            padding: '5px 7px',
                            borderRadius: '8px',
                            border: `1px solid ${st.dot}33`,
                            background: st.bg,
                            color: st.fg,
                            fontSize: '11px',
                            fontWeight: 700,
                            cursor: 'pointer',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                            whiteSpace: 'nowrap',
                            display: 'flex',
                            alignItems: 'center',
                            gap: '5px',
                          }}
                        >
                          <span style={{ fontSize: '10px', padding: '1px 4px', borderRadius: '4px', background: '#FFFFFF', color: textMain }}>
                            {badge}
                          </span>
                          <span style={{ opacity: 0.8 }}>{timeStr}</span>
                          <span style={{ overflow: 'hidden', textOverflow: 'ellipsis' }}>{post.title}</span>
                        </button>
                      );
                    })}
                    {dayPosts.length > 3 && (
                      <div style={{ fontSize: '10px', color: textMuted, fontWeight: 700, paddingLeft: '4px' }}>
                        +{dayPosts.length - 3} more
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* WEEK VIEW */}
      {viewMode === 'week' && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: '12px' }}>
          {weekCells.map((cell) => {
            const dayPosts = postsByDate[cell.key] || [];
            const isToday = cell.key === todayKey;
            return (
              <div
                key={cell.key}
                style={{
                  background: bgCard,
                  border: `1px solid ${isToday ? '#0284C7' : borderCol}`,
                  borderRadius: '14px',
                  padding: '12px',
                  minHeight: '260px',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '10px',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingBottom: '8px', borderBottom: `1px solid ${borderCol}` }}>
                  <div>
                    <div style={{ fontSize: '11px', fontWeight: 700, color: isToday ? '#0284C7' : textMuted }}>
                      {DAY_NAMES[cell.date.getDay()]}
                    </div>
                    <div style={{ fontSize: '18px', fontWeight: 800 }}>{cell.date.getDate()}</div>
                  </div>
                  <button
                    type="button"
                    onClick={() => openScheduleForDate(cell.key)}
                    style={{ padding: '4px 9px', borderRadius: '8px', border: `1px solid ${borderCol}`, background: bgMain, color: '#0369A1', fontSize: '12px', fontWeight: 700, cursor: 'pointer' }}
                  >
                    + Add
                  </button>
                </div>

                {dayPosts.length === 0 ? (
                  <div style={{ fontSize: '12px', color: '#A1A1AA', textAlign: 'center', marginTop: '24px' }}>
                    No posts
                  </div>
                ) : (
                  dayPosts.map((post: any) => {
                    const st = STATUS_STYLES[post.status] || STATUS_STYLES.draft;
                    return (
                      <div
                        key={post._id}
                        onClick={() => openPostDetail(post)}
                        style={{ padding: '10px', borderRadius: '10px', background: st.bg, border: `1px solid ${st.dot}33`, cursor: 'pointer' }}
                      >
                        <div style={{ fontSize: '10px', fontWeight: 800, color: st.fg, marginBottom: '4px' }}>
                          {st.label}
                        </div>
                        <div style={{ fontSize: '12.5px', fontWeight: 700, color: textMain, marginBottom: '4px' }}>
                          {post.title}
                        </div>
                        <div style={{ fontSize: '11px', color: textMuted }}>
                          {(post.masterSegments?.[0]?.text || '').slice(0, 55)}...
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* AGENDA LIST VIEW */}
      {viewMode === 'list' && (
        <div style={{ background: bgCard, border: `1px solid ${borderCol}`, borderRadius: '16px', padding: '18px' }}>
          {filteredDrafts.length === 0 ? (
            <div style={{ padding: '32px', textAlign: 'center', color: textMuted, fontSize: '13px' }}>
              No posts match this filter. Click &ldquo;+ Schedule Post&rdquo; to add one.
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              {filteredDrafts.map((post: any) => {
                const st = STATUS_STYLES[post.status] || STATUS_STYLES.draft;
                return (
                  <div
                    key={post._id}
                    style={{
                      padding: '14px 16px',
                      background: bgMain,
                      borderRadius: '12px',
                      border: `1px solid ${borderCol}`,
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      gap: '14px',
                      flexWrap: 'wrap',
                    }}
                  >
                    <div style={{ flex: 1, minWidth: '240px' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px' }}>
                        <span style={{ fontSize: '11px', fontWeight: 700, padding: '3px 9px', borderRadius: '999px', background: st.bg, color: st.fg }}>
                          {st.label}
                        </span>
                        <span style={{ fontSize: '11px', fontWeight: 600, color: textMuted }}>
                          {post.campaign || 'General'}
                        </span>
                        <span style={{ fontSize: '11px', color: textMuted }}>
                          &bull; {post.scheduledAtUtc ? new Date(post.scheduledAtUtc).toLocaleString() : 'Unscheduled'}
                        </span>
                      </div>
                      <div style={{ fontWeight: 700, fontSize: '14px', marginBottom: '2px' }}>{post.title}</div>
                      <div style={{ fontSize: '12px', color: textMuted }}>
                        {(post.masterSegments?.[0]?.text || '').slice(0, 120)}
                      </div>
                    </div>
                    <div style={{ display: 'flex', gap: '8px' }}>
                      <button
                        type="button"
                        onClick={() => openPostDetail(post)}
                        style={{ padding: '7px 12px', borderRadius: '8px', border: `1px solid ${borderCol}`, background: bgCard, color: textMain, fontSize: '12px', fontWeight: 600, cursor: 'pointer' }}
                      >
                        Reschedule
                      </button>
                      <button
                        type="button"
                        onClick={() => onOpenInComposer(post)}
                        style={{ padding: '7px 12px', borderRadius: '8px', border: '1px solid #0284C7', background: '#FFF4EC', color: '#0369A1', fontSize: '12px', fontWeight: 700, cursor: 'pointer' }}
                      >
                        Edit Post
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Bottom Row: Recurring Queue Slots + Best Times to Post */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '18px' }}>
        <div style={{ background: bgCard, border: `1px solid ${borderCol}`, borderRadius: '16px', padding: '20px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px' }}>
            <div>
              <h2 style={{ fontSize: '16px', fontWeight: 800, margin: '0 0 2px' }}>Recurring Weekly Slots</h2>
              <p style={{ fontSize: '12px', color: textMuted, margin: 0 }}>Automatic posting schedule for your queue.</p>
            </div>
            <button
              type="button"
              onClick={() => setAddingSlot((prev) => !prev)}
              style={{ padding: '6px 11px', borderRadius: '8px', border: `1px solid ${borderCol}`, background: '#FFF4EC', color: '#0369A1', fontSize: '12px', fontWeight: 700, cursor: 'pointer' }}
            >
              {addingSlot ? 'Close' : '+ Add Slot'}
            </button>
          </div>

          {addingSlot && (
            <div style={{ padding: '12px', background: bgMain, borderRadius: '12px', border: `1px solid ${borderCol}`, marginBottom: '12px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
                <select
                  value={slotDay}
                  onChange={(e) => setSlotDay(Number(e.target.value))}
                  className="form-input"
                  style={{ fontSize: '12px', padding: '7px 10px' }}
                >
                  {DAY_NAMES.map((d, i) => (
                    <option key={d} value={i}>{d}</option>
                  ))}
                </select>
                <input
                  type="time"
                  value={slotTime}
                  onChange={(e) => setSlotTime(e.target.value)}
                  className="form-input"
                  style={{ fontSize: '12px', padding: '7px 10px' }}
                />
              </div>
              <div style={{ display: 'flex', gap: '8px' }}>
                <input
                  type="text"
                  value={slotLabel}
                  onChange={(e) => setSlotLabel(e.target.value)}
                  placeholder="Slot label (e.g. LinkedIn Morning Tip)"
                  className="form-input"
                  style={{ flex: 1, fontSize: '12px', padding: '7px 10px' }}
                />
                <button
                  type="button"
                  onClick={async () => {
                    await onRunAction(
                      { action: 'create_calendar_slot', dayOfWeek: slotDay, time24h: slotTime, label: slotLabel },
                      `Added recurring slot (${DAY_NAMES[slotDay]} at ${slotTime})`
                    );
                    setAddingSlot(false);
                  }}
                  className="btn-primary"
                  style={{ padding: '7px 14px', fontSize: '12px' }}
                >
                  <span>Save</span>
                </button>
              </div>
            </div>
          )}

          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            {(calendarSlots || []).map((slot: any) => (
              <div key={slot._id} style={{ padding: '11px 14px', background: bgMain, borderRadius: '12px', border: `1px solid ${borderCol}`, display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '10px' }}>
                <div>
                  <div style={{ fontWeight: 700, fontSize: '13.5px' }}>
                    {DAY_NAMES[slot.dayOfWeek]} at {slot.time24h}
                  </div>
                  <div style={{ fontSize: '12px', color: textMuted }}>{slot.label}</div>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    onRunAction({ action: 'delete_calendar_slot', slotId: slot._id }, 'Removed recurring slot')
                  }
                  style={{ padding: '4px 9px', borderRadius: '7px', border: `1px solid ${borderCol}`, background: bgCard, color: '#DC2626', fontSize: '11px', fontWeight: 600, cursor: 'pointer' }}
                >
                  Remove
                </button>
              </div>
            ))}
          </div>
        </div>

        <div style={{ background: bgCard, border: `1px solid ${borderCol}`, borderRadius: '16px', padding: '20px' }}>
          <h2 style={{ fontSize: '16px', fontWeight: 800, margin: '0 0 2px' }}>Best Times to Post</h2>
          <p style={{ fontSize: '12px', color: textMuted, margin: '0 0 14px' }}>
            Recommended high-engagement windows for your audience.
          </p>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            {(bestTimeRecommendations || []).map((rec: any, idx: number) => (
              <div key={idx} style={{ padding: '12px 14px', background: bgMain, borderRadius: '12px', border: `1px solid ${borderCol}`, display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '10px' }}>
                <div>
                  <div style={{ fontWeight: 700, fontSize: '13.5px', marginBottom: '2px' }}>
                    {rec.dayOfWeek} at {rec.time24h}{' '}
                    <span style={{ color: '#0284C7', fontSize: '12px' }}>({rec.averageEngagementRate}% ER)</span>
                  </div>
                  <div style={{ fontSize: '12px', color: textMuted }}>{rec.rationale}</div>
                </div>
                <button
                  type="button"
                  onClick={() => openScheduleForDate(todayKey, rec.time24h)}
                  style={{ padding: '6px 10px', borderRadius: '8px', border: `1px solid ${borderCol}`, background: bgCard, color: textMain, fontSize: '11px', fontWeight: 700, cursor: 'pointer', whiteSpace: 'nowrap' }}
                >
                  Use Time
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* SCHEDULE NEW POST MODAL */}
      {scheduleModalOpen && (
        <div
          onClick={() => setScheduleModalOpen(false)}
          style={{ position: 'fixed', inset: 0, background: 'rgba(24,24,27,0.45)', zIndex: 9999, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '20px' }}
        >
          <form
            onClick={(e) => e.stopPropagation()}
            onSubmit={handleQuickSchedule}
            style={{ width: '520px', maxWidth: '100%', background: bgCard, borderRadius: '18px', border: `1px solid ${borderCol}`, padding: '24px', boxShadow: '0 24px 48px rgba(0,0,0,0.18)', display: 'flex', flexDirection: 'column', gap: '14px' }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h2 style={{ fontSize: '18px', fontWeight: 800, margin: 0 }}>Schedule a Post</h2>
              <button
                type="button"
                onClick={() => setScheduleModalOpen(false)}
                style={{ background: 'transparent', border: 'none', fontSize: '20px', color: textMuted, cursor: 'pointer' }}
              >
                &times;
              </button>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
              <div>
                <label style={{ display: 'block', fontSize: '12px', fontWeight: 700, marginBottom: '4px' }}>Date</label>
                <input
                  type="date"
                  required
                  value={newPostDate}
                  onChange={(e) => setNewPostDate(e.target.value)}
                  className="form-input"
                  style={{ width: '100%' }}
                />
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '12px', fontWeight: 700, marginBottom: '4px' }}>Time</label>
                <input
                  type="time"
                  required
                  value={newPostTime}
                  onChange={(e) => setNewPostTime(e.target.value)}
                  className="form-input"
                  style={{ width: '100%' }}
                />
              </div>
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '12px', fontWeight: 700, marginBottom: '4px' }}>Post Title</label>
              <input
                type="text"
                required
                placeholder="e.g. Product Launch Announcement"
                value={newPostTitle}
                onChange={(e) => setNewPostTitle(e.target.value)}
                className="form-input"
                style={{ width: '100%' }}
              />
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '12px', fontWeight: 700, marginBottom: '4px' }}>Caption / Content</label>
              <textarea
                rows={3}
                placeholder="Write what you want to publish..."
                value={newPostContent}
                onChange={(e) => setNewPostContent(e.target.value)}
                className="form-input"
                style={{ width: '100%', resize: 'vertical' }}
              />
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '12px', fontWeight: 700, marginBottom: '6px' }}>Target Accounts</label>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                {accounts.map((acc) => {
                  const active = selectedAccountIds.includes(acc._id);
                  return (
                    <button
                      key={acc._id}
                      type="button"
                      onClick={() =>
                        setSelectedAccountIds((prev) =>
                          prev.includes(acc._id) ? prev.filter((id) => id !== acc._id) : [...prev, acc._id]
                        )
                      }
                      style={{
                        padding: '6px 11px',
                        borderRadius: '999px',
                        border: `1px solid ${active ? '#0284C7' : borderCol}`,
                        background: active ? '#FFF4EC' : bgMain,
                        color: active ? '#0369A1' : textMuted,
                        fontSize: '12px',
                        fontWeight: 700,
                        cursor: 'pointer',
                      }}
                    >
                      {active ? '✓ ' : ''}{acc.displayName}
                    </button>
                  );
                })}
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
              <div>
                <label style={{ display: 'block', fontSize: '12px', fontWeight: 700, marginBottom: '4px' }}>Campaign Tag</label>
                <input
                  type="text"
                  value={newPostCampaign}
                  onChange={(e) => setNewPostCampaign(e.target.value)}
                  className="form-input"
                  style={{ width: '100%' }}
                />
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '12px', fontWeight: 700, marginBottom: '4px' }}>Save As</label>
                <select
                  value={newPostStatus}
                  onChange={(e) => setNewPostStatus(e.target.value as 'scheduled' | 'draft')}
                  className="form-input"
                  style={{ width: '100%' }}
                >
                  <option value="scheduled">Scheduled Post</option>
                  <option value="draft">Draft Only</option>
                </select>
              </div>
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '6px' }}>
              <button
                type="button"
                onClick={() => setScheduleModalOpen(false)}
                className="btn-secondary"
              >
                <span>Cancel</span>
              </button>
              <button type="submit" disabled={savingPost} className="btn-primary">
                <span>{savingPost ? 'Saving...' : 'Save to Calendar'}</span>
              </button>
            </div>
          </form>
        </div>
      )}

      {/* POST DETAIL & RESCHEDULE MODAL */}
      {selectedPost && (
        <div
          onClick={() => setSelectedPost(null)}
          style={{ position: 'fixed', inset: 0, background: 'rgba(24,24,27,0.45)', zIndex: 9999, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '20px' }}
        >
          <form
            onClick={(e) => e.stopPropagation()}
            onSubmit={handleReschedule}
            style={{ width: '480px', maxWidth: '100%', background: bgCard, borderRadius: '18px', border: `1px solid ${borderCol}`, padding: '24px', boxShadow: '0 24px 48px rgba(0,0,0,0.18)', display: 'flex', flexDirection: 'column', gap: '14px' }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '12px' }}>
              <div>
                <span style={{ fontSize: '11px', fontWeight: 700, padding: '3px 9px', borderRadius: '999px', background: '#FFF4EC', color: '#0369A1' }}>
                  {selectedPost.status} &bull; {selectedPost.campaign || 'General'}
                </span>
                <h2 style={{ fontSize: '18px', fontWeight: 800, margin: '8px 0 0' }}>{selectedPost.title}</h2>
              </div>
              <button
                type="button"
                onClick={() => setSelectedPost(null)}
                style={{ background: 'transparent', border: 'none', fontSize: '20px', color: textMuted, cursor: 'pointer' }}
              >
                &times;
              </button>
            </div>

            <div style={{ padding: '12px 14px', background: bgMain, borderRadius: '12px', border: `1px solid ${borderCol}`, fontSize: '13px', color: textMain, lineHeight: 1.5 }}>
              {selectedPost.masterSegments?.[0]?.text || 'No post content yet.'}
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
              <div>
                <label style={{ display: 'block', fontSize: '12px', fontWeight: 700, marginBottom: '4px' }}>Move to Date</label>
                <input
                  type="date"
                  value={rescheduleDate}
                  onChange={(e) => setRescheduleDate(e.target.value)}
                  className="form-input"
                  style={{ width: '100%' }}
                />
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '12px', fontWeight: 700, marginBottom: '4px' }}>Time</label>
                <input
                  type="time"
                  value={rescheduleTime}
                  onChange={(e) => setRescheduleTime(e.target.value)}
                  className="form-input"
                  style={{ width: '100%' }}
                />
              </div>
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '4px', gap: '10px' }}>
              <button
                type="button"
                onClick={() => {
                  const target = selectedPost;
                  setSelectedPost(null);
                  onOpenInComposer(target);
                }}
                className="btn-secondary"
              >
                <span>Open Full Editor</span>
              </button>
              <button type="submit" className="btn-primary">
                <span>Save New Time</span>
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
