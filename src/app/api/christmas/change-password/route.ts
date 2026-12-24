import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/lib/db';
import { hashPassword, verifyPassword } from '@/lib/security-crypto';
import { requireChristmasUser } from '@/lib/christmas/auth';
import { awardChristmasActivity, logChristmasAction } from '@/lib/christmas/store';

export async function POST(req: NextRequest) {
  const auth = await requireChristmasUser(req);
  if (auth.errorResponse) return auth.errorResponse;

  const { user } = auth;
  let body: { currentPassword?: string; newPassword?: string };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ message: 'Invalid JSON request.' }, { status: 400 });
  }

  const currentPassword = String(body?.currentPassword || '');
  const newPassword = String(body?.newPassword || '');

  if (!currentPassword || !newPassword) {
    return NextResponse.json(
      { message: 'Current password and new password are required.' },
      { status: 400 }
    );
  }

  if (!verifyPassword(currentPassword, user.passwordHash)) {
    return NextResponse.json(
      { message: 'Current password is incorrect.' },
      { status: 401 }
    );
  }

  if (newPassword.length < 4 || newPassword.length > 100) {
    return NextResponse.json(
      { message: 'New password must be between 4 and 100 characters long.' },
      { status: 400 }
    );
  }

  if (newPassword === currentPassword) {
    return NextResponse.json(
      { message: 'New password must be different from your current password.' },
      { status: 400 }
    );
  }

  const db = await getDb();
  const now = new Date();
  await db.collection('christmas_users').updateOne(
    { _id: user._id },
    {
      $set: {
        passwordHash: hashPassword(newPassword),
        updatedAt: now,
      },
    }
  );

  await logChristmasAction({
    userId: user._id,
    userName: user.name,
    action: 'change_password',
    details: `Player "${user.name}" changed their account password`,
  });

  const reward = !user.isAdmin
    ? await awardChristmasActivity(user._id, user.name, 'change_password')
    : null;

  return NextResponse.json({
    ok: true,
    message: reward?.awarded
      ? `Your password has been updated! (+${reward.pointsAdded} Scoreboard pts)`
      : 'Your password has been updated successfully!',
    pointsAdded: reward?.pointsAdded || 0,
    totalScore: reward?.totalScore,
  });
}
