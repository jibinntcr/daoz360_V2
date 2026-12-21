import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/lib/db';
import { hashPassword } from '@/lib/security-crypto';
import {
  ensureChristmasInitialized,
  generateChristmasId,
  getChristmasUserByPhone,
  logChristmasAction,
  normalizePhone,
  phoneDigitsOnly,
} from '@/lib/christmas/store';

export async function POST(req: NextRequest) {
  try {
    await ensureChristmasInitialized();
    const body = await req.json();
    const name = String(body?.name || '').trim();
    const phone = normalizePhone(String(body?.phone || ''));
    const password = String(body?.password || '');

    if (!name || !phone || !password) {
      return NextResponse.json(
        { message: 'Name, phone number, and password are all required.' },
        { status: 400 }
      );
    }

    if (name.length < 2 || name.length > 100) {
      return NextResponse.json(
        { message: 'Name must be between 2 and 100 characters.' },
        { status: 400 }
      );
    }

    if (phone.toLowerCase() === 'admin') {
      return NextResponse.json(
        { message: 'That phone identifier is reserved.' },
        { status: 400 }
      );
    }

    const digits = phoneDigitsOnly(phone);
    if (digits.length < 6 || digits.length > 15) {
      return NextResponse.json(
        { message: 'Please enter a valid phone number (6 to 15 digits).' },
        { status: 400 }
      );
    }

    if (password.length < 4) {
      return NextResponse.json(
        { message: 'Password must be at least 4 characters long.' },
        { status: 400 }
      );
    }

    const existing = await getChristmasUserByPhone(phone);
    if (existing) {
      return NextResponse.json(
        { message: 'This phone number is already registered.' },
        { status: 409 }
      );
    }

    const now = new Date();
    const userId = generateChristmasId('xusr');
    const db = await getDb();

    await db.collection('christmas_users').insertOne({
      _id: userId,
      name,
      phone,
      passwordHash: hashPassword(password),
      isAdmin: false,
      isActive: true,
      hasPlayed: false,
      selectedFriendId: null,
      pairedAt: null,
      gameStartedAt: null,
      createdAt: now,
      updatedAt: now,
    });

    await logChristmasAction({
      userId,
      userName: name,
      action: 'register',
      details: `Registered player "${name}" (${phone})`,
    });

    return NextResponse.json(
      {
        message: 'Registered successfully! Redirecting to login...',
        user: {
          id: userId,
          name,
          phone,
        },
      },
      { status: 201 }
    );
  } catch (err: any) {
    if (err?.code === 11000) {
      return NextResponse.json(
        { message: 'This phone number is already registered.' },
        { status: 409 }
      );
    }
    console.error('[Christmas Register Error]', err);
    return NextResponse.json(
      { message: 'Registration failed. Please try again.' },
      { status: 500 }
    );
  }
}
