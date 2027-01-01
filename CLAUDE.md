# Juga i pensa! - Maths Practice and Connect the Dots

## Project Overview
A web app (Catalan, Spanish, UK English) with two games for children: maths practice (tables 1-10, adding, taking away, division) and connect the dots. Both share the player name and the leaderboard screen. React + TypeScript + Tailwind, built by Vite into one self-contained `index.html` and deployed to GitHub Pages on push to `main`.

## Architecture
- **Screens**: `src/App.tsx` switches between them with the `Screen` state; there is no router. Home (name, choice of game, leaderboard) leads to each game's setup, game and results screens. `ResultsScreen` and `LeaderboardScreen` serve both games.
- **Storage**:
  - `mult_practice_scores` — JSON array of score entries (leaderboard, up to 50)
  - `ops_practice_scores`, `dots_scores` — the same for mixed operations and connect the dots, ranked separately
  - `mult_practice_errors` — nested JSON `{ "<lowercase-name>": { "AxB": { attempts, errors } } }`; partitioned per user so each child's adaptive stats are independent
  - `mult_player_name` — last-used player name
  - `mult_lang` — chosen UI language (`ca`/`es`/`en`)
- **Player name**: used as-is for scores; lowercased+trimmed as the error-stats bucket key (`getUserKey()`)

## Key Design Decisions
- **Language**: UI supports Catalan (default), Spanish, and UK English via a language switcher; choice persisted in `localStorage` key `mult_lang`
- **Target audience**: 8-year-old child — UI should be friendly, colorful, and neutral (not gendered)
- **Theme**: Warm light school theme (cream/ivory background, high-contrast text, chunky tactile buttons)
- **Font**: Nunito (loaded from Google Fonts)
- **Input**: On-screen number pad + "Comprova/Check" button always visible; keyboard+Enter also works on desktop; on touch-only devices the native keyboard is suppressed so kids use the on-screen pad

## Maths Game Modes
All modes have 20 questions. The timer is per-question, not global.
- **Sense limit (Free mode)**: No time limit per question, x1 multiplier
- **5 segons**: 5s per question, x3 score multiplier
- **10 segons**: 10s per question, x2 score multiplier
- **20 segons**: 20s per question, x1.5 score multiplier
- If time runs out on a question, it counts as wrong and shows the correct answer

## Maths Scoring Formula
- Base: 10 points per correct answer
- Streak bonus: +2 per consecutive correct (max +20 at streak of 10)
- Formula: `(10 + min(streak, 10) * 2) * multiplier`
- Wrong answer resets streak to 0

## Leaderboard
- Top 50 scores stored in localStorage
- One tab per ranking: tables, mixed operations, connect the dots
- Maths tabs filter by mode (all / free / 5s / 10s / 20s)

## File Structure
```
src/
  App.tsx       - Screen switching, saving dots scores
  screens/      - One file per screen
  components/   - Shared pieces; DotsBoard is the connect-the-dots canvas
  hooks/        - useGame (maths game), useLanguage
  lib/game/     - Maths questions and scoring
  lib/dots/     - Connect the dots: solver, generator, drawing rules, rendering, sound
  lib/storage/  - localStorage helpers
  lib/i18n/     - ca, es, en (a test checks that all have the same keys)
```

## Adaptive Question Selection
- `generateQuestionList()` builds a weighted pool per round: weight = `1 + 2 × errorRate × confidence`, capped at ~3×. `confidence = min(attempts, 5) / 5` so fresh facts are not penalised.
- Picks questions one at a time using weighted-random; enforces **max 4 repeats** per fact and **≥2 other questions gap** between repeats of the same fact. Gracefully relaxes spacing (but not the cap) if needed, falling back to "no immediate repeat" then full pool.
- `selectWeak()` and `getWeakProblems()` already read the per-user stats slice (`getErrorStats()`), so the "Les que fallo" button is automatically personalised.

## Development Notes
- `npm run dev`, `npm test`, `npm run lint`, `npm run build`. CI runs the last three on push to `main`, then deploys.

## Connect the Dots (`src/lib/dots/`)
A freehand puzzle, played with a finger, Apple Pencil or mouse. Each colour has two dots to join. Each level has exactly one solution, and space is what makes it hard.

### Game
- Easy, medium and hard start at different stages (`START_STAGE`) and get harder every two levels. Levels are random each game.
- A level gives `(stage + 1) * 10` points, or half as much again if no finished line was removed (`Board.clean`). There is no timer.
- Finish saves the score. Finishing with no level solved saves nothing.

### Drawing rules (`strokes.ts`)
- A line starts on a dot and ends on reaching the other dot of its colour. Lifting anywhere else discards it.
- A line slides round another colour's dot that the pen brushes, and stops if the pen goes well into it. It goes on if the pen comes back to where it stopped.
- A new line that runs into an old one removes the old one. Tapping a line erases it. Starting again from a joined dot replaces its line.

### One solution (`solver.ts`, `generator.ts`)
- "One solution" means one way to route the lines round the dots; wiggles do not count.
- The sizes in `geometry.ts` let one line between two dots that are one empty square apart, and none between dots that touch at a corner. The drawing rules and the solver share them, so change them only together and run the tests.
- The solver cuts the board into triangles between dots and walls and counts the ways lines can cross the sides, given the room on each. It may count too many but never too few, so a count of 1 is safe. The tests compare it with a brute-force search.
- The generator grows random lines that nearly fill the board and puts dots at their ends. If the board has one solution, it keeps making small changes that wind the lines more, until they reach the stage's `twist`.
- `twist()` is the difficulty: how much longer the lines must be than they look, after pulling each one tight so needless wiggles do not count. More colours or a bigger board alone does not make a level hard. Most random boards score low, so raise `twist` in `STAGES` for harder levels, and check the generation time.
- Three or more dots per colour were dropped: there is nearly always more than one way to join them.
