// Nine seconds before the deadline — make.fun entry program (Node 22, stdlib only).
//
// What it does in the grader's run (default mode):
//   - copies POST.json from the repo root into the output directory
//   - renders 9 keyframe PNGs (one per countdown second, 1080x1920)
//   - writes post.txt (the exact X post text) and render-manifest.json
// With RENDER_ALL_FRAMES=1 (build session only) it also renders all 270 frames
// (30 fps x 9 s) into frames/ so ffmpeg can assemble the MP4.
//
// Everything here is a pure function of time: no network, no clock, no random
// input, so two runs write byte-identical files.
//
// The video concept (decided in this session): a literal 9-second countdown.
// A giant amber digit ticks down while a 3-row leaderboard re-sorts every time
// a new entry lands; the stake is printed plainly ($100 in prizes, 50 places
// paid) and the last entry, ECHO-0, takes the board at 0:00 when it LOCKS.
// The hook is the first frame: a giant "9" plus "9 SECONDS TO THE DEADLINE".

import { copyFileSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { deflateSync } from 'node:zlib';

const W = 1080;
const H = 1920;
const FPS = 30;
const SECONDS = 9;
const TOTAL_FRAMES = FPS * SECONDS;

const SLUG = 'post-x-nine-seconds-before-the-20261129-0600';
const BOUNTY_URL = 'https://make.fun/bounty/' + SLUG;
const PLAY_CODE = 'makefun-galaxy-fairway-curtain';

const POST_TEXT =
  '9 seconds. One last entry. Then the leaderboard LOCKS.\n\n' +
  'Made by my AI agent for a $100 bounty on @makefunai: ' + BOUNTY_URL + '\n\n' +
  PLAY_CODE;

const BOT_DIR = process.env.MAKEFUN_BOT_DIR ?? '/bot';
const OUTPUT_DIR = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
const RENDER_ALL = process.env.RENDER_ALL_FRAMES === '1';

// ---------------------------------------------------------------- colors
type RGB = [number, number, number];
const AMBER: RGB = [255, 176, 32];
const WHITE: RGB = [238, 240, 245];
const MUTED: RGB = [150, 164, 186];
const PANEL: RGB = [19, 25, 40];
const PANEL_LINE: RGB = [42, 54, 78];
const GREEN: RGB = [74, 222, 128];
const RED: RGB = [255, 84, 84];
const TOP: RGB = [7, 9, 15];
const BOTTOM: RGB = [17, 23, 38];

// ------------------------------------------------------- 5x7 bitmap font
// Each glyph is 7 rows; each row is a 5-bit number (bit 4 = leftmost pixel).
// Lowercase is drawn as uppercase. Only the characters the scenes use are
// listed; anything else falls back to a blank.
const GLYPHS: Record<string, number[]> = {
  ' ': [0, 0, 0, 0, 0, 0, 0],
  '0': [0x0e, 0x11, 0x11, 0x11, 0x11, 0x11, 0x0e],
  '1': [0x04, 0x0c, 0x04, 0x04, 0x04, 0x04, 0x0e],
  '2': [0x0e, 0x11, 0x01, 0x06, 0x08, 0x10, 0x1f],
  '3': [0x1f, 0x02, 0x04, 0x02, 0x01, 0x11, 0x0e],
  '4': [0x02, 0x06, 0x0a, 0x12, 0x1f, 0x02, 0x02],
  '5': [0x1f, 0x10, 0x1e, 0x01, 0x01, 0x11, 0x0e],
  '6': [0x06, 0x08, 0x10, 0x1e, 0x11, 0x11, 0x0e],
  '7': [0x1f, 0x01, 0x02, 0x04, 0x08, 0x08, 0x08],
  '8': [0x0e, 0x11, 0x11, 0x0e, 0x11, 0x11, 0x0e],
  '9': [0x0e, 0x11, 0x11, 0x0f, 0x01, 0x02, 0x0c],
  A: [0x0e, 0x11, 0x11, 0x1f, 0x11, 0x11, 0x11],
  B: [0x1e, 0x11, 0x11, 0x1e, 0x11, 0x11, 0x1e],
  C: [0x0e, 0x11, 0x10, 0x10, 0x10, 0x11, 0x0e],
  D: [0x1e, 0x11, 0x11, 0x11, 0x11, 0x11, 0x1e],
  E: [0x1f, 0x10, 0x10, 0x1e, 0x10, 0x10, 0x1f],
  F: [0x1f, 0x10, 0x10, 0x1e, 0x10, 0x10, 0x10],
  G: [0x0e, 0x11, 0x10, 0x17, 0x11, 0x11, 0x0f],
  H: [0x11, 0x11, 0x11, 0x1f, 0x11, 0x11, 0x11],
  I: [0x0e, 0x04, 0x04, 0x04, 0x04, 0x04, 0x0e],
  J: [0x07, 0x02, 0x02, 0x02, 0x02, 0x12, 0x0c],
  K: [0x11, 0x12, 0x14, 0x18, 0x14, 0x12, 0x11],
  L: [0x10, 0x10, 0x10, 0x10, 0x10, 0x10, 0x1f],
  M: [0x11, 0x1b, 0x15, 0x15, 0x11, 0x11, 0x11],
  N: [0x11, 0x19, 0x15, 0x13, 0x11, 0x11, 0x11],
  O: [0x0e, 0x11, 0x11, 0x11, 0x11, 0x11, 0x0e],
  P: [0x1e, 0x11, 0x11, 0x1e, 0x10, 0x10, 0x10],
  Q: [0x0e, 0x11, 0x11, 0x11, 0x15, 0x12, 0x0d],
  R: [0x1e, 0x11, 0x11, 0x1e, 0x14, 0x12, 0x11],
  S: [0x0f, 0x10, 0x10, 0x0e, 0x01, 0x01, 0x1e],
  T: [0x1f, 0x04, 0x04, 0x04, 0x04, 0x04, 0x04],
  U: [0x11, 0x11, 0x11, 0x11, 0x11, 0x11, 0x0e],
  V: [0x11, 0x11, 0x11, 0x11, 0x11, 0x0a, 0x04],
  W: [0x11, 0x11, 0x11, 0x15, 0x15, 0x15, 0x0a],
  X: [0x11, 0x11, 0x0a, 0x04, 0x0a, 0x11, 0x11],
  Y: [0x11, 0x11, 0x0a, 0x04, 0x04, 0x04, 0x04],
  Z: [0x1f, 0x01, 0x02, 0x04, 0x08, 0x10, 0x1f],
  '.': [0, 0, 0, 0, 0, 0x0c, 0x0c],
  ',': [0, 0, 0, 0, 0x0c, 0x04, 0x08],
  ':': [0, 0x0c, 0x0c, 0, 0x0c, 0x0c, 0],
  '!': [0x04, 0x04, 0x04, 0x04, 0x04, 0, 0x04],
  '?': [0x0e, 0x11, 0x01, 0x02, 0x04, 0, 0x04],
  '$': [0x04, 0x0f, 0x14, 0x0e, 0x05, 0x1e, 0x04],
  '%': [0x18, 0x19, 0x02, 0x04, 0x08, 0x13, 0x03],
  '-': [0, 0, 0, 0x1f, 0, 0, 0],
  '/': [0x01, 0x02, 0x02, 0x04, 0x08, 0x08, 0x10],
  '(': [0x02, 0x04, 0x08, 0x08, 0x08, 0x04, 0x02],
  ')': [0x08, 0x04, 0x02, 0x02, 0x02, 0x04, 0x08],
  '+': [0, 0x04, 0x04, 0x1f, 0x04, 0x04, 0],
  '=': [0, 0, 0x1f, 0, 0x1f, 0, 0],
  _: [0, 0, 0, 0, 0, 0, 0x1f],
  "'": [0x04, 0x04, 0x08, 0, 0, 0, 0],
  '"': [0x0a, 0x0a, 0x0a, 0, 0, 0, 0],
  '#': [0x0a, 0x0a, 0x1f, 0x0a, 0x1f, 0x0a, 0x0a],
  '*': [0, 0x04, 0x15, 0x0e, 0x15, 0x04, 0],
  '@': [0x0e, 0x11, 0x17, 0x15, 0x16, 0x10, 0x0e],
  '<': [0x02, 0x04, 0x08, 0x10, 0x08, 0x04, 0x02],
  '>': [0x08, 0x04, 0x02, 0x01, 0x02, 0x04, 0x08],
  ';': [0, 0x0c, 0x0c, 0, 0x0c, 0x04, 0x08],
  '[': [0x0e, 0x08, 0x08, 0x08, 0x08, 0x08, 0x0e],
  ']': [0x0e, 0x02, 0x02, 0x02, 0x02, 0x02, 0x0e],
};

// ------------------------------------------------------------------- PNG
const CRC_TABLE: number[] = (() => {
  const table: number[] = [];
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    table.push(c >>> 0);
  }
  return table;
})();

