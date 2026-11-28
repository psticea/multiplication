# Înmulțiri — two browser games

Two self-contained multiplication games for roughly 6–11 year olds, plus a picker
homepage. Romanian interface throughout. No build step, no dependencies, no network
at runtime.

```
index.html                 game picker (homepage)
pasii-lui-rex/index.html   Pașii lui Rex — times tables to 10 × 10
teren-de-creta/index.html  Terenul de Cretă — multiplication as area
```

Open `index.html` in a browser, or serve the folder. GitHub Pages deploys the repo
root as-is via `.github/workflows/pages.yml`.

---

## Pașii lui Rex

**Where the idea came from.** Four concepts were pitched on the unmerged
`psticea-multiplication-game-pitches` branch (`GAME_IDEAS.md`). This is built on
**#3, Gearling Express** — the only one where the number the player sets is a real
machine parameter rather than a quiz answer, and the only one that drills both
directions of a fact. The train skin was dropped for dinosaurs; the reveal-by-
skip-counting scaffold is borrowed from **#4, Echo Grove**.

**What real children said, and what changed.** The owner's 7- and 9-year-olds found
the first version confusing and dull: one tap meant three different things depending
on the round, the plaque read like a worksheet (`pași de 8`, `7 pași → 56`), the
hundred-square snaked back and forth, fog hid the numbers, and after the tap they
only watched. The redesign keeps the multiplication as the mechanic and fixes the feel:

- **One rule, always on screen:** an egg hatches only if Rex lands *exactly* on it.
- **The child does the jumping.** She chooses a stone, then *taps to make every jump*
  (or holds a finger down). Fast taps are buffered; if she does nothing Rex jumps on his
  own after a moment, so a round never stalls. Each jump arcs over the stones it
  passes, lights them in order, stamps the running total in gold, adds a filled arc to
  the plaque and climbs a pentatonic note — 8 · 16 · 24 is seen, heard and tapped.
- **The plaque is always `N × S = P` with one blank,** and the blank moves:
  `7 × 8 = ?`, `? × 8 = 🥚`, `7 × ? = 56`. While Rex jumps the plaque fills in live.
- **Introduced one at a time, without words.** A run opens with four "where does he
  land?" rounds, then two "which egg?" and two "how long is a jump?" rounds, then a mix
  and a **golden egg** finale. The very first round ever is a wordless demo (a ghost Rex
  hops 2, 4, 6 and a hand taps the stone); each new question kind is shown once by the
  ghost hand; and after seven idle seconds the ghost shows one jump of the current
  stride, never the answer.
- **The hundred-square reads like a book** (1–10, then 11–20 from the left), the chart
  children know from school, so 10s are a column, 5s two columns and 9s a diagonal.
  No fog.
- **A run has a shape:** ten egg places along the bottom fill with babies in surprise
  colours as they hatch (each baby hops down from its stone), the tenth egg is gold,
  and the run ends with the herd hopping in a wave before the summary.

| Question | Plaque reads | Child chooses | Practises |
| --- | --- | --- | --- |
| `produs` | `7 × 8 = ?` | puts the egg on the stone where Rex will land | recall of the product |
| `multipli` | `? × 8 = 🥚`, `8, 16, 24, …` | one of three eggs | multiples / divisibility |
| `factor` | `7 × ? = 56` | a stone on the first row: how long one jump is | the missing factor |

A wrong answer is never punished. Rex still jumps what the child chose, so the result
is diagnosable (`7 × 6 = 42 · săritura bună e 8`); the chosen stone gets a dashed `?`,
the true path replays in pale green, and the fact comes back **two questions later**
with its first two jumps shown as footprints. A fact still wrong at the end is asked
once more near the start of the next expedition. The end screen marks every fact as
✓ first try, ↺✓ missed then fixed, or ↺ still to practise, with a legend that matches.

**Adaptation the child does not see.** Facts are chosen by difficulty (×2, ×10, ×5
easiest; ×7, ×8 hardest). Each correct answer raises the level, each miss lowers it
more, and the next expedition starts a little below where the last one ended. ×10
facts are capped at two per run.

### Tuning constants

All named in `FEEL` and the generator, so the game can be re-tuned without reading it.

