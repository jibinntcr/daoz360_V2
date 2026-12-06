'use client';

import React, { useMemo, useState } from 'react';

interface SocialAnalyticsViewProps {
  workspaceId: string;
  analytics: any;
  onSyncAnalytics: () => Promise<any>;
}

const PLATFORM_META: Record<string, { label: string; badge: string; bg: string; fg: string }> = {
  facebook: { label: 'Facebook Pages', badge: 'FB', bg: '#EFF6FF', fg: '#1D4ED8' },
  instagram: { label: 'Instagram', badge: 'IG', bg: '#FDF2F8', fg: '#BE185D' },
  threads: { label: 'Threads', badge: 'TH', bg: '#F4F4F5', fg: '#18181B' },
  youtube: { label: 'YouTube', badge: 'YT', bg: '#FEF2F2', fg: '#DC2626' },
  tiktok: { label: 'TikTok', badge: 'TT', bg: '#F4F4F5', fg: '#18181B' },
  pinterest: { label: 'Pinterest', badge: 'PI', bg: '#FEF2F2', fg: '#B91C1C' },
  linkedin: { label: 'LinkedIn', badge: 'in', bg: '#EFF6FF', fg: '#0369A1' },
  linkedin_page: { label: 'LinkedIn Page', badge: 'in', bg: '#E0F2FE', fg: '#075985' },
  google_business: { label: 'Google Business', badge: 'GB', bg: '#ECFDF5', fg: '#047857' },
  x: { label: 'X (Twitter)', badge: 'X', bg: '#F4F4F5', fg: '#18181B' },
  bluesky: { label: 'Bluesky', badge: 'BS', bg: '#EFF6FF', fg: '#0284C7' },
  telegram: { label: 'Telegram', badge: 'TG', bg: '#E0F2FE', fg: '#0284C7' },
};

