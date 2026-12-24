import { NextRequest, NextResponse } from 'next/server';
import { requireChristmasUser } from '@/lib/christmas/auth';
import { awardChristmasActivity } from '@/lib/christmas/store';

const CLIENT_ALLOWED_ACTIVITIES = new Set([
  'play_game_wheel',
  'play_game_mystery_box',
  'play_game_gift_dash',
  'play_game_golden_envelope',
  'play_game_snow_globe',
  'play_game_memory_match',
  'create_promo_card',
  'create_greeting_card',
]);

export async function POST(req: NextRequest) {
  const auth = await requireChristmasUser(req);
  if (auth.errorResponse) return auth.errorResponse;

  const { user } = auth;
  if (user.isAdmin) {
    return NextResponse.json({ message: 'Admin accounts are excluded from player scoreboard.' }, { status: 403 });
  }

  let body: { activityKey?: string };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ message: 'Invalid JSON payload.' }, { status: 400 });
  }

  const activityKey = String(body?.activityKey || '').trim();
  if (!CLIENT_ALLOWED_ACTIVITIES.has(activityKey)) {
    return NextResponse.json({ message: 'Unknown or restricted activity.' }, { status: 400 });
  }

  const result = await awardChristmasActivity(user._id, user.name, activityKey);
  return NextResponse.json({
    ok: true,
    ...result,
  });
}
