import { NextRequest, NextResponse } from 'next/server';
import { requireChristmasAdmin } from '@/lib/christmas/auth';
import { listRecentChristmasLogs } from '@/lib/christmas/store';

export async function GET(req: NextRequest) {
  const auth = await requireChristmasAdmin(req);
  if (auth.errorResponse) return auth.errorResponse;

  const logs = await listRecentChristmasLogs(100);
  return NextResponse.json(
    logs.map((l) => ({
      id: l._id,
      user_id: l.userId,
      user_name: l.userName || 'System',
      action: l.action,
      details: l.details,
      timestamp: new Date(l.timestamp).toISOString(),
    }))
  );
}
