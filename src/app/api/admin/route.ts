import { NextRequest, NextResponse } from 'next/server';
import crypto from 'crypto';
import {
  getAuthContextFromCookies,
  hasPlatformPermission,
  verifyCsrfAndOrigin,
  recordAuditEvent,
} from '@/lib/auth';
import { getDb } from '@/lib/db';
import {
  ADMIN_SERVICES_CATALOG,
  AdminServiceId,
  getAdminServiceById,
} from '@/lib/services-catalog';
import { generateRandomState, hashPassword } from '@/lib/security-crypto';
import { WorkspaceRecord, MembershipRecord, UserRecord } from '@/lib/types';

export const runtime = 'nodejs';

function getPlanDefaults(planId: string, customLimits?: { accounts?: number; users?: number; deliveriesPerMonth?: number }) {
  if (planId === 'starter') {
    return { accounts: 5, users: 1, deliveriesPerMonth: 300 };
  }
  if (planId === 'agency') {
    return { accounts: 40, users: 10, deliveriesPerMonth: 5000 };
  }
  if (planId === 'custom') {
    return {
      accounts: Math.max(1, Number(customLimits?.accounts) || 60),
      users: Math.max(1, Number(customLimits?.users) || 15),
      deliveriesPerMonth: Math.max(100, Number(customLimits?.deliveriesPerMonth) || 10000),
    };
  }
  return { accounts: 15, users: 3, deliveriesPerMonth: 1500 };
}

export async function GET(req: NextRequest) {
  const ctx = await getAuthContextFromCookies();
  if (!ctx) {
    return NextResponse.json({ ok: false, error: 'Authentication required' }, { status: 401 });
  }

  if (!hasPlatformPermission(ctx.user.platformRole, 'platform:view_operations')) {
    return NextResponse.json(
      { ok: false, error: 'Platform Administrator role required.' },
      { status: 403 }
    );
  }

  const db = await getDb();
  const baseUrl = (process.env.APP_BASE_URL || req.nextUrl.origin).replace(/\/+$/, '');
  const savedConfigs = await db.collection('service_configs').find({}).toArray();
  const savedMap = new Map(savedConfigs.map((c) => [c._id, c]));

  const services = ADMIN_SERVICES_CATALOG.map((def) => {
    const saved = savedMap.get(def.id);
    const credentials: Record<string, string> = {};
    for (const f of def.fields) {
      credentials[f.key] = saved?.credentials?.[f.key] ?? f.defaultValue ?? '';
    }
    const requiredFilled = def.fields
      .filter((f) => f.required)
      .every((f) => Boolean(credentials[f.key]?.trim()));

    return {
      ...def,
      active: Boolean(saved?.active),
      configured: requiredFilled,
      credentials,
      updatedAt: saved?.updatedAt || null,
      resolvedCallbacks: def.callbackPaths.map((cb) => ({
        label: cb.label,
        url: `${baseUrl}${cb.path}`,
      })),
    };
  });

  // Load Client Workspaces with owner & connected accounts count
  const rawWorkspaces = await db.collection('workspaces').find({}).sort({ createdAt: -1 }).toArray();
  const memberships = await db.collection('memberships').find({ status: 'active' }).toArray();
  const users = await db.collection('users').find({}).toArray();
  const accounts = await db.collection('social_accounts').find({ healthState: { $ne: 'disconnected' } }).toArray();

  const userMap = new Map(users.map((u) => [u._id, u]));

  const workspaces = rawWorkspaces.map((ws) => {
    const ownerMem = memberships.find((m) => m.workspaceId === ws._id && m.role === 'owner');
    const ownerUser = ownerMem ? userMap.get(ownerMem.userId) : undefined;
    const memberCount = memberships.filter((m) => m.workspaceId === ws._id).length;
    const connectedAccountsCount = accounts.filter((a) => a.workspaceId === ws._id).length;

    return {
      ...ws,
      ownerName: ownerUser?.name || 'Admin Managed',
      ownerEmail: ownerUser?.email || ctx.user.email,
      memberCount,
      connectedAccountsCount,
    };
  });

  return NextResponse.json({
    ok: true,
    baseUrl,
    adminUser: {
      _id: ctx.user._id,
      email: ctx.user.email,
      name: ctx.user.name,
      platformRole: ctx.user.platformRole,
    },
    csrfToken: ctx.session.csrfToken,
    summary: {
      totalServices: services.length,
      activeCount: services.filter((s) => s.active).length,
      configuredCount: services.filter((s) => s.configured).length,
      totalWorkspaces: workspaces.length,
    },
    services,
    workspaces,
  });
}

