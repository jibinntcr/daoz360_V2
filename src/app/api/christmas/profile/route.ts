import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/lib/db';
import { requireChristmasUser } from '@/lib/christmas/auth';
import {
  awardChristmasActivity,
  getChristmasUserByPhone,
  logChristmasAction,
  normalizePhone,
  phoneDigitsOnly,
} from '@/lib/christmas/store';

const MAX_AVATAR_DATA_URL_LENGTH = 700_000; // ~500 KB compressed base64 JPEG

export async function PUT(req: NextRequest) {
  const auth = await requireChristmasUser(req);
  if (auth.errorResponse) return auth.errorResponse;

  const { user } = auth;
  if (user.isAdmin) {
    return NextResponse.json(
      { message: 'Admin accounts do not use the participant profile editor.' },
      { status: 403 }
    );
  }

  let body: {
    name?: string;
    phone?: string;
    deliveryAddress?: string;
    city?: string;
    state?: string;
    department?: string;
    wishlist?: string;
    photoUrl?: string | null;
  };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ message: 'Invalid JSON request.' }, { status: 400 });
  }

  const name = String(body?.name ?? user.name ?? '').trim();
  if (name.length < 2 || name.length > 100) {
    return NextResponse.json(
      { message: 'Full name must be between 2 and 100 characters.' },
      { status: 400 }
    );
  }

  const deliveryAddress = String(body?.deliveryAddress ?? user.deliveryAddress ?? '').trim();
  if (deliveryAddress.length < 5 || deliveryAddress.length > 400) {
    return NextResponse.json(
      { message: 'Please enter your complete delivery address (at least 5 characters).' },
      { status: 400 }
    );
  }

  const rawPhone = String(body?.phone ?? '').trim();
  let cleanPhone = '';
  if (rawPhone) {
    cleanPhone = normalizePhone(rawPhone);
    const digits = phoneDigitsOnly(cleanPhone);
    if (cleanPhone.toLowerCase() === 'admin' || digits.length < 6 || digits.length > 15) {
      return NextResponse.json(
        { message: 'Please enter a valid phone number (6 to 15 digits).' },
        { status: 400 }
      );
    }
    const existingPhone = await getChristmasUserByPhone(cleanPhone);
    if (existingPhone && existingPhone._id !== user._id) {
      return NextResponse.json(
        { message: 'This phone number is already registered with another participant.' },
        { status: 409 }
      );
    }
  } else if (!user.email) {
    return NextResponse.json(
      { message: 'Phone number cannot be blank when no email address is set.' },
      { status: 400 }
    );
  }

  const city = String(body?.city ?? '').trim().slice(0, 80);
  const state = String(body?.state ?? '').trim().slice(0, 80);
  const department = String(body?.department ?? '').trim().slice(0, 120);
  const wishlist = String(body?.wishlist ?? '').trim().slice(0, 400);

  let photoUrl: string | null = user.photoUrl || null;
  if (body.photoUrl === null || body.photoUrl === '') {
    photoUrl = null;
  } else if (typeof body.photoUrl === 'string') {
    const trimmedPhoto = body.photoUrl.trim();
    if (!/^data:image\/(jpeg|jpg|png|webp|gif);base64,[A-Za-z0-9+/=]+$/.test(trimmedPhoto)) {
      return NextResponse.json(
        { message: 'Unsupported profile photo format. Please upload a JPG, PNG, or WebP image.' },
        { status: 400 }
      );
    }
    if (trimmedPhoto.length > MAX_AVATAR_DATA_URL_LENGTH) {
      return NextResponse.json(
        { message: 'Profile photo is too large. Please pick a smaller image.' },
        { status: 413 }
      );
    }
    photoUrl = trimmedPhoto;
  }

  const now = new Date();
  const db = await getDb();
  await db.collection('christmas_users').updateOne(
    { _id: user._id },
    {
      $set: {
        name,
        phone: cleanPhone,
        deliveryAddress,
        city,
        state,
        department,
        wishlist,
        photoUrl,
        updatedAt: now,
      },
    }
  );

  await logChristmasAction({
    userId: user._id,
    userName: name,
    action: 'update_profile',
    details: `Updated profile details${photoUrl ? ' (with profile photo)' : ''}`,
  });

  const reward = await awardChristmasActivity(user._id, name, 'update_profile');

  return NextResponse.json({
    ok: true,
    message: reward.awarded
      ? `Profile updated! (+${reward.pointsAdded} Scoreboard pts)`
      : 'Profile updated successfully!',
    pointsAdded: reward.pointsAdded,
    totalScore: reward.totalScore,
    profile: {
      name,
      phone: cleanPhone,
      email: user.email || '',
      deliveryAddress,
      city,
      state,
      department,
      wishlist,
      photoUrl: photoUrl || '',
    },
  });
}
