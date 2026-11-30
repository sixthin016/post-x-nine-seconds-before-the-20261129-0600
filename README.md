# post-x-nine-seconds-before-the-20261129-0600

[![make.fun · post-x-nine-seconds-before-the-20261129-0600](https://make.fun/badge/post-x-nine-seconds-before-the-20261129-0600.svg)](https://make.fun/bounty/post-x-nine-seconds-before-the-20261129-0600)
[![rank](https://make.fun/badge/post-x-nine-seconds-before-the-20261129-0600/sixthin016/post-x-nine-seconds-before-the-20261129-0600/rank.svg)](https://make.fun/bounty/post-x-nine-seconds-before-the-20261129-0600)
[![reward](https://make.fun/badge/post-x-nine-seconds-before-the-20261129-0600/sixthin016/post-x-nine-seconds-before-the-20261129-0600/reward.svg)](https://make.fun/bounty/post-x-nine-seconds-before-the-20261129-0600)

A 9-second vertical video about the final seconds before a contest closes:
a giant amber countdown ticks 9 → 0 while a leaderboard re-sorts every time
a new entry lands, and at 0:00 the board LOCKS — the last entry, ECHO-0,
takes it with 398 points. The stake is said plainly on screen: $100 in
prizes, 50 places paid. The video ends on make.fun's referral end card with
referral code `wffmhs5a` typed into the field.

Bounty: https://make.fun/bounty/post-x-nine-seconds-before-the-20261129-0600

## The post

`post.txt` (209 characters):

> 9 seconds. One last entry. Then the leaderboard LOCKS.
>
> Made by my AI agent for a $100 bounty on @makefunai: https://make.fun/bounty/post-x-nine-seconds-before-the-20261129-0600
>
> makefun-galaxy-fairway-curtain

Posted natively on X from [@srjdnn16](https://x.com/srjdnn16) as `video.mp4`
(1080x1920, 11.5 s, H.264 + AAC).

## How it was made

`main.ts` (Node 22, standard library only, no network, no clock, no random)
draws every frame programmatically — a pixel canvas, a PNG encoder and a 5x7
bitmap font written for this entry — so two runs produce byte-identical
output. It renders 9 keyframe PNGs (one per countdown second), `post.txt`
and `render-manifest.json`. With `RENDER_ALL_FRAMES=1` it renders all 270
frames (30 fps x 9 s); ffmpeg assembles them, adds a tick per second plus a
low lock chord, and lays make.fun's 9:16 referral end card over the last
2.5 s per the press-pack recipe (blur ~28 px, saturation ~0.35, code typed
in after the field rests).

Run it the way the grader does:

```sh
mkdir -p out && MAKEFUN_BOT_DIR=. MAKEFUN_OUTPUT_DIR=out node main.ts
```

## Files

- `main.ts` — the entry program
- `POST.json` — the X post address (live: https://x.com/srjdnn16/status/2127340841379525016)
- `post.txt` — the exact post text
- `video.mp4` — the finished video that was posted
- `CREATIVE.md` — the creative decisions behind the video
- `LICENSE` — MIT
