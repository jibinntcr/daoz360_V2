import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/lib/db';
import { requireChristmasUser } from '@/lib/christmas/auth';
import { awardChristmasActivity, logChristmasAction } from '@/lib/christmas/store';

const MAX_PHOTO_DATA_URL_LENGTH = 2_000_000; // ~1.5 MB base64 image payload
const MAX_NOTE_LENGTH = 240;

export async function POST(req: NextRequest) {
  const auth = await requireChristmasUser(req);
  if (auth.errorResponse) return auth.errorResponse;

  const { user } = auth;
  if (user.isAdmin) {
    return NextResponse.json(
      { message: 'Admin accounts do not upload participant sent gift photos.' },
      { status: 403 }
    );
  }

  let body: { photoDataUrl?: string; note?: string };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ message: 'Invalid JSON payload.' }, { status: 400 });
  }

  const photoDataUrl = typeof body.photoDataUrl === 'string' ? body.photoDataUrl.trim() : '';
  const note =
    typeof body.note === 'string' ? body.note.trim().slice(0, MAX_NOTE_LENGTH) : '';

  if (!photoDataUrl) {
    return NextResponse.json(
      { message: 'Please select an image of the Christmas gift you are sending.' },
      { status: 400 }
    );
  }

  if (!/^data:image\/(jpeg|jpg|png|webp|gif);base64,[A-Za-z0-9+/=]+$/.test(photoDataUrl)) {
    return NextResponse.json(
      { message: 'Unsupported image format. Please upload a JPG, PNG, or WebP photo.' },
      { status: 400 }
    );
  }

  if (photoDataUrl.length > MAX_PHOTO_DATA_URL_LENGTH) {
    return NextResponse.json(
      { message: 'Image is too large even after compression. Please pick a smaller photo.' },
      { status: 413 }
    );
  }

  const now = new Date();
  const db = await getDb();
  await db.collection('christmas_users').updateOne(
    { _id: user._id },
    {
      $set: {
        giftSent: true,
        giftSentPhotoUrl: photoDataUrl,
        giftSentNote: note,
        giftSentAt: now,
        updatedAt: now,
      },
    }
  );

  await logChristmasAction({
    userId: user._id,
    userName: user.name,
    action: 'upload_sent_gift_photo',
    details: note
      ? `Uploaded sent Christmas gift photo with note: "${note}"`
      : 'Uploaded sent Christmas gift dispatch photo',
  });

  const reward = await awardChristmasActivity(user._id, user.name, 'upload_sent_gift_photo');

  return NextResponse.json({
    ok: true,
    message: reward.awarded
      ? `Sent gift photo uploaded! Marked as Gift Sent (+${reward.pointsAdded} pts).`
      : 'Sent gift photo uploaded! Marked as Gift Sent.',
    pointsAdded: reward.pointsAdded,
    totalScore: reward.totalScore,
    sentGift: {
      giftSent: true,
      giftSentPhotoUrl: photoDataUrl,
      giftSentNote: note,
      giftSentAt: now.toISOString(),
    },
  });
}

export async function DELETE(req: NextRequest) {
  const auth = await requireChristmasUser(req);
  if (auth.errorResponse) return auth.errorResponse;

  const { user } = auth;
  if (user.isAdmin) {
    return NextResponse.json({ message: 'Forbidden for admin accounts.' }, { status: 403 });
  }

  const now = new Date();
  const db = await getDb();
  await db.collection('christmas_users').updateOne(
    { _id: user._id },
    {
      $set: {
        giftSent: false,
        giftSentPhotoUrl: null,
        giftSentNote: null,
        giftSentAt: null,
        updatedAt: now,
      },
    }
  );

  await logChristmasAction({
    userId: user._id,
    userName: user.name,
    action: 'remove_sent_gift_photo',
    details: 'Removed uploaded sent Christmas gift photo',
  });

  return NextResponse.json({
    ok: true,
    message: 'Sent gift photo removed.',
    sentGift: {
      giftSent: false,
      giftSentPhotoUrl: null,
      giftSentNote: '',
      giftSentAt: null,
    },
  });
}
