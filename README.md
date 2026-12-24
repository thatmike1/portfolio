# portfolio

personal site for [thatmike1](https://github.com/thatmike1). the headline, "i make stuff.", is written in the stuff: every letter is one of the projects, and the full stop asks you a question. the lines between the sections are strings, pluck one.

live at [thatmike1.dev](https://thatmike1.dev). the previous `thatmike1.portfolio.ssscribe.app` address permanently redirects here, including `/hire` and other paths.

## stack

- [TanStack Start](https://tanstack.com/start) (react, ssr, file-based routing)
- hand-written css, no ui library
- sora variable + martian mono variable via fontsource

## dev

```bash
pnpm install --frozen-lockfile
pnpm run dev      # http://localhost:3000
pnpm run build    # production build into .output/
pnpm test         # vitest
pnpm run images <masters-dir>   # rebuild public/showcase/ and its manifest from master screenshots
pnpm run refresh <project-id>   # retake a project's pictures from its live page
pnpm run stale                  # list the pictures whose live page looks different now
pnpm run film <film.mp4>   # replace the film in barkestra's block, and its still
pnpm run facts    # re-read the board's numbers off the projects (src/lib/board-facts.json)
```

## when a project's site changes

```bash
pnpm run stale                      # every picture with a recipe, or: pnpm run stale tapeline messscribe
pnpm run refresh tapeline           # all of its pictures, or only one: pnpm run refresh tapeline tapeline-collection
```

`stale` opens the live pages and says which no longer look like their picture. it changes nothing, and leaves the two side by side in a temp folder with the differences marked. it leaves out what moves and what a recipe ignores, like model map's rankings, so new numbers there and small changes like a button's colour go unnoticed.

`refresh` retakes the pictures, rebuilds their webp files and dates them today. then it shows each new picture's path with its alt text and caption: look at the picture and fix the words in `src/lib/showcase.ts` when they no longer describe it. it never writes words, commits or publishes.

how each picture is taken is in `scripts/picture-recipes.mjs`. when a redesign breaks a recipe, the command says which step failed; fix it there. the same file lists the projects done by hand and why. both commands need chrome, or `PICTURES_CHROME` with the path of another chromium.

## structure

- `src/components/red-pen/` — the first screen: my words, the agents that draft on them, the pen, and the question for whoever is reading
- `src/components/letters/` — a headline made of the projects, shelved at `/lab/letters`
- `src/components/strings/`, `src/lib/string-wave.ts` — the string along the top of every block
- `src/components/buzz/` — buzz's phone and its made-up questions
- `src/lib/sand-engine.ts` — the cellular automaton (pure ts, no react)
- `src/components/weather-hero.tsx` — canvas, weather sim, pointer input, material toolbar, theme looks
- `src/lib/theme.ts` — the three themes (light / dusk / dark), read + apply
- `src/lib/flock.ts` — the birds: a boids-lite flock that flies, perches on the word, and leaves at night
- `src/lib/moss.ts` — the living layer: seeds fall, take on rain-soaked sand, and moss spreads over the letters
- `src/lib/fireflies.ts` — fireflies that come out over the moss at night, each on its own blink
- `src/lib/snail.ts` — a snail that turns up for the moss, crawls the letters and grazes it back to sand
- `src/lib/frost.ts` — snow and ice: flakes drift down and cap the word, freeze the lake, and the noon sun melts them
- `src/lib/fish.ts` — fish for the lake: they arrive with the water, cruise the basin and now and then one leaps
- `src/lib/frog.ts` — a frog that comes for the fireflies, sits on a letter and snaps them with its tongue
- `src/routes/index.tsx` — the homepage: the red pen, then the board; `src/routes/hire.tsx` — the recruiter page
- `src/components/board.tsx` — the shelves and tiles; `sky-report.tsx` — the sky column; `pixel-charts.tsx` — the grain charts
- `src/components/minis/` — the four try-it toys, each its own lazy chunk
- `src/components/pile/` — the way the page scrolls: blocks that slide over each other, and the pen at the edge that opens the outline
- `scripts/board-facts.mjs` — reads every number the board states off the projects, dated
- `src/lib/showcase.ts` — every project fact both pages show
- `scripts/showcase-images.mjs` — master screenshots in, webp ladder + `src/lib/showcase-images-generated.ts` out; commit both
- `scripts/pictures.mjs`, `scripts/picture-recipes.mjs`, `scripts/picture-compare.mjs` — retaking those pictures from the live pages, and telling when one is old
- `src/components/showcase-image.tsx`, `src/components/lightbox.tsx` — a screenshot on the page, and the viewer it opens
- `src/styles.css` — design tokens + global styling; components carry their own css
- `PRODUCT.md` / `DESIGN.md` — design system context