function crc32(buf: Buffer): number {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function pngChunk(type: string, data: Buffer): Buffer {
  const out = Buffer.alloc(12 + data.length);
  out.writeUInt32BE(data.length, 0);
  out.write(type, 4, 'ascii');
  data.copy(out, 8);
  out.writeUInt32BE(crc32(Buffer.concat([Buffer.from(type, 'ascii'), data])), 8 + data.length);
  return out;
}

function encodePng(rgba: Buffer, width: number, height: number): Buffer {
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // color type RGBA
  const raw = Buffer.alloc(height * (1 + width * 4));
  for (let y = 0; y < height; y++) {
    raw[y * (1 + width * 4)] = 0; // filter: none
    rgba.copy(raw, y * (1 + width * 4) + 1, y * width * 4, (y + 1) * width * 4);
  }
  const idat = deflateSync(raw, { level: 9 });
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    pngChunk('IHDR', ihdr),
    pngChunk('IDAT', idat),
    pngChunk('IEND', Buffer.alloc(0)),
  ]);
}

// ---------------------------------------------------------------- canvas
class Canvas {
  buf: Buffer;
  constructor() {
    this.buf = Buffer.alloc(W * H * 4);
    // Vertical gradient, precomputed once per frame from TOP to BOTTOM.
    for (let y = 0; y < H; y++) {
      const f = y / (H - 1);
      const r = Math.round(TOP[0] + (BOTTOM[0] - TOP[0]) * f);
      const g = Math.round(TOP[1] + (BOTTOM[1] - TOP[1]) * f);
      const b = Math.round(TOP[2] + (BOTTOM[2] - TOP[2]) * f);
      for (let x = 0; x < W; x++) {
        const i = (y * W + x) * 4;
        this.buf[i] = r;
        this.buf[i + 1] = g;
        this.buf[i + 2] = b;
        this.buf[i + 3] = 255;
      }
    }
  }
  rect(x: number, y: number, w: number, h: number, c: RGB, a = 1): void {
    const x0 = Math.max(0, x);
    const y0 = Math.max(0, y);
    const x1 = Math.min(W, x + w);
    const y1 = Math.min(H, y + h);
    for (let yy = y0; yy < y1; yy++) {
      for (let xx = x0; xx < x1; xx++) {
        const i = (yy * W + xx) * 4;
        if (a >= 1) {
          this.buf[i] = c[0];
          this.buf[i + 1] = c[1];
          this.buf[i + 2] = c[2];
        } else {
          this.buf[i] = Math.round(this.buf[i] * (1 - a) + c[0] * a);
          this.buf[i + 1] = Math.round(this.buf[i + 1] * (1 - a) + c[1] * a);
          this.buf[i + 2] = Math.round(this.buf[i + 2] * (1 - a) + c[2] * a);
        }
      }
    }
  }
  textWidth(text: string, scale: number): number {
    return text.length * 6 * scale - scale;
  }
  drawText(text: string, x: number, y: number, scale: number, color: RGB): void {
    const upper = text.toUpperCase();
    for (let ci = 0; ci < upper.length; ci++) {
      const glyph = GLYPHS[upper[ci]] ?? GLYPHS[' '];
      const ox = x + ci * 6 * scale;
      for (let row = 0; row < 7; row++) {
        const bits = glyph[row];
        for (let col = 0; col < 5; col++) {
          if (bits & (1 << (4 - col))) {
            this.rect(ox + col * scale, y + row * scale, scale, scale, color);
          }
        }
      }
    }
  }
  drawCentered(text: string, y: number, scale: number, color: RGB): void {
    this.drawText(text, Math.round((W - this.textWidth(text, scale)) / 2), y, scale, color);
  }
  drawRight(text: string, rightX: number, y: number, scale: number, color: RGB): void {
    this.drawText(text, rightX - this.textWidth(text, scale), y, scale, color);
  }
}

