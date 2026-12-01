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

const CATEGORY_LABELS: Record<string, string> = {
  social: 'Social Networks (9)',
  media_design: 'Media & Design (4)',
  ai_assist: 'AI Assist (1)',
  url_shortener: 'URL Shorteners (3)',
};

type AdminViewMode = 'service' | 'quick_ref' | 'workspaces';

export default function PlatformAdminConsole() {
  const router = useRouter();
  const [data, setData] = useState<any>(null);
  const [viewMode, setViewMode] = useState<AdminViewMode>('workspaces');
  const [selectedServiceId, setSelectedServiceId] = useState<string>('facebook');
  const [formCreds, setFormCreds] = useState<Record<string, string>>({});
  const [formActive, setFormActive] = useState<boolean>(false);
  const [showSecrets, setShowSecrets] = useState<Record<string, boolean>>({});
  const [loading, setLoading] = useState<boolean>(true);
  const [saving, setSaving] = useState<boolean>(false);
  const [error, setError] = useState<string>('');
  const [toast, setToast] = useState<string>('');
  const [copiedKey, setCopiedKey] = useState<string>('');

  // Create Client Workspace form state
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

  const bgPage = '#FFF9F5';
  const bgSidebar = '#FFFFFF';
  const bgCard = '#FFFFFF';
  const bgSoft = '#FFF4EC';
  const borderCol = '#F2E5DC';
  const textMain = '#18181B';
  const textSub = '#52525B';
  const textMuted = '#71717A';
  const brandOrange = '#FF5A00';
  const brandDeep = '#B93D00';

  const fetchAdminData = useCallback(async (keepSelectedId?: string) => {
    setLoading(true);
    try {
      const res = await fetch('/api/admin');
      if (res.status === 401 || res.status === 403) {
        setError('Platform Administrator authentication is required to access /admin.');
        setLoading(false);
        return;
      }
      const json = await res.json();
      if (!json.ok) {
        setError(json.error || 'Failed to load Admin Console');
      } else {
        setData(json);
        setError('');
        const targetId = keepSelectedId || selectedServiceId;
        const found = (json.services || []).find((s: ServiceItem) => s.id === targetId) || json.services?.[0];
        if (found) {
          setSelectedServiceId(found.id);
          setFormCreds({ ...found.credentials });
          setFormActive(Boolean(found.active));
        }
      }
    } catch {
      setError('Failed to connect to Admin API');
    }
    setLoading(false);
  }, [selectedServiceId]);

  useEffect(() => {
    fetchAdminData('facebook');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function selectService(svc: ServiceItem) {
    setViewMode('service');
    setSelectedServiceId(svc.id);
    setFormCreds({ ...svc.credentials });
    setFormActive(Boolean(svc.active));
    setShowSecrets({});
    setToast('');
  }

  async function handleSaveService(e: React.FormEvent) {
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
          action: 'save_service_config',
          serviceId: selectedServiceId,
          active: formActive,
          credentials: formCreds,
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        setToast(`Error: ${json.error || 'Could not save service configuration'}`);
      } else {
        setToast(`Saved ${selectedService?.name} configuration (${formActive ? 'Active' : 'Inactive'}).`);
        await fetchAdminData(selectedServiceId);
      }
    } catch {
      setToast('Network error while saving.');
    }
    setSaving(false);
  }

  async function handleGenerateBlueskyKey() {
    if (!data) return;
    try {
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
        setToast('Generated new ES256 Private Key for Bluesky. Click Save to store it.');
      }
    } catch {
      setToast('Failed to generate private key.');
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
        setToast(`Error: ${json.error || 'Could not create client workspace'}`);
      } else {
        setToast(`Created client workspace "${newWsName}" on the ${newPlanId.toUpperCase()} plan!`);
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
    updates: { planId?: string; status?: string; billingInterval?: string; currency?: string }
  ) {
    if (!data) return;
    try {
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
      if (!res.ok || !json.ok) {
        setToast(`Error: ${json.error || 'Could not update workspace'}`);
      } else {
        setToast('Updated client workspace plan & entitlements.');
        await fetchAdminData();
      }
    } catch {
      setToast('Network error updating workspace.');
    }
  }

  async function handleOpenClientWorkspace(workspaceId: string) {
    // Ensure admin membership exists and switch session to this workspace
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
          <div style={{ fontSize: '18px', fontWeight: 800, marginBottom: '6px' }}>Loading DAOZ360 Admin Console...</div>
          <div style={{ fontSize: '13px', color: textSub }}>Loading Client Workspaces &amp; 17 Service Integrations</div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: bgPage, padding: '24px' }}>
        <div className="card-base" style={{ maxWidth: '460px', width: '100%', background: bgCard, border: `1px solid ${borderCol}`, borderRadius: '20px', padding: '32px', textAlign: 'center' }}>
          <div style={{ display: 'inline-block', padding: '5px 12px', borderRadius: '999px', background: bgSoft, color: brandDeep, fontSize: '12px', fontWeight: 700, marginBottom: '12px' }}>
            DAOZ360 Admin Console
          </div>
          <h1 style={{ fontSize: '22px', fontWeight: 800, margin: '0 0 10px' }}>Administrator Sign-In Required</h1>
          <p style={{ fontSize: '14px', color: textSub, marginBottom: '22px' }}>{error}</p>
          <div style={{ display: 'flex', gap: '10px', justifyContent: 'center' }}>
            <Link href="/login" className="btn-primary" style={{ textDecoration: 'none' }}>
              <span>1-Click Admin Sign In</span>
            </Link>
            <Link href="/dashboard" className="btn-secondary" style={{ textDecoration: 'none' }}>
              <span>Client Workspace</span>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const services: ServiceItem[] = data.services || [];
  const workspaces: any[] = data.workspaces || [];
  const selectedService = services.find((s) => s.id === selectedServiceId) || services[0];
  const categories: Array<'social' | 'media_design' | 'ai_assist' | 'url_shortener'> = [
    'social',
    'media_design',
    'ai_assist',
    'url_shortener',
  ];

  return (
    <div style={{ minHeight: '100vh', display: 'flex', background: bgPage, color: textMain, fontFamily: 'Inter, sans-serif' }}>
      {/* Left Sidebar — Client Workspaces + Configuration → Services */}
      <aside style={{ width: '290px', background: bgSidebar, borderRight: `1px solid ${borderCol}`, display: 'flex', flexDirection: 'column', justifyContent: 'space-between', padding: '20px 14px', flexShrink: 0, overflowY: 'auto', maxHeight: '100vh', position: 'sticky', top: 0 }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '4px 8px 16px', borderBottom: `1px solid ${borderCol}`, marginBottom: '14px' }}>
            <Link href="/" style={{ textDecoration: 'none', display: 'flex', alignItems: 'center' }}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/assets/logo-daoz360-transparent.png" alt="DAOZ360" width={135} height={27} />
            </Link>
            <span style={{ fontSize: '10px', fontWeight: 800, padding: '3px 9px', borderRadius: '999px', background: bgSoft, color: brandDeep, border: '1px solid #FFD8BE', textTransform: 'uppercase' }}>
              Admin
            </span>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', marginBottom: '16px' }}>
            <button
              type="button"
              onClick={() => setViewMode('workspaces')}
              style={{
                width: '100%',
                textAlign: 'left',
                padding: '10px 12px',
                borderRadius: '10px',
                border: viewMode === 'workspaces' ? `1px solid ${brandOrange}` : `1px solid ${borderCol}`,
                background: viewMode === 'workspaces' ? bgSoft : bgPage,
                color: viewMode === 'workspaces' ? brandDeep : textMain,
                fontWeight: 700,
                fontSize: '12px',
                cursor: 'pointer',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
              }}
            >
              <span>🏢 Client Workspaces &amp; Plans</span>
              <span style={{ fontSize: '11px', color: brandDeep }}>{workspaces.length}</span>
            </button>

            <button
              type="button"
              onClick={() => setViewMode('quick_ref')}
              style={{
                width: '100%',
                textAlign: 'left',
                padding: '10px 12px',
                borderRadius: '10px',
                border: viewMode === 'quick_ref' ? `1px solid ${brandOrange}` : `1px solid ${borderCol}`,
                background: viewMode === 'quick_ref' ? bgSoft : bgPage,
                color: viewMode === 'quick_ref' ? brandDeep : textMain,
                fontWeight: 700,
                fontSize: '12px',
                cursor: 'pointer',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
              }}
            >
              <span>📋 All 17 Services Reference</span>
              <span style={{ fontSize: '11px', color: brandDeep }}>{data.summary.activeCount}/{data.summary.totalServices}</span>
            </button>
          </div>

          <div style={{ fontSize: '11px', fontWeight: 800, color: textMain, padding: '0 8px 8px', borderBottom: `1px solid ${borderCol}`, marginBottom: '12px' }}>
            Configuration &rarr; Services
          </div>

          {categories.map((cat) => {
            const items = services.filter((s) => s.category === cat);
            return (
              <div key={cat} style={{ marginBottom: '14px' }}>
                <div style={{ fontSize: '10px', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.07em', color: textMuted, padding: '0 10px', marginBottom: '6px' }}>
                  {CATEGORY_LABELS[cat]}
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '3px' }}>
                  {items.map((svc) => {
                    const isSelected = viewMode === 'service' && selectedServiceId === svc.id;
                    return (
                      <button
                        key={svc.id}
                        type="button"
                        onClick={() => selectService(svc)}
                        style={{
                          textAlign: 'left',
                          padding: '9px 12px',
                          borderRadius: '10px',
                          border: isSelected ? '1px solid #FFD8BE' : '1px solid transparent',
                          background: isSelected ? bgSoft : 'transparent',
                          color: isSelected ? brandDeep : textSub,
                          fontWeight: isSelected ? 700 : 500,
                          fontSize: '13px',
                          cursor: 'pointer',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                        }}
                      >
                        <span>{svc.shortName}</span>
                        <span
                          title={svc.active ? 'Active' : svc.configured ? 'Configured (Inactive)' : 'Not configured'}
                          style={{
                            width: '8px',
                            height: '8px',
                            borderRadius: '50%',
                            background: svc.active ? '#16A34A' : svc.configured ? '#F59E0B' : '#D4D4D8',
                            display: 'inline-block',
                          }}
                        />
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>

        <div style={{ borderTop: `1px solid ${borderCol}`, paddingTop: '14px', marginTop: '10px', fontSize: '12px' }}>
          <div style={{ fontWeight: 700, color: textMain }}>{data.adminUser.name}</div>
          <div style={{ color: textMuted, marginBottom: '10px' }}>{data.adminUser.email}</div>
          <div style={{ display: 'flex', gap: '8px' }}>
            <Link
              href="/dashboard"
              className="btn-primary"
              style={{ flex: 1, textAlign: 'center', padding: '8px 10px', fontSize: '12px', textDecoration: 'none', justifyContent: 'center' }}
            >
              <span>Client Workspace</span>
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
              style={{ padding: '8px 10px', borderRadius: '999px', border: `1px solid ${borderCol}`, background: '#FFFFFF', color: '#DC2626', cursor: 'pointer', fontWeight: 600, fontSize: '12px' }}
            >
              Exit
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div style={{ flex: 1, padding: '28px 36px', overflowY: 'auto' }}>
        <header style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '22px', flexWrap: 'wrap', gap: '14px', background: bgCard, padding: '18px 24px', borderRadius: '18px', border: `1px solid ${borderCol}` }}>
          <div>
            <div style={{ fontSize: '11px', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.06em', color: brandDeep, marginBottom: '4px' }}>
              {viewMode === 'workspaces'
                ? 'Admin Console → Client Workspaces & Plan Management'
                : 'Admin Console → Configuration → Services'}
            </div>
            <h1 style={{ fontSize: '23px', fontWeight: 800, margin: 0, color: textMain, fontFamily: 'Manrope, Inter, sans-serif' }}>
              {viewMode === 'workspaces'
                ? 'Create Client Workspaces & Assign Plans'
                : viewMode === 'quick_ref'
                ? 'Quick Reference — All 17 Platform & Third-Party Services'
                : selectedService?.name}
            </h1>
          </div>
          <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
            <span style={{ fontSize: '12px', fontWeight: 700, padding: '6px 12px', borderRadius: '999px', background: bgSoft, color: brandDeep }}>
              Workspaces: {workspaces.length} &bull; Active Services: {data.summary.activeCount}/{data.summary.totalServices}
            </span>
            <Link href="/dashboard" className="btn-secondary" style={{ textDecoration: 'none', padding: '9px 14px', fontSize: '13px' }}>
              <span>Open Client Workspace &rarr;</span>
            </Link>
          </div>
        </header>

        {toast && (
          <div role="status" style={{ padding: '12px 16px', background: bgSoft, border: `1px solid ${brandOrange}`, borderRadius: '12px', color: brandDeep, fontSize: '13px', fontWeight: 600, marginBottom: '20px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span>{toast}</span>
            <button type="button" onClick={() => setToast('')} style={{ background: 'transparent', border: 'none', color: brandDeep, cursor: 'pointer', fontSize: '18px' }}>&times;</button>
          </div>
        )}

        {/* VIEW 1: CLIENT WORKSPACES & PLAN ASSIGNMENT */}
        {viewMode === 'workspaces' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
            {/* Create Client Workspace Card */}
            <div className="card-base" style={{ background: bgCard, border: `1px solid ${borderCol}`, borderRadius: '18px', padding: '24px' }}>
              <h2 style={{ fontSize: '17px', fontWeight: 800, margin: '0 0 6px', color: textMain }}>
                + Create New Client Workspace
              </h2>
              <p style={{ fontSize: '13px', color: textSub, marginTop: 0, marginBottom: '18px' }}>
                Provision an isolated client workspace, assign a subscription plan (Starter, Growth, Agency, or Custom), and jump straight into it to connect their social channels.
              </p>

              <form onSubmit={handleCreateClientWorkspace}>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: '14px', marginBottom: '14px' }}>
                  <div>
                    <label style={{ display: 'block', fontSize: '12px', fontWeight: 700, marginBottom: '5px' }}>
                      Client Workspace Name *
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Horizon Media Agency"
                      value={newWsName}
                      onChange={(e) => setNewWsName(e.target.value)}
                      className="form-input"
                      style={{ width: '100%' }}
                    />
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: '12px', fontWeight: 700, marginBottom: '5px' }}>
                      Client Owner Name *
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Priya Nair"
                      value={newOwnerName}
                      onChange={(e) => setNewOwnerName(e.target.value)}
                      className="form-input"
                      style={{ width: '100%' }}
                    />
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: '12px', fontWeight: 700, marginBottom: '5px' }}>
                      Client Owner Email *
                    </label>
                    <input
                      type="email"
                      required
                      placeholder="priya@horizonmedia.in"
                      value={newOwnerEmail}
                      onChange={(e) => setNewOwnerEmail(e.target.value)}
                      className="form-input"
                      style={{ width: '100%' }}
                    />
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: '12px', fontWeight: 700, marginBottom: '5px' }}>
                      Initial Client Password
                    </label>
                    <input
                      type="text"
                      value={newOwnerPassword}
                      onChange={(e) => setNewOwnerPassword(e.target.value)}
                      className="form-input"
                      style={{ width: '100%' }}
                    />
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '14px', marginBottom: '16px' }}>
                  <div>
                    <label style={{ display: 'block', fontSize: '12px', fontWeight: 700, marginBottom: '5px' }}>
                      Assigned Plan Tier
                    </label>
                    <select
                      value={newPlanId}
                      onChange={(e) => setNewPlanId(e.target.value as any)}
                      className="form-input"
                      style={{ width: '100%' }}
                    >
                      <option value="starter">Starter — 5 accounts, 1 seat, 300 deliveries/mo (₹999 / $19)</option>
                      <option value="growth">Growth — 15 accounts, 3 seats, 1,500 deliveries/mo (₹2,499 / $49)</option>
                      <option value="agency">Agency — 40 accounts, 10 seats, 5,000 deliveries/mo (₹5,999 / $99)</option>
                      <option value="custom">Custom Package — Custom account/seat/delivery limits</option>
                    </select>
                  </div>

                  <div>
                    <label style={{ display: 'block', fontSize: '12px', fontWeight: 700, marginBottom: '5px' }}>
                      Billing Interval
                    </label>
                    <select
                      value={newBilling}
                      onChange={(e) => setNewBilling(e.target.value as any)}
                      className="form-input"
                      style={{ width: '100%' }}
                    >
                      <option value="monthly">Monthly</option>
                      <option value="yearly">Yearly (Save 2 months)</option>
                    </select>
                  </div>

                  <div>
                    <label style={{ display: 'block', fontSize: '12px', fontWeight: 700, marginBottom: '5px' }}>
                      Regional Currency
                    </label>
                    <select
                      value={newCurrency}
                      onChange={(e) => setNewCurrency(e.target.value as any)}
                      className="form-input"
                      style={{ width: '100%' }}
                    >
                      <option value="INR">INR (₹)</option>
                      <option value="USD">USD ($)</option>
                    </select>
                  </div>
                </div>

                {newPlanId === 'custom' && (
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '12px', padding: '14px', background: bgPage, borderRadius: '12px', border: `1px solid ${borderCol}`, marginBottom: '16px' }}>
                    <div>
                      <label style={{ display: 'block', fontSize: '11px', fontWeight: 700, marginBottom: '4px' }}>Custom Connected Accounts</label>
                      <input type="number" min={1} value={customAccounts} onChange={(e) => setCustomAccounts(Number(e.target.value))} className="form-input" style={{ width: '100%' }} />
                    </div>
                    <div>
                      <label style={{ display: 'block', fontSize: '11px', fontWeight: 700, marginBottom: '4px' }}>Custom User Seats</label>
                      <input type="number" min={1} value={customUsers} onChange={(e) => setCustomUsers(Number(e.target.value))} className="form-input" style={{ width: '100%' }} />
                    </div>
                    <div>
                      <label style={{ display: 'block', fontSize: '11px', fontWeight: 700, marginBottom: '4px' }}>Custom Monthly Deliveries</label>
                      <input type="number" min={100} value={customDeliveries} onChange={(e) => setCustomDeliveries(Number(e.target.value))} className="form-input" style={{ width: '100%' }} />
                    </div>
                  </div>
                )}

                <button type="submit" disabled={saving} className="btn-primary" style={{ padding: '11px 22px', fontSize: '14px' }}>
                  <span>{saving ? 'Creating Workspace...' : '+ Create Client Workspace & Assign Plan'}</span>
                </button>
              </form>
            </div>

            {/* Existing Client Workspaces Table */}
            <div className="card-base" style={{ background: bgCard, border: `1px solid ${borderCol}`, borderRadius: '18px', padding: '24px' }}>
              <h2 style={{ fontSize: '17px', fontWeight: 800, margin: '0 0 14px', color: textMain }}>
                All Client Workspaces ({workspaces.length})
              </h2>
              <div style={{ overflowX: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13px' }}>
                  <thead>
                    <tr style={{ borderBottom: `1px solid ${borderCol}`, textAlign: 'left', color: textSub }}>
                      <th style={{ padding: '12px 10px' }}>Workspace &amp; Owner</th>
                      <th style={{ padding: '12px 10px' }}>Assigned Plan</th>
                      <th style={{ padding: '12px 10px' }}>Plan Entitlements</th>
                      <th style={{ padding: '12px 10px' }}>Connected Accounts</th>
                      <th style={{ padding: '12px 10px' }}>Status</th>
                      <th style={{ padding: '12px 10px' }}>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {workspaces.map((ws: any) => (
                      <tr key={ws._id} style={{ borderBottom: `1px solid ${borderCol}` }}>
                        <td style={{ padding: '12px 10px' }}>
                          <div style={{ fontWeight: 700, color: textMain }}>{ws.name}</div>
                          <div style={{ fontSize: '12px', color: textSub }}>
                            Owner: {ws.ownerName} ({ws.ownerEmail})
                          </div>
                          <div style={{ fontSize: '11px', color: textMuted }}>/{ws.slug} &bull; {ws.billingInterval} ({ws.currency})</div>
                        </td>
                        <td style={{ padding: '12px 10px' }}>
                          <select
                            value={ws.planId}
                            onChange={(e) =>
                              handleUpdateWorkspacePlan(ws._id, { planId: e.target.value })
                            }
                            className="form-input"
                            style={{ padding: '6px 10px', fontSize: '12px', fontWeight: 700 }}
                          >
                            <option value="starter">Starter (5 acc / 1 seat)</option>
                            <option value="growth">Growth (15 acc / 3 seats)</option>
                            <option value="agency">Agency (40 acc / 10 seats)</option>
                            <option value="custom">Custom Package</option>
                          </select>
                        </td>
                        <td style={{ padding: '12px 10px', color: textSub, fontSize: '12px' }}>
                          <strong>{ws.limits?.accounts}</strong> accounts &bull; <strong>{ws.limits?.users}</strong> seats<br />
                          <strong>{ws.limits?.deliveriesPerMonth?.toLocaleString()}</strong> deliveries/mo
                        </td>
                        <td style={{ padding: '12px 10px', fontWeight: 700, color: brandDeep }}>
                          {ws.connectedAccountsCount} / {ws.limits?.accounts}
                        </td>
                        <td style={{ padding: '12px 10px' }}>
                          <span style={{
                            padding: '4px 10px',
                            borderRadius: '999px',
                            fontSize: '11px',
                            fontWeight: 700,
                            background: ws.status === 'active' ? '#DCFCE7' : '#FEE2E2',
                            color: ws.status === 'active' ? '#166534' : '#991B1B',
                          }}>
                            {ws.status}
                          </span>
                        </td>
                        <td style={{ padding: '12px 10px' }}>
                          <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                            <button
                              type="button"
                              onClick={() => handleOpenClientWorkspace(ws._id)}
                              className="btn-primary"
                              style={{ padding: '6px 12px', fontSize: '12px' }}
                            >
                              <span>Connect Accounts &rarr;</span>
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                handleUpdateWorkspacePlan(ws._id, {
                                  status: ws.status === 'active' ? 'suspended' : 'active',
                                })
                              }
                              className="btn-secondary"
                              style={{ padding: '6px 10px', fontSize: '12px' }}
                            >
                              <span>{ws.status === 'active' ? 'Suspend' : 'Activate'}</span>
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* VIEW 2: QUICK REFERENCE TABLE */}
        {viewMode === 'quick_ref' && (
          <div className="card-base" style={{ background: bgCard, border: `1px solid ${borderCol}`, borderRadius: '18px', padding: '24px' }}>
            <p style={{ fontSize: '13px', color: textSub, marginTop: 0, marginBottom: '18px' }}>
              Click any service row to configure its credentials, copy its exact OAuth callback URL, and view step-by-step developer portal instructions.
            </p>
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13px' }}>
                <thead>
                  <tr style={{ borderBottom: `1px solid ${borderCol}`, textAlign: 'left', color: textSub }}>
                    <th style={{ padding: '12px 10px' }}>Service</th>
                    <th style={{ padding: '12px 10px' }}>Credentials Needed</th>
                    <th style={{ padding: '12px 10px' }}>Developer Portal</th>
                    <th style={{ padding: '12px 10px' }}>Status</th>
                    <th style={{ padding: '12px 10px' }}>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {services.map((svc) => (
                    <tr key={svc.id} style={{ borderBottom: `1px solid ${borderCol}` }}>
                      <td style={{ padding: '12px 10px', fontWeight: 700, color: textMain }}>{svc.name}</td>
                      <td style={{ padding: '12px 10px', color: textSub }}>
                        {svc.fields.map((f) => f.label).join(', ')}
                      </td>
                      <td style={{ padding: '12px 10px' }}>
                        <a href={svc.portalUrl} target="_blank" rel="noopener noreferrer" style={{ color: brandOrange, fontWeight: 600, textDecoration: 'none' }}>
                          {svc.portalLabel} &nearr;
                        </a>
                      </td>
                      <td style={{ padding: '12px 10px' }}>
                        <span style={{
                          padding: '4px 10px',
                          borderRadius: '999px',
                          fontSize: '11px',
                          fontWeight: 700,
                          background: svc.active ? '#DCFCE7' : svc.configured ? '#FEF3C7' : '#F4F4F5',
                          color: svc.active ? '#166534' : svc.configured ? '#92400E' : textSub,
                        }}>
                          {svc.active ? 'Active' : svc.configured ? 'Saved (Inactive)' : 'Not Configured'}
                        </span>
                      </td>
                      <td style={{ padding: '12px 10px' }}>
                        <button
                          type="button"
                          onClick={() => selectService(svc)}
                          className="btn-secondary"
                          style={{ padding: '6px 12px', fontSize: '12px' }}
                        >
                          <span>Configure &amp; Guide</span>
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* VIEW 3: INDIVIDUAL SERVICE CONFIGURATION + DETAILED DEVELOPER GUIDE */}
        {viewMode === 'service' && selectedService && (
          <div style={{ display: 'grid', gridTemplateColumns: '1.05fr 1fr', gap: '22px', alignItems: 'start' }}>
            {/* LEFT COLUMN: CREDENTIAL FORM & CALLBACK URLS */}
            <div className="card-base" style={{ background: bgCard, border: `1px solid ${borderCol}`, borderRadius: '18px', padding: '24px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
                <h2 style={{ fontSize: '17px', fontWeight: 800, margin: 0, color: textMain }}>
                  Service Credentials
                </h2>
                <span style={{
                  fontSize: '11px',
                  fontWeight: 700,
                  padding: '4px 10px',
                  borderRadius: '999px',
                  background: selectedService.active ? '#DCFCE7' : bgSoft,
                  color: selectedService.active ? '#166534' : brandDeep,
                }}>
                  {selectedService.active ? '● Active' : '○ Inactive'}
                </span>
              </div>
              <p style={{ fontSize: '13px', color: textSub, marginTop: 0, marginBottom: '18px' }}>
                {selectedService.description}
              </p>

              {/* OAuth Callback URLs Box */}
              {selectedService.resolvedCallbacks.length > 0 && (
                <div style={{ padding: '14px', background: bgPage, borderRadius: '12px', border: `1px solid ${borderCol}`, marginBottom: '20px' }}>
                  <div style={{ fontSize: '11px', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.05em', color: brandDeep, marginBottom: '8px' }}>
                    Exact OAuth Redirect / Callback URL(s)
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                    {selectedService.resolvedCallbacks.map((cb) => (
                      <div key={cb.url} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px', background: '#FFFFFF', padding: '8px 10px', borderRadius: '8px', border: `1px solid ${borderCol}` }}>
                        <div style={{ overflow: 'hidden' }}>
                          <div style={{ fontSize: '11px', fontWeight: 700, color: textSub }}>{cb.label}</div>
                          <code style={{ fontSize: '11px', color: brandDeep, wordBreak: 'break-all' }}>{cb.url}</code>
                        </div>
                        <button
                          type="button"
                          onClick={() => copyText(cb.url, cb.url)}
                          style={{ padding: '5px 10px', borderRadius: '6px', border: `1px solid ${borderCol}`, background: bgSoft, color: brandDeep, fontSize: '11px', fontWeight: 700, cursor: 'pointer', flexShrink: 0 }}
                        >
                          {copiedKey === cb.url ? 'Copied ✓' : 'Copy'}
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <form onSubmit={handleSaveService}>
                {selectedService.fields.map((field) => (
                  <div key={field.key} style={{ marginBottom: '16px' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
                      <label htmlFor={`svc-field-${field.key}`} style={{ fontSize: '13px', fontWeight: 700, color: textMain }}>
                        {field.label} {field.required && <span style={{ color: brandOrange }}>*</span>}
                      </label>
                      {field.type === 'password' && (
                        <button
                          type="button"
                          onClick={() => setShowSecrets((prev) => ({ ...prev, [field.key]: !prev[field.key] }))}
                          style={{ background: 'transparent', border: 'none', color: brandDeep, fontSize: '11px', fontWeight: 600, cursor: 'pointer' }}
                        >
                          {showSecrets[field.key] ? 'Hide' : 'Show'}
                        </button>
                      )}
                      {field.canGenerateKey && (
                        <button
                          type="button"
                          onClick={handleGenerateBlueskyKey}
                          style={{ padding: '4px 10px', borderRadius: '6px', border: `1px solid ${brandOrange}`, background: bgSoft, color: brandDeep, fontSize: '11px', fontWeight: 700, cursor: 'pointer' }}
                        >
                          ⚡ Generate New Private Key
                        </button>
                      )}
                    </div>

                    {field.type === 'select' ? (
                      <select
                        id={`svc-field-${field.key}`}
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
                        id={`svc-field-${field.key}`}
                        rows={4}
                        value={formCreds[field.key] || ''}
                        onChange={(e) => setFormCreds((prev) => ({ ...prev, [field.key]: e.target.value }))}
                        placeholder={field.placeholder}
                        className="form-input"
                        style={{ width: '100%', fontFamily: 'monospace', fontSize: '12px' }}
                      />
                    ) : (
                      <input
                        id={`svc-field-${field.key}`}
                        type={field.type === 'password' && !showSecrets[field.key] ? 'password' : 'text'}
                        value={formCreds[field.key] || ''}
                        onChange={(e) => setFormCreds((prev) => ({ ...prev, [field.key]: e.target.value }))}
                        placeholder={field.placeholder}
                        className="form-input"
                        style={{ width: '100%' }}
                      />
                    )}
                    <div style={{ fontSize: '11px', color: textMuted, marginTop: '4px' }}>
                      {field.description}
                    </div>
                  </div>
                ))}

                <div style={{ padding: '14px', background: bgPage, borderRadius: '12px', border: `1px solid ${borderCol}`, marginBottom: '18px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <label style={{ display: 'flex', alignItems: 'center', gap: '10px', cursor: 'pointer', fontWeight: 700, fontSize: '14px' }}>
                    <input
                      type="checkbox"
                      checked={formActive}
                      onChange={(e) => setFormActive(e.target.checked)}
                      style={{ width: '18px', height: '18px', accentColor: brandOrange }}
                    />
                    <span>Active (Enable this service for Client Workspaces)</span>
                  </label>
                </div>

                <button
                  type="submit"
                  disabled={saving}
                  className="btn-primary"
                  style={{ width: '100%', justifyContent: 'center', padding: '12px 18px', fontSize: '14px' }}
                >
                  <span>{saving ? 'Saving Configuration...' : `Save ${selectedService.shortName} Configuration`}</span>
                </button>
              </form>
            </div>

            {/* RIGHT COLUMN: DETAILED DEVELOPER ACCOUNT SETUP GUIDE */}
            <div className="card-base" style={{ background: bgCard, border: `1px solid ${borderCol}`, borderRadius: '18px', padding: '24px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px', flexWrap: 'wrap', gap: '8px' }}>
                <h2 style={{ fontSize: '17px', fontWeight: 800, margin: 0, color: textMain }}>
                  Detailed Setup Guide — How to Connect {selectedService.shortName}
                </h2>
                <a
                  href={selectedService.portalUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  style={{ fontSize: '12px', fontWeight: 700, color: brandOrange, textDecoration: 'none', padding: '5px 10px', borderRadius: '8px', background: bgSoft }}
                >
                  Open Developer Portal &nearr;
                </a>
              </div>

              <div style={{ marginBottom: '18px', border: `1px solid ${borderCol}`, borderRadius: '12px', overflow: 'hidden' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '12px' }}>
                  <thead>
                    <tr style={{ background: bgPage, borderBottom: `1px solid ${borderCol}`, textAlign: 'left', color: textSub }}>
                      <th style={{ padding: '9px 12px' }}>Credential</th>
                      <th style={{ padding: '9px 12px' }}>Where Used in DAOZ360</th>
                    </tr>
                  </thead>
                  <tbody>
                    {selectedService.fields.map((f) => (
                      <tr key={f.key} style={{ borderBottom: `1px solid ${borderCol}` }}>
                        <td style={{ padding: '9px 12px', fontWeight: 700, color: textMain }}>{f.label}</td>
                        <td style={{ padding: '9px 12px', color: textSub }}>{f.description}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div style={{ marginBottom: '18px' }}>
                <h3 style={{ fontSize: '13px', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.04em', color: brandDeep, margin: '0 0 10px' }}>
                  Step-by-Step Developer Instructions
                </h3>
                <ol style={{ margin: 0, paddingLeft: '20px', fontSize: '13px', lineHeight: 1.7, color: textSub }}>
                  {selectedService.setupSteps.map((step, idx) => (
                    <li key={idx} style={{ marginBottom: '6px' }}>{step}</li>
                  ))}
                </ol>
              </div>

              {selectedService.scopes && selectedService.scopes.length > 0 && (
                <div style={{ marginBottom: '18px' }}>
                  <h3 style={{ fontSize: '12px', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.04em', color: textSub, margin: '0 0 8px' }}>
                    Required OAuth Scopes / Permissions
                  </h3>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                    {selectedService.scopes.map((sc) => (
                      <span key={sc} style={{ padding: '4px 9px', borderRadius: '6px', background: bgPage, border: `1px solid ${borderCol}`, fontFamily: 'monospace', fontSize: '11px', color: brandDeep }}>
                        {sc}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {selectedService.notes && selectedService.notes.length > 0 && (
                <div style={{ padding: '14px 16px', background: bgSoft, borderRadius: '12px', border: '1px solid #FFD8BE', fontSize: '12px', color: brandDeep, lineHeight: 1.6 }}>
                  <div style={{ fontWeight: 800, marginBottom: '4px' }}>Important Notes:</div>
                  {selectedService.notes.map((n, i) => (
                    <div key={i} style={{ marginBottom: '4px' }}>&bull; {n}</div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