| Constant | Value | Controls |
| --- | --- | --- |
| `ROUNDS` | 10 | eggs per expedition (≈2 min); the tenth is the golden egg |
| `hopMinS` – `hopMaxS` | 0.24 – 0.36 s | one jump; short strides are quicker |
| `autoFirstS` / `autoNextS` | 1.5 / 0.8 s | Rex jumps on his own if nobody taps |
| `resultS` / `resultSkipS` | 1.75 / 0.45 s | hatch beat, and when a tap may skip it |
| `revealStepS` / `revealTailS` | 0.17 / 1.6 s | pace of the "here is the real path" replay |
| `idleHintS` | 7 s | silence before the ghost shows one jump |
| `gateS` | 0.40 s | input ignored after a screen closes, so a double tap cannot answer |
| `levelUp` / `levelDown` | 0.14 / 0.20 | how fast difficulty follows the child |
| `shakePx` / `shakeS` / `hitstopS` | 2 px / 0.12 s / 0.045 s | hatch juice; all off under reduced motion |
| touch target | 1.00 cell | stones are *drawn* at 0.86 cell, so the hitbox is deliberately larger than the sprite |
| `devicePixelRatio` | up to 3 | sharp numerals on modern phones; the static valley is one cached layer |

### Level generation guarantees

- Factors 2–10 on both sides; every product ≤ 100; no fact or its twin (7 × 8 / 8 × 7)
  twice in one expedition except as a deliberate retry.
- A `multipli` round always has the answer plus two decoys within ±6 that are not
  multiples of the stride, at least 2 apart, still reachable inside 100. The answer is
  equally likely to be the lowest, middle or highest egg, and for even strides above 2
  the decoys are even too, so neither position nor parity gives it away.
- A retried fact that lands on a `multipli` slot it cannot support becomes `produs`.
- Everything draws from a seeded `mulberry32`; there is no bare `Math.random()` in the
  simulation, so a run is reproducible from its seed.

### Bot check (40 expeditions per row, simulated through the real game code)

| Group | Skilled | 70 % right | Lazy (middle egg, stride 5, 5 × S) | Random |
| --- | --- | --- | --- | --- |
| Toată valea | 10.0 | 7.2 | 1.9 | 1.3 |
| Pași mici | 10.0 | 7.1 | 1.5 | 1.3 |
| Pași medii | 10.0 | 7.1 | 1.3 | 1.2 |
| Pași mari | 10.0 | 7.4 | 1.7 | 0.9 |

Answer position in `multipli` rounds (low / middle / high) came out roughly even,
e.g. 29 / 43 / 31 for skilled play in "Toată valea".

Skilled play climbs to the hardest facts (mean difficulty 1.27 of a possible 1.5 in
"Toată valea"); random play stays on the easiest (0.29), and its many misses come back
as retries.

---

## Terenul de Cretă

Its product notes live in `PRODUCT.md`. It teaches multiplication as **area** — pull a
rectangle around a painted number until the squares match — which is why the two games
sit next to each other rather than one replacing the other: one makes a product a
*shape*, the other makes it a *place*.

**What children loved is untouched.** The owner's 7- and 9-year-olds ask for this one:
the rectangle still stretches every frame, the live `rows × columns = area` readout
still follows the finger, green-before-release still works on most numbers, nothing
fails, the child picks the width, and a board is still about a minute.

**What was added on top**, so that playing well means doing the maths:

| Addition | What the child sees | Why |
| --- | --- | --- |
| Secret numbers | A star sticker. While dragging: `4 × 6 = ?`, dots to count, no green, no area, a pitch that follows the area not the target. Verdict on release. | A "stretch until green" player can no longer win the stars — they have to multiply (or count). |
| Adaptive challenge | First board: no secrets. Every board guessed cleanly adds one (max 3); a board with none guessed removes one. A clean board at 2+ secrets offers *Teren mai lat · N+1*. | Escalation driven by the child's own success; the child still chooses the width. |
| Forgiving misses | A wrong release floats `4 × 5 = 20` with a grow/shrink arrow; after two misses the star falls off and the number turns normal. | Tells the child what to try next; nobody gets stuck. |
| Padlocks | Numbers with no room for any rectangle wear a padlock that clicks open when a neighbour is cleared. Every generated board has one or two. | Clearing order now visibly matters, without any way to make a board unwinnable. |
| Golden round | After the fifth clear, one number returns with its old shape as a faded, struck-out outline; build it another way (`12 = 2 × 6 = 3 × 4`). After two tries with the old shape, one that works is outlined. | A peak at the end of every board, and factor pairs as the mechanic. |
| End screen | The finished board as a mural, stars, one specific line about a miss (`La 42 … 6 × 7 = 42`), the golden-round equation, and for each number every other shape that fits this board. | Feedback that matches what the child actually did. |
| Hints | After 4 s idle the chalk mascot points at a number that can be cleared now (preferring one that opens a padlock); after 9 s a chalk arrow shows which way there is room. | The old hint circled the first number, which was usually locked. |
| Creta | A chalk-stick mascot beside or below the court: watches the finger, gasps on green, jumps on a clear, shrugs on a miss, dips its tip in the last colour, dances at the end. Old chalk doodles fill the yard. | Life and character in the chalk world. |