export async function POST(req: NextRequest) {
  const ctx = await getAuthContextFromCookies();
  if (!ctx) {
    return NextResponse.json({ ok: false, error: 'Authentication required' }, { status: 401 });
  }

  const csrfCheck = verifyCsrfAndOrigin(req, ctx);
  if (!csrfCheck.ok) {
    return NextResponse.json({ ok: false, error: csrfCheck.error }, { status: 403 });
  }

  if (!hasPlatformPermission(ctx.user.platformRole, 'platform:view_operations')) {
    return NextResponse.json({ ok: false, error: 'Platform Admin role required' }, { status: 403 });
  }

  const body = await req.json();
  const action = body.action;
  const db = await getDb();
  const now = new Date();

  if (action === 'generate_bluesky_key') {
    const { privateKey } = crypto.generateKeyPairSync('ec', {
      namedCurve: 'P-256',
    });
    const jwk = privateKey.export({ format: 'jwk' });
    const serialized = JSON.stringify({
      ...jwk,
      kid: `daoz360-bsky-${Date.now().toString(36)}`,
      alg: 'ES256',
      use: 'sig',
    });
    return NextResponse.json({ ok: true, privateKey: serialized });
  }

  if (action === 'save_service_config') {
    const serviceId = body.serviceId as AdminServiceId;
    const def = getAdminServiceById(serviceId);
    if (!def) {
      return NextResponse.json({ ok: false, error: 'Unknown service ID' }, { status: 400 });
    }

    const sanitizedCreds: Record<string, string> = {};
    for (const f of def.fields) {
      sanitizedCreds[f.key] = String(body.credentials?.[f.key] ?? '').trim();
    }

    await db.collection('service_configs').updateOne(
      { _id: serviceId },
      {
        $set: {
          _id: serviceId,
          serviceId,
          active: Boolean(body.active),
          credentials: sanitizedCreds,
          updatedAt: now,
          updatedByUserId: ctx.user._id,
        },
      },
      { upsert: true }
    );

    await recordAuditEvent({
      actorUserId: ctx.user._id,
      actorEmail: ctx.user.email,
      actorRole: ctx.user.platformRole,
      action: 'admin.service_config_saved',
      targetType: 'service',
      targetId: serviceId,
      metadata: { active: Boolean(body.active) },
    });

    return NextResponse.json({ ok: true, serviceId, active: Boolean(body.active) });
  }

  if (action === 'create_client_workspace') {
    const workspaceName = String(body.workspaceName || '').trim();
    const ownerName = String(body.ownerName || '').trim() || 'Client Owner';
    const ownerEmail = String(body.ownerEmail || '').trim().toLowerCase();
    const ownerPassword = String(body.ownerPassword || 'Client!2026');
    const planId = (['starter', 'growth', 'agency', 'custom'].includes(body.planId)
      ? body.planId
      : 'growth') as WorkspaceRecord['planId'];
    const billingInterval = body.billingInterval === 'yearly' ? 'yearly' : 'monthly';
    const currency = body.currency === 'USD' ? 'USD' : 'INR';

    if (!workspaceName) {
      return NextResponse.json({ ok: false, error: 'Workspace name is required.' }, { status: 400 });
    }
    if (!ownerEmail || !ownerEmail.includes('@')) {
      return NextResponse.json({ ok: false, error: 'A valid client owner email is required.' }, { status: 400 });
    }

    const limits = getPlanDefaults(planId, body.customLimits);
    const wsId = `ws_${Date.now().toString(36)}_${generateRandomState(5)}`;
    const slugBase =
      workspaceName
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '') || 'client';
    const slug = `${slugBase}-${Date.now().toString(36).slice(-4)}`;

    // Find or create the client owner user
    let ownerUser = await db.collection('users').findOne({ email: ownerEmail });
    if (!ownerUser) {
      const newUser: UserRecord = {
        _id: `usr_${Date.now().toString(36)}_${generateRandomState(5)}`,
        email: ownerEmail,
        name: ownerName,
        passwordHash: hashPassword(ownerPassword),
        emailVerified: true,
        platformRole: 'user',
        mfaEnabled: false,
        status: 'active',
        defaultWorkspaceId: wsId,
        createdAt: now,
        updatedAt: now,
      };
      await db.collection('users').insertOne(newUser);
      ownerUser = newUser;
    }

    const workspace: WorkspaceRecord = {
      _id: wsId,
      name: workspaceName,
      slug,
      planId,
      billingInterval,
      currency,
      status: 'active',
      isAdminWorkspace: false,
      limits,
      usage: {
        currentMonth: now.toISOString().slice(0, 7),
        deliveriesUsed: 0,
        deliveriesReserved: 0,
      },
      approvalRule: planId === 'starter' ? 'optional' : 'required_before_schedule',
      publicSocialPage: {
        enabled: false,
        slug,
        title: `${workspaceName} Social Feed`,
        bio: '',
        publishedPostIds: [],
      },
      createdAt: now,
      updatedAt: now,
    };

    await db.collection('workspaces').insertOne(workspace);

    const ownerMembership: MembershipRecord = {
      _id: `mem_${Date.now().toString(36)}_${generateRandomState(5)}`,
      workspaceId: wsId,
      userId: ownerUser._id,
      role: 'owner',
      status: 'active',
      createdAt: now,
      updatedAt: now,
    };
    await db.collection('memberships').insertOne(ownerMembership);

    // Also add current platform admin as workspace admin so they can 1-click open & connect accounts for the client
    if (ownerUser._id !== ctx.user._id) {
      const adminMembership: MembershipRecord = {
        _id: `mem_adm_${Date.now().toString(36)}_${generateRandomState(5)}`,
        workspaceId: wsId,
        userId: ctx.user._id,
        role: 'admin',
        status: 'active',
        createdAt: now,
        updatedAt: now,
      };
      await db.collection('memberships').insertOne(adminMembership);
    }

    await recordAuditEvent({
      workspaceId: wsId,
      actorUserId: ctx.user._id,
      actorEmail: ctx.user.email,
      actorRole: ctx.user.platformRole,
      action: 'admin.client_workspace_created',
      targetType: 'workspace',
      targetId: wsId,
      metadata: { workspaceName, ownerEmail, planId, limits },
    });

    return NextResponse.json({ ok: true, workspace }, { status: 201 });
  }

  if (action === 'update_workspace_plan') {
    const workspaceId = String(body.workspaceId || '');
    const ws = await db.collection('workspaces').findOne({ _id: workspaceId });
    if (!ws) {
      return NextResponse.json({ ok: false, error: 'Workspace not found.' }, { status: 404 });
    }

    const nextPlanId = (body.planId || ws.planId) as WorkspaceRecord['planId'];
    const nextLimits = body.planId
      ? getPlanDefaults(nextPlanId, body.customLimits || ws.limits)
      : ws.limits;

    await db.collection('workspaces').updateOne(
      { _id: workspaceId },
      {
        $set: {
          planId: nextPlanId,
          limits: nextLimits,
          ...(body.billingInterval ? { billingInterval: body.billingInterval } : {}),
          ...(body.currency ? { currency: body.currency } : {}),
          ...(body.status ? { status: body.status } : {}),
          updatedAt: now,
        },
      }
    );

    // Ensure current admin has membership if they want to open this workspace
    const existingAdminMem = await db
      .collection('memberships')
      .findOne({ workspaceId, userId: ctx.user._id, status: 'active' });
    if (!existingAdminMem) {
      await db.collection('memberships').insertOne({
        _id: `mem_adm_${Date.now().toString(36)}_${generateRandomState(5)}`,
        workspaceId,
        userId: ctx.user._id,
        role: 'admin',
        status: 'active',
        createdAt: now,
        updatedAt: now,
      });
    }

    await recordAuditEvent({
      workspaceId,
      actorUserId: ctx.user._id,
      actorEmail: ctx.user.email,
      actorRole: ctx.user.platformRole,
      action: 'admin.workspace_plan_updated',
      targetType: 'workspace',
      targetId: workspaceId,
      metadata: { planId: nextPlanId, status: body.status, limits: nextLimits },
    });

    return NextResponse.json({ ok: true });
  }

  return NextResponse.json({ ok: false, error: 'Unknown admin action' }, { status: 400 });
}
