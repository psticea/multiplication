# Mate — three browser games

Three self-contained maths games for roughly 6–11 year olds, plus a picker
homepage. Romanian interface throughout. No build step, no dependencies, no network
at runtime.

```
index.html                 game picker (homepage): four cut-paper plates, one screen, no scroll
art/                       picker key art (rex.jpg, teren.jpg, balansoar.jpg) and the Grandstander display font
pasii-lui-rex/index.html   Pașii lui Rex — times tables to 10 × 10
teren-de-creta/index.html  Terenul de Cretă — multiplication as area
bule-de-10/                Bule de 10 — number bonds to 10 (sim.js, art.js, game.js, test.js)
balansoarul/               Balansoarul — multiplication as a lever (sim.js, art-*.js, game.js, test.js)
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
the first version confusing and dull, and love Terenul de Cretă. A second version made
the child choose a stone and then tap through jumps that were already decided — the
tapping only set the pace. This version copies what works in Terenul: **the child's
finger drives the dinosaur the whole time, the board answers every frame, and lifting
the finger is the decision.**

- **One rule, on the plaque and in the start text:** *Rex digs where you lift your
  finger; the egg hatches only if it is exactly there.*
- **`7 × 8 = 🥚` — walk him there.** Only the stones Rex can land on (8, 16, 24 …) are lit;
  the others shrink to dim pebbles, so the board shows the multiples pattern of the
  round (a column for 10, two for 5, a diagonal for 9) instead of a worksheet of 100
  tiles. Rex follows the finger hop by hop — forwards and back, faster when the finger
  runs ahead, a rising note and a gold number per hop, the stone number large above
  him. Nothing is decided until the finger lifts; then he sniffs for 0.38 s (a new touch
  keeps him moving) and digs. The plaque never shows how many hops he has made, so the
  child either knows 56 or counts the jumps herself.
- **`7 × ? = 56` — stretch the jump.** The egg is visible on 56. Dragging along the first
  row stretches the bracket and moves Rex to the end of one jump; the plaque reads
  `7 × 6 = ?` live, without the product, so finding the length means multiplying.
  Lift, and Rex makes all seven jumps himself; the egg wobbles as he lands near it.
- **Salt de uriaș.** A fact found first time on two occasions comes back without lit
  stones: the child touches the stone directly and Rex makes one giant leap. If it is
  right, the jumps he skipped are drawn afterwards in gold and the fact chip gets ⚡.
  Strong players get something new, and practised facts move from counting to recall.
- **No failure, two tries.** A wrong dig turns up a fossil (a bone or an ammonite) and
  the plaque says where Rex is and which way the egg is (`Aici e 48 = 6 × 8. Oul e mai
  departe!` / `Oul e pe 56: săritura trebuie mai lungă!`). Found on the second try, the
  egg still hatches — a sandy baby instead of a surprise colour, no star. After a second
  miss the true path is replayed in green with the gap in words (`De la 48 mai era o
  săritură până la 56.`), the slot stays empty and the fact returns two questions later
  with its first two jumps as footprints, and once more early in the next expedition.
- **A run has a shape and the child picks its length** (5 or 10 eggs). Mama watches from
  the nest in the corner the path leaves free (under the path on a phone, under the
  plaque on a wide screen): she leans in while Rex digs, jumps on a hatch, tilts her head
  at a fossil, dances at the end. Babies hop down into the nest, first-try babies wear a
  star. The sky darkens to dusk round by round, stars come out, the volcano breathes, a
  pterosaur sometimes crosses; the last egg is the **golden egg** — always a fresh,
  harder fact, never a retry.
- **Introduced without words.** The first round ever is a ghost demo (a hand drags a pale
  Rex 2, 4, 6, lifts, an egg appears); the first stride question shows a hand stretching
  the bracket; after seven idle seconds the ghost shows one hop of the current stride,
  never the answer.

| Question | Plaque | The finger | Practises |
| --- | --- | --- | --- |
| `produs` | `7 × 8 = 🥚` | drags Rex over the lit multiples, lifts on the egg's stone | the product (count or recall) |
| `factor` | `7 × ? = 56` | stretches one jump along the first row | the missing factor |
| salt de uriaș | `7 × 8 = 🥚`, no lit stones | touches the stone, one leap | recall of a practised fact |

**Stray input is never an answer.** Every new question ignores input for 0.4 s; a touch
that *starts* during a hatch, dig or reveal can skip the beat but is used up and cannot
move Rex; touches off the path (sky, plaque, nest) do nothing; a burst of four short taps
within 1.5 s moves Rex but never digs (`Ține degetul pe ecran și trage-l pe Rex.`), so
mashing is neither an answer nor a recorded miss.

**Adaptation the child does not see.** Facts are chosen by difficulty (×2, ×10, ×5
easiest; ×7, ×8 hardest). A first-try answer raises the level, a miss lowers it, the
level also climbs a little inside every run, and the next expedition starts a little
below where the last one ended. ×10 facts are capped at two per run.

### Tuning constants

All named in `FEEL` and the generator, so the game can be re-tuned without reading it.

| Constant | Value | Controls |
| --- | --- | --- |
| run length | 5 or 10 | eggs per expedition, chosen on the start screen; the last is gold |
| `hopMinS` – `hopMaxS` / `hopFastS` | 0.22 – 0.32 / 0.075 s | one hop; how fast he catches up with a finger that ran ahead |
| `settleS` / `digS` | 0.38 / 0.50 s | the sniff after lifting (a new touch keeps moving) and the dig |
| `autoHopS` | 0.21 s | each of the jumps Rex makes himself after a stride is chosen |
| `leapS` | 0.62 s | the giant leap |
| `resultS` / `missS` | 1.9 / 2.6 s | hatch beat and fossil beat; taps can shorten both after 0.45 / 0.6 s |
| `gateS` | 0.40 s | input ignored after every new question and after a screen closes |
| `mashN` / `mashWindowS` / `mashTapS` | 4 / 1.5 s / 0.22 s | what counts as mashing |
| `leapAfter` | 2 | first-try finds before a fact becomes a giant leap |
| `idleHintS` | 7 s | silence before the ghost shows one hop |
| `levelUp` / `levelDown` | 0.14 / 0.20 | how fast difficulty follows the child |
| `devicePixelRatio` | up to 3 | sharp numerals on modern phones |

**Rendering.** Two canvases: the valley, the stones of the current round, Mama's nest
bowl and the dusk tint are painted once per question into a still layer; the top layer
repaints only the rectangles that change (Rex, the volcano plume, the nest every other
frame, the plaque when its words change), and the plaque, Mama and the babies are
stamped from cached bitmaps. While the child is dragging, the board area is repainted.

### Level generation guarantees

- Factors 2–10 on both sides; every product ≤ 100; no fact or its twin (7 × 8 / 8 × 7)
  twice in one expedition except as a deliberate retry; the golden egg is never a retry.
- Everything that picks facts draws from a seeded `mulberry32`; eye candy (particles,
  baby colours, the pterosaur) has its own seeded stream, so a run is reproducible.

### Bot check (40 ten-egg expeditions per row, driven through the real game code)

Bots aim and lift through the same functions as the finger (`?test` exposes them).
Lazy = always five hops / stride 5, then one hop more or less on the second try;
random = any lit stone / any stride. Eggs = hatched in one or two tries (of 10);
first = found on the first try.

| Group | Skilled eggs · first | 70 % right | Lazy | Random |
| --- | --- | --- | --- | --- |
| Toată valea | 10.0 · 10.0 | 9.2 · 6.8 | 1.9 · 1.2 | 1.3 · 0.7 |
| Pași mici | 10.0 · 10.0 | 9.1 · 6.6 | 1.6 · 1.3 | 1.9 · 0.9 |
| Pași medii | 10.0 · 10.0 | 9.2 · 7.1 | 3.0 · 0.8 | 1.6 · 0.8 |
| Pași mari | 10.0 · 10.0 | 9.3 · 7.3 | 1.4 · 0.9 | 1.5 · 0.9 |

Skilled play climbs to the hardest facts (mean difficulty 1.28 in "Toată valea", where
the range is 0.09–1.51) and meets about six giant-leap rounds per expedition once
facts are practised; random play stays on the easiest (0.33) and almost never earns a
leap.

---

## Terenul de Cretă

Its product notes live in `PRODUCT.md`. It teaches multiplication as **area** — pull a
rectangle around a painted number until the squares match — which is why the two games
sit next to each other rather than one replacing the other: one makes a product a
*shape*, the other makes it a *place*.

**What children loved is untouched.** The owner's 7- and 9-year-olds ask for this one:
the rectangle still stretches every frame, the live `rows × columns = area` readout
still follows the finger, a brand-new player gets green-before-release on every number,
nothing fails, the child picks the width, and a board is still about a minute. The green
preview is a scaffold that steps back only as the child proves they no longer need it.

**What was added on top**, so that playing well means doing the maths:

| Addition | What the child sees | Why |
| --- | --- | --- |
| Secret numbers | A star sticker. While dragging: `4 × 6 = ?`, dots to count, no green, no area, a pitch that follows the area not the target. Verdict on release. | A "stretch until green" player can no longer win the stars — they have to multiply (or count). |
| Adaptive challenge | First board: no secrets. Every board guessed cleanly adds one, up to all five, then *meșter* (all secret and no dots, so counting stops working). A board with none guessed never lowers the level: the next board keeps its stars and hides its smallest numbers instead. Levels 1–2 hide the smallest unproven numbers; from 3 up, the ones with more than one shape, mid-sized for the board. A clean board at 2+ secrets offers *Teren mai lat · N+1*. | Escalation driven by the child's own success, with a ceiling a 10–11-year-old has to work for; the child still chooses the width. |
| Green fades | After a secret number is built right first time, ordinary numbers up to that size stop turning green during the drag (the area still shows; the tick comes on release). End screen: "Numerele până la 30 nu se mai fac verzi dinainte". Two misses bring the green back for that number. | The shortcut disappears exactly where the child has shown they don't need it. |
| Remembered, never pushed | The last width and level are kept in `localStorage` on this device only. The start screen shows the level as `0 1★ … 5★ M★`, so a younger sibling can tap 0. | Progress survives a reload with no account and no reason to come back. |
| Forgiving misses | A wrong release floats `4 × 5 = 20` with a grow/shrink arrow; after two misses the star falls off and the number turns normal. | Tells the child what to try next; nobody gets stuck. |
| Padlocks | Numbers with no room for any rectangle wear a padlock that clicks open when a neighbour is cleared. Every generated board has one or two. | Clearing order now visibly matters, without any way to make a board unwinnable. |
| Golden round | After the fifth clear, one number returns with its old shape as a faded outline and the old pair struck out in the readout. It must be a **different factor pair** — `4 × 3` after `3 × 4` is refused with the struck-out old shape as its icon. After the first board it is secret too (gold star if right first time). After two tries, one that works is outlined and the green returns. | A peak at the end of every board, and real factor-pair thinking rather than a flip. |
| End screen | The shapes the child built, side by side at one scale, as countable grids with their sides underneath; stars; one line about a miss (`La 42 … 6 × 7 = 42`); the golden round as `12 = 3 × 4 = 2 × 6`; and for each number its other factor pairs on this board, or on the next width that fits one, or "o singură pereche". | Every board ends on one number written two ways. |
| Hints | After 4 s idle the chalk mascot points at a number that can be cleared now (preferring one that opens a padlock); after 9 s a chalk arrow shows which way there is room. | The old hint circled the first number, which was usually locked. |
| Creta | A chalk-stick mascot beside or below the court: watches the finger, gasps on green, jumps on a clear, shrugs on a miss, dips its tip in the last colour, dances at the end. Old chalk doodles fill the yard. | Life and character in the chalk world. |

**Technical.** Full keyboard play (arrows, Enter/Space, Escape, Tab); the start button
has focus when the page opens and the court leaves the tab order while a sign is up;
sign buttons ignore taps for 450 ms after the sign appears, so taps meant for the court
cannot skip the end screen; a touch within ~0.6 of a square of a number picks it up;
on a phone turned sideways the readout moves into a panel beside the court, which then
gets the full height; every delayed step is owned by the board and cancelled by *Teren
nou*; `pointercancel` cancels instead of committing, and so does turning the phone mid-drag
(a width change during a drag is never counted as a try); every button is at least 48 px tall,
and on phones the width and level chips sit in two rows so each is a full thumb wide; all motion is time-based (60 Hz and
120 Hz match); the asphalt grain is a seamless tile; the canvas renders at up to 3×
device pixels; `prefers-reduced-motion` also stills the canvas; the readout steps beside
the finger instead of sliding under it on top-row drags.

**Verified** (Playwright, Chromium): 360×780, 393×852, 430×932 and 852×393 at 3× with
touch (including a grab from beside a number, an early tap on the end screen that is
ignored, a deliberate secret miss and 60 stray taps); 1920×1080 and 1280×800 at 1× with
the keyboard only (focus starts on *Trasează terenul*; a whole board, golden round and
next board without a pointer) and with the mouse; width and level remembered after a
reload; zero console errors. Generator: 300 boards per width 3–10, all solvable with the
size guarantees, none with a multiple of ten, every one with one or two padlocked numbers
and at least one number that fits two different factor pairs.

Bots, 30 boards from width 5 (taking every wider board offered), 4 seeds each:

| Bot | Stars / board | Secrets right first time | Clears made with green | Final level · width | Golden round a flip |
| --- | --- | --- | --- | --- | --- |
| Skilled | 5.5 | 100 % | 7 % (boards 1–3 only) | M★ · 10 (from board 8) | 0 |
| Stretch until green | 0.1 | 5 % | 98 % | 0–1 · 5 | 0 |
| Guess, then fix from the feedback | 2.4 (mostly ☆) | 6 % | 37 % | 1–2 · 5 | 0 |
| Random | 0.1 | 5 % | 98 % | 0–1 · 5 | 0 |

Nothing fails, so every bot finishes every board; only multiplying earns the stars, the
wider boards and the levels where green disappears. (Measured before levels stopped going
down; since then a struggling bot keeps level 1 or higher instead of dropping to 0, and that
table has not been re-run.) Not verified: real touch hardware,
audio, and a child playing the new version. Frame time in headless Chromium at 3× is
software-rendered (median 17–55 ms, same as the previous build), so it says little about
a real phone's GPU.

---

## Bule de 10

A physics jar in the spirit of *Suika*. Numbered bubbles (1–9, bigger number = bigger
bubble) hang over a glass jar; the child drags to aim and lifts to drop. **Bubbles that
touch and together make exactly 10 pop** — a pair (3 + 7) or three in a chain
(2 + 3 + 5). Every pop shows its sum (`3 + 7 = 10`) and sends one rod of ten to the shelf,
whose total reads in tens (`90`). If a pop lets another group fall together into a 10,
that rod is gold (*lanț de aur*).

- **One verb.** Finger, mouse or ←/→ aims; lifting, a click, Space, Enter or ↓ drops. A
  drop pressed while the next bubble is still appearing is buffered, never lost.
- **No failure.** A round is 30 bubbles (three shuffled bags of 1–9 plus an extra 5),
  shown as dots under the jar. A bubble resting above the dashed line (only drawn once the
  pile gets near it) glows, then floats out after 1.6 s — no ten, nothing else lost.
- **The goal is an empty jar.** The three starting bubbles make 10 and the bags make
  150, so every round can end with nothing left (16 tens). The end sign is honest:
  `13 zeci = 130 · Au rămas 5 bule în borcan`, or *Borcan gol!* when it is empty.
- **No words needed.** After 3 s without a touch on a fresh round a hand sweeps the
  bubble left and right. A grown-ups sheet (ⓘ) says what it practises and what it doesn't.
- **Only the record and the sound setting are stored**, in `localStorage`.

**Code layout.** `sim.js` is the rules and physics (seeded, no DOM, runs under Node);
`art.js` only draws; `game.js` is input, the fixed-timestep loop, Web Audio and the UI;
`test.js` holds the bots. `?seed=N` replays a round; `?test=1` runs the bots in the page.

### Bot check (`node bule-de-10/test.js 200 60`)

| Bot | Tens (of 16) | Bubbles left | Empty jar |
| --- | --- | --- | --- |
| lazy — always the middle | 12.3 | 6.3 | 2% |
| random | 11.2 | 8.4 | 1% |
| exploit — alternate walls | 9.1 | 12.0 | 0% |
| good — 13-spot look-ahead | 14.8 | 2.0 | 50% |

Tens saturate (the middle of the jar is a fair spot, and pops keep clearing it), so
careless play still makes most tens; aiming shows in what is left in the jar. Bigger
bubbles, a narrower jar, pairs-only and more friction were all measured and none widened
the gap. Gold chains happen about once a round for every bot, so they are a reward, not
a skill measure.

Verified in Chromium (Playwright) through the UI only: full rounds at 393 × 852,
360 × 780, 430 × 932 and 852 × 393 at 3× with touch, 1280 × 800 and 1920 × 1080 with the
mouse, one round keyboard-only with reduced motion; planned, lazy, random and mashed
play; a tap on the end sign the moment it appears does not restart; forced overflow
shows the warning; zero console errors. Not verified: real phones, audio output, and a
child playing it cold.

---

## Balansoarul

Multiplication as a **lever**: a circus seesaw with seats 1–5 on each side of the middle.
A side weighs the sum of *weight × seat* for its animals (mouse 1, cat 2, pig 3, sheep 4,
bear 5, the monkey 2, the elephant 10). The readout shows `left < right` and the
plank tilts the same way.

- **Loop.** Drag an animal from the podium (or press anywhere, then drag); it rides above
  the finger and lands on the seat under it when the finger lifts. While held over a seat,
  a chip shows `3 × 4 = 12`. After landing, the product flies to its side of the readout.
- **An act is a pair.** Both animals wait on the podium and either can go first. After the
  pair the seesaw should be level again (gold `=`, confetti, a star in the track). A pair
  that ends tilted keeps its tilt and the next act can fix it: nothing fails.
- **A show is six acts** with a shape: equal animals (mirror), a and 2a, a monkey that
  swings in on a trapeze and lands on a seat first, a pair with a big animal, another
  monkey, and the finale, the elephant (10) plus two partners. The elephant waits behind
  the curtain the whole show.
- **Every act can end level.** Each act's animals (and the monkey's seat) are generated at
  its start from the current board, including leftover tilt and full seats (two animals per
  seat). If the act's recipe cannot be levelled, any pair is tried, then a third small
  animal joins (only after very lopsided boards).
- **Help steps back.** Level 0 shows the product on the chip; after a show with ≥ 5 stars it
  becomes `3 × 4 = ?`, then monkeys come in every middle act. A show with ≤ 2 stars steps
  back. Grown-ups can pick the level in the ⓘ dialog. Only level, record and sound are
  stored, in `localStorage`.
- **Input.** Touch, mouse, or keyboard (←/→ seat, ↑/↓ animal, Enter place, Esc put back).
  Tapping a waiting animal chooses it; lifting away from a seat puts it back. Inputs are
  ignored during act transitions; the end card ignores taps for 0.7 s.

Files: `sim.js` (rules, solver, act generator; no DOM), `art-animals.js` (the cut-paper
animals), `art.js` (layout, circus, seesaw, readout), `game.js` (input, timeline, plank
spring, Web Audio, storage), `test.js` (bots). `art/balansoar.jpg` is a real finale frame.

Bots (`node balansoarul/test.js 300`, also `?test=1`), stars out of 6:

| Bot | Stars | Per act (%) |
| --- | --- | --- |
| good (plans the act) | 6.00 | 100 everywhere |
| learner (plans 65 % of moves) | 4.19 | 100 63 67 65 67 57 |
| swap trick (a on seat b, b on seat a) | 2.12 | 100 100 2 2 2 7 |
| greedy (levels each move) | 1.15 | 100 0 6 1 7 0 |
| lazy (lighter side, inner seat) | 1.38 | 100 0 10 9 8 12 |
| random | 0.18 | |

Every act starts with a level ending for every bot except random play (16 of 1800 acts,
after boards tilted by more than three animals can fix); no soft locks; 300 of 300 shows
differ. **Verified** in Chromium via Playwright, input only through the UI: full shows by
mouse at 393×852@3, 852×393 and 1280×800; by touch (CDP) at 393×852@3 including tap-to-choose,
cancel, mashing during transitions and on the end card; keyboard-only with reduced motion
at 1280×800; `?test=1` green; zero console errors. **Not verified:** real devices, audio by
ear, and a child playing it.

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
   reacted to, so the real decision in Pașii lui Rex is where to lift the finger, once per
   question. While the child thinks, the finger is still driving: every movement makes
   Rex hop, with a note and a number, so the hands are busy without rushing the maths.
3. **No timer and no session countdown.** A clock would punish exactly the slow,
   careful arithmetic the game exists to build, and `PRODUCT.md` principle 5 ("wrong is
   cheap") rules it out. The run is bounded by ten eggs instead, with ten egg places
   always visible along the bottom.
4. **Deployed to GitHub Pages, not Vercel**, following the workflow already in the repo.
5. **`og.png` is a real frame**, a screenshot of an actual Pașii lui Rex round (`9 × 9`,
   Rex being dragged past 63) at 1200 × 630 rather than an authored logo.

## What was verified, and what was not

Bule de 10 is covered in its own section above.

Pașii lui Rex, verified in Chromium (Playwright) against the served files: full
expeditions with deliberate misses (fossil, second try, reveal, retry, end-screen
states) at 360 × 780, 393 × 852, 430 × 932 and 852 × 393 at 3× with touch (including the
first-ever demo run), 1920 × 1080 at 1× with the mouse, and 1280 × 800 and 1920 × 1080
with the keyboard only; giant-leap and golden rounds; a double tap on *Pornim!* and 40 s
of random taps every 70 ms record no answer; six rounds answered and then mashed through
the hatch for 4 s each recorded no stray answer; the menu's *Continuă* and ✕ stay at the
top of the screen when scrolled, a backdrop tap resumes without answering, M and Esc
open and close it; a rotation mid-drag; reduced motion; zero console errors and zero
third-party requests; the bot table above. Frame time at 430 × 932, 3×, 4× CPU
throttling in headless Chromium (software rendering, which is slower than a phone GPU):
idle on a question about 30 frames per second, matching the previous version on the same
machine; while dragging and hatching it drops to about 10–12.
Not verified, and not claimed: Lighthouse scores, frame rate on real phone hardware,
behaviour on real touch hardware, audio output, and — the one that matters most — an
actual child playing it cold.
