import { NextRequest, NextResponse } from 'next/server';
import { requireChristmasAdmin } from '@/lib/christmas/auth';
import {
  getChristmasSettings,
  isPlayerActive,
  listAllChristmasPlayers,
  listRecentChristmasLogs,
} from '@/lib/christmas/store';

export async function GET(req: NextRequest) {
  const auth = await requireChristmasAdmin(req);
  if (auth.errorResponse) return auth.errorResponse;

  const [players, settings, logs] = await Promise.all([
    listAllChristmasPlayers(),
    getChristmasSettings(),
    listRecentChristmasLogs(200),
  ]);

  const totalRegistered = players.length;
  const activePlayers = players.filter(isPlayerActive);
  const activeCount = activePlayers.length;
  const deactivatedCount = totalRegistered - activeCount;
  const played = activePlayers.filter((u) => u.hasPlayed).length;
  const notPlayed = activeCount - played;
  const giftReceived = players.filter((u) => Boolean(u.giftReceived)).length;
  const giftNotReceived = totalRegistered - giftReceived;
  const giftSent = players.filter((u) => Boolean(u.giftSent)).length;
  const giftNotSent = totalRegistered - giftSent;

  return NextResponse.json({
    total_registered: totalRegistered,
    active_players: activeCount,
    deactivated_players: deactivatedCount,
    is_even_active: activeCount >= 2 && activeCount % 2 === 0,
    can_start_play: activeCount >= 2,
    played,
    not_played: notPlayed,
    pairings_count: played,
    gift_received: giftReceived,
    gift_not_received: giftNotReceived,
    gift_sent: giftSent,
    gift_not_sent: giftNotSent,
    game_started: settings.gameStarted,
    puzzle_enabled: Boolean(settings.puzzleEnabled),
    started_at: settings.startedAt ? new Date(settings.startedAt).toISOString() : null,
    logs_count: logs.length,
  });
}
