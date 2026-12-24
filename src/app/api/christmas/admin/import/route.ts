import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/lib/db';
import { hashPassword } from '@/lib/security-crypto';
import { requireChristmasAdmin } from '@/lib/christmas/auth';
import {
  generateChristmasId,
  logChristmasAction,
  normalizeEmail,
  normalizePhone,
  setChristmasGameStarted,
} from '@/lib/christmas/store';

interface ImportUserInput {
  name?: string;
  email?: string;
  phone?: string;
  deliveryAddress?: string;
  address?: string;
  city?: string;
  state?: string;
  department?: string;
  wishlist?: string;
  password?: string;
}

export async function POST(req: NextRequest) {
  const auth = await requireChristmasAdmin(req);
  if (auth.errorResponse) return auth.errorResponse;

  let body: {
    users?: ImportUserInput[];
    defaultPassword?: string;
    replaceExisting?: boolean;
  };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ message: 'Invalid JSON payload.' }, { status: 400 });
  }

  const inputUsers = Array.isArray(body.users) ? body.users : [];
  if (inputUsers.length === 0) {
    return NextResponse.json(
      { message: 'No participant records provided to import.' },
      { status: 400 }
    );
  }

  const defaultPassword = String(body.defaultPassword || '123456').trim() || '123456';
  const replaceExisting = Boolean(body.replaceExisting);

  const db = await getDb();
  const usersCol = db.collection('christmas_users');

  if (replaceExisting) {
    await usersCol.deleteMany({ isAdmin: false });
    await setChristmasGameStarted(false);
  }

  const existing = (await usersCol.find({ isAdmin: false }).toArray()) as Array<{
    email?: string;
    phone?: string;
  }>;
  const seenEmails = new Set(
    existing.map((u) => normalizeEmail(u.email || '')).filter(Boolean)
  );
  const seenPhones = new Set(
    existing.map((u) => normalizePhone(u.phone || '')).filter(Boolean)
  );

  const now = new Date();
  let imported = 0;
  let skipped = 0;
  const skippedReasons: string[] = [];

  for (const row of inputUsers) {
    const name = String(row.name || '').trim();
    const email = normalizeEmail(String(row.email || ''));
    const rawPhone = String(row.phone || '').trim();
    const phone = rawPhone ? normalizePhone(rawPhone) : '';
    const deliveryAddress = String(row.deliveryAddress ?? row.address ?? '').trim();
    const city = String(row.city || '').trim();
    const state = String(row.state || '').trim();
    const department = String(row.department || '').trim();
    const wishlist = String(row.wishlist || '').trim();
    const rawPw = String(row.password || defaultPassword).trim() || defaultPassword;

    if (!name || (!email && !phone)) {
      skipped++;
      skippedReasons.push(`Missing name or contact: ${name || '(blank)'}`);
      continue;
    }

    if (email && seenEmails.has(email)) {
      skipped++;
      skippedReasons.push(`Duplicate email: ${email}`);
      continue;
    }

    if (phone && seenPhones.has(phone)) {
      skipped++;
      skippedReasons.push(`Duplicate phone: ${phone}`);
      continue;
    }

    const userId = generateChristmasId('xusr');
    await usersCol.insertOne({
      _id: userId,
      name,
      phone,
      email,
      deliveryAddress,
      city,
      state,
      department,
      wishlist,
      passwordHash: hashPassword(rawPw),
      isAdmin: false,
      isActive: true,
      hasPlayed: false,
      selectedFriendId: null,
      pairedAt: null,
      gameStartedAt: null,
      giftReceived: false,
      giftPhotoUrl: null,
      giftNote: null,
      giftReceivedAt: null,
      createdAt: now,
      updatedAt: now,
    });

    if (email) seenEmails.add(email);
    if (phone) seenPhones.add(phone);
    imported++;
  }

  await logChristmasAction({
    userId: auth.admin._id,
    userName: auth.admin.name,
    action: 'admin_import_users',
    details: `${replaceExisting ? 'Replaced existing roster and imported' : 'Imported'} ${imported} participant(s) (${skipped} skipped)`,
  });

  return NextResponse.json({
    ok: true,
    message: `Imported ${imported} participant(s) successfully${skipped ? ` (${skipped} skipped)` : ''}.`,
    imported,
    skipped,
    skippedReasons: skippedReasons.slice(0, 10),
  });
}
