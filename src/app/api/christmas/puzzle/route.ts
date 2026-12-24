import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/lib/db';
import { requireChristmasUser } from '@/lib/christmas/auth';
import {
  awardChristmasActivity,
  getChristmasSettings,
  listAllChristmasPlayers,
  logChristmasAction,
} from '@/lib/christmas/store';
import type { ChristmasUserRecord } from '@/lib/christmas/types';

const MAX_PUZZLE_ATTEMPTS = 3;

function stripHonorifics(name: string): string {
  return name
    .replace(/^(dr\.?|prof\.?|mr\.?|ms\.?|mrs\.?)\s+/gi, '')
    .replace(/[.,]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function normalizeForMatch(name: string): string {
  return stripHonorifics(name).toLowerCase().replace(/[^a-z0-9\s]/g, '').replace(/\s+/g, ' ').trim();
}

function buildMaskedPattern(rawName: string): string {
  const clean = stripHonorifics(rawName);
  return clean
    .split(' ')
    .map((word) => {
      if (word.length <= 2) return word[0] + '_'.repeat(Math.max(0, word.length - 1));
      return word[0] + ' ' + '_ '.repeat(word.length - 2) + word[word.length - 1];
    })
    .join('   ');
}

function scrambleDeterministic(word: string, seed: string): string {
  const chars = word.toUpperCase().replace(/[^A-Z]/g, '').split('');
  if (chars.length <= 2) return chars.join(' ');
  // Deterministic Fisher-Yates shuffle based on seed so clue stays stable across refreshes
  let hash = 0;
  for (let i = 0; i < seed.length; i++) {
    hash = (hash * 31 + seed.charCodeAt(i)) >>> 0;
  }
  const copy = [...chars];
  for (let i = copy.length - 1; i > 0; i--) {
    hash = (hash * 1664525 + 1013904223) >>> 0;
    const j = hash % (i + 1);
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  if (copy.join('') === chars.join('') && copy.length > 2) {
    [copy[0], copy[copy.length - 1]] = [copy[copy.length - 1], copy[0]];
  }
  return copy.join(' · ');
}

function buildSafeClues(santa: ChristmasUserRecord) {
  const cleanName = stripHonorifics(santa.name);
  const words = cleanName.split(' ').filter(Boolean);
  const primaryWord = words.find((w) => w.length >= 3) || words[0] || 'Santa';
  const letterCount = cleanName.replace(/\s+/g, '').length;
  const location = [santa.city, santa.state].filter(Boolean).join(', ');

  return [
    {
      level: 1,
      title: 'Clue 1 · Festive Origin',
      text: location
        ? `Your Secret Santa sends holiday cheer from ${location}.`
        : 'Your Secret Santa is part of our Secret Santa 2026 celebration!',
    },
    {
      level: 2,
      title: 'Clue 2 · Team & Interests',
      text: santa.department
        ? `They belong to the "${santa.department}" department/group.`
        : santa.wishlist
          ? `A peek at their festive taste — their wishlist mentions something around ${santa.wishlist.split(',')[0].slice(0, 42)}.`
          : `Their name has ${words.length} part(s) and ${letterCount} letters in total.`,
    },
    {
      level: 3,
      title: 'Clue 3 · Name Pattern Riddle',
      text: `Starts with "${cleanName[0]?.toUpperCase() || '?'}" and ends with "${cleanName[cleanName.length - 1]?.toUpperCase() || '?'}" (${letterCount} letters):  ${buildMaskedPattern(santa.name)}`,
    },
    {
      level: 4,
      title: 'Clue 4 · Scrambled Anagram',
      text: `Unscramble this key part of their name:  ${scrambleDeterministic(primaryWord, santa._id)}`,
    },
  ];
}

function isCorrectGuess(guess: string, actualName: string): boolean {
  const normGuess = normalizeForMatch(guess);
  const normActual = normalizeForMatch(actualName);
  if (!normGuess || normGuess.length < 3) return false;
  if (normGuess === normActual) return true;

  // Match if user typed the main first/last name (length >= 4) cleanly
  const actualWords = normActual.split(' ').filter((w) => w.length >= 4);
  const guessWords = normGuess.split(' ').filter((w) => w.length >= 3);
  if (actualWords.length > 0 && actualWords.every((aw) => guessWords.some((gw) => gw === aw))) {
    return true;
  }
  if (actualWords.length > 0 && normGuess.length >= 4 && actualWords.includes(normGuess)) {
    return true;
  }
  return false;
}

export async function GET(req: NextRequest) {
  const auth = await requireChristmasUser(req);
  if (auth.errorResponse) return auth.errorResponse;

  const { user } = auth;
  const settings = await getChristmasSettings();

  if (!settings.puzzleEnabled) {
    return NextResponse.json({ enabled: false });
  }

  const players = await listAllChristmasPlayers();
  // Find the person who drew `user` as their Christmas Friend (i.e., `user`'s unknown Secret Santa!)
  const mySecretSanta = players.find((p) => p.selectedFriendId === user._id) || null;

  if (!mySecretSanta) {
    return NextResponse.json({
      enabled: true,
      ready: false,
      solved: false,
      attempts: user.puzzleAttempts || 0,
      maxAttempts: MAX_PUZZLE_ATTEMPTS,
      cluesUnlocked: 0,
      clues: [],
      message:
        'Your Secret Santa is still wrapping your mystery clues! Check back once more participants unwrap their match.',
    });
  }

  const allClues = buildSafeClues(mySecretSanta);
  const unlockedCount = Math.min(allClues.length, Math.max(1, user.puzzleCluesUnlocked || 1));

  return NextResponse.json({
    enabled: true,
    ready: true,
    solved: Boolean(user.puzzleSolved),
    attempts: user.puzzleAttempts || 0,
    maxAttempts: MAX_PUZZLE_ATTEMPTS,
    cluesUnlocked: unlockedCount,
    totalClues: allClues.length,
    clues: allClues.slice(0, unlockedCount),
  });
}

export async function POST(req: NextRequest) {
  const auth = await requireChristmasUser(req);
  if (auth.errorResponse) return auth.errorResponse;

  const { user } = auth;
  if (user.isAdmin) {
    return NextResponse.json({ message: 'Admins do not play the Secret Santa puzzle.' }, { status: 403 });
  }

  const settings = await getChristmasSettings();
  if (!settings.puzzleEnabled) {
    return NextResponse.json(
      { message: 'The Secret Santa mystery puzzle is not enabled by the Organizer yet.' },
      { status: 403 }
    );
  }

  const players = await listAllChristmasPlayers();
  const mySecretSanta = players.find((p) => p.selectedFriendId === user._id) || null;
  if (!mySecretSanta) {
    return NextResponse.json(
      { message: 'Your Secret Santa has not been paired yet — clues will unlock soon!' },
      { status: 400 }
    );
  }

  let body: { action?: string; guess?: string };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ message: 'Invalid JSON request.' }, { status: 400 });
  }

  const action = String(body?.action || 'guess');
  const allClues = buildSafeClues(mySecretSanta);
  const db = await getDb();

  if (action === 'unlock_clue') {
    const currentUnlocked = Math.max(1, user.puzzleCluesUnlocked || 1);
    const nextUnlocked = Math.min(allClues.length, currentUnlocked + 1);
    await db.collection('christmas_users').updateOne(
      { _id: user._id },
      { $set: { puzzleCluesUnlocked: nextUnlocked, updatedAt: new Date() } }
    );
    return NextResponse.json({
      ok: true,
      cluesUnlocked: nextUnlocked,
      totalClues: allClues.length,
      clues: allClues.slice(0, nextUnlocked),
    });
  }

  // Action: guess
  if (user.puzzleSolved) {
    return NextResponse.json({
      correct: true,
      solved: true,
      message: 'You already cracked the Secret Santa mystery!',
    });
  }

  const currentAttempts = user.puzzleAttempts || 0;
  if (currentAttempts >= MAX_PUZZLE_ATTEMPTS) {
    return NextResponse.json(
      {
        correct: false,
        attempts: currentAttempts,
        remainingAttempts: 0,
        message: 'You have used all 3 guesses! Keep watching for the grand celebration reveal!',
      },
      { status: 400 }
    );
  }

  const guess = String(body?.guess || '').trim();
  if (guess.length < 3) {
    return NextResponse.json(
      { message: 'Please enter at least 3 letters for your guess.' },
      { status: 400 }
    );
  }

  const matched = isCorrectGuess(guess, mySecretSanta.name);
  const nextAttempts = currentAttempts + 1;

  if (matched) {
    await db.collection('christmas_users').updateOne(
      { _id: user._id },
      {
        $set: {
          puzzleSolved: true,
          puzzleAttempts: nextAttempts,
          updatedAt: new Date(),
        },
      }
    );

    const reward = await awardChristmasActivity(user._id, user.name, 'solve_santa_puzzle');
    await logChristmasAction({
      userId: user._id,
      userName: user.name,
      action: 'puzzle_guess',
      details: `Solved the Secret Santa mystery puzzle on attempt #${nextAttempts}! (+${reward.pointsAdded} pts)`,
    });

    return NextResponse.json({
      correct: true,
      solved: true,
      attempts: nextAttempts,
      remainingAttempts: Math.max(0, MAX_PUZZLE_ATTEMPTS - nextAttempts),
      pointsAdded: reward.pointsAdded,
      totalScore: reward.totalScore,
      message: `🎉 Spot on! You cracked the Secret Santa mystery and earned +${reward.pointsAdded} bonus points!`,
    });
  }

  await db.collection('christmas_users').updateOne(
    { _id: user._id },
    {
      $set: {
        puzzleAttempts: nextAttempts,
        updatedAt: new Date(),
      },
    }
  );

  await logChristmasAction({
    userId: user._id,
    userName: user.name,
    action: 'puzzle_guess',
    details: `Attempt #${nextAttempts} on Secret Santa mystery puzzle (incorrect)`,
  });

  const remaining = Math.max(0, MAX_PUZZLE_ATTEMPTS - nextAttempts);
  return NextResponse.json({
    correct: false,
    solved: false,
    attempts: nextAttempts,
    remainingAttempts: remaining,
    message:
      remaining > 0
        ? `Not quite! Unlock another clue and try again — ${remaining} guess${remaining === 1 ? '' : 'es'} left.`
        : 'Out of guesses! Your Secret Santa remains a holiday mystery until gift day!',
  });
}
