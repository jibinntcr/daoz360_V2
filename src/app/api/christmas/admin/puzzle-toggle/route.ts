import { NextRequest, NextResponse } from 'next/server';
import { requireChristmasAdmin } from '@/lib/christmas/auth';
import { logChristmasAction, setChristmasPuzzleEnabled } from '@/lib/christmas/store';

export async function POST(req: NextRequest) {
  const auth = await requireChristmasAdmin(req);
  if (auth.errorResponse) return auth.errorResponse;

  let nextEnabled = true;
  try {
    const body = await req.json();
    if (typeof body?.puzzleEnabled === 'boolean') {
      nextEnabled = body.puzzleEnabled;
    }
  } catch {
    // default true
  }

  const settings = await setChristmasPuzzleEnabled(nextEnabled);

  await logChristmasAction({
    userId: auth.admin._id,
    userName: auth.admin.name,
    action: 'admin_toggle_puzzle',
    details: nextEnabled
      ? 'Admin ENABLED the "Guess Your Secret Santa" mystery puzzle on participant home pages'
      : 'Admin HID the "Guess Your Secret Santa" mystery puzzle from participant home pages',
  });

  return NextResponse.json({
    ok: true,
    puzzle_enabled: Boolean(settings.puzzleEnabled),
    message: nextEnabled
      ? '🧩 "Guess Your Secret Santa" puzzle is now VISIBLE on participant home pages!'
      : '🔒 "Guess Your Secret Santa" puzzle is now HIDDEN from participant home pages.',
  });
}
