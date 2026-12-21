import { NextRequest, NextResponse } from 'next/server';
import { requireChristmasAdmin } from '@/lib/christmas/auth';
import {
  listActiveChristmasPlayers,
  logChristmasAction,
  setChristmasGameStarted,
} from '@/lib/christmas/store';

export async function POST(req: NextRequest) {
  const auth = await requireChristmasAdmin(req);
  if (auth.errorResponse) return auth.errorResponse;

  let nextState = true;
  try {
    const body = await req.json();
    if (typeof body?.gameStarted === 'boolean') {
      nextState = body.gameStarted;
    }
  } catch {
    // default is START PLAY (true)
  }

  // Enforce even number of active players before opening the game
  if (nextState) {
    const activePlayers = await listActiveChristmasPlayers();
    const activeCount = activePlayers.length;
    if (activeCount < 2) {
      return NextResponse.json(
        {
          code: 'NOT_ENOUGH_PLAYERS',
          message: `Need at least 2 active players to start the game (currently ${activeCount}).`,
          active_players: activeCount,
        },
        { status: 400 }
      );
    }
    if (activeCount % 2 !== 0) {
      return NextResponse.json(
        {
          code: 'ODD_PLAYER_COUNT',
          message: `Cannot start with an odd number of active players (${activeCount}). Only an even number of players can participate — please deactivate 1 player in the user table (or wait for 1 more registration) first.`,
          active_players: activeCount,
        },
        { status: 400 }
      );
    }
  }

  const settings = await setChristmasGameStarted(nextState);

  await logChristmasAction({
    userId: auth.admin._id,
    userName: auth.admin.name,
    action: nextState ? 'admin_start_play' : 'admin_pause_play',
    details: nextState
      ? 'Admin pressed START PLAY — game is now open for all active players'
      : 'Admin paused game entry',
  });

  return NextResponse.json({
    message: nextState
      ? 'Game is now OPEN for all active players!'
      : 'Game entry has been paused.',
    game_started: settings.gameStarted,
    started_at: settings.startedAt ? new Date(settings.startedAt).toISOString() : null,
  });
}
