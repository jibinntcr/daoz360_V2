import { NextRequest, NextResponse } from 'next/server';
import { requireChristmasUser } from '@/lib/christmas/auth';
import {
  CHRISTMAS_ACTIVITY_CATALOG,
  isPlayerActive,
  listAllChristmasPlayers,
} from '@/lib/christmas/store';

export async function GET(req: NextRequest) {
  const auth = await requireChristmasUser(req);
  if (auth.errorResponse) return auth.errorResponse;

  const { user } = auth;
  const players = (await listAllChristmasPlayers()).filter(isPlayerActive);

  const ranked = players
    .map((p) => {
      const actMap = p.activityPoints || {};
      const computedScore =
        typeof p.score === 'number'
          ? p.score
          : Object.values(actMap).reduce((s, v) => s + (Number(v) || 0), 0);
      const completedCount = Object.values(actMap).filter((v) => Number(v) > 0).length;
      return {
        id: p._id,
        name: p.name,
        city: p.city || '',
        department: p.department || '',
        score: computedScore,
        completedCount,
        isMe: p._id === user._id,
      };
    })
    .sort((a, b) => b.score - a.score || b.completedCount - a.completedCount || a.name.localeCompare(b.name));

  const myIndex = ranked.findIndex((r) => r.id === user._id);
  const myEntry = myIndex >= 0 ? ranked[myIndex] : null;
  const myActivityPoints = user.activityPoints || {};

  const maxPossibleScore = CHRISTMAS_ACTIVITY_CATALOG.reduce((sum, item) => sum + item.points, 0);

  return NextResponse.json({
    myScore: myEntry?.score ?? (user.score || 0),
    myRank: myIndex >= 0 ? myIndex + 1 : null,
    totalPlayers: ranked.length,
    maxPossibleScore,
    myActivityPoints,
    activities: CHRISTMAS_ACTIVITY_CATALOG.map((item) => ({
      ...item,
      earned: Boolean(myActivityPoints[item.key] && myActivityPoints[item.key] > 0),
    })),
    leaderboard: ranked.slice(0, 20).map((entry, idx) => ({
      rank: idx + 1,
      name: entry.name,
      city: entry.city,
      department: entry.department,
      score: entry.score,
      completedCount: entry.completedCount,
      isMe: entry.isMe,
    })),
  });
}
