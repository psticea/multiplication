# Mate — three browser games

Three self-contained maths games for roughly 6–11 year olds, plus a picker
homepage. Romanian interface throughout. No build step, no dependencies, no network
at runtime.

```
index.html                 game picker (homepage): four cut-paper plates, one screen, no scroll
art/                       picker key art (rex.jpg, teren.jpg, balansoar.jpg) and the Grandstander display font
pasii-lui-rex/             Pașii lui Rex — times tables to 10 × 10 (sim.js, art-*.js, game.js, test.js)
teren-de-creta/index.html  Terenul de Cretă — multiplication as area
bule-de-10/                Bule de 10 — number bonds to 10, or a chosen 11–18 (sim.js, art.js, game.js, test.js)
balansoarul/               Balansoarul — multiplication as a lever (sim.js, art-*.js, game.js, test.js)
```

Open `index.html` in a browser, or serve the folder. GitHub Pages deploys the repo
root as-is via `.github/workflows/pages.yml`.

The original phone playtests and recommendations are in [FEEDBACK.md](FEEDBACK.md).

---

## Pașii lui Rex

**Why it was rebuilt.** A blind evaluation scored the previous version Fun 6 and Looks 4.
Every round had the same structure, there was little tension, and the reward was
cosmetic. A redraw bug also covered the equation with a dark rectangle on about 8 of 20
question starts. The owner's children had already called earlier versions confusing and
dull. This version keeps the idea that a product is a *place* you walk to, but changes
the loop and redraws everything.

**The loop.** One board is one walk. Rex hops forward along ten stones in strides of
*S*: 6, 12, 18 … 60. Mama waits in her nest at the end. The torn-paper plaque shows
3–4 buried eggs as facts (`6×4`, `6×7`, `6×9`) and a row of paws. At every stone the
child decides: **dig here, or hop on?**

- **Rex only goes forward.** A stone he leaves crumbles into a glowing hole. An egg still
  in it rolls away, is greyed out on the plaque with its answer (`↺ 42`), and comes back
  later in the run or in the next one.
- **Paws are counted:** one per egg plus one spare. A dig on an empty stone turns up a
  fossil and says what the stone was (`Aici e 18 = 6 × 3. Nu e ou.`). Digging everywhere
  runs out of paws, so guessing loses eggs.
- **The gold paw.** Keep the spare paw and find all the eggs to hatch a golden egg
  in the nest. On a blank trail, the amber lantern trades that spare for the value
  of the current stone. It can only be used once; all the ordinary eggs are still
  reachable.
- **Hatching.** The egg pops up beside Rex, wobbles, cracks, and a coloured baby jumps
  onto his back. The plaque token turns into the baby with `6×7=42` under it. Eggs
  found in a row raise the hatch jingle; three or more say so.
- **Fog boards.** A successful opening can lead to blank stones on the second
  board of the first expedition. The plaque shows only products (`42`), so the child
  works out that 42 is the seventh hop of 6. If the opening is difficult, the next
  trail keeps its numbered stones.
- **A run has a shape:** four boards (afternoon → sunset → dusk → night), with a torn
  sheet of the next sky sweeping across between them. The night board is the hardest.
  The end screen shows the whole herd beside Mama, every fact found (✓) or coming back
  (↺), and the longest streak.

| Input | Touch / mouse | Keyboard |
| --- | --- | --- |
| hop | tap a stone ahead (a farther one makes Rex run there hop by hop) | → |
| dig | tap the fixed **Sapă** button; tapping the landing stone again does nothing | Space, Enter or ↓ |
| lantern | tap the amber lantern on a blank trail | Tab to the lantern, then Enter |
| menu | ☰ | Esc or M |

**Introduced without words.** On the very first board a paper hand points to the
next stone and the fixed paw button is outlined at the first buried egg. An array
of spots on that egg illustrates its two equal strides. After 6 s idle the next
stone shows a footprint.

**Art direction.** A hand-torn paper diorama that matches the launcher plate: torn sky
bands, a cream paper sun (a moon at night), slate mountains, a volcano with lava seams
and drifting smoke, rust and umber earth strata, paper ferns and ammonites, and cream
stone slabs with a fibrous rim. Everything is drawn on canvas from seeded torn paths
with a restrained grain tile and an original local SVG illustration behind the start
scene. Folded skyline stamps mark changes of light, and gold guides the eye to the
next hop, available lantern, or ready nest.

### Files

```
pasii-lui-rex/
  index.html    markup and screens only
  style.css     paper sheets, buttons, landscape and reduced-motion rules
  sim.js        rules: newRun, step(run, 'hop'|'dig'|'next') → events; seeded; no DOM (runs in Node)
  art-world.js  paper primitives, the four palettes, the valley (painted once per board)
  art-actors.js stones, Rex, Mama, babies, eggs, fossils, plaque, particles, ghost hand
  sound.js      Web Audio synth, started on the first gesture
  game.js       layout, input, fixed-step loop, animation timing, screens, storage
  test.js       bots and checks: `node pasii-lui-rex/test.js 200`, or open `?test=1`
```

