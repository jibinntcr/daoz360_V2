import crypto from 'crypto';
import { getDb } from '@/lib/db';
import { hashPassword } from '@/lib/security-crypto';
import {
  ChristmasLogRecord,
  ChristmasSettingsRecord,
  ChristmasUserRecord,
} from './types';

export const CHRISTMAS_SETTINGS_ID = 'christmas_game_settings_v1';
export const CHRISTMAS_GAME_DURATION_SECONDS = 300; // 5 minutes
export const CHRISTMAS_MIN_ELAPSED_SECONDS = 285; // 15s grace for timer drift

export interface ChristmasActivityMeta {
  key: string;
  label: string;
  points: number;
  icon: string;
  category: 'account' | 'game' | 'card' | 'celebration';
}

export const CHRISTMAS_ACTIVITY_CATALOG: ReadonlyArray<ChristmasActivityMeta> = [
  { key: 'login_welcome', label: 'Joined Secret Santa 2026 Session', points: 10, icon: '🎄', category: 'account' },
  { key: 'change_password', label: 'Secured Account Password', points: 15, icon: '🔑', category: 'account' },
  { key: 'update_profile', label: 'Updated Profile & Photo', points: 15, icon: '👤', category: 'account' },
  { key: 'play_game_wheel', label: 'Spun The Magic Wheel', points: 20, icon: '🎡', category: 'game' },
  { key: 'play_game_mystery_box', label: 'Opened Mystery Gift Box', points: 20, icon: '🎁', category: 'game' },
  { key: 'play_game_gift_dash', label: "Completed Santa's Gift Dash", points: 20, icon: '🛷', category: 'game' },
  { key: 'play_game_golden_envelope', label: 'Unsealed Golden Envelope', points: 20, icon: '✉️', category: 'game' },
  { key: 'play_game_snow_globe', label: 'Shook Magic Snow Globe', points: 20, icon: '❄️', category: 'game' },
  { key: 'play_game_memory_match', label: 'Cleared Festive Memory Match', points: 20, icon: '🃏', category: 'game' },
  { key: 'reveal_friend', label: 'Unwrapped Christmas Friend', points: 30, icon: '✨', category: 'celebration' },
  { key: 'create_promo_card', label: 'Created Social Media Share Card', points: 25, icon: '🎨', category: 'card' },
  { key: 'create_greeting_card', label: 'Designed Festive Greeting Card', points: 20, icon: '💌', category: 'card' },
  { key: 'upload_gift_photo', label: 'Uploaded Received Gift Photo', points: 35, icon: '📸', category: 'celebration' },
  { key: 'upload_sent_gift_photo', label: 'Uploaded Sent Gift Photo', points: 35, icon: '📦', category: 'celebration' },
  { key: 'solve_santa_puzzle', label: 'Cracked Secret Santa Mystery Puzzle', points: 50, icon: '🧩', category: 'celebration' },
];

export const CHRISTMAS_ACTIVITY_MAP = new Map<string, ChristmasActivityMeta>(
  CHRISTMAS_ACTIVITY_CATALOG.map((item) => [item.key, item])
);

let initPromise: Promise<void> | null = null;

// Global in-process mutex queue so simultaneous Reveal clicks or mid-game admin edits
// are strictly serialized and can never double-assign a friend or break the single-cycle invariant.
const globalDrawLockKey = '__daoz360ChristmasDrawLockChain';
const globalScope = globalThis as unknown as Record<string, Promise<void> | undefined>;

export async function withChristmasDrawLock<T>(fn: () => Promise<T>): Promise<T> {
  const previous = globalScope[globalDrawLockKey] ?? Promise.resolve();
  let release!: () => void;
  const current = new Promise<void>((resolve) => {
    release = resolve;
  });
  globalScope[globalDrawLockKey] = previous.then(() => current);

  await previous;
  try {
    return await fn();
  } finally {
    release();
  }
}

export function normalizePhone(raw: string): string {
  const trimmed = (raw || '').trim();
  if (trimmed.toLowerCase() === 'admin') return 'admin';
  const hasPlus = trimmed.startsWith('+');
  const digits = trimmed.replace(/\D+/g, '');
  if (!digits) return trimmed.replace(/\s+/g, '');
  return hasPlus ? `+${digits}` : digits;
}

export function normalizeEmail(raw: string): string {
  return (raw || '').trim().toLowerCase();
}

export function serializeChristmasFriend(user: ChristmasUserRecord) {
  return {
    id: user._id,
    name: user.name,
    phone: user.phone || '',
    email: user.email || '',
    deliveryAddress: user.deliveryAddress || '',
    city: user.city || '',
    state: user.state || '',
    department: user.department || '',
    wishlist: user.wishlist || '',
    photoUrl: user.photoUrl || '',
  };
}

export function phoneDigitsOnly(raw: string): string {
  const trimmed = (raw || '').trim();
  if (trimmed.toLowerCase() === 'admin') return 'admin';
  return trimmed.replace(/\D+/g, '');
}

