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
  const giftStatus = req.nextUrl.searchParams.get('giftStatus') || 'all';
  const queryFilter = (req.nextUrl.searchParams.get('q') || '').trim().toLowerCase();

  const [players, logs] = await Promise.all([
    listAllChristmasPlayers(),
    listRecentChristmasLogs(500),
  ]);

  const sortedPlayers = [...players].sort(
    (a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
  );
  const byId = new Map(sortedPlayers.map((u) => [u._id, u]));

  const pairingRows: Array<Array<string | number>> = [];
  let pairNum = 1;
  for (const u of sortedPlayers) {
    if (!u.hasPlayed || !u.selectedFriendId) continue;
    const friend = byId.get(u.selectedFriendId);
    if (!friend) continue;
    if (queryFilter) {
      const hay = [
        u.name,
        u.email || '',
        u.phone || '',
        friend.name,
        friend.email || '',
        friend.phone || '',
        friend.deliveryAddress || '',
      ]
        .join(' ')
        .toLowerCase();
      if (!hay.includes(queryFilter)) continue;
    }
    const isMutual = friend.selectedFriendId === u._id ? 'Mutual' : 'Secret';
    pairingRows.push([
      pairNum++,
      u.name,
      u.email || '',
      u.phone || '',
      u.giftSent ? 'Yes' : 'No',
      u.giftReceived ? 'Yes' : 'No',
      friend.name,
      friend.email || '',
      friend.phone || '',
      friend.deliveryAddress || '',
      friend.giftReceived ? 'Yes' : 'No',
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
          'Participant Name',
          'Participant Email',
          'Participant Phone',
          'Participant Sent Gift',
          'Participant Got Gift',
          'Christmas Friend Name',
          'Friend Email',
          'Friend Phone',
          'Friend Delivery Address',
          'Friend Got Gift',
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

  const buildGiftStatusRows = (list: typeof sortedPlayers) =>
    list.map((u, idx) => {
      const friend = u.selectedFriendId ? byId.get(u.selectedFriendId) : null;
      return [
        idx + 1,
        u.name,
        u.email || '',
        u.phone || '',
        u.deliveryAddress || '',
        u.city || '',
        u.state || '',
        u.department || '',
        u.wishlist || '',
        isPlayerActive(u) ? 'Active' : 'Deactivated',
        u.hasPlayed ? 'Yes' : 'No',
        friend?.name || '',
        friend?.email || '',
        friend?.phone || '',
        u.giftSent ? 'Yes' : 'No',
        formatDate(u.giftSentAt),
        u.giftSentNote || '',
        u.giftReceived ? 'Yes' : 'No',
        formatDate(u.giftReceivedAt),
        u.giftNote || '',
      ];
    });

  const giftHeaders = [
    '#',
    'Name',
    'Email',
    'Phone',
    'Delivery Address',
    'City',
    'State',
    'Department',
    'Wishlist',
    'Participation',
    'Played',
    'Christmas Friend',
    'Friend Email',
    'Friend Phone',
    'Gift Sent',
    'Sent Uploaded At (UTC)',
    'Sent Gift Note',
    'Gift Received',
    'Gift Uploaded At (UTC)',
    'Gift Note',
  ];

  if (
    giftStatus === 'received' ||
    giftStatus === 'not_received' ||
    giftStatus === 'sent' ||
    giftStatus === 'not_sent'
  ) {
    const isSentScope = giftStatus === 'sent' || giftStatus === 'not_sent';
    const wantFlag = giftStatus === 'received' || giftStatus === 'sent';
    const filtered = sortedPlayers.filter((u) =>
      isSentScope ? Boolean(u.giftSent) === wantFlag : Boolean(u.giftReceived) === wantFlag
    );
    const sheetName = isSentScope
      ? wantFlag
        ? 'Gift Sent'
        : 'Gift Not Sent'
      : wantFlag
        ? 'Gift Received'
        : 'Gift Not Received';
    const filename = isSentScope
      ? wantFlag
        ? 'christmas_gifts_sent.xlsx'
        : 'christmas_gifts_not_sent.xlsx'
      : wantFlag
        ? 'christmas_gifts_received.xlsx'
        : 'christmas_gifts_not_received.xlsx';

    const filteredWorkbook = buildXlsxWorkbook([
      {
        name: sheetName,
        headers: giftHeaders,
        rows: buildGiftStatusRows(filtered),
      },
    ]);

    await logChristmasAction({
      userId: auth.admin._id,
      userName: auth.admin.name,
      action: 'admin_export_excel',
      details: `Exported ${sheetName} Excel report (${filtered.length} participant(s))`,
    });

    return new NextResponse(new Uint8Array(filteredWorkbook), {
      status: 200,
      headers: {
        'Content-Type':
          'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        'Content-Disposition': `attachment; filename="${filename}"`,
        'Cache-Control': 'no-store',
      },
    });
  }

  const usersRows = sortedPlayers.map((u, idx) => {
    const friend = u.selectedFriendId ? byId.get(u.selectedFriendId) : null;
    return [
      idx + 1,
      u.name,
      u.email || '',
      u.phone || '',
      u.deliveryAddress || '',
      u.city || '',
      u.state || '',
      u.department || '',
      u.wishlist || '',
      isPlayerActive(u) ? 'Active' : 'Deactivated',
      u.hasPlayed ? 'Yes' : 'No',
      friend?.name || '',
      friend?.email || '',
      friend?.phone || '',
      friend?.deliveryAddress || '',
      u.giftSent ? 'Yes' : 'No',
      formatDate(u.giftSentAt),
      u.giftSentNote || '',
      u.giftReceived ? 'Yes' : 'No',
      formatDate(u.giftReceivedAt),
      u.giftNote || '',
      typeof u.score === 'number' ? u.score : 0,
      formatDate(u.pairedAt),
      formatDate(u.createdAt),
    ];
  });

  const giftReportRows = buildGiftStatusRows(sortedPlayers);

  const logRows = logs.map((l) => [
    formatDate(l.timestamp),
    l.action,
    l.userName || l.userId || 'System',
    l.details,
  ]);

  const xlsxBuffer = buildXlsxWorkbook([
    {
      name: 'Users & Gift Status',
      headers: [
        '#',
        'Name',
        'Email',
        'Phone',
        'Delivery Address',
        'City',
        'State',
        'Department',
        'Wishlist',
        'Participation',
        'Played',
        'Christmas Friend',
        'Friend Email',
        'Friend Phone',
        'Friend Address',
        'Gift Sent',
        'Sent Uploaded At (UTC)',
        'Sent Gift Note',
        'Gift Received',
        'Gift Uploaded At (UTC)',
        'Gift Note',
        'Activity Score',
        'Paired At (UTC)',
        'Registered At (UTC)',
      ],
      rows: usersRows,
    },
    {
      name: 'Gift Status Report',
      headers: giftHeaders,
      rows: giftReportRows,
    },
    {
      name: 'Pairings Summary',
      headers: [
        'Match #',
        'Participant',
        'Participant Email',
        'Participant Phone',
        'Participant Sent Gift',
        'Participant Got Gift',
        'Christmas Friend',
        'Friend Email',
        'Friend Phone',
        'Friend Address',
        'Friend Got Gift',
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

  const receivedCount = sortedPlayers.filter((u) => Boolean(u.giftReceived)).length;
  await logChristmasAction({
    userId: auth.admin._id,
    userName: auth.admin.name,
    action: 'admin_export_excel',
    details: `Exported full Excel workbook (${sortedPlayers.length} players, ${receivedCount} received gift, ${sortedPlayers.length - receivedCount} not received)`,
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
