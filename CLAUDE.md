# Key Blasters: CLAUDE.md

## Project Overview

**Key Blasters** is a retro typing-teaching game in the spirit of *Mario Teaches Typing* and *Math Blasters*. It teaches kids to touch-type from scratch and helps adults build speed. It's set in a space academy run by **BYTE**, a pixel robot who gives tips in speech bubbles.

Todd's project for the kids (not one of Axel's games).

**Live URL:** https://key-blasters.vercel.app
**Repository:** https://github.com/majorhit42-debug/key-blasters
**Listed on:** the USNC-Infinity project hub (https://usnc-infinity.vercel.app, repo `~/USNC-Infinity`) under COMBAT SIMULATIONS. The entry is in `PROJECTS` in that repo's `src/App.jsx`. If the game's URL or name changes, update it there too.

## Tech Stack

- **Plain JavaScript + Vite** (no framework). The menus are DOM; Meteor Storm is a `<canvas>`.
- **Look:** DOS-era VGA. 16-color palette, `Press Start 2P` font (self-hosted via `@fontsource`), CRT scanline overlay, pixel sprites drawn from text grids in `src/sprites.js`.
- **Sound:** all synthesized with WebAudio in `src/audio.js` (no sound files). A tiny step sequencer plays the title and arcade music.
- **Saves:** `localStorage` key `keyblasters.v1`, per browser. There are no accounts.
- **Online leaderboard:** `api/board.js` (a Vercel Function) stores each pilot as a private Vercel Blob at `crews/<crew>/<pilotId>.json` in the `key-blasters-board` store (`BLOB_READ_WRITE_TOKEN` env var). One file per pilot, so devices never overwrite each other. `src/board.js` uploads the current pilot after saves, throttled to once per 45s (Blob Hobby plan has a monthly operation limit), and flushes on page hide. The crew code lives in `localStorage` key `keyblasters.crew`. The leaderboard merges pilots with the same name in a crew, since one kid may play on several computers. `vite dev` does not serve `/api`; use `vercel dev` or mock the route.
- **Hosting:** Vercel builds with `npm run build` and serves `dist/`. Connected to GitHub, so every push to `main` redeploys.
- The game is drawn at a fixed 960×600 and scaled to fit the window (`fit()` in `main.js`).

## Game modes

- **Star Academy** (`screens/map.js`, `screens/lesson.js`): 20 missions in 4 sectors (home row, top row, bottom row, pro skills), defined in `LESSONS` in `src/lessons.js`.
  - Each mission adds keys. Drills come first (`fff jjj fjf`), then real words built only from the letters learned so far (`wordsFrom()` filters `WORDS`).
  - **Stop-on-error:** the cursor won't move until the right key is pressed. Fixed mistakes turn orange.
  - On-screen keyboard colored by finger, the target key pulses, and the helper hands light up the finger to use.
  - **Stars:** pass at 90%+ accuracy (1★), 94%+ (2★), and 97%+ plus speed (12 WPM cadet, 30 WPM ace) for 3★. See `starsFor()` in `progress.js`.
- **Meteor Storm** (`screens/arcade.js`): words fall on a space station, and typing a word blasts it. The first letter locks onto the lowest matching meteor, and no two meteors on screen share a first letter.
  - Cadets start on single letters they've learned, then short words.
  - Aces get longer words every wave.
  - Golden meteors set off a NOVA that clears the screen.
  - +1 shield every 3 waves.
- **Warp Speed Test** (`screens/speed.js`): 30, 60 or 120 seconds of sentences, with backspace allowed. Net WPM = correct characters ÷ 5 ÷ minutes. The starfield speeds up with your WPM.
- **Story Mode** (`screens/story.js`, chapters in `src/story.js`): "The Great Key Heist". GLITCH, BYTE's corrupted twin, stole every letter in the galaxy. 6 chapters (Academy, Home Row Highway, Bakery Moon with Chef Crumb, the Yellow Halls with a Korok, Olympus Station racing Hermes, and the GLITCH Fortress boss with an HP bar). Beats are talk or timed stop-on-error typing. Run out of time and you retry that beat with 40% more time. Chapters unlock in order (`p.story.done`). Faces come from `faceImg()` in `sprites.js`.
- **Leaderboard** (`screens/board.js`): crew ranked by XP, with an SVG chart of XP over time (XP RACE) or speed-test WPM over time (TOP SPEED), lines in each pilot's ship color.
- **XP:** everything earns XP through `store.earn()`, which appends to `p.log` (the chart points). Amounts are in `XP` in `progress.js`. Old saves are migrated in `store.js`.
- **Pilot Record** (`screens/record.js`): rank, best scores, a speed-test history chart, **SHIP COLOR** (repaint your ship; this removes a secret skin), and **tricky keys**. Every keystroke is tallied per key in `p.keyStats`, and "Practice tricky keys" builds a custom drill from the worst ones.

## Easter eggs (`src/secrets.js`)

Nods to what the kids love: Beyblade X, Big City Greens, the Backrooms, Miraculous, Bread Barbershop, Breath of the Wild and Greek mythology.

- **Korok seeds** (BotW): 12 hidden per pilot in `p.koroks`, found with `findKorok(id)`. Each one shows a "YAHAHA! YOU FOUND ME!" pop-up (`celebrate()`, rendered in `#fx`). Pilot Record has a KOROK HINTS screen with a riddle for each.
  - `konami` (code on menu), `antenna` (click BYTE on the menu), `leaf` (blast the falling Korok in Meteor Storm), `streak` (100 keys in a row), `perfect` (100% on a mission), `backrooms` (clear Level 0), `hydra` (beat the Hydra), `bread` (blast a bread meteor), `bey` / `miraculous` / `greens` (secret codes), `hermes` (25+ WPM speed test).
- **Secret codes**, typed on the menu, map or record screens (`feedCode()`). Typing a skin code again removes the skin (`p.skin`, colors in `SKINS` in `sprites.js`):
  - `letitrip`: 3-2-1 countdown, the logo spins, and the ship becomes a spinning top in Meteor Storm.
  - `spotson` / `clawsout`: Ladybug / Cat Noir ship. NOVA becomes "LUCKY CHARM!" / "CATACLYSM!".
  - `cricket`: Big City Greens farm-green ship.
  - `noclip` (on the map): secret **Level 0** lesson with yellow wallpaper, flickering lights and a fluorescent hum (`startHum()`).
  - Konami code (↑↑↓↓←→←→BA).
- **Meteor Storm:** bread-loaf meteors ("FRESH CUT!"), zig-zagging Beyblade meteors ("XTREME FINISH!", 2× points), a Korok leaf, and Greek-god wave banners.
  - Every 5th wave: **THE HYDRA RISES!** A big green and purple meteor that splits into two heads.
  - Themed meteors only appear when their words use letters the cadet has learned (`fits()`).
- Themed words (zeus, korok, ladybug, bread, cricket...) are in `WORDS`. Themed sentences are in the speed tests and the FULL ALPHABET mission.
- `window.__screen` exposes the current screen in dev builds only, for browser tests.

## Players

- **Cadet:** missions unlock one at a time, and the arcade uses only learned letters.
- **Ace:** every mission is open, and the meteors are faster.
- **Ranks** come from the best Warp Speed Test WPM only: CADET 0, ENSIGN 10, LIEUTENANT 20, COMMANDER 30, CAPTAIN 40, ADMIRAL 55, STAR LEGEND 75. Lesson WPM is left out because drills like "fff jjj" inflate it.

## File Structure

```
key-blasters/
├── index.html            # #stage (960x600) holds the starfield canvas, #screen, CRT overlay
├── src/
│   ├── main.js           # Boot, scaling, global keydown → current screen
│   ├── router.js         # go(name, params); screens are { enter, key, exit }
│   ├── ui.js             # el(), makeMenu() (keyboard + mouse menus/grids), byteBox() speech bubbles
│   ├── audio.js          # sfx.*, playMusic(), stopMusic(), mute
│   ├── sprites.js        # BYTE, ship, meteor pixel art
│   ├── stars.js          # Background starfield, setWarp()
│   ├── keyboard.js       # Finger map, on-screen keyboard, helper hands
│   ├── lessons.js        # LESSONS, drill/word generators, wrap()
│   ├── words.js          # WORDS bank + kid/ace sentences
│   ├── progress.js       # Ranks, unlocks, stars, weak keys
│   ├── store.js          # Profiles in localStorage
│   ├── story.js          # Story Mode chapters and cast
│   ├── board.js          # Leaderboard sync (crew code, uploads, merge by name)
│   └── screens/          # title, profiles, newpilot, menu, map, lesson, story, arcade, speed, board, record
├── api/board.js          # Leaderboard API (GET ?crew=, POST pilot) on Vercel Blob
```

## Conventions

- Keep the retro look: palette colors from `:root` in `style.css`, pixel font sizes in multiples of 8 where possible, `steps()` animations (no smooth tweens).
- Everything must be playable by keyboard alone (arrows + Enter + Esc). Mouse clicks are a bonus.
- Words in `WORDS` must be kid-friendly. The early lessons depend on there being words made only from home-row letters.
- Browser keys that scroll or quick-find (`'`, `/`, space, Backspace) are blocked in `main.js`, so typing never triggers browser shortcuts.

## Ideas for later

- More arcade themes (dinosaurs, ocean, castle) picked to match the kids' interests.
- Boss meteors with whole sentences.
- A two-player split-keyboard race.