export function generateChristmasId(prefix: string): string {
  return `${prefix}_${crypto.randomBytes(8).toString('hex')}`;
}

/**
 * Ensures the default Christmas Admin account (phone: "admin", password: "admin123")
 * and initial game settings record exist in the database.
 */
export async function ensureChristmasInitialized(): Promise<void> {
  if (!initPromise) {
    initPromise = (async () => {
      const db = await getDb();
      const usersCol = db.collection('christmas_users');
      const settingsCol = db.collection('christmas_settings');
      const now = new Date();

      const existingAdmin = await usersCol.findOne({ phone: 'admin' });
      if (!existingAdmin) {
        await usersCol.insertOne({
          _id: 'xmas_admin_01',
          name: 'Admin',
          phone: 'admin',
          passwordHash: hashPassword('admin123'),
          isAdmin: true,
          hasPlayed: false,
          selectedFriendId: null,
          pairedAt: null,
          gameStartedAt: null,
          createdAt: now,
          updatedAt: now,
        });
      }

      const existingSettings = await settingsCol.findOne({ _id: CHRISTMAS_SETTINGS_ID });
      if (!existingSettings) {
        await settingsCol.insertOne({
          _id: CHRISTMAS_SETTINGS_ID,
          gameStarted: false,
          startedAt: null,
          updatedAt: now,
        });
      }
    })().catch((err) => {
      initPromise = null;
      throw err;
    });
  }
  await initPromise;
}

export async function getChristmasSettings(): Promise<ChristmasSettingsRecord> {
  await ensureChristmasInitialized();
  const db = await getDb();
  const settings = await db
    .collection('christmas_settings')
    .findOne({ _id: CHRISTMAS_SETTINGS_ID });

  if (settings) return settings as ChristmasSettingsRecord;
  const fallback: ChristmasSettingsRecord = {
    _id: CHRISTMAS_SETTINGS_ID,
    gameStarted: false,
    startedAt: null,
    updatedAt: new Date(),
  };
  await db.collection('christmas_settings').insertOne(fallback);
  return fallback;
}

export async function setChristmasGameStarted(started: boolean): Promise<ChristmasSettingsRecord> {
  await ensureChristmasInitialized();
  const db = await getDb();
  const now = new Date();
  await db.collection('christmas_settings').updateOne(
    { _id: CHRISTMAS_SETTINGS_ID },
    {
      $set: {
        gameStarted: started,
        startedAt: started ? now : null,
        updatedAt: now,
      },
    }
  );
  return getChristmasSettings();
}

export async function setChristmasPuzzleEnabled(enabled: boolean): Promise<ChristmasSettingsRecord> {
  await ensureChristmasInitialized();
  const db = await getDb();
  const now = new Date();
  await db.collection('christmas_settings').updateOne(
    { _id: CHRISTMAS_SETTINGS_ID },
    {
      $set: {
        puzzleEnabled: enabled,
        updatedAt: now,
      },
    }
  );
  return getChristmasSettings();
}

export async function awardChristmasActivity(
  userId: string,
  userName: string,
  activityKey: string
): Promise<{
  awarded: boolean;
  pointsAdded: number;
  totalScore: number;
  activityPoints: Record<string, number>;
  label: string;
}> {
  const meta = CHRISTMAS_ACTIVITY_MAP.get(activityKey);
  if (!meta) {
    return {
      awarded: false,
      pointsAdded: 0,
      totalScore: 0,
      activityPoints: {},
      label: '',
    };
  }

  return withChristmasDrawLock(async () => {
    const user = await getChristmasUserById(userId);
    if (!user || user.isAdmin) {
      return {
        awarded: false,
        pointsAdded: 0,
        totalScore: 0,
        activityPoints: {},
        label: meta.label,
      };
    }

    const existingMap: Record<string, number> = {
      ...(user.activityPoints || {}),
    };

    if (typeof existingMap[activityKey] === 'number' && existingMap[activityKey] > 0) {
      const currentTotal = Object.values(existingMap).reduce((sum, v) => sum + (Number(v) || 0), 0);
      return {
        awarded: false,
        pointsAdded: 0,
        totalScore: currentTotal,
        activityPoints: existingMap,
        label: meta.label,
      };
    }

    existingMap[activityKey] = meta.points;
    const totalScore = Object.values(existingMap).reduce((sum, v) => sum + (Number(v) || 0), 0);
    const db = await getDb();
    await db.collection('christmas_users').updateOne(
      { _id: userId },
      {
        $set: {
          score: totalScore,
          activityPoints: existingMap,
          updatedAt: new Date(),
        },
      }
    );

    await logChristmasAction({
      userId,
      userName,
      action: 'activity_score',
      details: `+${meta.points} pts for "${meta.label}" (Total: ${totalScore} pts)`,
    });

    return {
      awarded: true,
      pointsAdded: meta.points,
      totalScore,
      activityPoints: existingMap,
      label: meta.label,
    };
  });
}

