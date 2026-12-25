import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/lib/db';
import { hashPassword } from '@/lib/security-crypto';
import {
  ensureChristmasInitialized,
  generateChristmasId,
  getChristmasUserByEmail,
  getChristmasUserByPhone,
  logChristmasAction,
  normalizeEmail,
  normalizePhone,
  phoneDigitsOnly,
} from '@/lib/christmas/store';

export async function POST(req: NextRequest) {
  try {
    await ensureChristmasInitialized();
    const body = await req.json();
    const name = String(body?.name || '').trim();
    const rawPhone = String(body?.phone || '').trim();
    const phone = rawPhone ? normalizePhone(rawPhone) : '';
    const email = normalizeEmail(String(body?.email || ''));
    const deliveryAddress = String(body?.deliveryAddress || body?.address || '').trim();
    const password = String(body?.password || '');

    if (!name || !email || !phone || !password) {
      return NextResponse.json(
        { message: 'Full name, email address, phone number, delivery address, and password are all required.' },
        { status: 400 }
      );
    }

    if (deliveryAddress.length < 5) {
      return NextResponse.json(
        { message: 'Please enter your complete delivery address (at least 5 characters).' },
        { status: 400 }
      );
    }

    if (name.length < 2 || name.length > 100) {
      return NextResponse.json(
        { message: 'Name must be between 2 and 100 characters.' },
        { status: 400 }
      );
    }

    if (phone.toLowerCase() === 'admin' || email === 'admin') {
      return NextResponse.json(
        { message: 'That identifier is reserved.' },
        { status: 400 }
      );
    }

    if (phone) {
      const digits = phoneDigitsOnly(phone);
      if (digits.length < 6 || digits.length > 15) {
        return NextResponse.json(
          { message: 'Please enter a valid phone number (6 to 15 digits).' },
          { status: 400 }
        );
      }
      const existingByPhone = await getChristmasUserByPhone(phone);
      if (existingByPhone) {
        return NextResponse.json(
          { message: 'This phone number is already registered.' },
          { status: 409 }
        );
      }
    }

    if (email) {
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        return NextResponse.json(
          { message: 'Please enter a valid email address.' },
          { status: 400 }
        );
      }
      const existingByEmail = await getChristmasUserByEmail(email);
      if (existingByEmail) {
        return NextResponse.json(
          { message: 'This email address is already registered.' },
          { status: 409 }
        );
      }
    }

    if (password.length < 4) {
      return NextResponse.json(
        { message: 'Password must be at least 4 characters long.' },
        { status: 400 }
      );
    }

    const now = new Date();
    const userId = generateChristmasId('xusr');
    const db = await getDb();

    await db.collection('christmas_users').insertOne({
      _id: userId,
      name,
      phone,
      email,
      deliveryAddress,
      city: '',
      state: '',
      department: '',
      wishlist: '',
      passwordHash: hashPassword(password),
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

    await logChristmasAction({
      userId,
      userName: name,
      action: 'register',
      details: `Registered player "${name}" (${email || phone})`,
    });

    return NextResponse.json(
      {
        message: 'Registered successfully! Redirecting to login...',
        user: {
          id: userId,
          name,
          phone,
          email,
          deliveryAddress,
        },
      },
      { status: 201 }
    );
  } catch (err: any) {
    if (err?.code === 11000) {
      return NextResponse.json(
        { message: 'This email or phone number is already registered.' },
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
