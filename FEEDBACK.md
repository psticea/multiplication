# Kids' game playtest feedback

Baseline: `2313e343` (before the Bule de 10 target selector and the Rex changes).
The portal says ages 6–11. Four independent evaluators used a 393 × 852
emulated touch phone at 3×. The target was 8 on every criterion. No child
played, audio was not heard, and no child-safety hard limits were found.

| Rank | Game | Overall | Clarity | Fun | Looks | Skill | Technical | Play |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| 1 | Balansoarul | 6.3 | 6 | 6 | 7 | 6 | 7 | One complete round |
| 2 | Pașii lui Rex | 6.0 | 7 | 6 | 7 | 5 | 7 | One complete round, partial replay |
| 3 | Terenul de Cretă | 6.0 | 7 | 6 | 6 | 5 | 7 | Two complete rounds |
| — | Bule de 10 | Incomplete | — | — | — | — | — | Reached the end, but early drops weren't visually checked |

Rex and Chalk Court were capped by Skill + 1. Rex takes the tie on replay
appeal: its changing valley and baby-dino parade make a stronger finish.

## Balansoarul

- **Loop (decision test: 4/5):** Put both animals in legal seats to close a
  weighted gap. Weight times seat position contributes to the total; occupied
  seats and the previous acts carry forward.
- **Play:** The hand cue and visible tilt communicated the goal in about 12 s.
  The evaluator earned 3/6 stars and wanted another attempt after losing the
  elephant finale 61–59. They used 5 on seat 4 to close a 20-point gap.
- **Strengths:** distinctive vintage circus animals; the beam and comparison
  board make results readable. Existing bots average 6.00 deliberate vs 1.41
  lazy, 2.12 swap-trick, and 0.18 random out of six.
- **Problems:** red and blue stands suggest a false side restriction; full
  seats reject silently; the second drop ends the act with no undo. The hover
  label gives away the product (not the placement plan). Late stacks are
  crowded while much of the top is decorative.
- **Fix first:** neutralize the stands, mark a full seat on rejection, allow one
  undo, fade the hover answer after act one, and space out the animals. Look
  for unaided same-side solutions and a deliberate second plan after a miss.
  Restart, resize, and pause were inspected rather than played.
- **Sources:** `balansoarul/game.js:218–221,329–433`, `art.js:722`, `sim.js:170–200`,
  `test.js`; screenshots `seesaw-cold`, `seesaw-r1u6`, `seesaw-r1z5`.

## Pașii lui Rex

- **Loop (3/5):** Hop along a trail of multiples and decide which stones to dig
  on with one spare paw. Left-behind stones crumble; missed facts return.
- **Play:** The hand suggested the first hop in about 12 s. The evaluator found
  13/13 eggs and 2 gold eggs; a wrong dig explained `35 = 5 × 7`. In the partial
  replay a missed egg visibly came back marked ↺. No later blank board was seen.
- **Strengths:** the paper valley changes from daylight to night, and the baby
  parade makes a warm finish. Wrong digs explain the equation rather than just
  reporting failure.
- **Problems:** counting stones substitutes for computing the product; a
  nonreader has little help with the equation; the golden paw is unexplained
  until the reward. A repeat tap on the current stone can dig accidentally.
  The nest didn't respond to the first tap, the equation is small, and long
  animations interrupt the rhythm. Pause and resize were not played.
- **Fix first:** show blank stones early, enlarge equations, visually explain
  the gold paw, and give digging its own target. Add a meaningful risk or hint
  choice and richer transition art. Look for an unaided landing prediction, no
  repeat-tap digs, and a reason to take a different approach on replay.
- **Sources:** `pasii-lui-rex/sim.js:24–33,114–136`,
  `game.js:225–480,847–885`; existing bot suite. Screenshots `rex-cold`,
  `rex-start1`, `rex-wrong35`, `rex-l4c`, `rex-final2`, `rex-r2lost3`.

## Terenul de Cretă

- **Loop (3/5):** Build a rectangle with the indicated area without covering
  other targets. Clearing it opens room. The golden round asks for a different
  factor pair, not a rotation.
