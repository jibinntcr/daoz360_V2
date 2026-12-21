// Gentle, non-intrusive Web Audio festive sound effects (muted by default!)
export type FestiveSoundEffect =
  | 'sparkle'
  | 'wheelTick'
  | 'bell'
  | 'giftOpen'
  | 'celebration';

let audioCtx: AudioContext | null = null;

function getCtx(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const Ctx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext })
      .webkitAudioContext;
  if (!Ctx) return null;
  if (!audioCtx) {
    audioCtx = new Ctx();
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

function playTone(
  ctx: AudioContext,
  freq: number,
  startOffset: number,
  duration: number,
  peakGain = 0.055,
  type: OscillatorType = 'sine'
) {
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  const start = ctx.currentTime + startOffset;

  osc.type = type;
  osc.frequency.setValueAtTime(freq, start);

  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.exponentialRampToValueAtTime(peakGain, start + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);

  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(start);
  osc.stop(start + duration + 0.03);
}

export function playFestiveSound(
  effect: FestiveSoundEffect,
  soundEnabled: boolean
): void {
  if (!soundEnabled) return;
  const ctx = getCtx();
  if (!ctx) return;

  switch (effect) {
    case 'wheelTick':
      playTone(ctx, 660, 0, 0.07, 0.03, 'triangle');
      break;
    case 'bell':
      playTone(ctx, 783.99, 0, 0.35, 0.05, 'sine');
      playTone(ctx, 1567.98, 0.02, 0.25, 0.02, 'sine');
      break;
    case 'sparkle':
      [587.33, 783.99, 987.77, 1174.66].forEach((n, idx) =>
        playTone(ctx, n, idx * 0.06, 0.28, 0.04, 'sine')
      );
      break;
    case 'giftOpen':
      [392.0, 493.88, 587.33, 783.99].forEach((n, idx) =>
        playTone(ctx, n, idx * 0.09, 0.42, 0.05, 'sine')
      );
      break;
    case 'celebration':
      // Warm celesta major-ninth chord arpeggio
      [523.25, 659.25, 783.99, 987.77, 1046.5].forEach((n, idx) =>
        playTone(ctx, n, idx * 0.085, 0.65, 0.055, 'sine')
      );
      break;
  }
}