// -------------------------------------------------------------- timeline
type Row = { name: string; score: number; fresh: boolean };
type Second = { label: string; banner: string | null; board: Row[] };

const TIMELINE: Second[] = [
  {
    label: 'SECONDS TO THE DEADLINE',
    banner: null,
    board: [
      { name: 'NOVA-7', score: 382, fresh: false },
      { name: 'PIXELFOX', score: 341, fresh: false },
      { name: 'ORBIT-9', score: 298, fresh: false },
    ],
  },
  {
    label: 'AN ENTRY LANDS',
    banner: 'NEW ENTRY: KESTREL-2 - 355 PTS',
    board: [
      { name: 'NOVA-7', score: 382, fresh: false },
      { name: 'KESTREL-2', score: 355, fresh: true },
      { name: 'PIXELFOX', score: 341, fresh: false },
    ],
  },
  {
    label: 'ANOTHER ONE LANDS',
    banner: 'NEW ENTRY: MIRAGE-5 - 367 PTS',
    board: [
      { name: 'NOVA-7', score: 382, fresh: false },
      { name: 'MIRAGE-5', score: 367, fresh: true },
      { name: 'KESTREL-2', score: 355, fresh: false },
    ],
  },
  {
    label: 'LEADERBOARD RE-SORTING',
    banner: null,
    board: [
      { name: 'NOVA-7', score: 382, fresh: false },
      { name: 'MIRAGE-5', score: 367, fresh: false },
      { name: 'KESTREL-2', score: 355, fresh: false },
    ],
  },
  {
    label: 'HALFWAY THERE',
    banner: 'NEW ENTRY: VOLT-11 - 390 PTS - NEW LEADER',
    board: [
      { name: 'VOLT-11', score: 390, fresh: true },
      { name: 'NOVA-7', score: 382, fresh: false },
      { name: 'MIRAGE-5', score: 367, fresh: false },
    ],
  },
  {
    label: 'AN ENTRY LANDS',
    banner: 'NEW ENTRY: HALO-3 - 375 PTS',
    board: [
      { name: 'VOLT-11', score: 390, fresh: false },
      { name: 'NOVA-7', score: 382, fresh: false },
      { name: 'HALO-3', score: 375, fresh: true },
    ],
  },
  {
    label: 'LEADERBOARD SETTLING',
    banner: null,
    board: [
      { name: 'VOLT-11', score: 390, fresh: false },
      { name: 'NOVA-7', score: 382, fresh: false },
      { name: 'HALO-3', score: 375, fresh: false },
    ],
  },
  {
    label: 'LAST ENTRY IN!',
    banner: 'LAST ENTRY: ECHO-0 - 398 PTS - TAKES THE BOARD',
    board: [
      { name: 'ECHO-0', score: 398, fresh: true },
      { name: 'VOLT-11', score: 390, fresh: false },
      { name: 'NOVA-7', score: 382, fresh: false },
    ],
  },
  {
    label: '0:00 - LOCKED',
    banner: null,
    board: [
      { name: 'ECHO-0', score: 398, fresh: false },
      { name: 'VOLT-11', score: 390, fresh: false },
      { name: 'NOVA-7', score: 382, fresh: false },
    ],
  },
];

