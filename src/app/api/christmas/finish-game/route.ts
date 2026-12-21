import crypto from 'crypto';
import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/lib/db';
import { requireChristmasUser } from '@/lib/christmas/auth';
import {
  CHRISTMAS_MIN_ELAPSED_SECONDS,
  getChristmasSettings,
  getChristmasUserById,
  isPlayerActive,
  listActiveChristmasPlayers,
  logChristmasAction,
} from '@/lib/christmas/store';

export async function POST(req: NextRequest) {
  const auth = await requireChristmasUser(req);
  if (auth.errorResponse) return auth.errorResponse;

  const { user } = auth;

  if (user.isAdmin) {
    return NextResponse.json({ message: 'Admins cannot play.' }, { status: 400 });
  }

  if (!isPlayerActive(user)) {
    return NextResponse.json(
      { message: 'Your account has been deactivated by the Admin for this round.' },
      { status: 403 }
    );
  }

  const settings = await getChristmasSettings();
  if (!settings.gameStarted) {
    return NextResponse.json(
      { message: 'Game has not been started by Admin yet.' },
      { status: 403 }
    );
  }

  // Support fast-forward or early completion when the mountain is destroyed by player fire
  let fastForward = false;
  let shotsFired = 0;
  let mountainDestroyed = false;
  try {
    const body = await req.json();
    fastForward = Boolean(body?.fastForward);
    mountainDestroyed = Boolean(body?.mountainDestroyed);
    if (typeof body?.shotsFired === 'number' && Number.isFinite(body.shotsFired)) {
      shotsFired = Math.max(0, Math.min(999, Math.floor(body.shotsFired)));
    }
  } catch {
    // empty body is valid
  }

  // One chance only per player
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
        message: 'You have already played and drawn your Christmas Friend. One chance only!',
        friend,
      },
      { status: 403 }
    );
  }

  if (!user.gameStartedAt) {
    return NextResponse.json(
      { message: 'Please start the game before completing mountain capture.' },
      { status: 400 }
    );
  }

  const elapsedSeconds = Math.floor(
    (Date.now() - new Date(user.gameStartedAt).getTime()) / 1000
  );

  if (!fastForward && !mountainDestroyed && elapsedSeconds < CHRISTMAS_MIN_ELAPSED_SECONDS) {
    const remaining = Math.max(1, 300 - elapsedSeconds);
    return NextResponse.json(
      {
        message: `Mountain capture not complete yet. ${remaining}s remaining.`,
        remainingSeconds: remaining,
      },
      { status: 400 }
    );
  }

  // Secret Santa selection across ACTIVE players only (even count enforced on START PLAY).
  // Mutual pairing (A -> B and B -> A) is allowed whenever it does not deadlock the last remaining player.
  const allPlayers = await listActiveChristmasPlayers();
  const alreadyPickedIds = new Set<string>();
  for (const p of allPlayers) {
    if (p.selectedFriendId) {
      alreadyPickedIds.add(p.selectedFriendId);
    }
  }

  const availableRecipients = allPlayers.filter(
    (p) => p._id !== user._id && !alreadyPickedIds.has(p._id)
  );

  if (availableRecipients.length === 0) {
    return NextResponse.json(
      { message: 'No available friends left to assign right now. Need at least 2 registered players.' },
      { status: 400 }
    );
  }

  // Derangement guard: if exactly 1 other unplayed player remains after current user,
  // and that last player hasn't been picked yet, assign them now so they don't end up forced to pick themselves.
  const remainingUnplayedAfterCurrent = allPlayers.filter(
    (p) => p._id !== user._id && !p.hasPlayed
  );

  let selected = availableRecipients[crypto.randomInt(0, availableRecipients.length)];
  if (remainingUnplayedAfterCurrent.length === 1) {
    const lastPlayer = remainingUnplayedAfterCurrent[0];
    const lastPlayerUnpicked = availableRecipients.find((r) => r._id === lastPlayer._id);
    if (lastPlayerUnpicked) {
      selected = lastPlayerUnpicked;
    }
  }

  const now = new Date();
  const db = await getDb();

  // Only mark the current player as having played; the drawn friend still gets their own turn to play!
  await db.collection('christmas_users').updateOne(
    { _id: user._id },
    {
      $set: {
        hasPlayed: true,
        selectedFriendId: selected._id,
        pairedAt: now,
        updatedAt: now,
      },
    }
  );

  const isMutual = selected.selectedFriendId === user._id;

  await logChristmasAction({
    userId: user._id,
    userName: user.name,
    action: 'select_friend',
    details: `Mountain exploded & captured! "${user.name}" (${user.phone}) drew "${selected.name}" (${selected.phone})${isMutual ? ' [mutual pair]' : ''}${mountainDestroyed ? ` [destroyed in ${shotsFired} shots]` : ''}${fastForward ? ' [fast-forward]' : ''}`,
  });

  return NextResponse.json({
    message: 'Mountain Captured! Your Christmas Friend has been selected!',
    friend: {
      id: selected._id,
      name: selected.name,
      phone: selected.phone,
    },
    isMutual,
    pairedAt: now.toISOString(),
  });
}
