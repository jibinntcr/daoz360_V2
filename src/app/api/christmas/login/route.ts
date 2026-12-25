import { NextRequest, NextResponse } from 'next/server';
import { verifyPassword } from '@/lib/security-crypto';
import {
  attachChristmasAuthCookie,
  signChristmasJwt,
} from '@/lib/christmas/auth';
import {
  awardChristmasActivity,
  ensureChristmasInitialized,
  getChristmasSettings,
  getChristmasUserById,
  getChristmasUserByIdentifier,
  isPlayerActive,
  logChristmasAction,
  serializeChristmasFriend,
} from '@/lib/christmas/store';

export async function POST(req: NextRequest) {
  try {
    await ensureChristmasInitialized();
    const body = await req.json();
    const identifier = String(body?.identifier || body?.phone || body?.email || '').trim();
    const password = String(body?.password || '');

    if (!identifier || !password) {
      return NextResponse.json(
        { message: 'Email or phone number and password are required.' },
        { status: 400 }
      );
    }

    const user = await getChristmasUserByIdentifier(identifier);
    if (!user || !verifyPassword(password, user.passwordHash)) {
      return NextResponse.json(
        { message: 'Invalid email/phone or password.' },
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

    let friend = null;
    if (user.selectedFriendId) {
      const paired = await getChristmasUserById(user.selectedFriendId);
      if (paired) {
        friend = serializeChristmasFriend(paired);
      }
    }

    await logChristmasAction({
      userId: user._id,
      userName: user.name,
      action: 'login',
      details: user.isAdmin ? 'Admin logged in' : `Player "${user.name}" logged in`,
    });

    if (!user.isAdmin) {
      await awardChristmasActivity(user._id, user.name, 'login_welcome');
    }

    const res = NextResponse.json({
      token,
      user: {
        id: user._id,
        name: user.name,
        phone: user.phone || '',
        email: user.email || '',
        deliveryAddress: user.deliveryAddress || '',
        city: user.city || '',
        state: user.state || '',
        department: user.department || '',
        wishlist: user.wishlist || '',
        photoUrl: user.photoUrl || '',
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
