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

export const runtime = 'nodejs';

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
    },
    services,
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
    const serialized = JSON.stringify({ ...jwk, kid: `daoz360-bsky-${Date.now().toString(36)}`, alg: 'ES256', use: 'sig' });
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

  return NextResponse.json({ ok: false, error: 'Unknown admin action' }, { status: 400 });
}
