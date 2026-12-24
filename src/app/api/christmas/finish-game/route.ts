import crypto from 'crypto';
import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/lib/db';
import { requireChristmasUser } from '@/lib/christmas/auth';
import {
  CHRISTMAS_ACTIVITY_MAP,
  CHRISTMAS_MIN_ELAPSED_SECONDS,
  getChristmasSettings,
  getChristmasUserById,
  isPlayerActive,
  listActiveChristmasPlayers,
  logChristmasAction,
  serializeChristmasFriend,
  withChristmasDrawLock,
} from '@/lib/christmas/store';

export async function POST(req: NextRequest) {
  const auth = await requireChristmasUser(req);
  if (auth.errorResponse) return auth.errorResponse;

  const { user: authUser } = auth;

  if (authUser.isAdmin) {
    return NextResponse.json({ message: 'Admins cannot play.' }, { status: 400 });
  }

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

  // Serialize all draws via withChristmasDrawLock to prevent simultaneous-click race conditions
  // (e.g., two players drawing the same recipient, double-clicking Reveal, or closing a 2-cycle).
  return withChristmasDrawLock(async () => {
    // Re-read fresh user record inside the lock so duplicate/parallel clicks see updated state immediately
    const user = await getChristmasUserById(authUser._id);
    if (!user) {
      return NextResponse.json({ message: 'User account not found.' }, { status: 404 });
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

    // One chance only per player (checked atomically inside lock)
    if (user.hasPlayed) {
      let friend = null;
      if (user.selectedFriendId) {
        const paired = await getChristmasUserById(user.selectedFriendId);
        if (paired) {
          friend = serializeChristmasFriend(paired);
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

    // Single Hamiltonian Cycle invariant across ALL active players (odd & even counts >= 2):
    // - Never self-match (A -> A)
    // - Never create mutual 2-cycles (A -> B and B -> A) when N >= 3
    // - Never close a short cycle before the final player draws, so EVERY player gives 1 gift and receives 1 gift!
    const allPlayers = await listActiveChristmasPlayers();
    const pickerByRecipient = new Map<string, string>();
    for (const p of allPlayers) {
      if (p.selectedFriendId) {
        pickerByRecipient.set(p.selectedFriendId, p._id);
      }
    }

    const availableRecipients = allPlayers.filter(
      (p) => p._id !== user._id && !pickerByRecipient.has(p._id)
    );

    if (availableRecipients.length === 0) {
      return NextResponse.json(
        { message: 'No available friends left to assign right now. Need at least 2 registered players.' },
        { status: 400 }
      );
    }

    // Trace backwards from current player to find the start ("head") of their directed chain.
    // Forbidding the chain head until the very last player draws guarantees:
    //   1) ZERO 2-cycles (A -> B and B -> A) for all N >= 3
    //   2) ZERO premature short cycles (no stranded/leftover player ever!)
    //   3) Uniformly random single N-player Hamiltonian cycle!
    let chainHeadId = user._id;
    const visited = new Set<string>([user._id]);
    while (pickerByRecipient.has(chainHeadId)) {
      const prevId = pickerByRecipient.get(chainHeadId)!;
      if (visited.has(prevId)) break;
      visited.add(prevId);
      chainHeadId = prevId;
    }

    const remainingUnplayedAfterCurrent = allPlayers.filter(
      (p) => p._id !== user._id && !p.hasPlayed
    ).length;

    let candidatePool = availableRecipients;
    if (remainingUnplayedAfterCurrent > 0) {
      const cycleSafe = availableRecipients.filter(
        (r) =>
          r._id !== chainHeadId &&
          (allPlayers.length < 3 || r.selectedFriendId !== user._id)
      );
      if (cycleSafe.length > 0) {
        candidatePool = cycleSafe;
      }
    } else if (allPlayers.length >= 3) {
      const nonMutual = availableRecipients.filter((r) => r.selectedFriendId !== user._id);
      if (nonMutual.length > 0) {
        candidatePool = nonMutual;
      }
    }

    const selected = candidatePool[crypto.randomInt(0, candidatePool.length)];
    const now = new Date();
    const db = await getDb();

    const revealPts = CHRISTMAS_ACTIVITY_MAP.get('reveal_friend')?.points ?? 30;
    const nextActivityPoints: Record<string, number> = {
      ...(user.activityPoints || {}),
      reveal_friend: revealPts,
    };
    const nextTotalScore = Object.values(nextActivityPoints).reduce(
      (sum, v) => sum + (Number(v) || 0),
      0
    );

    // Conditional update on hasPlayed: false as an extra DB-level atomicity guard
    const updateRes = await db.collection('christmas_users').updateOne(
      { _id: user._id, hasPlayed: false },
      {
        $set: {
          hasPlayed: true,
          selectedFriendId: selected._id,
          pairedAt: now,
          score: nextTotalScore,
          activityPoints: nextActivityPoints,
          updatedAt: now,
        },
      }
    );

    if (updateRes.modifiedCount === 0) {
      const latest = await getChristmasUserById(user._id);
      const paired = latest?.selectedFriendId
        ? await getChristmasUserById(latest.selectedFriendId)
        : null;
      return NextResponse.json(
        {
          code: 'ALREADY_PLAYED',
          message: 'You have already played and drawn your Christmas Friend. One chance only!',
          friend: paired ? serializeChristmasFriend(paired) : null,
        },
        { status: 403 }
      );
    }

    const isMutual = selected.selectedFriendId === user._id;
    const userContact = user.email || user.phone || 'member';
    const friendContact = selected.email || selected.phone || 'member';

    await logChristmasAction({
      userId: user._id,
      userName: user.name,
      action: 'select_friend',
      details: `Christmas Friend assigned! "${user.name}" (${userContact}) drew "${selected.name}" (${friendContact})${mountainDestroyed ? ` [destroyed in ${shotsFired} shots]` : ''}${fastForward ? ' [fast-forward]' : ''}`,
    });

    return NextResponse.json({
      message: 'Mountain Captured! Your Christmas Friend has been selected!',
      friend: serializeChristmasFriend(selected),
      isMutual,
      pairedAt: now.toISOString(),
    });
  });
}
