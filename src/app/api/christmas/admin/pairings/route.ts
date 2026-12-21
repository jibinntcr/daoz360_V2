import { NextRequest, NextResponse } from 'next/server';
import { requireChristmasAdmin } from '@/lib/christmas/auth';
import { listAllChristmasPlayers } from '@/lib/christmas/store';

export async function GET(req: NextRequest) {
  const auth = await requireChristmasAdmin(req);
  if (auth.errorResponse) return auth.errorResponse;

  const players = await listAllChristmasPlayers();
  const byId = new Map(players.map((u) => [u._id, u]));

  const pairs: Array<{
    hero: string;
    hero_phone: string;
    friend: string;
    friend_phone: string;
    is_mutual: boolean;
    paired_at: string | null;
  }> = [];

  for (const u of players) {
    if (!u.hasPlayed || !u.selectedFriendId) continue;
    const friend = byId.get(u.selectedFriendId);
    if (!friend) continue;

    pairs.push({
      hero: u.name,
      hero_phone: u.phone,
      friend: friend.name,
      friend_phone: friend.phone,
      is_mutual: friend.selectedFriendId === u._id,
      paired_at: u.pairedAt ? new Date(u.pairedAt).toISOString() : null,
    });
  }

  return NextResponse.json(pairs);
}
