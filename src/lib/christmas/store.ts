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

let initPromise: Promise<void> | null = null;

export function normalizePhone(raw: string): string {
  const trimmed = (raw || '').trim();
  if (trimmed.toLowerCase() === 'admin') return 'admin';
  const hasPlus = trimmed.startsWith('+');
  const digits = trimmed.replace(/\D+/g, '');
  if (!digits) return trimmed.replace(/\s+/g, '');
  return hasPlus ? `+${digits}` : digits;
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

export async function getChristmasUserById(id: string): Promise<ChristmasUserRecord | null> {
  await ensureChristmasInitialized();
  const db = await getDb();
  const user = await db.collection('christmas_users').findOne({ _id: id });
  return (user as ChristmasUserRecord | null) || null;
}

export async function getChristmasUserByPhone(phone: string): Promise<ChristmasUserRecord | null> {
  await ensureChristmasInitialized();
  const db = await getDb();
  const normalized = normalizePhone(phone);
  const exact = await db.collection('christmas_users').findOne({ phone: normalized });
  if (exact) return exact as ChristmasUserRecord;

  // Canonical digits-only check so formatting variants (+91 98765-43210 vs 9876543210) stay strictly unique
  const digits = phoneDigitsOnly(phone);
  if (!digits || digits === 'admin') return null;
  const all = (await db.collection('christmas_users').find({}).toArray()) as ChristmasUserRecord[];
  const matched = all.find((u) => phoneDigitsOnly(u.phone) === digits);
  return matched || null;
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