**Technical.** Full keyboard play (arrows, Enter/Space, Escape, Tab); every delayed step
is owned by the board and cancelled by *Teren nou*; `pointercancel` cancels instead of
committing; all motion is time-based (60 Hz and 120 Hz match); the asphalt grain is a
seamless tile (a full-HD rebuild is ~6 ms, coalesced to one per frame); the canvas
renders at up to 3× device pixels; `prefers-reduced-motion` also stills the canvas
(no shake, jumps, pulses or falling confetti); the readout steps beside the finger
instead of sliding under it on top-row drags.

**Verified** (Playwright, Chromium): 360×780, 393×852, 430×932 and 852×393 at 3× with
touch; 1920×1080 and 1280×800 at 1× with mouse and with keyboard only (a whole board,
golden round and next board without a pointer); zero console errors. Generator: 300
boards per width 3–10, all solvable with the size guarantees, every one with one or two
padlocked numbers. Bots over eight boards from width 5: a skilled player earns every
star and is offered widths 6→10; "stretch until green" and random input finish every
board (nothing fails) but earn almost no stars, stay at width 5, and the challenge
steps back down for them. Not verified: real touch hardware, audio, and a child playing
the new version.

---

## Known deviations from the game brief

Expected to be non-empty, per the brief.

1. **No Vite / TypeScript / vitest build.** The brief calls the bundler
   non-negotiable. `PRODUCT.md` calls a single self-contained `index.html` with no
   build step non-negotiable, and the Pages workflow uploads the repo root as-is.
   The repo's own constraint won. The cost is real: there is no pure simulation layer
   under unit test, so the §9 simulation checks were done in a browser instead (see
   below), which is weaker evidence.
2. **Not a one-input arcade loop with a decision several times a second.** The brief's
   template targets ages 5–8 and a twitch mechanic. A product has to be *thought*, not
   reacted to, so the real decision in Pașii lui Rex is one per round and there are ten
   of them. Between decisions the child taps to make every jump, so the hands are busy
   several times a second even though the thinking is not rushed.
3. **No timer and no session countdown.** A clock would punish exactly the slow,
   careful arithmetic the game exists to build, and `PRODUCT.md` principle 5 ("wrong is
   cheap") rules it out. The run is bounded by ten eggs instead, with ten egg places
   always visible along the bottom.
4. **Deployed to GitHub Pages, not Vercel**, following the workflow already in the repo.
5. **`og.png` is a real frame**, a screenshot of an actual Pașii lui Rex round (a
   `? × 7` egg question, mid-jump) at 1200 × 630 rather than an authored logo.

## What was verified, and what was not

Pașii lui Rex, verified in Chromium (Playwright) against the served files: full
ten-egg runs with three deliberate misses (reveal, retry, end-screen states) at
360 × 780, 393 × 852, 430 × 932 and 852 × 393 at 3× with touch, and 1920 × 1080 and
1280 × 800 at 1× with the mouse and with the keyboard only (table chosen by Tab +
Enter, arrows, Enter to choose, Space to jump, Enter on *Schimbă săriturile* opens the
picker); a double tap on *Pornim!* does not answer the first question; stray taps
through the finale do not restart; 350 random taps with a resize and a menu
open/close under reduced motion; zero console errors and zero third-party requests;
the bot table above.

Not verified, and not claimed: Lighthouse scores, frame rate under 4× CPU throttling,
behaviour on real touch hardware, audio output, and — the one that matters most — an
actual child playing it cold.
