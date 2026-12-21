import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/lib/db';
import { requireChristmasUser } from '@/lib/christmas/auth';
import {
  CHRISTMAS_GAME_DURATION_SECONDS,
  getChristmasSettings,
  getChristmasUserById,
  isPlayerActive,
  listAvailableChristmasFriends,
  logChristmasAction,
} from '@/lib/christmas/store';

export async function POST(req: NextRequest) {
  const auth = await requireChristmasUser(req);
  if (auth.errorResponse) return auth.errorResponse;

  const { user } = auth;

  if (user.isAdmin) {
    return NextResponse.json(
      { message: 'Admins do not play. Please use the Admin Dashboard.' },
      { status: 400 }
    );
  }

  if (!isPlayerActive(user)) {
    return NextResponse.json(
      {
        code: 'ACCOUNT_DEACTIVATED',
        message: 'Your account has been deactivated by the Admin for this round.',
      },
      { status: 403 }
    );
  }

  const settings = await getChristmasSettings();
  if (!settings.gameStarted) {
    return NextResponse.json(
      {
        code: 'GAME_NOT_STARTED',
        message: 'Game has not been started by Admin yet. Please wait for START PLAY.',
        gameStarted: false,
      },
      { status: 403 }
    );
  }

  if (user.hasPlayed) {
    let friend: { id: string; name: string; phone: string } | null = null;
    if (user.selectedFriendId) {
      const paired = await getChristmasUserById(user.selectedFriendId);
      if (paired) {
        friend = { id: paired._id, name: paired.name, phone: paired.phone };
      }
    }
    return NextResponse.json(
      {
        code: 'ALREADY_PLAYED',
        message: 'You have already played and been paired. One chance only!',
        hasPlayed: true,
        friend,
      },
      { status: 403 }
    );
  }

  const db = await getDb();
  const now = new Date();
  let startedAt = user.gameStartedAt ? new Date(user.gameStartedAt) : null;
  const isFirstStart = !startedAt;

  if (!startedAt) {
    startedAt = now;
    await db.collection('christmas_users').updateOne(
      { _id: user._id },
      { $set: { gameStartedAt: startedAt, updatedAt: now } }
    );
  }

  const available = await listAvailableChristmasFriends(user._id);
  const friendsCount = available.length;

  const elapsedSeconds = Math.floor((Date.now() - startedAt.getTime()) / 1000);
  const remainingSeconds = Math.max(0, CHRISTMAS_GAME_DURATION_SECONDS - elapsedSeconds);

  if (isFirstStart) {
    await logChristmasAction({
      userId: user._id,
      userName: user.name,
      action: 'start_game',
      details: `Entered 5-minute mountain assault with ${friendsCount} available friend(s)`,
    });
  }

  return NextResponse.json({
    message: 'Battle started!',
    hero: { id: user._id, name: user.name, phone: user.phone },
    friendsCount,
    startedAt: startedAt.toISOString(),
    durationSeconds: CHRISTMAS_GAME_DURATION_SECONDS,
    remainingSeconds,
    allowFastForward: process.env.NODE_ENV !== 'production',
  });
}
