import { NextRequest, NextResponse } from 'next/server';
import { requireChristmasAdmin } from '@/lib/christmas/auth';
import { isPlayerActive, listAllChristmasPlayers } from '@/lib/christmas/store';

export async function GET(req: NextRequest) {
  const auth = await requireChristmasAdmin(req);
  if (auth.errorResponse) return auth.errorResponse;

  const players = await listAllChristmasPlayers();
  const byId = new Map(players.map((u) => [u._id, u]));

  const result = players.map((u) => {
    const friend = u.selectedFriendId ? byId.get(u.selectedFriendId) : null;
    return {
      id: u._id,
      name: u.name,
      phone: u.phone || '',
      email: u.email || '',
      delivery_address: u.deliveryAddress || '',
      city: u.city || '',
      state: u.state || '',
      department: u.department || '',
      wishlist: u.wishlist || '',
      is_active: isPlayerActive(u),
      has_played: u.hasPlayed,
      friend_id: friend?._id || null,
      friend_name: friend?.name || null,
      friend_phone: friend?.phone || null,
      friend_email: friend?.email || null,
      paired_at: u.pairedAt ? new Date(u.pairedAt).toISOString() : null,
      gift_received: Boolean(u.giftReceived),
      gift_photo_url: u.giftPhotoUrl || null,
      gift_note: u.giftNote || '',
      gift_received_at: u.giftReceivedAt ? new Date(u.giftReceivedAt).toISOString() : null,
      gift_sent: Boolean(u.giftSent),
      gift_sent_photo_url: u.giftSentPhotoUrl || null,
      gift_sent_note: u.giftSentNote || '',
      gift_sent_at: u.giftSentAt ? new Date(u.giftSentAt).toISOString() : null,
      score: typeof u.score === 'number' ? u.score : 0,
      puzzle_solved: Boolean(u.puzzleSolved),
      created_at: new Date(u.createdAt).toISOString(),
    };
  });

  return NextResponse.json(result);
}
