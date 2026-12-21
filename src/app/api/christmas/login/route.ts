import { NextRequest, NextResponse } from 'next/server';
import { verifyPassword } from '@/lib/security-crypto';
import {
  attachChristmasAuthCookie,
  signChristmasJwt,
} from '@/lib/christmas/auth';
import {
  ensureChristmasInitialized,
  getChristmasSettings,
  getChristmasUserById,
  getChristmasUserByPhone,
  isPlayerActive,
  logChristmasAction,
  normalizePhone,
} from '@/lib/christmas/store';

export async function POST(req: NextRequest) {
  try {
    await ensureChristmasInitialized();
    const body = await req.json();
    const phone = normalizePhone(String(body?.phone || ''));
    const password = String(body?.password || '');

    if (!phone || !password) {
      return NextResponse.json(
        { message: 'Phone and password are required.' },
        { status: 400 }
      );
    }

    const user = await getChristmasUserByPhone(phone);
    if (!user || !verifyPassword(password, user.passwordHash)) {
      return NextResponse.json(
        { message: 'Invalid phone number or password.' },
        { status: 401 }
      );
    }

    if (!user.isAdmin && !isPlayerActive(user)) {
      return NextResponse.json(
        { message: 'Your account has been deactivated by the Admin for this round.' },
        { status: 403 }
      );
    }

    const token = signChristmasJwt(user);
    const settings = await getChristmasSettings();

    let friend: { id: string; name: string; phone: string } | null = null;
    if (user.selectedFriendId) {
      const paired = await getChristmasUserById(user.selectedFriendId);
      if (paired) {
        friend = { id: paired._id, name: paired.name, phone: paired.phone };
      }
    }

    await logChristmasAction({
      userId: user._id,
      userName: user.name,
      action: 'login',
      details: user.isAdmin ? 'Admin logged in' : `Player "${user.name}" logged in`,
    });

    const res = NextResponse.json({
      token,
      user: {
        id: user._id,
        name: user.name,
        phone: user.phone,
        isAdmin: user.isAdmin,
        hasPlayed: user.hasPlayed,
        friend,
      },
      gameStarted: settings.gameStarted,
    });

    attachChristmasAuthCookie(res, token);
    return res;
  } catch (err) {
    console.error('[Christmas Login Error]', err);
    return NextResponse.json(
      { message: 'Login failed. Please try again.' },
      { status: 500 }
    );
  }
}