With the same saved difficulty and group, `?seed=N` replays a run exactly.

**Adaptation the child does not see.** Facts are chosen by difficulty (×2, ×10, ×5
easiest; ×7, ×8 hardest). Each egg found raises the level; each fossil or lost egg
lowers it. The level also climbs a little across the four boards, and the next run
starts a little below where this one ended. At most half of a board's eggs are on the
first five stones, and ×10 appears at most once per board, so "dig the first stones" is
not a strategy. Only the chosen group, the level, the sound setting, and up to six
facts to revisit are kept, in `localStorage`.

### Bot check (`node pasii-lui-rex/test.js 200`; 200 seeds × 4 groups per bot)

| Bot | Eggs found | Golden eggs / run | Per board | Final level |
| --- | --- | --- | --- | --- |
| good (knows every fact) | 100 % | 4.00 | 100/100/100/100 | 1.00 |
| shaky (right 70 %, else one hop off) | 75 % | 1.38 | 77/75/74/75 | 0.50 |
| lazy (dig every stone until out of paws) | 35 % | 0.00 | — | 0.00 |
| exploit (spread digs evenly) | 38 % | 0.00 | — | 0.05 |
| random | 34 % | 0.00 | — | 0.03 |

All checks pass: good beats every trick by more than 20 points; no run soft-locks;
golden eggs come only from clean boards; 24 stride orders and 31 openings across 50
seeds; board 3 always differs from board 1; and every board is well formed (factors
2–10, no repeated fact, at most one ×10).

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
(2 + 3 + 5). The match pauses briefly to outline the bubbles and show each one in
the sum (`3 + 7 = 10`). They pop after 0.9 seconds; the sum stays for another
1.7 seconds while a rod travels to the shelf. Chain matches get their own turn
instead of overlapping, and the next drop can be queued during the animation.
The shelf total reads in tens (`90`). If a pop lets another group fall together into a 10,
that rod is gold (*lanț de aur*).

- **Pick the total first.** The game opens on *Bule de* with three big paper discs:
  **10** (always), a total from 11–14 and one from 15–18 (one, two and three dots).
  One tap starts the round. The two higher offers come from their own random stream
  (fixed by `?seed=N`), so they never shift the round itself and stay put while shown.
  Everything follows the chosen total: what pops, the sum labels (`7 + 8 = 15`), a
  `= 15` tag beside the jar, rods of 15 cells (a heavier line marks the ten) on a shelf
  that reads `15, 30, …`, the end sign (`8 grupe de 15 = 120`) and a separate record per
  total. *Încă o dată* keeps the total; *Alt număr* (also in the grown-ups sheet) goes
  back to the three choices.
- **Higher totals keep single digits.** Bubbles stay 1–9, so 11–18 practise adding past
  ten (7 + 8, 9 + 9) and, more often, three bubbles (3 + 6 + 9). Each bag of ten is two
  pairs and two triples that make the total, so the round always splits into 13 whole
  groups and partners arrive within the same ten drops. That is fair, not easier: the
  arithmetic is much harder, which is the point. Total 10 keeps its classic bags and RNG
  order, so `?seed=N` deals exactly as before.
- **One verb.** Finger, mouse or ←/→ aims; lifting, a click, Space, Enter or ↓ drops. A
  drop pressed while the next bubble is still appearing is buffered, never lost.
- **No failure.** A round is 30 bubbles (at 10: three shuffled bags of 1–9 plus an extra 5),
  shown as dots under the jar. A bubble resting above the dashed line (only drawn once the
  pile gets near it) glows, then floats out after 1.6 s — no ten, nothing else lost.
- **The goal is an empty jar.** At 10 the three starting bubbles make 10 and the bags make
  150, so every round can end with nothing left (16 tens); above 10 the starters are one
  group and the bags twelve more. The end sign is honest:
  `13 zeci = 130 · Au rămas 5 bule în borcan`, or *Borcan gol!* when it is empty.
- **No words needed.** After 3 s without a touch on a fresh round a hand sweeps the
  bubble left and right. A grown-ups sheet (ⓘ) says what it practises and what it doesn't.
- **Only the records (one per total) and the sound setting are stored**, in `localStorage`.

**Code layout.** `sim.js` is the rules and physics (seeded, no DOM, runs under Node);
`art.js` only draws; `game.js` is input, the fixed-timestep loop, Web Audio and the UI;
`test.js` holds the bots. `?seed=N` replays a round; `?target=N` (10–18) skips the
choice; `?test=1` runs the bots in the page (`&target=N` for another total).

