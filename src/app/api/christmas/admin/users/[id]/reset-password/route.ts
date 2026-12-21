import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/lib/db';
import { hashPassword } from '@/lib/security-crypto';
import { requireChristmasAdmin } from '@/lib/christmas/auth';
import { getChristmasUserById, logChristmasAction } from '@/lib/christmas/store';

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireChristmasAdmin(req);
  if (auth.errorResponse) return auth.errorResponse;

  const { id } = await context.params;
  const user = await getChristmasUserById(id);
  if (!user) {
    return NextResponse.json({ message: 'User not found.' }, { status: 404 });
  }
  if (user.isAdmin) {
    return NextResponse.json({ message: 'Cannot reset default admin password here.' }, { status: 400 });
  }

  let newPassword = '123456';
  try {
    const body = await req.json();
    if (typeof body?.password === 'string' && body.password.trim().length >= 4) {
      newPassword = body.password.trim();
    }
  } catch {
    // use default 123456
  }

  const db = await getDb();
  await db.collection('christmas_users').updateOne(
    { _id: user._id },
    {
      $set: {
        passwordHash: hashPassword(newPassword),
        updatedAt: new Date(),
      },
    }
  );

  await logChristmasAction({
    userId: auth.admin._id,
    userName: auth.admin.name,
    action: 'admin_reset_password',
    details: `Reset password for player "${user.name}" (${user.phone})`,
  });

  return NextResponse.json({
    message: `Password for ${user.name} reset to: ${newPassword}`,
    newPassword,
  });
}
