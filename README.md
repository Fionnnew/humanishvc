# Humanish

A daily game: four short tasks that are easy for people and awkward for machines. Everyone gets the same test each day, scores out of 100, and shares a result grid. Vue 3, Vite, TypeScript. No backend.

## Run it

```bash
npm install
npm run dev      # http://localhost:5173
npm test         # unit tests for the seed, scoring, tiers and streaks
npm run build    # type-check + production build into dist/
```

## Deploy (Vercel, free tier)

Either:

1. Push this folder to a GitHub repo, then import it at vercel.com/new. Vercel detects Vite; accept the defaults.
2. Or from this folder: `npx vercel` then `npx vercel --prod`.

The build is plain static files with relative paths, so Netlify, Cloudflare Pages or any static host works too.

## How a day works

- `src/core/daily.ts` turns the player's local date into a puzzle number and a seed per round. Same date means same puzzle on every device. `LAUNCH_DATE` is puzzle #1: change it to your real launch day.
- `src/core/rng.ts` is a seeded random generator, so the daily shapes, ring timings, ink words and tile sequence are identical for everyone.
- Results and streaks live in `localStorage` (`src/core/storage.ts`). Practice runs use a random seed and are never saved.

## The rounds (each scores 0 to 25)

| Round | What it tests | Why it's awkward for an AI agent |
| --- | --- | --- |
| Hidden shape | Spot a shape defined only by motion (dots inside drift down, dots outside drift up) | Any single frame is noise. The shape exists only over time. |
| Beat | Tap when a shrinking ring meets a target, five times | Needs tens of milliseconds of timing. Screenshot loops are far too slow. |
| Ink | Name the ink colour, not the word, for 20 seconds | Rewards speed under interference. |
| Flash | Repeat a growing tile sequence | The sequence is shown for under half a second a step. |

A bot that reads the page's DOM or canvas pixels directly can beat these, and the app says so on the home screen. If you ever want it to mean something, scoring has to move server-side.

The "Too perfect" verdict triggers when Beat's average error across all five rings is under 6 ms. It is a joke, not a detector.

### Adding a round

Make a component that takes a `seed` number prop and emits `done` with `{ score: 0..25 }`, then add it to `src/rounds/index.ts`. The intro screen, progress bar, results ledger and share grid all follow from that list. If you add or remove rounds, update `ROUND_MAX` and the "/100" in `ResultScreen.vue` so totals still add up.

## Tuning

- Score curves: `ShapeRound.vue` (speed bonus), `BeatRound.vue` (`exp(-(err/110)^2)`), `InkRound.vue` (`TARGET`), `FlashRound.vue` (`MAX`).
- Verdict thresholds: `tierFor` in `src/core/scoring.ts`.
- Look: all colours and type are in `src/style.css` custom properties.

## Known gaps and next steps

1. **Percentiles.** "Better than 83% of players today" is the strongest retention hook, and it needs a tiny backend (Vercel KV or Upstash Redis: one write per finished game, one read for the distribution).
2. **Share image.** Add Open Graph tags and a static preview image so shared links look good.
3. **Accessibility.** Ink uses colour, so colour-blind players lean on the key hints; add patterned swatches. Hidden shape is motion-based by nature; a reduced-motion alternative round would help.
4. **More rounds.** The "which reply is the human" idea needs a bank of real human and AI answers, which is mostly a content job.
5. **Monetisation.** Ads and a one-time unlock for unlimited practice are the usual pair for daily games. Add them after you have traffic.