### Bot check (`node bule-de-10/test.js 200 60`, or `… 200 60 all` for every total)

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

Higher totals (200 rounds per bot, 60 for good; groups of 13):

| Total | lazy left / empty | random left / empty | good left / empty |
| --- | --- | --- | --- |
| 11 | 4.0 / 4% | 5.2 / 4% | 3.1 / 28% (2.8 / 35% over 150) |
| 12 | 4.4 / 3% | 5.2 / 2% | 2.8 / 32% |
| 13 | 4.4 / 6% | 4.9 / 5% | 2.8 / 37% |
| 14 | 4.2 / 10% | 5.0 / 5% | 2.1 / 47% |
| 15 | 4.3 / 8% | 5.3 / 1% | 2.8 / 38% |
| 16 | 3.6 / 14% | 4.7 / 7% | 2.3 / 43% |
| 17 | 3.7 / 16% | 4.9 / 8% | 2.6 / 40% |
| 18 | 3.9 / 17% | 5.2 / 4% | 2.6 / 38% |

Above 10 the checks are: good empties the jar at least twice as often as lazy or random,
leaves over 20% fewer bubbles, makes more groups, and beats exploit. The physical gap is
narrower than at 10 (11 is closest: 23% fewer bubbles over 60 rounds, 33% over 150), and
at 17–18 lazy play gets lucky more often because the many 8s and 9s touch each other.
The bots know every sum instantly, so they cannot show the real difficulty of the higher
totals — finding the third bubble for 18 — which is what makes them much harder for a
child. The test also checks that every total from 10 to 18, over 200 seeds, deals only
digits that split into whole groups (each bag too, above 10), that the starters never
touch or pop, and that seeded 10 deals exactly what it did before.

Verified in Chromium (Playwright) through the UI only: full rounds at 393 × 852,
360 × 780, 430 × 932 and 852 × 393 at 3× with touch, 1280 × 800 and 1920 × 1080 with the
mouse, one round keyboard-only with reduced motion; planned, lazy, random and mashed
play; a tap on the end sign the moment it appears does not restart; forced overflow
shows the warning; zero console errors. The total chooser was then checked the same way:
a tap on 18 (phone) and 12 (keyboard, desktop) started real rounds with above-10 pops,
replay kept the total, *Alt număr* returned to new offers, `?seed=7919` then 10 dealt the
classic round, and the card fits all six viewports. Not verified: real phones, audio
output, and a child playing it cold.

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
   non-negotiable. `PRODUCT.md` calls no build step non-negotiable, and the Pages
   workflow uploads the repo root as-is. The repo's own constraint won. Pașii lui Rex and
   Bule de 10 now split rules from drawing with plain `<script>` files instead, so their
   simulations do run under Node (`test.js`); Terenul de Cretă's checks are still run in
   a browser, which is weaker evidence.
2. **Not a decision several times a second.** The brief's template targets ages 5–8 and
   a twitch mechanic. A product has to be *thought*, not reacted to, so Pașii lui Rex
   asks one dig-or-hop decision per stone, about every second or two, with no clock.
3. **No timer and no session countdown.** A clock would punish exactly the slow,
   careful arithmetic the game exists to build, and `PRODUCT.md` principle 5 ("wrong is
   cheap") rules it out. A Rex run is bounded by four boards instead, shown as four suns
   on the plaque.
4. **Deployed to GitHub Pages, not Vercel**, following the workflow already in the repo.
5. **`og.png` is a real frame**: a screenshot of an actual Pașii lui Rex board at
   1200 × 630, not an authored logo.

## What was verified, and what was not

Bule de 10 is covered in its own section above.

Pașii lui Rex, verified in Chromium (Playwright) against the served files, playing only
through taps, clicks and keys: full four-board runs at 393 × 852 and 852 × 393 at 3× with
touch, including a deliberate fossil, a deliberately skipped egg, a run to a stone
several hops ahead, a fog run (stones without numbers), golden eggs and the end screen;
two boards at 1280 × 800 with the mouse; first frames at 360 × 780 and 430 × 932; full
runs with the keyboard only at 1280 × 800 and 1920 × 1080 (focus starts on *Pornim!*,
13 of 13 eggs in five repeated runs). Also: a double tap on *Pornim!*; 300 random taps
40 ms apart with two rotations mid-play (no soft lock, no stray menu); a hidden tab
pauses and resumes; the menu opens, closes and resumes; `?test=1` shows every check
passing; zero console errors. Fixed while testing: a hop queued during a dig could carry
Rex past the egg he was digging. Headless Chromium draws about 60 frames per second at
1× and 14 at 3× (software rendering), which says little about a phone's GPU.
Not verified, and not claimed: frame rate and touch on real phone hardware, audio
output, `prefers-reduced-motion` in play, and — the one that matters most — a child
playing the new version cold.