- **Play:** Read the goal, started in 11 s, and followed the first arrow. A
  five-by-four miss displayed 20. The second board's secret golden round
  required 9 by 4 for 36 after banning 6 by 6. The evaluator consulted hit-test
  code mid-round to resolve their own coordinate scaling error.
- **Strengths:** a meaningful second factor pair, useful end mural, and secrets
  that progressively require mental work.
- **Problems:** the green preview and live dots let players sweep to an answer.
  Many large targets have only one shape that fits, and cleared rectangles
  leave a large empty court. Locks and secrets are poorly explained to nonreaders.
- **Fix first:** fade the preview sooner, illustrate locks and secrets, and
  leave faint traces of cleared rectangles. Create boards where factor pairs
  compete for space. Look for correct first drops and genuinely different clear
  orders. Cancel, resize, and pause behavior were inspected rather than played.
- **Sources:** `teren-de-creta/index.html:1087,1239–1260,1419–1428,1483–1487,1594–1742,2081–2137,2845`;
  screenshots `chalk-cold`, `chalk-c-wrong24`, `chalk-end2`, `chalk-r2-gold`, `chalk-r2-end`.

## Bule de 10

- **Incomplete:** the playthrough reached 14 of 16 possible rods with three
  bubbles left, but roughly the first 14 drops weren't visually verified and
  the cold-start prediction was reconstructed. Do not rank it from this run.
- **Loop observed later:** choose a drop position to make touching groups sum
  to 10. The next bubble allows setup; leftover bubbles constrain later drops.
  Visible equations included `4 + 6 = 10` and `2 + 3 + 5 = 10`.
- **Strengths:** the equation and accumulating rods connect each pop to place
  value. The paper-textured jar and end cork tie the ending to the playfield.
- **Problems:** the empty-jar goal is in the parents' dialog, not the opening.
  Rolls sometimes separate a deliberate match. Baseline bots average 12.6 rods
  in the middle vs 14.6 with deliberate placement (random: 11.2); this was not
  a live comparison and says nothing about the new target options.
- **Fix first:** show the empty-jar goal up front, make leftover bubbles matter
  in the score and feedback, and make clean matches resolve reliably. Look for
  deliberate play to beat middle-dropping clearly and for players to predict
  what happens after a drop.
- **Sources:** baseline `bule-de-10/sim.js:91–132,147–193`, `game.js:180–189`,
  `test.js:47–50,128–133`; screenshots `bubbles-cold`, `bubbles-d22b`, `bubbles-end3`.

Screenshots are in `%TEMP%\multiplication-eval-35dc5c53` with `.png` extensions.
Other screen sizes and real-child comprehension and replay preference remain untested.

## Pașii lui Rex: blind follow-up

The first revision scored **6.0 overall** (Clarity 6, Fun 5, Looks 7, Skill 7,
Technical 6). It did not meet the new target of 7 in every criterion. One
393 × 852 touch expedition ended with 9/13 eggs, two gold eggs, and a
four-egg run. Start took 23.7 seconds including tool time. No real child
played; real-phone response and audio were not assessed.

- **What improved:** The lime Rex, layered teal valley, patterned eggs and
  ochre trail read as one illustrated world. The evaluator found all four
  eggs on the unlabeled board by counting in fives; the harder board
  exercised multiplication rather than number matching.
- **What still held it back:** The paw moved with Rex and its readiness was
  unclear. The evaluator tapped the wrong spot at 4 and missed three ×10 eggs
  while learning when to tap it. Taps during a dig produced no response, and
  the pause menu could restart with a single press. Most hops felt forced and
  the evaluator didn't want an immediate replay, which capped Fun at 5.
- **Fix first:** Keep Dig in a fixed position, clearly indicate when it can be
  used, confirm restart, and foreground the lantern's trade-off. Look for an
  unassisted first correct dig and a player who wants another round to try a
  different choice. The small clue strip and the lack of immediate recovery
  after a missed hop were additional concerns.