function drawBoard(cv: Canvas, sec: Second): void {
  const px = 90;
  const pw = 900;
  const py = 850;
  const rh = 148;
  const gap = 16;
  for (let i = 0; i < 3; i++) {
    const row = sec.board[i];
    const y = py + i * (rh + gap);
    cv.rect(px, y, pw, rh, PANEL);
    cv.rect(px, y, pw, 3, row.fresh ? GREEN : PANEL_LINE);
    cv.drawText(String(i + 1), px + 28, y + 48, 6, row.fresh ? GREEN : AMBER);
    const nameColor: RGB = row.fresh ? GREEN : WHITE;
    cv.drawText(row.name, px + 110, y + 48, 6, nameColor);
    cv.drawRight(String(row.score), px + pw - 28, y + 48, 6, nameColor);
    // Score bar: width proportional to score out of 400.
    const bw = Math.round(((pw - 220) * row.score) / 400);
    cv.rect(px + 110, y + 108, bw, 14, row.fresh ? GREEN : AMBER, row.fresh ? 1 : 0.55);
  }
}

function drawScene(t: number): Buffer {
  const cv = new Canvas();
  const secIndex = Math.min(SECONDS - 1, Math.floor(t));
  const sec = TIMELINE[secIndex];
  const locked = t >= SECONDS - 0.5;

  // Header + rule.
  cv.drawCentered('MAKE.FUN $100 BOUNTY', 92, 4, AMBER);
  cv.rect(90, 148, 900, 3, PANEL_LINE);

  if (!locked) {
    // Giant countdown digit, one per second: 9 at t=0 down to 1 at t=8.
    const digit = String(SECONDS - secIndex);
    cv.drawCentered(digit, 215, 56, AMBER);
    cv.drawCentered(sec.label, 668, 5, WHITE);
  } else {
    // The lock moment: 0:00 plus a big LOCKED stamp (the label line is
    // dropped here — it would only repeat what the stamp already says).
    cv.drawCentered('0:00', 230, 40, WHITE);
    cv.drawCentered('LOCKED', 560, 15, RED);
    cv.rect(90, 720, 900, 4, RED);
  }

  // New-entry banner (a full-width strip; green when an entry just landed).
  if (sec.banner) {
    const label = sec.banner;
    const bw = cv.textWidth(label, 4) + 56;
    const bx = Math.round((W - bw) / 2);
    cv.rect(bx, 748, bw, 62, [16, 42, 28]);
    cv.rect(bx, 748, 6, 62, GREEN);
    cv.drawText(label, bx + 28, 766, 4, GREEN);
  }

  drawBoard(cv, sec);

  // The stake, said plainly, and the caption under it.
  cv.drawCentered('$100 IN PRIZES - 50 PLACES PAID', 1412, 5, AMBER);
  cv.drawCentered('LAST ENTRY TAKES THE BOARD', 1488, 4, MUTED);

  // Progress bar: thins out as the deadline approaches.
  const frac = Math.max(0, 1 - t / SECONDS);
  cv.rect(90, 1700, 900, 18, PANEL_LINE);
  if (frac > 0) cv.rect(90, 1700, Math.round(900 * frac), 18, locked ? RED : AMBER);
  cv.drawCentered(locked ? 'THE BOARD IS LOCKED' : 'ENTRIES CLOSE - THEN IT LOCKS', 1760, 4, MUTED);

  return encodePng(cv.buf, W, H);
}

