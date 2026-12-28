import { NextRequest, NextResponse } from 'next/server';
import { requireChristmasUser } from '@/lib/christmas/auth';
import {
  CHRISTMAS_GAME_DURATION_SECONDS,
  getChristmasSettings,
  getChristmasUserById,
  serializeChristmasFriend,
} from '@/lib/christmas/store';

export async function GET(req: NextRequest) {
  const auth = await requireChristmasUser(req);
  if (auth.errorResponse) return auth.errorResponse;

  const { user } = auth;
  const settings = await getChristmasSettings();

  let friend = null;
  if (user.selectedFriendId) {
    const paired = await getChristmasUserById(user.selectedFriendId);
    if (paired) {
      friend = serializeChristmasFriend(paired);
    }
  }

  let remainingSeconds = CHRISTMAS_GAME_DURATION_SECONDS;
  if (user.gameStartedAt && !user.hasPlayed) {
    const elapsed = Math.floor((Date.now() - new Date(user.gameStartedAt).getTime()) / 1000);
    remainingSeconds = Math.max(0, CHRISTMAS_GAME_DURATION_SECONDS - elapsed);
  }

  return NextResponse.json({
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
      isActive: user.isActive !== false,
      hasPlayed: user.hasPlayed,
      gameStartedAt: user.gameStartedAt,
      pairedAt: user.pairedAt,
      friend,
      giftReceived: Boolean(user.giftReceived),
      giftPhotoUrl: user.giftPhotoUrl || null,
      giftNote: user.giftNote || '',
      giftReceivedAt: user.giftReceivedAt ? new Date(user.giftReceivedAt).toISOString() : null,
      giftSent: Boolean(user.giftSent),
      giftSentPhotoUrl: user.giftSentPhotoUrl || null,
      giftSentNote: user.giftSentNote || '',
      giftSentAt: user.giftSentAt ? new Date(user.giftSentAt).toISOString() : null,
      score: typeof user.score === 'number' ? user.score : 0,
      activityPoints: user.activityPoints || {},
      puzzleSolved: Boolean(user.puzzleSolved),
    },
    gameStarted: settings.gameStarted,
    puzzleEnabled: Boolean(settings.puzzleEnabled),
    gameStartedGlobalAt: settings.startedAt,
    remainingSeconds,
  });
}
