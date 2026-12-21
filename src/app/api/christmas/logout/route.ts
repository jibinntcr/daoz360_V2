import { NextResponse } from 'next/server';
import { clearChristmasAuthCookie } from '@/lib/christmas/auth';

export async function POST() {
  const res = NextResponse.json({ message: 'Logged out successfully.' });
  clearChristmasAuthCookie(res);
  return res;
}