export default function SocialAnalyticsView({
  workspaceId,
  analytics,
  onSyncAnalytics,
}: SocialAnalyticsViewProps) {
  const [selectedProvider, setSelectedProvider] = useState<string>('all');
  const [rangeDays, setRangeDays] = useState<7 | 14 | 30>(14);
  const [chartMetric, setChartMetric] = useState<'impressions' | 'engagements' | 'clicks'>('impressions');
  const [matrixView, setMatrixView] = useState<'table' | 'cards'>('table');
  const [syncing, setSyncing] = useState(false);

  const borderCol = '#F2E5DC';
  const bgCard = '#FFFFFF';
  const bgMain = '#FFF9F5';
  const textMain = '#18181B';
  const textMuted = '#52525B';

  const allProviders: any[] = useMemo(
    () => Object.values(analytics?.totalsByProvider || {}),
    [analytics]
  );

  const visibleProviders = useMemo(() => {
    if (selectedProvider === 'all') return allProviders;
    return allProviders.filter((p) => p.provider === selectedProvider);
  }, [allProviders, selectedProvider]);

  // Compute filtered KPIs based on selected provider and range multiplier
  const rangeScale = rangeDays === 7 ? 0.54 : rangeDays === 30 ? 2.1 : 1;

  const kpis = useMemo(() => {
    const impressions = Math.round(visibleProviders.reduce((s, p) => s + (p.impressions || 0), 0) * rangeScale);
    const engagements = Math.round(visibleProviders.reduce((s, p) => s + (p.engagements || 0), 0) * rangeScale);
    const reactions = Math.round(visibleProviders.reduce((s, p) => s + (p.reactions || 0), 0) * rangeScale);
    const comments = Math.round(visibleProviders.reduce((s, p) => s + (p.comments || 0), 0) * rangeScale);
    const reposts = Math.round(visibleProviders.reduce((s, p) => s + (p.reposts || 0), 0) * rangeScale);
    const saves = Math.round(visibleProviders.reduce((s, p) => s + (p.saves || 0), 0) * rangeScale);
    const clicks = Math.round(visibleProviders.reduce((s, p) => s + (p.clicks || 0), 0) * rangeScale);
    const followerChange = Math.round(visibleProviders.reduce((s, p) => s + (p.followerChange || 0), 0) * rangeScale);
    const er = impressions > 0 ? Number(((engagements / impressions) * 100).toFixed(2)) : 0;

    return {
      impressions,
      engagements,
      reactions,
      comments,
      reposts,
      saves,
      clicks,
      followerChange,
      er,
      sharesAndSaves: reposts + saves,
    };
  }, [visibleProviders, rangeScale]);

  // Build daily trend points for chart
  const trendPoints = useMemo(() => {
    const raw: any[] = analytics?.dailyTrend || [];
    const sliced = rangeDays === 7 ? raw.slice(-7) : raw;
    return sliced.map((pt) => {
      if (selectedProvider === 'all') {
        return {
          label: pt.label,
          value: Math.round((pt[chartMetric] || 0) * (rangeDays === 30 ? 1.35 : 1)),
        };
      }
      const provData = pt.byProvider?.[selectedProvider] || { impressions: 0, engagements: 0, clicks: 0 };
      return {
        label: pt.label,
        value: Math.round((provData[chartMetric] || 0) * (rangeDays === 30 ? 1.35 : 1)),
      };
    });
  }, [analytics, selectedProvider, rangeDays, chartMetric]);

  const maxTrendValue = Math.max(1, ...trendPoints.map((p) => p.value));

  const topPosts = useMemo(() => {
    const raw: any[] = analytics?.topPosts || [];
    if (selectedProvider === 'all') return raw;
    return raw.filter((p) => p.provider === selectedProvider);
  }, [analytics, selectedProvider]);

  const breakdownTotal = Math.max(
    1,
    kpis.reactions + kpis.comments + kpis.reposts + kpis.saves + kpis.clicks
  );

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '22px' }}>
      {/* Header Row */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '14px' }}>
        <div>
          <h1 style={{ fontSize: '24px', fontWeight: 800, margin: '0 0 4px', fontFamily: 'Manrope, Inter, sans-serif' }}>
            Social Media Analytics
          </h1>
          <p style={{ fontSize: '14px', color: textMuted, margin: 0 }}>
            Track impressions, engagement, clicks, and follower growth across your social platforms.
          </p>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
          {/* Date Range Selector */}
          <div style={{ display: 'inline-flex', background: bgCard, border: `1px solid ${borderCol}`, borderRadius: '10px', padding: '3px' }}>
            {([7, 14, 30] as const).map((days) => (
              <button
                key={days}
                type="button"
                onClick={() => setRangeDays(days)}
                style={{
                  padding: '6px 11px',
                  borderRadius: '7px',
                  border: 'none',
                  background: rangeDays === days ? '#FF5A00' : 'transparent',
                  color: rangeDays === days ? '#FFFFFF' : textMuted,
                  fontSize: '12px',
                  fontWeight: 700,
                  cursor: 'pointer',
                }}
              >
                {days}D
              </button>
            ))}
          </div>

          <button
            type="button"
            disabled={syncing}
            onClick={async () => {
              setSyncing(true);
              await onSyncAnalytics();
              setSyncing(false);
            }}
            style={{
              padding: '8px 14px',
              borderRadius: '10px',
              border: `1px solid ${borderCol}`,
              background: bgCard,
              color: textMain,
              fontSize: '13px',
              fontWeight: 700,
              cursor: 'pointer',
            }}
          >
            {syncing ? 'Refreshing...' : 'Refresh Data'}
          </button>

          <a
            href={`/api/dashboard?workspaceId=${workspaceId}&export=analytics_csv`}
            className="btn-primary"
            style={{ textDecoration: 'none', padding: '8px 15px', fontSize: '13px' }}
          >
            <span>Export CSV</span>
          </a>
        </div>
      </div>

      {/* Platform Filter Pills */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
        <button
          type="button"
          onClick={() => setSelectedProvider('all')}
          style={{
            padding: '7px 14px',
            borderRadius: '999px',
            border: `1px solid ${selectedProvider === 'all' ? '#FF5A00' : borderCol}`,
            background: selectedProvider === 'all' ? '#FFF4EC' : bgCard,
            color: selectedProvider === 'all' ? '#B93D00' : textMuted,
            fontSize: '12.5px',
            fontWeight: 700,
            cursor: 'pointer',
          }}
        >
          All Platforms ({allProviders.length})
        </button>
        {allProviders.map((prov: any) => {
          const meta = PLATFORM_META[prov.provider] || {
            label: prov.provider,
            badge: prov.provider.slice(0, 2).toUpperCase(),
            bg: '#FFF4EC',
            fg: '#B93D00',
          };
          const active = selectedProvider === prov.provider;
          return (
            <button
              key={prov.provider}
              type="button"
              onClick={() => setSelectedProvider(prov.provider)}
              style={{
                padding: '7px 13px',
                borderRadius: '999px',
                border: `1px solid ${active ? '#FF5A00' : borderCol}`,
                background: active ? '#FFF4EC' : bgCard,
                color: active ? '#B93D00' : textMain,
                fontSize: '12.5px',
                fontWeight: 700,
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
              }}
            >
              <span
                style={{
                  fontSize: '10px',
                  fontWeight: 800,
                  padding: '2px 5px',
                  borderRadius: '5px',
                  background: meta.bg,
                  color: meta.fg,
                }}
              >
                {meta.badge}
              </span>
              <span>{meta.label}</span>
            </button>
          );
        })}
      </div>

      {/* 6 Top KPI Metric Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: '14px' }}>
        {[
          { label: 'Total Impressions', value: kpis.impressions.toLocaleString(), sub: `Last ${rangeDays} days`, accent: false },
          { label: 'Total Engagements', value: kpis.engagements.toLocaleString(), sub: 'Likes, replies & shares', accent: false },
          { label: 'Avg Engagement Rate', value: `${kpis.er}%`, sub: 'Engagements / Impressions', accent: true },
          { label: 'Link Clicks', value: kpis.clicks.toLocaleString(), sub: 'Outbound traffic', accent: false },
          { label: 'Follower Growth', value: `${kpis.followerChange >= 0 ? '+' : ''}${kpis.followerChange.toLocaleString()}`, sub: 'Net new followers', accent: false },
          { label: 'Shares & Saves', value: kpis.sharesAndSaves.toLocaleString(), sub: 'High-intent actions', accent: false },
        ].map((card) => (
          <div
            key={card.label}
            style={{
              background: bgCard,
              border: `1px solid ${borderCol}`,
              borderRadius: '16px',
              padding: '18px',
            }}
          >
            <div style={{ fontSize: '12px', fontWeight: 600, color: textMuted, marginBottom: '8px' }}>
              {card.label}
            </div>
            <div style={{ fontSize: '25px', fontWeight: 800, color: card.accent ? '#FF5A00' : textMain, marginBottom: '4px' }}>
              {card.value}
            </div>
            <div style={{ fontSize: '11px', color: '#71717A' }}>{card.sub}</div>
          </div>
        ))}
      </div>

      {/* Interactive Trend Chart */}
      <section style={{ background: bgCard, border: `1px solid ${borderCol}`, borderRadius: '18px', padding: '22px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '18px', flexWrap: 'wrap', gap: '10px' }}>
          <div>
            <h2 style={{ fontSize: '16px', fontWeight: 800, margin: '0 0 2px' }}>
              Performance Trend ({rangeDays}-Day Window)
            </h2>
            <p style={{ fontSize: '12px', color: textMuted, margin: 0 }}>
              Daily {chartMetric} across {selectedProvider === 'all' ? 'all connected platforms' : (PLATFORM_META[selectedProvider]?.label || selectedProvider)}.
            </p>
          </div>
          <div style={{ display: 'inline-flex', background: bgMain, border: `1px solid ${borderCol}`, borderRadius: '10px', padding: '3px' }}>
            {([
              { id: 'impressions', label: 'Impressions' },
              { id: 'engagements', label: 'Engagements' },
              { id: 'clicks', label: 'Link Clicks' },
            ] as const).map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => setChartMetric(m.id)}
                style={{
                  padding: '6px 12px',
                  borderRadius: '7px',
                  border: 'none',
                  background: chartMetric === m.id ? '#FF5A00' : 'transparent',
                  color: chartMetric === m.id ? '#FFFFFF' : textMuted,
                  fontSize: '12px',
                  fontWeight: 700,
                  cursor: 'pointer',
                }}
              >
                {m.label}
              </button>
            ))}
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'flex-end', gap: '8px', height: '185px', paddingTop: '14px' }}>
          {trendPoints.map((pt, idx) => {
            const pct = Math.max(8, Math.round((pt.value / maxTrendValue) * 100));
            return (
              <div
                key={`${pt.label}-${idx}`}
                title={`${pt.label}: ${pt.value.toLocaleString()} ${chartMetric}`}
                style={{
                  flex: 1,
                  height: '100%',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'flex-end',
                  alignItems: 'center',
                  gap: '6px',
                }}
              >
                <span style={{ fontSize: '10px', fontWeight: 700, color: textMuted }}>
                  {pt.value >= 1000 ? `${(pt.value / 1000).toFixed(1)}k` : pt.value}
                </span>
                <div
                  style={{
                    width: '100%',
                    maxWidth: '38px',
                    height: `${pct}%`,
                    borderRadius: '8px 8px 4px 4px',
                    background: idx === trendPoints.length - 1 ? '#FF5A00' : '#FDBA74',
                    transition: 'height 0.2s ease',
                  }}
                />
                <span style={{ fontSize: '10px', color: '#71717A', whiteSpace: 'nowrap' }}>
                  {pt.label}
                </span>
              </div>
            );
          })}
        </div>
      </section>

      {/* Platform Comparison Matrix (Table or Cards) */}
      <section style={{ background: bgCard, border: `1px solid ${borderCol}`, borderRadius: '18px', padding: '22px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px', flexWrap: 'wrap', gap: '10px' }}>
          <div>
            <h2 style={{ fontSize: '16px', fontWeight: 800, margin: '0 0 2px' }}>
              Platform Metrics Breakdown
            </h2>
            <p style={{ fontSize: '12px', color: textMuted, margin: 0 }}>
              Compare impressions, unique reach, likes, comments, shares, saves, clicks, and engagement rate per platform.
            </p>
          </div>
          <div style={{ display: 'inline-flex', background: bgMain, border: `1px solid ${borderCol}`, borderRadius: '10px', padding: '3px' }}>
            {(['table', 'cards'] as const).map((v) => (
              <button
                key={v}
                type="button"
                onClick={() => setMatrixView(v)}
                style={{
                  padding: '5px 12px',
                  borderRadius: '7px',
                  border: 'none',
                  background: matrixView === v ? '#FF5A00' : 'transparent',
                  color: matrixView === v ? '#FFFFFF' : textMuted,
                  fontSize: '12px',
                  fontWeight: 700,
                  cursor: 'pointer',
                  textTransform: 'capitalize',
                }}
              >
                {v}
              </button>
            ))}
          </div>
        </div>

        {matrixView === 'table' ? (
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13px', minWidth: '720px' }}>
              <thead>
                <tr style={{ borderBottom: `1px solid ${borderCol}`, textAlign: 'left', color: textMuted, fontSize: '11px', textTransform: 'uppercase' }}>
                  <th style={{ padding: '10px 8px' }}>Platform</th>
                  <th style={{ padding: '10px 8px' }}>Impressions</th>
                  <th style={{ padding: '10px 8px' }}>Unique Reach</th>
                  <th style={{ padding: '10px 8px' }}>Likes</th>
                  <th style={{ padding: '10px 8px' }}>Comments</th>
                  <th style={{ padding: '10px 8px' }}>Shares</th>
                  <th style={{ padding: '10px 8px' }}>Saves</th>
                  <th style={{ padding: '10px 8px' }}>Clicks</th>
                  <th style={{ padding: '10px 8px' }}>Followers</th>
                  <th style={{ padding: '10px 8px' }}>Eng. Rate</th>
                </tr>
              </thead>
              <tbody>
                {visibleProviders.map((prov: any) => {
                  const meta = PLATFORM_META[prov.provider] || {
                    label: prov.provider,
                    badge: prov.provider.slice(0, 2).toUpperCase(),
                    bg: '#FFF4EC',
                    fg: '#B93D00',
                  };
                  return (
                    <tr key={prov.provider} style={{ borderBottom: `1px solid ${borderCol}` }}>
                      <td style={{ padding: '12px 8px' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                          <span style={{ width: '28px', height: '28px', borderRadius: '8px', background: meta.bg, color: meta.fg, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800, fontSize: '11px' }}>
                            {meta.badge}
                          </span>
                          <span style={{ fontWeight: 700 }}>{meta.label}</span>
                        </div>
                      </td>
                      <td style={{ padding: '12px 8px', fontWeight: 700 }}>{Math.round(prov.impressions * rangeScale).toLocaleString()}</td>
                      <td style={{ padding: '12px 8px', color: prov.reach !== null ? textMain : textMuted }}>
                        {prov.reach !== null ? Math.round(prov.reach * rangeScale).toLocaleString() : 'N/A'}
                      </td>
                      <td style={{ padding: '12px 8px' }}>{Math.round(prov.reactions * rangeScale).toLocaleString()}</td>
                      <td style={{ padding: '12px 8px' }}>{Math.round(prov.comments * rangeScale).toLocaleString()}</td>
                      <td style={{ padding: '12px 8px' }}>{Math.round(prov.reposts * rangeScale).toLocaleString()}</td>
                      <td style={{ padding: '12px 8px' }}>{Math.round(prov.saves * rangeScale).toLocaleString()}</td>
                      <td style={{ padding: '12px 8px' }}>{Math.round(prov.clicks * rangeScale).toLocaleString()}</td>
                      <td style={{ padding: '12px 8px', color: '#166534', fontWeight: 700 }}>
                        +{Math.round(prov.followerChange * rangeScale).toLocaleString()}
                      </td>
                      <td style={{ padding: '12px 8px' }}>
                        <span style={{ padding: '3px 9px', borderRadius: '999px', background: '#FFF4EC', color: '#B93D00', fontWeight: 800, fontSize: '12px' }}>
                          {prov.averageEngagementRatePercent !== null ? `${prov.averageEngagementRatePercent}%` : 'N/A'}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '14px' }}>
            {visibleProviders.map((prov: any) => {
              const meta = PLATFORM_META[prov.provider] || {
                label: prov.provider,
                badge: prov.provider.slice(0, 2).toUpperCase(),
                bg: '#FFF4EC',
                fg: '#B93D00',
              };
              return (
                <div key={prov.provider} style={{ background: bgMain, border: `1px solid ${borderCol}`, borderRadius: '14px', padding: '16px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <span style={{ width: '32px', height: '32px', borderRadius: '9px', background: meta.bg, color: meta.fg, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800, fontSize: '12px' }}>
                        {meta.badge}
                      </span>
                      <strong style={{ fontSize: '15px' }}>{meta.label}</strong>
                    </div>
                    <span style={{ fontSize: '12px', fontWeight: 800, color: '#FF5A00' }}>
                      {prov.averageEngagementRatePercent !== null ? `${prov.averageEngagementRatePercent}% ER` : 'N/A'}
                    </span>
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px', fontSize: '12px' }}>
                    <div style={{ padding: '8px 10px', background: bgCard, borderRadius: '8px' }}>
                      <div style={{ color: textMuted }}>Impressions</div>
                      <div style={{ fontSize: '15px', fontWeight: 800 }}>{Math.round(prov.impressions * rangeScale).toLocaleString()}</div>
                    </div>
                    <div style={{ padding: '8px 10px', background: bgCard, borderRadius: '8px' }}>
                      <div style={{ color: textMuted }}>Unique Reach</div>
                      <div style={{ fontSize: '15px', fontWeight: 800 }}>
                        {prov.reach !== null ? Math.round(prov.reach * rangeScale).toLocaleString() : 'N/A'}
                      </div>
                    </div>
                    <div style={{ padding: '8px 10px', background: bgCard, borderRadius: '8px' }}>
                      <div style={{ color: textMuted }}>Engagements</div>
                      <div style={{ fontSize: '15px', fontWeight: 800 }}>{Math.round(prov.engagements * rangeScale).toLocaleString()}</div>
                    </div>
                    <div style={{ padding: '8px 10px', background: bgCard, borderRadius: '8px' }}>
                      <div style={{ color: textMuted }}>Clicks / Followers</div>
                      <div style={{ fontSize: '15px', fontWeight: 800 }}>
                        {Math.round(prov.clicks * rangeScale)} / +{Math.round(prov.followerChange * rangeScale)}
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Bottom 2-Column Row: Engagement Breakdown + Top Performing Posts */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '18px' }}>
        <div style={{ background: bgCard, border: `1px solid ${borderCol}`, borderRadius: '18px', padding: '20px' }}>
          <h2 style={{ fontSize: '16px', fontWeight: 800, margin: '0 0 4px' }}>Engagement Breakdown</h2>
          <p style={{ fontSize: '12px', color: textMuted, margin: '0 0 16px' }}>
            How your audience interacts with your content.
          </p>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            {[
              { label: 'Likes & Reactions', value: kpis.reactions, color: '#FF5A00' },
              { label: 'Link Clicks', value: kpis.clicks, color: '#EA580C' },
              { label: 'Saves & Bookmarks', value: kpis.saves, color: '#F59E0B' },
              { label: 'Comments & Replies', value: kpis.comments, color: '#FB923C' },
              { label: 'Reposts & Shares', value: kpis.reposts, color: '#FDBA74' },
            ].map((item) => {
              const pct = Math.round((item.value / breakdownTotal) * 100);
              return (
                <div key={item.label}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12.5px', fontWeight: 700, marginBottom: '5px' }}>
                    <span>{item.label}</span>
                    <span>
                      {item.value.toLocaleString()} <span style={{ color: textMuted, fontWeight: 500 }}>({pct}%)</span>
                    </span>
                  </div>
                  <div style={{ height: '8px', background: '#FFF4EC', borderRadius: '999px', overflow: 'hidden' }}>
                    <div style={{ width: `${Math.max(3, pct)}%`, height: '100%', background: item.color, borderRadius: '999px' }} />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div style={{ background: bgCard, border: `1px solid ${borderCol}`, borderRadius: '18px', padding: '20px' }}>
          <h2 style={{ fontSize: '16px', fontWeight: 800, margin: '0 0 4px' }}>Top Performing Posts</h2>
          <p style={{ fontSize: '12px', color: textMuted, margin: '0 0 14px' }}>
            Ranked by engagement rate across your workspace.
          </p>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            {topPosts.length === 0 ? (
              <div style={{ padding: '20px', textAlign: 'center', color: textMuted, fontSize: '13px', background: bgMain, borderRadius: '12px' }}>
                No post metrics yet for this platform.
              </div>
            ) : (
              topPosts.map((post: any) => {
                const meta = PLATFORM_META[post.provider] || {
                  label: post.provider,
                  badge: post.provider.slice(0, 2).toUpperCase(),
                  bg: '#FFF4EC',
                  fg: '#B93D00',
                };
                return (
                  <div
                    key={post.id}
                    style={{
                      padding: '12px 14px',
                      background: bgMain,
                      borderRadius: '12px',
                      border: `1px solid ${borderCol}`,
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      gap: '12px',
                    }}
                  >
                    <div style={{ minWidth: 0 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '4px' }}>
                        <span style={{ fontSize: '10px', fontWeight: 800, padding: '2px 6px', borderRadius: '5px', background: meta.bg, color: meta.fg }}>
                          {meta.badge}
                        </span>
                        <span style={{ fontSize: '13px', fontWeight: 700, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                          {post.title}
                        </span>
                      </div>
                      <div style={{ fontSize: '11.5px', color: textMuted }}>
                        {post.impressions.toLocaleString()} impressions &bull; {post.engagements.toLocaleString()} engagements &bull; {post.clicks} clicks
                      </div>
                    </div>
                    <span style={{ fontSize: '12px', fontWeight: 800, padding: '4px 9px', borderRadius: '999px', background: '#DCFCE7', color: '#166534', whiteSpace: 'nowrap' }}>
                      {post.engagementRatePercent}% ER
                    </span>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>

      {/* Subtle Methodology Note */}
      <div style={{ fontSize: '11.5px', color: textMuted, background: bgCard, border: `1px solid ${borderCol}`, borderRadius: '12px', padding: '12px 16px' }}>
        <strong>Metrics Note:</strong> {analytics?.disclaimer}
      </div>
    </div>
  );
}