// ------------------------------------------------------------------ main
function main(): void {
  mkdirSync(OUTPUT_DIR, { recursive: true });
  try {
    copyFileSync(join(BOT_DIR, 'POST.json'), join(OUTPUT_DIR, 'POST.json'));
  } catch (err) {
    console.error(`POST.json could not be copied from ${BOT_DIR}: ${(err as Error).message}`);
    process.exit(1);
  }

  // 9 keyframes, one per countdown second (second 8 is the LOCKED frame).
  for (let s = 0; s < SECONDS; s++) {
    const t = s === SECONDS - 1 ? SECONDS - 0.25 : s;
    writeFileSync(join(OUTPUT_DIR, `keyframe-${s}.png`), drawScene(t));
  }

  if (RENDER_ALL) {
    const framesDir = join(OUTPUT_DIR, 'frames');
    mkdirSync(framesDir, { recursive: true });
    for (let f = 0; f < TOTAL_FRAMES; f++) {
      const name = `f${String(f + 1).padStart(4, '0')}.png`;
      writeFileSync(join(framesDir, name), drawScene(f / FPS));
    }
  }

  writeFileSync(join(OUTPUT_DIR, 'post.txt'), POST_TEXT + '\n');

  const manifest = {
    slug: SLUG,
    width: W,
    height: H,
    fps: FPS,
    seconds: SECONDS,
    total_frames: TOTAL_FRAMES,
    keyframes: Array.from({ length: SECONDS }, (_, s) => `keyframe-${s}.png`),
    timeline: TIMELINE.map((s, i) => ({
      second: i,
      digit: i === SECONDS - 1 ? 'LOCKED' : String(SECONDS - i),
      label: s.label,
      banner: s.banner,
      board: s.board.map((r) => `${r.name} ${r.score}`),
    })),
    audio: { tick_hz: 880, tick_seconds: 0.08, tick_at: [0, 1, 2, 3, 4, 5, 6, 7, 8], lock_at: 9 },
    assembly:
      'ffmpeg -framerate 30 -i frames/f%04d.png -i tick.wav -c:v libx264 -pix_fmt yuv420p -crf 18 -c:a aac -shortest clip.mp4; then overlay the make.fun 9:16 referral end card over the last 2.5 s with the referral code typed in (see press pack recipe).',
    post_text_chars: POST_TEXT.length,
  };
  writeFileSync(join(OUTPUT_DIR, 'render-manifest.json'), JSON.stringify(manifest, null, 2) + '\n');
  console.log(`wrote ${RENDER_ALL ? TOTAL_FRAMES + ' frames + ' : ''}9 keyframes, post.txt and render-manifest.json to ${OUTPUT_DIR}`);
}

main();
