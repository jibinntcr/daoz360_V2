import { NextRequest, NextResponse } from 'next/server';
import { requireChristmasUser } from '@/lib/christmas/auth';
import {
  CHRISTMAS_GAME_DURATION_SECONDS,
  getChristmasSettings,
  getChristmasUserById,
} from '@/lib/christmas/store';

export async function GET(req: NextRequest) {
  const auth = await requireChristmasUser(req);
  if (auth.errorResponse) return auth.errorResponse;

  const { user } = auth;
  const settings = await getChristmasSettings();

  let friend: { id: string; name: string; phone: string } | null = null;
  if (user.selectedFriendId) {
    const paired = await getChristmasUserById(user.selectedFriendId);
    if (paired) {
      friend = { id: paired._id, name: paired.name, phone: paired.phone };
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
      phone: user.phone,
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
    },
    gameStarted: settings.gameStarted,
    gameStartedGlobalAt: settings.startedAt,
    remainingSeconds,
  });
}