export async function getChristmasUserById(id: string): Promise<ChristmasUserRecord | null> {
  await ensureChristmasInitialized();
  const db = await getDb();
  const user = await db.collection('christmas_users').findOne({ _id: id });
  return (user as ChristmasUserRecord | null) || null;
}

export async function getChristmasUserByPhone(phone: string): Promise<ChristmasUserRecord | null> {
  await ensureChristmasInitialized();
  const trimmed = (phone || '').trim();
  if (!trimmed) return null;
  const db = await getDb();
  const normalized = normalizePhone(trimmed);
  if (!normalized) return null;
  const exact = await db.collection('christmas_users').findOne({ phone: normalized });
  if (exact) return exact as ChristmasUserRecord;

  // Canonical digits-only check so formatting variants (+91 98765-43210 vs 9876543210) match seamlessly
  const digits = phoneDigitsOnly(trimmed);
  if (!digits || digits === 'admin') return null;
  const all = (await db.collection('christmas_users').find({}).toArray()) as ChristmasUserRecord[];
  const exactDigitsMatch = all.find((u) => {
    const uDigits = phoneDigitsOnly(u.phone || '');
    return Boolean(uDigits) && uDigits === digits;
  });
  if (exactDigitsMatch) return exactDigitsMatch;

  if (digits.length >= 10) {
    const tail10 = digits.slice(-10);
    const tailMatch = all.find((u) => {
      const uDigits = phoneDigitsOnly(u.phone || '');
      return uDigits.length >= 10 && uDigits.slice(-10) === tail10;
    });
    if (tailMatch) return tailMatch;
  }
  return null;
}

export async function getChristmasUserByEmail(email: string): Promise<ChristmasUserRecord | null> {
  await ensureChristmasInitialized();
  const normalized = normalizeEmail(email);
  if (!normalized) return null;
  const db = await getDb();
  const exact = await db.collection('christmas_users').findOne({ email: normalized });
  if (exact) return exact as ChristmasUserRecord;
  const all = (await db.collection('christmas_users').find({}).toArray()) as ChristmasUserRecord[];
  const matched = all.find((u) => normalizeEmail(u.email || '') === normalized);
  return matched || null;
}

export async function getChristmasUserByIdentifier(
  identifier: string
): Promise<ChristmasUserRecord | null> {
  const raw = (identifier || '').trim();
  if (!raw) return null;
  if (raw.toLowerCase() === 'admin') {
    return getChristmasUserByPhone('admin');
  }
  if (raw.includes('@')) {
    return getChristmasUserByEmail(raw);
  }
  const byPhone = await getChristmasUserByPhone(raw);
  if (byPhone) return byPhone;
  return getChristmasUserByEmail(raw);
}

export async function logChristmasAction(params: {
  userId: string | null;
  userName?: string;
  action: ChristmasLogRecord['action'];
  details: string;
}): Promise<void> {
  await ensureChristmasInitialized();
  const db = await getDb();
  await db.collection('christmas_logs').insertOne({
    _id: generateChristmasId('xlog'),
    userId: params.userId,
    userName: params.userName,
    action: params.action,
    details: params.details,
    timestamp: new Date(),
  });
}

export function isPlayerActive(user: ChristmasUserRecord): boolean {
  return user.isActive !== false;
}

export async function listAvailableChristmasFriends(excludeUserId: string): Promise<ChristmasUserRecord[]> {
  await ensureChristmasInitialized();
  const db = await getDb();
  const allPlayers = (await db
    .collection('christmas_users')
    .find({ isAdmin: false })
    .sort({ createdAt: 1 })
    .toArray()) as ChristmasUserRecord[];

  const activePlayers = allPlayers.filter(isPlayerActive);

  // Secret Santa rule: anyone active & not yet drawn as someone's Christmas Friend (and not self) is available.
  // Mutual pairing (A -> B and B -> A) is naturally allowed because playing does not mark A as already drawn.
  const alreadyPickedIds = new Set<string>();
  for (const p of activePlayers) {
    if (p.selectedFriendId) {
      alreadyPickedIds.add(p.selectedFriendId);
    }
  }

  return activePlayers.filter(
    (u) => u._id !== excludeUserId && !alreadyPickedIds.has(u._id)
  );
}

export async function listActiveChristmasPlayers(): Promise<ChristmasUserRecord[]> {
  const all = await listAllChristmasPlayers();
  return all.filter(isPlayerActive);
}

export async function listAllChristmasPlayers(): Promise<ChristmasUserRecord[]> {
  await ensureChristmasInitialized();
  const db = await getDb();
  return (await db
    .collection('christmas_users')
    .find({ isAdmin: false })
    .sort({ createdAt: -1 })
    .toArray()) as ChristmasUserRecord[];
}

export async function listRecentChristmasLogs(limit = 100): Promise<ChristmasLogRecord[]> {
  await ensureChristmasInitialized();
  const db = await getDb();
  return (await db
    .collection('christmas_logs')
    .find({})
    .sort({ timestamp: -1 })
    .limit(limit)
    .toArray()) as ChristmasLogRecord[];
}
