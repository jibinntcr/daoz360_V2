import { NextRequest, NextResponse } from 'next/server';
import { requireChristmasAdmin } from '@/lib/christmas/auth';
import {
  isPlayerActive,
  listAllChristmasPlayers,
  listRecentChristmasLogs,
  logChristmasAction,
} from '@/lib/christmas/store';
import { buildXlsxWorkbook } from '@/lib/christmas/xlsx';

function formatDate(d: Date | string | null | undefined): string {
  if (!d) return '';
  const dt = new Date(d);
  if (Number.isNaN(dt.getTime())) return '';
  return dt.toISOString().replace('T', ' ').slice(0, 19);
}

export async function GET(req: NextRequest) {
  const auth = await requireChristmasAdmin(req);
  if (auth.errorResponse) return auth.errorResponse;

  const scope = req.nextUrl.searchParams.get('scope') || 'all';

  const [players, logs] = await Promise.all([
    listAllChristmasPlayers(),
    listRecentChristmasLogs(500),
  ]);

  const sortedPlayers = [...players].sort(
    (a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
  );
  const byId = new Map(sortedPlayers.map((u) => [u._id, u]));

  // All Secret Santa Pairings (Hero -> Christmas Friend, with Mutual indicator)
  const pairingRows: Array<Array<string | number>> = [];
  let pairNum = 1;
  for (const u of sortedPlayers) {
    if (!u.hasPlayed || !u.selectedFriendId) continue;
    const friend = byId.get(u.selectedFriendId);
    if (!friend) continue;
    const isMutual = friend.selectedFriendId === u._id ? 'Mutual' : 'Secret';
    pairingRows.push([
      pairNum++,
      u.name,
      u.phone,
      friend.name,
      friend.phone,
      isMutual,
      formatDate(u.pairedAt),
    ]);
  }

  if (scope === 'paired') {
    const pairedWorkbook = buildXlsxWorkbook([
      {
        name: 'Paired Candidates',
        headers: [
          '#',
          'Hero Name',
          'Hero Phone',
          'Christmas Friend Name',
          'Christmas Friend Phone',
          'Match Type',
          'Paired At (UTC)',
        ],
        rows: pairingRows,
      },
    ]);

    await logChristmasAction({
      userId: auth.admin._id,
      userName: auth.admin.name,
      action: 'admin_export_excel',
      details: `Exported Paired Candidates Excel workbook (${pairingRows.length} paired record(s))`,
    });

    return new NextResponse(new Uint8Array(pairedWorkbook), {
      status: 200,
      headers: {
        'Content-Type':
          'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        'Content-Disposition': 'attachment; filename="christmas_paired_candidates.xlsx"',
        'Cache-Control': 'no-store',
      },
    });
  }

  // Sheet 1: All Users & Pairings
  const usersRows = sortedPlayers.map((u, idx) => {
    const friend = u.selectedFriendId ? byId.get(u.selectedFriendId) : null;
    return [
      idx + 1,
      u.name,
      u.phone,
      isPlayerActive(u) ? 'Active' : 'Deactivated',
      u.hasPlayed ? 'Yes' : 'No',
      friend?.name || '',
      friend?.phone || '',
      formatDate(u.pairedAt),
      formatDate(u.createdAt),
    ];
  });

  // Sheet 3: Activity Logs
  const logRows = logs.map((l) => [
    formatDate(l.timestamp),
    l.action,
    l.userName || l.userId || 'System',
    l.details,
  ]);

  const xlsxBuffer = buildXlsxWorkbook([
    {
      name: 'Users & Pairings',
      headers: [
        '#',
        'Name',
        'Phone',
        'Participation',
        'Played',
        'Christmas Friend',
        'Friend Phone',
        'Paired At (UTC)',
        'Registered At (UTC)',
      ],
      rows: usersRows,
    },
    {
      name: 'Pairings Summary',
      headers: [
        'Match #',
        'Hero',
        'Hero Phone',
        'Christmas Friend',
        'Friend Phone',
        'Match Type',
        'Paired At (UTC)',
      ],
      rows: pairingRows,
    },
    {
      name: 'Activity Logs',
      headers: ['Timestamp (UTC)', 'Action', 'Actor', 'Details'],
      rows: logRows,
    },
  ]);

  await logChristmasAction({
    userId: auth.admin._id,
    userName: auth.admin.name,
    action: 'admin_export_excel',
    details: `Exported full Excel workbook (${sortedPlayers.length} players, ${pairingRows.length} pairings)`,
  });

  return new NextResponse(new Uint8Array(xlsxBuffer), {
    status: 200,
    headers: {
      'Content-Type':
        'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'Content-Disposition': 'attachment; filename="christmas_friends.xlsx"',
      'Cache-Control': 'no-store',
    },
  });
}
