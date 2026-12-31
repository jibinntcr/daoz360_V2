import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/lib/db';
import { requireChristmasAdmin } from '@/lib/christmas/auth';
import {
  getChristmasUserByEmail,
  getChristmasUserById,
  getChristmasUserByPhone,
  logChristmasAction,
  normalizeEmail,
  normalizePhone,
  phoneDigitsOnly,
  withChristmasDrawLock,
} from '@/lib/christmas/store';

export async function PUT(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireChristmasAdmin(req);
  if (auth.errorResponse) return auth.errorResponse;

  const { id } = await context.params;
  const body = await req.json();

  return withChristmasDrawLock(async () => {
    const user = await getChristmasUserById(id);
    if (!user) {
      return NextResponse.json({ message: 'User not found.' }, { status: 404 });
    }
    if (user.isAdmin) {
      return NextResponse.json({ message: 'Cannot edit default admin via player table.' }, { status: 400 });
    }

    const updates: Record<string, unknown> = { updatedAt: new Date() };

  if (typeof body?.name === 'string') {
    const cleanName = body.name.trim();
    if (!cleanName) {
      return NextResponse.json({ message: 'Name cannot be empty.' }, { status: 400 });
    }
    updates.name = cleanName;
  }

  if (typeof body?.email === 'string') {
    const cleanEmail = normalizeEmail(body.email);
    if (cleanEmail) {
      if (cleanEmail === 'admin' || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
        return NextResponse.json({ message: 'Please enter a valid email address.' }, { status: 400 });
      }
      const existingEmail = await getChristmasUserByEmail(cleanEmail);
      if (existingEmail && existingEmail._id !== user._id) {
        return NextResponse.json({ message: 'Email address is already used by another player.' }, { status: 409 });
      }
    }
    updates.email = cleanEmail;
  }

  if (typeof body?.deliveryAddress === 'string') {
    updates.deliveryAddress = body.deliveryAddress.trim();
  }

  if (typeof body?.phone === 'string') {
    const trimmedPhone = body.phone.trim();
    const effectiveEmail =
      typeof updates.email === 'string' ? updates.email : user.email || '';
    if (!trimmedPhone) {
      if (!effectiveEmail) {
        return NextResponse.json(
          { message: 'Either phone number or email address is required.' },
          { status: 400 }
        );
      }
      updates.phone = '';
    } else {
      const cleanPhone = normalizePhone(trimmedPhone);
      const digits = phoneDigitsOnly(cleanPhone);
      if (cleanPhone.toLowerCase() === 'admin' || digits.length < 6 || digits.length > 15) {
        return NextResponse.json(
          { message: 'Please enter a valid phone number (6 to 15 digits).' },
          { status: 400 }
        );
      }
      const existing = await getChristmasUserByPhone(cleanPhone);
      if (existing && existing._id !== user._id) {
        return NextResponse.json(
          { message: 'Phone number is already used by another player.' },
          { status: 409 }
        );
      }
      updates.phone = cleanPhone;
    }
  }

  if (typeof body?.giftReceived === 'boolean') {
    updates.giftReceived = body.giftReceived;
    updates.giftReceivedAt = body.giftReceived
      ? user.giftReceivedAt || new Date()
      : null;
  }

  if (typeof body?.giftSent === 'boolean') {
    updates.giftSent = body.giftSent;
    updates.giftSentAt = body.giftSent ? user.giftSentAt || new Date() : null;
  }

  const db = await getDb();

  if (typeof body?.isActive === 'boolean') {
    if (!body.isActive) {
      if (user.hasPlayed) {
        return NextResponse.json(
          { message: 'Cannot deactivate a player who has already played.' },
          { status: 400 }
        );
      }
      const drawnBy = await db
        .collection('christmas_users')
        .findOne({ selectedFriendId: user._id });
      if (drawnBy) {
        return NextResponse.json(
          { message: 'Cannot deactivate a player who has already been drawn as someone\'s Christmas Friend.' },
          { status: 400 }
        );
      }
    }
    updates.isActive = body.isActive;
  }

  await db.collection('christmas_users').updateOne({ _id: user._id }, { $set: updates });

  if (
    typeof body?.giftReceived === 'boolean' &&
    body.name === undefined &&
    body.phone === undefined &&
    body.email === undefined &&
    body.deliveryAddress === undefined &&
    body.isActive === undefined
  ) {
    await logChristmasAction({
      userId: auth.admin._id,
      userName: auth.admin.name,
      action: 'admin_edit_user',
      details: `${body.giftReceived ? 'Marked' : 'Unmarked'} "${user.name}" as Gift Received`,
    });
    return NextResponse.json({
      message: body.giftReceived
        ? `Marked "${user.name}" as Gift Received.`
        : `Marked "${user.name}" as Gift Not Received.`,
      gift_received: body.giftReceived,
      gift_received_at: updates.giftReceivedAt
        ? new Date(updates.giftReceivedAt as Date).toISOString()
        : null,
    });
  }

  if (typeof body?.isActive === 'boolean' && body.name === undefined && body.phone === undefined) {
    await logChristmasAction({
      userId: auth.admin._id,
      userName: auth.admin.name,
      action: 'admin_toggle_active',
      details: `${body.isActive ? 'Activated' : 'Deactivated'} player "${user.name}" (${user.phone})`,
    });
    return NextResponse.json({
      message: body.isActive
        ? `Player "${user.name}" has been activated.`
        : `Player "${user.name}" has been deactivated for this round.`,
      is_active: body.isActive,
    });
  }

    await logChristmasAction({
      userId: auth.admin._id,
      userName: auth.admin.name,
      action: 'admin_edit_user',
      details: `Edited player "${user.name}" (${user.phone}) -> "${updates.name || user.name}" (${updates.phone || user.phone})`,
    });

    return NextResponse.json({ message: 'User updated successfully.' });
  });
}

export async function DELETE(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireChristmasAdmin(req);
  if (auth.errorResponse) return auth.errorResponse;

  const { id } = await context.params;
  return withChristmasDrawLock(async () => {
    const user = await getChristmasUserById(id);
    if (!user) {
      return NextResponse.json({ message: 'User not found.' }, { status: 404 });
    }
    if (user.isAdmin) {
      return NextResponse.json({ message: 'Cannot delete Admin account.' }, { status: 400 });
    }

    const db = await getDb();

    // If another player had drawn this deleted user as their Christmas Friend, reset that player so they can draw again
    const picker = await db
      .collection('christmas_users')
      .findOne({ selectedFriendId: user._id });

    if (picker) {
      await db.collection('christmas_users').updateOne(
        { _id: picker._id },
        {
          $set: {
            hasPlayed: false,
            selectedFriendId: null,
            pairedAt: null,
            gameStartedAt: null,
            updatedAt: new Date(),
          },
        }
      );
    }

    await db.collection('christmas_users').deleteOne({ _id: user._id });

    await logChristmasAction({
      userId: auth.admin._id,
      userName: auth.admin.name,
      action: 'admin_delete_user',
      details: `Deleted player "${user.name}" (${user.phone || user.email || ''})${picker ? ` and reset "${picker.name}" to draw again` : ''}`,
    });

    return NextResponse.json({ message: 'User deleted successfully.' });
  });
}
