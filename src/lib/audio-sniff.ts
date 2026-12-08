/**
 * Tells MP3 and raw AAC (ADTS) data from its frames: these files have no signature of their own,
 * only frames that each start with a header saying how long they are.
 */
interface Frame {
  readonly kind: 'audio/mpeg' | 'audio/aac';
  /** Bytes from this frame's header to the next one's. */
  readonly length: number;
}

/** kbps by the header's bitrate number, for MPEG-1 Layer III and for MPEG-2 (and 2.5) Layer III. */
const KBPS_1 = [0, 32, 40, 48, 56, 64, 80, 96, 112, 128, 160, 192, 224, 256, 320];
const KBPS_2 = [0, 8, 16, 24, 32, 40, 48, 56, 64, 80, 96, 112, 128, 144, 160];
const RATES = [44_100, 48_000, 32_000];
/** By the header's version number: MPEG-2.5, (reserved), MPEG-2, MPEG-1. */
const RATE_DIVIDER = [4, 0, 2, 1];

/** An MP3 frame, from the second and third bytes of its header. */
function mp3Frame(b1: number, b2: number): Frame | null {
  const divider = RATE_DIVIDER[(b1 >> 3) & 3];
  const rate = RATES[(b2 >> 2) & 3];
  const kbps = (divider === 1 ? KBPS_1 : KBPS_2)[b2 >> 4];
  // Layer III is number 1. Bitrate 0 ("free format") and 15 aren't used by real files.
  if (((b1 >> 1) & 3) !== 1 || !divider || !rate || !kbps) return null;
  const padding = (b2 >> 1) & 1;
  return { kind: 'audio/mpeg', length: Math.floor(((divider === 1 ? 144_000 : 72_000) * kbps * divider) / rate) + padding };
}

/** An ADTS frame: sync, layer 0, a known sample rate, and a length that holds at least its header. */
function adtsFrame(b: Uint8Array, at: number): Frame | null {
  if ((b[at + 1]! & 0xf6) !== 0xf0 || ((b[at + 2]! >> 2) & 15) > 12) return null;
  const length = ((b[at + 3]! & 3) << 11) | (b[at + 4]! << 3) | (b[at + 5]! >> 5);
  return length > 7 ? { kind: 'audio/aac', length } : null;
}

function frameAt(b: Uint8Array, at: number): Frame | null {
  if (at + 6 > b.length || b[at] !== 0xff || (b[at + 1]! & 0xe0) !== 0xe0) return null;
  return adtsFrame(b, at) ?? mp3Frame(b[at + 1]!, b[at + 2]!);
}

/**
 * The type of sound whose frames `b` (the start of a file) holds, or null. A frame counts when the
 * next one follows right where it ends. Only one at the very start may run past the end of `b`.
 */
export function frameKind(b: Uint8Array): Frame['kind'] | null {
  for (let at = 0; at + 6 <= b.length; at++) {
    const frame = frameAt(b, at);
    if (!frame) continue;
    const next = at + frame.length;
    if (frameAt(b, next)?.kind === frame.kind || (at === 0 && next + 6 > b.length)) return frame.kind;
  }
  return null;
}
