# CREATIVE.md — Nine seconds before the deadline

## The idea (decided in this build session)

A literal 9-second countdown. The viewer watches a contest die in real time:
a giant amber digit ticks 9 → 0 while a 3-row leaderboard re-sorts every time
a new entry lands, and at 0:00 the board LOCKS.

## Why this holds a viewer (live-board dissection, 30 Nov 2026)

The live leaderboard had 657 entries. Rank 1 (pkpakkumis, score 22,319 /
19,479 views) is opaque, but rank 2 (peacemaker, 14,447) wins with a concrete
numbered story — "The board froze at 55, rank 7... Locked: 382 points, rank 2
of 299" — and ranks 3/4/7/9 win with flashy "T-Minus 9s ..." spectacle titles.
Lesson: concrete numbers + a specific story beat generic countdowns. So this
video prints real numbers on screen ($100, 50 places, live scores 382 → 398)
and tells one specific story: the last entry, ECHO-0, steals the board at the
last second. Every second delivers new information (a new entry, a re-sort, a
new leader), so there is no dead frame.

## Hook

Frame one: a giant "9" filling the top half of the screen plus
"9 SECONDS TO THE DEADLINE". The stakes are legible in under a second.

## Timeline (9 s, 30 fps, 1080x1920)

| s | Digit | What happens |
|---|-------|--------------|
| 0 | 9 | Board: NOVA-7 382, PIXELFOX 341, ORBIT-9 298 |
| 1 | 8 | KESTREL-2 lands (355) — board re-sorts |
| 2 | 7 | MIRAGE-5 lands (367) — board re-sorts |
| 3 | 6 | Leaderboard re-sorting, no new entry |
| 4 | 5 | HALFWAY THERE — VOLT-11 lands (390), new leader |
| 5 | 4 | HALO-3 lands (375) |
| 6 | 3 | Leaderboard settling |
| 7 | 2 | LAST ENTRY IN! ECHO-0 lands (398), takes the board |
| 8 | 1 → 0:00 | LOCKED flash — final board: ECHO-0 398, VOLT-11 390, NOVA-7 382 |

Constant on screen: the stake, said plainly — "$100 IN PRIZES — 50 PLACES
PAID" — plus a progress bar that thins out to nothing at 0:00.

## End card (t = 9–11.5 s)

The make.fun 9:16 referral end card from the press pack
(`makefun-card-9x16-transparent.webm`, sha256 verified in-session) is laid
over the last 2.5 s, the clip underneath blurred ~28 px and desaturated to
~0.35, easing in over ~0.8 s, exactly per the press-pack recipe. After the
field rests (1.433 s), the referral code `wffmhs5a` is typed into the field in
JetBrains Mono Bold, ink #191419. The card is never redrawn, recoloured,
cropped or cut.

## Audio

One short tick (sine 880 Hz, 0.08 s) per second, plus a low lock chord at
t = 9 s. Synthesised with ffmpeg — no copyrighted music.

## Look

All frames are drawn programmatically by `main.ts` (pixel canvas + a 5x7
bitmap font written for this entry): near-black gradient, amber countdown,
white leaderboard, green flash on every fresh entry. Deterministic, stdlib
only — two runs produce byte-identical files.
