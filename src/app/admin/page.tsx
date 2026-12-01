'use client';

import React, { useEffect, useState, useCallback } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';

interface ServiceItem {
  id: string;
  name: string;
  shortName: string;
  category: 'social' | 'media_design' | 'ai_assist' | 'url_shortener';
  description: string;
  portalUrl: string;
  portalLabel: string;
  fields: Array<{
    key: string;
    label: string;
    type: 'text' | 'password' | 'select' | 'textarea';
    required: boolean;
    placeholder: string;
    description: string;
    options?: Array<{ value: string; label: string }>;
    canGenerateKey?: boolean;
  }>;
  setupSteps: string[];
  notes: string[];
  scopes?: string[];
  active: boolean;
  configured: boolean;
  credentials: Record<string, string>;
  updatedAt: string | null;
  resolvedCallbacks: Array<{ label: string; url: string }>;
}

const PLAN_LABELS: Record<string, string> = {
  starter: 'Starter · 5 Accounts · 1 Seat',
  growth: 'Growth · 15 Accounts · 3 Seats',
  agency: 'Agency · 40 Accounts · 10 Seats',
  custom: 'Custom Package',
};

export default function PlatformAdminConsole() {
  const router = useRouter();
  const [data, setData] = useState<any>(null);
  const [activeTab, setActiveTab] = useState<'workspaces' | 'platforms'>('workspaces');
  const [selectedServiceId, setSelectedServiceId] = useState<string | null>(null);
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [showCreateModal, setShowCreateModal] = useState<boolean>(false);

  // Service config form state
  const [formCreds, setFormCreds] = useState<Record<string, string>>({});
  const [formActive, setFormActive] = useState<boolean>(false);
  const [showSecrets, setShowSecrets] = useState<Record<string, boolean>>({});

  // Create Client Workspace state
  const [newWsName, setNewWsName] = useState<string>('');
  const [newOwnerName, setNewOwnerName] = useState<string>('');
  const [newOwnerEmail, setNewOwnerEmail] = useState<string>('');
  const [newOwnerPassword, setNewOwnerPassword] = useState<string>('Client!2026');
  const [newPlanId, setNewPlanId] = useState<'starter' | 'growth' | 'agency' | 'custom'>('growth');
  const [newBilling, setNewBilling] = useState<'monthly' | 'yearly'>('monthly');
  const [newCurrency, setNewCurrency] = useState<'INR' | 'USD'>('INR');
  const [customAccounts, setCustomAccounts] = useState<number>(60);
  const [customUsers, setCustomUsers] = useState<number>(15);
  const [customDeliveries, setCustomDeliveries] = useState<number>(10000);

  const [loading, setLoading] = useState<boolean>(true);
  const [saving, setSaving] = useState<boolean>(false);
  const [error, setError] = useState<string>('');
  const [toast, setToast] = useState<string>('');
  const [copiedKey, setCopiedKey] = useState<string>('');

  // Warm Ceramic & Sculptural Orange DAOZ360 Palette
  const bgPage = '#FFF9F5';
  const bgCard = '#FFFFFF';
  const bgSoft = '#FFF4EC';
  const borderCol = '#F2E5DC';
  const textMain = '#18181B';
  const textSub = '#52525B';
  const textMuted = '#71717A';
  const brandOrange = '#FF5A00';
  const brandDeep = '#B93D00';

  const fetchAdminData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/admin');
      if (res.status === 401 || res.status === 403) {
        setError('Please sign in as an Administrator to access the Admin Console.');
        setLoading(false);
        return;
      }
      const json = await res.json();
      if (!json.ok) {
        setError(json.error || 'Could not load Admin Console');
      } else {
        setData(json);
        setError('');
      }
    } catch {
      setError('Could not connect to server');
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    fetchAdminData();
  }, [fetchAdminData]);

  function openServiceDetail(svc: ServiceItem) {
    setSelectedServiceId(svc.id);
    setFormCreds({ ...svc.credentials });
    setFormActive(Boolean(svc.active));
    setShowSecrets({});
    setToast('');
  }

  async function handleSaveService(e: React.FormEvent) {
    e.preventDefault();
    if (!data || !selectedServiceId) return;
    setSaving(true);
    try {
      const res = await fetch('/api/admin', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-CSRF-TOKEN': data.csrfToken || '',
        },
        body: JSON.stringify({
          action: 'save_service_config',
          serviceId: selectedServiceId,
          active: formActive,
          credentials: formCreds,
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        setToast(`Error: ${json.error || 'Could not save'}`);
      } else {
        setToast(`Saved! ${selectedService?.name} is now ${formActive ? 'Active' : 'Saved (Inactive)'}.`);
        await fetchAdminData();
      }
    } catch {
      setToast('Network error while saving.');
    }
    setSaving(false);
  }

  async function handleGenerateBlueskyKey() {
    if (!data) return;
    const res = await fetch('/api/admin', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-CSRF-TOKEN': data.csrfToken || '',
      },
      body: JSON.stringify({ action: 'generate_bluesky_key' }),
    });
    const json = await res.json();
    if (json.ok && json.privateKey) {
      setFormCreds((prev) => ({ ...prev, private_key: json.privateKey }));
      setToast('Private key generated! Turn on Active and click Save.');
    }
  }

  async function handleCreateClientWorkspace(e: React.FormEvent) {
    e.preventDefault();
    if (!data) return;
    setSaving(true);
    try {
      const res = await fetch('/api/admin', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-CSRF-TOKEN': data.csrfToken || '',
        },
        body: JSON.stringify({
          action: 'create_client_workspace',
          workspaceName: newWsName,
          ownerName: newOwnerName,
          ownerEmail: newOwnerEmail,
          ownerPassword: newOwnerPassword,
          planId: newPlanId,
          billingInterval: newBilling,
          currency: newCurrency,
          customLimits:
            newPlanId === 'custom'
              ? { accounts: customAccounts, users: customUsers, deliveriesPerMonth: customDeliveries }
              : undefined,
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        setToast(`Error: ${json.error || 'Could not create workspace'}`);
      } else {
        setToast(`Workspace "${newWsName}" created on the ${newPlanId.toUpperCase()} plan!`);
        setShowCreateModal(false);
        setNewWsName('');
        setNewOwnerName('');
        setNewOwnerEmail('');
        await fetchAdminData();
      }
    } catch {
      setToast('Network error while creating workspace.');
    }
    setSaving(false);
  }

  async function handleUpdateWorkspacePlan(
    workspaceId: string,
    updates: { planId?: string; status?: string }
  ) {
    if (!data) return;
    const res = await fetch('/api/admin', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-CSRF-TOKEN': data.csrfToken || '',
      },
      body: JSON.stringify({
        action: 'update_workspace_plan',
        workspaceId,
        ...updates,
      }),
    });
    const json = await res.json();
    if (res.ok && json.ok) {
      setToast('Workspace updated successfully.');
      await fetchAdminData();
    }
  }

  async function handleOpenClientWorkspace(workspaceId: string) {
    await handleUpdateWorkspacePlan(workspaceId, {});
    await fetch('/api/auth', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'switch_workspace', workspaceId }),
    });
    router.push('/dashboard');
  }

  function copyText(text: string, id: string) {
    navigator.clipboard?.writeText(text);
    setCopiedKey(id);
    setTimeout(() => setCopiedKey(''), 1800);
  }

  if (loading && !data) {
    return (
      <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: bgPage, color: textMain }}>
        <div style={{ textAlign: 'center' }}>
          <div style={{ fontSize: '18px', fontWeight: 800, marginBottom: '6px' }}>Loading DAOZ360 Admin...</div>
          <div style={{ fontSize: '13px', color: textSub }}>Getting workspaces and platforms ready</div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: bgPage, padding: '24px' }}>
        <div className="card-base" style={{ maxWidth: '420px', width: '100%', background: bgCard, border: `1px solid ${borderCol}`, borderRadius: '20px', padding: '32px', textAlign: 'center' }}>
          <h1 style={{ fontSize: '22px', fontWeight: 800, margin: '0 0 10px' }}>Admin Sign-In Required</h1>
          <p style={{ fontSize: '14px', color: textSub, marginBottom: '22px' }}>{error}</p>
          <Link href="/login" className="btn-primary" style={{ textDecoration: 'none', width: '100%', justifyContent: 'center' }}>
            <span>Go to 1-Click Sign In</span>
          </Link>
        </div>
      </div>
    );
  }

  const services: ServiceItem[] = data.services || [];
  const workspaces: any[] = data.workspaces || [];
  const selectedService = selectedServiceId
    ? services.find((s) => s.id === selectedServiceId) || null
    : null;

  const filteredServices = services.filter((svc) => {
    const matchCat = categoryFilter === 'all' || svc.category === categoryFilter;
    const matchSearch =
      !searchQuery.trim() ||
      svc.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      svc.description.toLowerCase().includes(searchQuery.toLowerCase());
    return matchCat && matchSearch;
  });

  return (
    <div style={{ minHeight: '100vh', background: bgPage, color: textMain, fontFamily: 'Inter, sans-serif' }}>
      {/* Simple, Clean Top Navigation Bar */}
      <header style={{ background: bgCard, borderBottom: `1px solid ${borderCol}`, position: 'sticky', top: 0, zIndex: 40 }}>
        <div style={{ maxWidth: '1160px', margin: '0 auto', padding: '14px 24px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '14px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
            <Link href="/" style={{ display: 'flex', alignItems: 'center', textDecoration: 'none' }}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/assets/logo-daoz360-transparent.png" alt="DAOZ360" width={132} height={26} />
            </Link>
            <span style={{ fontSize: '11px', fontWeight: 800, padding: '3px 10px', borderRadius: '999px', background: bgSoft, color: brandDeep, border: '1px solid #FFD8BE' }}>
              Admin Panel
            </span>
          </div>

          {/* Just 2 Clear Main Tabs */}
          <nav style={{ display: 'flex', gap: '8px', background: bgPage, padding: '4px', borderRadius: '999px', border: `1px solid ${borderCol}` }}>
            <button
              type="button"
              onClick={() => {
                setActiveTab('workspaces');
                setSelectedServiceId(null);
              }}
              style={{
                padding: '8px 18px',
                borderRadius: '999px',
                border: 'none',
                background: activeTab === 'workspaces' ? brandOrange : 'transparent',
                color: activeTab === 'workspaces' ? '#FFFFFF' : textSub,
                fontWeight: 700,
                fontSize: '13px',
                cursor: 'pointer',
              }}
            >
              1. Client Workspaces ({workspaces.length})
            </button>
            <button
              type="button"
              onClick={() => {
                setActiveTab('platforms');
                setSelectedServiceId(null);
              }}
              style={{
                padding: '8px 18px',
                borderRadius: '999px',
                border: 'none',
                background: activeTab === 'platforms' ? brandOrange : 'transparent',
                color: activeTab === 'platforms' ? '#FFFFFF' : textSub,
                fontWeight: 700,
                fontSize: '13px',
                cursor: 'pointer',
              }}
            >
              2. Platform Connections ({data.summary.activeCount}/{data.summary.totalServices})
            </button>
          </nav>

          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <Link href="/dashboard" className="btn-secondary" style={{ textDecoration: 'none', padding: '8px 14px', fontSize: '12px' }}>
              <span>Client View &rarr;</span>
            </Link>
            <button
              type="button"
              onClick={async () => {
                await fetch('/api/auth', {
                  method: 'POST',
                  headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify({ action: 'logout' }),
                });
                router.push('/login');
              }}
              style={{ padding: '8px 12px', borderRadius: '999px', border: `1px solid ${borderCol}`, background: '#FFFFFF', color: '#DC2626', fontSize: '12px', fontWeight: 600, cursor: 'pointer' }}
            >
              Sign Out
            </button>
          </div>
        </div>
      </header>

      {/* Main Centered Container */}
      <main style={{ maxWidth: '1160px', margin: '0 auto', padding: '32px 24px 64px' }}>
        {toast && (
          <div role="status" style={{ padding: '14px 18px', background: bgSoft, border: `1px solid ${brandOrange}`, borderRadius: '14px', color: brandDeep, fontSize: '14px', fontWeight: 600, marginBottom: '22px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span>✓ {toast}</span>
            <button type="button" onClick={() => setToast('')} style={{ background: 'transparent', border: 'none', color: brandDeep, cursor: 'pointer', fontSize: '18px' }}>&times;</button>
          </div>
        )}

        {/* ============================================================
            TAB 1: CLIENT WORKSPACES & PLANS (Simple Card Grid)
           ============================================================ */}
        {activeTab === 'workspaces' && (
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px', flexWrap: 'wrap', gap: '14px' }}>
              <div>
                <h1 style={{ fontSize: '26px', fontWeight: 800, margin: '0 0 6px', fontFamily: 'Manrope, Inter, sans-serif' }}>
                  Client Workspaces
                </h1>
                <p style={{ fontSize: '14px', color: textSub, margin: 0 }}>
                  Create a workspace for each client, choose their plan, and click Connect Accounts to link their social pages.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowCreateModal(true)}
                className="btn-primary"
                style={{ padding: '12px 22px', fontSize: '14px' }}
              >
                <span>+ New Client Workspace</span>
              </button>
            </div>

            {/* Clean Workspace Cards Grid */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(340px, 1fr))', gap: '18px' }}>
              {workspaces.map((ws: any) => (
                <div
                  key={ws._id}
                  className="card-base"
                  style={{
                    background: bgCard,
                    border: `1px solid ${borderCol}`,
                    borderRadius: '18px',
                    padding: '22px',
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'space-between',
                    gap: '16px',
                  }}
                >
                  <div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '10px', marginBottom: '10px' }}>
                      <div>
                        <h2 style={{ fontSize: '18px', fontWeight: 800, margin: '0 0 4px', color: textMain }}>
                          {ws.name}
                        </h2>
                        <div style={{ fontSize: '13px', color: textSub }}>
                          {ws.ownerName} &bull; {ws.ownerEmail}
                        </div>
                      </div>
                      <span
                        style={{
                          padding: '4px 10px',
                          borderRadius: '999px',
                          fontSize: '11px',
                          fontWeight: 700,
                          background: ws.status === 'active' ? '#DCFCE7' : '#FEE2E2',
                          color: ws.status === 'active' ? '#166534' : '#991B1B',
                        }}
                      >
                        {ws.status === 'active' ? 'Active' : 'Suspended'}
                      </span>
                    </div>

                    {/* Simple Usage Strip */}
                    <div style={{ display: 'flex', gap: '10px', marginBottom: '14px' }}>
                      <div style={{ flex: 1, padding: '10px 12px', background: bgPage, borderRadius: '10px', border: `1px solid ${borderCol}` }}>
                        <div style={{ fontSize: '11px', color: textMuted, fontWeight: 600 }}>Connected Accounts</div>
                        <div style={{ fontSize: '16px', fontWeight: 800, color: brandDeep }}>
                          {ws.connectedAccountsCount} / {ws.limits?.accounts}
                        </div>
                      </div>
                      <div style={{ flex: 1, padding: '10px 12px', background: bgPage, borderRadius: '10px', border: `1px solid ${borderCol}` }}>
                        <div style={{ fontSize: '11px', color: textMuted, fontWeight: 600 }}>Team Seats</div>
                        <div style={{ fontSize: '16px', fontWeight: 800, color: textMain }}>
                          {ws.memberCount} / {ws.limits?.users}
                        </div>
                      </div>
                    </div>

                    {/* Simple Plan Dropdown */}
                    <div>
                      <label style={{ display: 'block', fontSize: '12px', fontWeight: 700, color: textSub, marginBottom: '6px' }}>
                        Assigned Plan
                      </label>
                      <select
                        value={ws.planId}
                        onChange={(e) => handleUpdateWorkspacePlan(ws._id, { planId: e.target.value })}
                        className="form-input"
                        style={{ width: '100%', fontSize: '13px', fontWeight: 600 }}
                      >
                        <option value="starter">{PLAN_LABELS.starter}</option>
                        <option value="growth">{PLAN_LABELS.growth}</option>
                        <option value="agency">{PLAN_LABELS.agency}</option>
                        <option value="custom">{PLAN_LABELS.custom}</option>
                      </select>
                    </div>
                  </div>

                  {/* Action Buttons */}
                  <div style={{ display: 'flex', gap: '10px', paddingTop: '10px', borderTop: `1px solid ${borderCol}` }}>
                    <button
                      type="button"
                      onClick={() => handleOpenClientWorkspace(ws._id)}
                      className="btn-primary"
                      style={{ flex: 1, justifyContent: 'center', padding: '10px 14px', fontSize: '13px' }}
                    >
                      <span>Open &amp; Connect Accounts &rarr;</span>
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        handleUpdateWorkspacePlan(ws._id, {
                          status: ws.status === 'active' ? 'suspended' : 'active',
                        })
                      }
                      className="btn-secondary"
                      style={{ padding: '10px 14px', fontSize: '12px' }}
                    >
                      <span>{ws.status === 'active' ? 'Pause' : 'Activate'}</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ============================================================
            TAB 2: PLATFORM CONNECTIONS (17 SERVICES)
           ============================================================ */}
        {activeTab === 'platforms' && !selectedService && (
          <div>
            <div style={{ marginBottom: '22px' }}>
              <h1 style={{ fontSize: '26px', fontWeight: 800, margin: '0 0 6px', fontFamily: 'Manrope, Inter, sans-serif' }}>
                Platform Connections &amp; Setup Guides
              </h1>
              <p style={{ fontSize: '14px', color: textSub, margin: 0 }}>
                Click any platform below to paste your API keys, copy the callback URL, and follow the step-by-step setup guide.
              </p>
            </div>

            {/* Filter Pills + Simple Search */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px', marginBottom: '22px' }}>
              <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                {[
                  { id: 'all', label: 'All (17)' },
                  { id: 'social', label: 'Social Networks (9)' },
                  { id: 'media_design', label: 'Media & Design (4)' },
                  { id: 'ai_assist', label: 'AI Assist (1)' },
                  { id: 'url_shortener', label: 'URL Shorteners (3)' },
                ].map((cat) => (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setCategoryFilter(cat.id)}
                    style={{
                      padding: '8px 14px',
                      borderRadius: '999px',
                      border: categoryFilter === cat.id ? `1px solid ${brandOrange}` : `1px solid ${borderCol}`,
                      background: categoryFilter === cat.id ? bgSoft : bgCard,
                      color: categoryFilter === cat.id ? brandDeep : textSub,
                      fontWeight: 700,
                      fontSize: '12px',
                      cursor: 'pointer',
                    }}
                  >
                    {cat.label}
                  </button>
                ))}
              </div>

              <input
                type="search"
                placeholder="Search platforms (e.g. Facebook, TikTok, OpenAI)..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="form-input"
                style={{ minWidth: '260px', fontSize: '13px' }}
              />
            </div>

            {/* Clean 3-Column Platform Cards */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(310px, 1fr))', gap: '16px' }}>
              {filteredServices.map((svc) => (
                <div
                  key={svc.id}
                  onClick={() => openServiceDetail(svc)}
                  className="card-base"
                  style={{
                    background: bgCard,
                    border: `1px solid ${svc.active ? '#BBF7D0' : borderCol}`,
                    borderRadius: '16px',
                    padding: '20px',
                    cursor: 'pointer',
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'space-between',
                    gap: '14px',
                  }}
                >
                  <div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                      <h3 style={{ fontSize: '16px', fontWeight: 800, margin: 0, color: textMain }}>
                        {svc.name}
                      </h3>
                      <span
                        style={{
                          padding: '3px 10px',
                          borderRadius: '999px',
                          fontSize: '11px',
                          fontWeight: 700,
                          background: svc.active ? '#DCFCE7' : svc.configured ? '#FEF3C7' : '#F4F4F5',
                          color: svc.active ? '#166534' : svc.configured ? '#92400E' : textMuted,
                        }}
                      >
                        {svc.active ? '● Active' : svc.configured ? 'Saved' : 'Not Set Up'}
                      </span>
                    </div>
                    <p style={{ fontSize: '13px', color: textSub, margin: 0, lineHeight: 1.5 }}>
                      {svc.description}
                    </p>
                  </div>

                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingTop: '10px', borderTop: `1px solid ${borderCol}` }}>
                    <span style={{ fontSize: '11px', color: textMuted }}>
                      Needs: {svc.fields.filter((f) => f.required).map((f) => f.label.split(' ')[0]).join(', ')}
                    </span>
                    <span style={{ fontSize: '13px', fontWeight: 700, color: brandOrange }}>
                      Configure &rarr;
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ============================================================
            FOCUSED SINGLE-PLATFORM SETUP VIEW (Clean 2-Step Screen)
           ============================================================ */}
        {activeTab === 'platforms' && selectedService && (
          <div>
            <button
              type="button"
              onClick={() => setSelectedServiceId(null)}
              className="btn-secondary"
              style={{ marginBottom: '20px', padding: '8px 16px', fontSize: '13px' }}
            >
              <span>&larr; Back to All 17 Platforms</span>
            </button>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '24px', alignItems: 'start' }}>
              {/* STEP 1: ENTER CREDENTIALS */}
              <div className="card-base" style={{ background: bgCard, border: `1px solid ${borderCol}`, borderRadius: '18px', padding: '26px' }}>
                <div style={{ fontSize: '11px', fontWeight: 800, color: brandOrange, textTransform: 'uppercase', marginBottom: '4px' }}>
                  Step 1 of 2
                </div>
                <h2 style={{ fontSize: '21px', fontWeight: 800, margin: '0 0 6px' }}>
                  Connect {selectedService.name}
                </h2>
                <p style={{ fontSize: '13px', color: textSub, margin: '0 0 20px' }}>
                  {selectedService.description}
                </p>

                {selectedService.resolvedCallbacks.length > 0 && (
                  <div style={{ padding: '14px', background: bgPage, borderRadius: '12px', border: `1px solid ${borderCol}`, marginBottom: '20px' }}>
                    <div style={{ fontSize: '12px', fontWeight: 700, color: brandDeep, marginBottom: '8px' }}>
                      Copy this Callback URL into your {selectedService.shortName} Developer App:
                    </div>
                    {selectedService.resolvedCallbacks.map((cb) => (
                      <div key={cb.url} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px', background: '#FFFFFF', padding: '8px 10px', borderRadius: '8px', border: `1px solid ${borderCol}`, marginBottom: '6px' }}>
                        <div style={{ overflow: 'hidden' }}>
                          <div style={{ fontSize: '11px', fontWeight: 700, color: textSub }}>{cb.label}</div>
                          <code style={{ fontSize: '11px', color: brandDeep, wordBreak: 'break-all' }}>{cb.url}</code>
                        </div>
                        <button
                          type="button"
                          onClick={() => copyText(cb.url, cb.url)}
                          style={{ padding: '6px 12px', borderRadius: '6px', border: `1px solid ${borderCol}`, background: bgSoft, color: brandDeep, fontSize: '12px', fontWeight: 700, cursor: 'pointer', flexShrink: 0 }}
                        >
                          {copiedKey === cb.url ? 'Copied ✓' : 'Copy'}
                        </button>
                      </div>
                    ))}
                  </div>
                )}

                <form onSubmit={handleSaveService}>
                  {selectedService.fields.map((field) => (
                    <div key={field.key} style={{ marginBottom: '16px' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
                        <label style={{ fontSize: '13px', fontWeight: 700, color: textMain }}>
                          {field.label} {field.required && <span style={{ color: brandOrange }}>*</span>}
                        </label>
                        {field.type === 'password' && (
                          <button
                            type="button"
                            onClick={() => setShowSecrets((prev) => ({ ...prev, [field.key]: !prev[field.key] }))}
                            style={{ background: 'transparent', border: 'none', color: brandDeep, fontSize: '12px', fontWeight: 600, cursor: 'pointer' }}
                          >
                            {showSecrets[field.key] ? 'Hide' : 'Show'}
                          </button>
                        )}
                        {field.canGenerateKey && (
                          <button
                            type="button"
                            onClick={handleGenerateBlueskyKey}
                            style={{ padding: '5px 10px', borderRadius: '8px', border: `1px solid ${brandOrange}`, background: bgSoft, color: brandDeep, fontSize: '12px', fontWeight: 700, cursor: 'pointer' }}
                          >
                            ⚡ Generate Key Automatically
                          </button>
                        )}
                      </div>

                      {field.type === 'select' ? (
                        <select
                          value={formCreds[field.key] || ''}
                          onChange={(e) => setFormCreds((prev) => ({ ...prev, [field.key]: e.target.value }))}
                          className="form-input"
                          style={{ width: '100%' }}
                        >
                          {field.options?.map((opt) => (
                            <option key={opt.value} value={opt.value}>{opt.label}</option>
                          ))}
                        </select>
                      ) : field.type === 'textarea' ? (
                        <textarea
                          rows={3}
                          value={formCreds[field.key] || ''}
                          onChange={(e) => setFormCreds((prev) => ({ ...prev, [field.key]: e.target.value }))}
                          placeholder={field.placeholder}
                          className="form-input"
                          style={{ width: '100%', fontFamily: 'monospace', fontSize: '12px' }}
                        />
                      ) : (
                        <input
                          type={field.type === 'password' && !showSecrets[field.key] ? 'password' : 'text'}
                          value={formCreds[field.key] || ''}
                          onChange={(e) => setFormCreds((prev) => ({ ...prev, [field.key]: e.target.value }))}
                          placeholder={field.placeholder}
                          className="form-input"
                          style={{ width: '100%' }}
                        />
                      )}
                    </div>
                  ))}

                  <label style={{ display: 'flex', alignItems: 'center', gap: '10px', padding: '14px', background: bgPage, borderRadius: '12px', border: `1px solid ${borderCol}`, marginBottom: '18px', cursor: 'pointer', fontWeight: 700, fontSize: '14px' }}>
                    <input
                      type="checkbox"
                      checked={formActive}
                      onChange={(e) => setFormActive(e.target.checked)}
                      style={{ width: '18px', height: '18px', accentColor: brandOrange }}
                    />
                    <span>Enable {selectedService.shortName} for all Client Workspaces</span>
                  </label>

                  <button
                    type="submit"
                    disabled={saving}
                    className="btn-primary"
                    style={{ width: '100%', justifyContent: 'center', padding: '13px 18px', fontSize: '15px' }}
                  >
                    <span>{saving ? 'Saving...' : 'Save Settings'}</span>
                  </button>
                </form>
              </div>

              {/* STEP 2: SIMPLE STEP-BY-STEP GUIDE */}
              <div className="card-base" style={{ background: bgCard, border: `1px solid ${borderCol}`, borderRadius: '18px', padding: '26px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px', flexWrap: 'wrap', gap: '10px' }}>
                  <div>
                    <div style={{ fontSize: '11px', fontWeight: 800, color: brandOrange, textTransform: 'uppercase', marginBottom: '4px' }}>
                      Step 2 of 2
                    </div>
                    <h2 style={{ fontSize: '20px', fontWeight: 800, margin: 0 }}>
                      How to Get {selectedService.shortName} Keys
                    </h2>
                  </div>
                  <a
                    href={selectedService.portalUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn-secondary"
                    style={{ textDecoration: 'none', padding: '8px 14px', fontSize: '12px' }}
                  >
                    <span>Open Developer Portal &nearr;</span>
                  </a>
                </div>

                <ol style={{ margin: '0 0 18px', paddingLeft: '20px', fontSize: '14px', lineHeight: 1.75, color: textSub }}>
                  {selectedService.setupSteps.map((step, i) => (
                    <li key={i} style={{ marginBottom: '8px' }}>{step}</li>
                  ))}
                </ol>

                {selectedService.notes && selectedService.notes.length > 0 && (
                  <div style={{ padding: '14px 16px', background: bgSoft, borderRadius: '12px', border: '1px solid #FFD8BE', fontSize: '13px', color: brandDeep, lineHeight: 1.6 }}>
                    <strong>Good to know:</strong>
                    {selectedService.notes.map((n, i) => (
                      <div key={i} style={{ marginTop: '4px' }}>&bull; {n}</div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </main>

      {/* CLEAN MODAL: CREATE NEW CLIENT WORKSPACE */}
      {showCreateModal && (
        <div
          onClick={() => setShowCreateModal(false)}
          style={{ position: 'fixed', inset: 0, background: 'rgba(24, 24, 27, 0.45)', zIndex: 100, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '20px' }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="card-base"
            style={{ width: '100%', maxWidth: '540px', background: bgCard, borderRadius: '20px', padding: '28px', border: `1px solid ${borderCol}`, maxHeight: '90vh', overflowY: 'auto' }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
              <h2 style={{ fontSize: '20px', fontWeight: 800, margin: 0 }}>Create Client Workspace</h2>
              <button type="button" onClick={() => setShowCreateModal(false)} style={{ background: 'transparent', border: 'none', fontSize: '22px', cursor: 'pointer', color: textSub }}>&times;</button>
            </div>

            <form onSubmit={handleCreateClientWorkspace}>
              <div style={{ marginBottom: '14px' }}>
                <label style={{ display: 'block', fontSize: '13px', fontWeight: 700, marginBottom: '5px' }}>Workspace / Brand Name *</label>
                <input type="text" required placeholder="e.g. Horizon Media" value={newWsName} onChange={(e) => setNewWsName(e.target.value)} className="form-input" style={{ width: '100%' }} />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', marginBottom: '14px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '13px', fontWeight: 700, marginBottom: '5px' }}>Client Name *</label>
                  <input type="text" required placeholder="Priya Nair" value={newOwnerName} onChange={(e) => setNewOwnerName(e.target.value)} className="form-input" style={{ width: '100%' }} />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '13px', fontWeight: 700, marginBottom: '5px' }}>Client Email *</label>
                  <input type="email" required placeholder="priya@company.com" value={newOwnerEmail} onChange={(e) => setNewOwnerEmail(e.target.value)} className="form-input" style={{ width: '100%' }} />
                </div>
              </div>

              <div style={{ marginBottom: '14px' }}>
                <label style={{ display: 'block', fontSize: '13px', fontWeight: 700, marginBottom: '5px' }}>Initial Login Password</label>
                <input type="text" value={newOwnerPassword} onChange={(e) => setNewOwnerPassword(e.target.value)} className="form-input" style={{ width: '100%' }} />
              </div>

              <div style={{ marginBottom: '14px' }}>
                <label style={{ display: 'block', fontSize: '13px', fontWeight: 700, marginBottom: '5px' }}>Assign Plan</label>
                <select value={newPlanId} onChange={(e) => setNewPlanId(e.target.value as any)} className="form-input" style={{ width: '100%' }}>
                  <option value="starter">Starter — 5 accounts, 1 seat (₹999 / $19)</option>
                  <option value="growth">Growth — 15 accounts, 3 seats (₹2,499 / $49)</option>
                  <option value="agency">Agency — 40 accounts, 10 seats (₹5,999 / $99)</option>
                  <option value="custom">Custom Package (Set your own limits)</option>
                </select>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', marginBottom: '16px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '12px', fontWeight: 700, marginBottom: '5px' }}>Billing</label>
                  <select value={newBilling} onChange={(e) => setNewBilling(e.target.value as any)} className="form-input" style={{ width: '100%' }}>
                    <option value="monthly">Monthly</option>
                    <option value="yearly">Yearly (Save 2 months)</option>
                  </select>
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '12px', fontWeight: 700, marginBottom: '5px' }}>Currency</label>
                  <select value={newCurrency} onChange={(e) => setNewCurrency(e.target.value as any)} className="form-input" style={{ width: '100%' }}>
                    <option value="INR">INR (₹)</option>
                    <option value="USD">USD ($)</option>
                  </select>
                </div>
              </div>

              {newPlanId === 'custom' && (
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '10px', padding: '12px', background: bgPage, borderRadius: '12px', border: `1px solid ${borderCol}`, marginBottom: '16px' }}>
                  <div>
                    <label style={{ display: 'block', fontSize: '11px', fontWeight: 700, marginBottom: '4px' }}>Accounts</label>
                    <input type="number" min={1} value={customAccounts} onChange={(e) => setCustomAccounts(Number(e.target.value))} className="form-input" style={{ width: '100%' }} />
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: '11px', fontWeight: 700, marginBottom: '4px' }}>Seats</label>
                    <input type="number" min={1} value={customUsers} onChange={(e) => setCustomUsers(Number(e.target.value))} className="form-input" style={{ width: '100%' }} />
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: '11px', fontWeight: 700, marginBottom: '4px' }}>Posts/mo</label>
                    <input type="number" min={100} value={customDeliveries} onChange={(e) => setCustomDeliveries(Number(e.target.value))} className="form-input" style={{ width: '100%' }} />
                  </div>
                </div>
              )}

              <div style={{ display: 'flex', gap: '10px', justifyContent: 'flex-end' }}>
                <button type="button" onClick={() => setShowCreateModal(false)} className="btn-secondary">
                  <span>Cancel</span>
                </button>
                <button type="submit" disabled={saving} className="btn-primary">
                  <span>{saving ? 'Creating...' : 'Create Workspace'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
