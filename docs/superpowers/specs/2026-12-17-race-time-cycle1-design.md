# RACE TIME — Cycle 1 Design Document ("Green Flag")

**Date:** 2026-12-17
**Status:** Draft for the maintainer's review
**Working title:** RACE TIME (rename any time)
**Target build:** Single-file portable offline HTML (`RACE TIME.html`) + a hosted copy for challenge links
**Lineage** — An earlier canvas racer prompted this 3D family project. The first prototype reused a single-file build and a phased design process.

---

## 1. Intent & The Why

RACE TIME is a family rivalry racer for a son and his dad. They play **separately during the week**, each racing the other's **ghost**, and trade results by text. Success means Dad opens it on his own to beat his son's run, or to defend his.

Three earlier facts shape it:

1. **The first racer never got off the ground.** The early design review found the real causes: steering wasn't tied to the road, crashes dropped you to about 19% speed, and traffic popped in. Six Phase 1 tickets were written and none were built. The lesson: *the player's input has to matter*, and the design has to get built in shippable slices.
2. **The Pit was an OutRun highway game wearing NASCAR paint.** RACE TIME is built around what makes NASCAR itself fun: pack racing, drafting, bump-drafting, side-by-side, stages, pit strategy, cautions, the Big One, and last-lap moves.
3. **The game should reward repeat visits.** Research into this year's genre releases (Driving Rogue, Reality Drift, Carmageddon: Rogue Shift, Combat Kart, Wreckfest 2) and the year's trend-setters (Mario Kart World's elimination mode, Kirby Air Riders' City Trial) points to: picking upgrades during a run, items and combat while racing, wrecking as a way to win, and build-then-compete structures. RACE TIME puts a NASCAR skin and NASCAR rules on those patterns, with Mario Kart / Twisted Metal energy. All mechanics and items are originals in the genre, not copies.

The game grows over several cycles.

| Cycle | Name | Adds |
|---|---|---|
| **1 (this doc)** | **Green Flag** | Core oval racing, 15 named rivals, drafting, items, wrecks, a two-stage Feature race with a pit-stop upgrade pick, ghosts, challenge links, Race of the Week, Family Standings, basic garage |
| 2 | Race Weekend | The full weekend run (heat race → pit pick → Saturday Night Short Track derby/figure-8 → pit pick → Feature), bigger upgrade pool, grudges that carry between races |
| 3 | The Chase | Season schedule, elimination mode, full garage studio, more tracks (road course), legend unlocks |

Cycles 2–3 are sketched only so Cycle 1 leaves room for them. They get their own design docs after playtesting.

---

## 2. Goals, Non-Goals, Anti-Goals

### Goals (Cycle 1)

1. **Racing that feels like NASCAR within 10 seconds.** Open the file, enter a name once, and be on the track. Steering, banking, drafting and bumping feel good before any items or upgrades.
2. **Two ovals:** a **Superspeedway** (big banked tri-oval, 3-wide packs, drafting decides everything, the Big One) and a **Short Track** (tight half-mile, high banks, bumping and beating). Working names; the maintainer can rename them.
3. **A 16-car field of named rivals** (the player + 15), legends and this season's leaders, each with a personality you can recognize in one race.
4. **Drafting system:** draft meter, slingshot passes, bump-draft pushes, side-by-side air.
5. **Items (6 originals)** picked up from glowing "crew radio" gates, at most one held at a time.
6. **Contact and wrecks:** three contact tiers (the original design’s crash / sideswipe / near-miss), spins, a damage meter, and multi-car pileups (the Big One) on the superspeedway.
7. **The Feature race:** two stages with a stage break. At the stage break you make a pit stop: a 5-second lug-nut timing microgame, then pick 1 of 3 strategy/upgrade cards.
8. **Ghosts and challenge links:** every run records a ghost. Finishing makes a link (and a Race Card image) to text the other person. Opening it loads their ghost into the same race.
9. **Race of the Week:** one seeded race per calendar week, identical conditions for everyone. It feeds a **Family Standings** table built from the challenge links you exchange. No server.
10. **Basic garage:** pick your car number, primary/secondary color, and a family sponsor name. It shows on your car and your ghost.
11. **The spotter:** short radio callouts ("Car high!", "Clear!", "Wreck ahead, go low!"), as text bubbles with optional voice.
12. **Juice:** screen shake, sparks, tire smoke, popups, count-up end card, high-score fanfare (the original design’s juice toolkit, rebuilt for 3D).

### Non-Goals (deferred)

- Real-time multiplayer of any kind: online rooms, split screen, couch co-op (async ghosts only; Cycle 3+ may revisit).
- The full Race Weekend run, the derby/figure-8 arenas, heat races (Cycle 2).
- Season schedule, elimination mode, road courses, legend unlocks (Cycle 3).
- Grudges that persist between races (Cycle 2; in-race grudges are in Cycle 1).
- Accounts, servers, leaderboards beyond the family.
- Imported 3D models (`.glb`) or photo-real liveries; everything is procedural low-poly.
- Exact replicas of real tracks.
- Simulation physics (tire temps, fuel mapping, setups). This is arcade.

### Anti-Goals (failure even if it "works")

- **The full stop.** No single incident short of a wreck drops the car below 40% of top speed, and even a wreck has the car rolling again within about 3 seconds.
- **A race longer than ~3 minutes.** The hook is "one more race."
- **Unfair ghost comparisons.** If two runs of the Race of the Week had different conditions (seed, field, item tables, upgrade offers), the rivalry is broken.
- **Legends that feel like generic AI.** If Dad can't tell Rival 3 from Rival 43 by how they drive, the theme is paint again.
- **Items that make skill irrelevant.** A last-place item should help someone catch up, never hand them the win.
- **Needing a tutorial.** Dad's first race should be finishable and feel good with no instructions beyond a 3-line control card.
- **Breaking portability:** the offline file must open via `file://` with zero network requests and zero console errors, and stay under 5 MB.

---

## 3. Constraints

- **Toolchain:** TypeScript + Vite + Three.js + `build.mjs` single-file bundler + Node tests (`node --test`) + Playwright Chrome verification. No game engine.
- **Phone first.** Dad plays on his phone, so the phone is the lead platform and desktop follows. Every screen is designed for landscape on a phone first (a "rotate your phone" card shows in portrait).
- **Size and speed (Jink Standard row 1):** under 5 MB total (target under 3 MB); playable within 10 seconds of opening; **60 fps with the full 16-car field on a mid-range phone about three years old**, with automatic quality steps (render resolution, shadows, crowd and particle density, distant-car detail) that drop before frame rate does.
- **Input:** touch is primary. Keyboard and standard gamepad (Gamepad API) are also supported for the maintainer on desktop.
  - **Touch steering (default):** hold the left or right half of the screen to steer, with auto-throttle on. An **item button** sits bottom-right and a **brake button** bottom-left, both sized for thumbs.
  - **Tilt to steer (option, Claude's call):** steer by tilting the phone, from Settings. iPhone asks for motion permission the first time. This also covers Jink row 13 in a small way.
- **Browsers:** Safari and Chrome on iPhone and Android first, then Chrome, Edge, Safari, Firefox on desktop.
- **Delivery on the phone:** the hosted copy is the phone's version (phones can't easily open a downloaded HTML file). It installs to the home screen as an app icon and works offline after the first visit (web app manifest + service worker on the hosted copy). The single offline file stays for desktop.
- **Sharing on the phone:** Send Challenge opens the phone's share sheet (Web Share API) with the link and the Race Card image, so texting it is one tap. Desktop falls back to copy-link and download-image.
- **Storage:** one localStorage key `race_time_save_v1` with a `schemaVersion` field from day one; Export/Import JSON in Settings (Jink row 7).
- **No server.** Challenge data travels inside the link or the Race Card image.
- **Privacy:** real driver names stay in this private family build. If it is ever made public, the roster becomes legend-inspired fictional drivers first.
- **Palette:** bridge from the original color palette (structure and night sky from the blue family, Ocean `#4A7BAA` / ink `#0B1726`; heat, reward and danger from Ember `#C97B4A`, mint `#7FD1AE` for success, alert `#D96A5A` for contact, gold `#F2B705` for records).

---

## 4. Approaches Considered & Selection

| Approach | Summary | Trade-offs |
|---|---|---|
| **A. 3D with Three.js on the existing toolchain *(selected)*** | TypeScript + Vite + Three.js, packed into one offline HTML file by the existing `build.mjs`. | Real 3D banking, packs, side-by-side, wrecks, and (in Cycle 2) derby arenas. Reuses a toolchain that already shipped three cycles. Costs more than 2D, but the size and fps budgets are proven by an earlier prototype. |
| B. Canvas 2D pseudo-3D (extend the prototype) | Keep the scanline road and apply the original design’s physics fixes. | Lightest and fastest to start, but ovals with 3-wide packs, drafting lines and derby arenas don't fit a pseudo-3D road. It would cap the ambition the maintainer asked for. |
| C. Desktop engine (Godot or Unity) | A downloadable Steam-style build. | Most visual headroom, but loses the browser, the single offline file, instant play, and texting a challenge link to Dad, which is the core loop. |

**Picked:** Approach A, Claude's call.

---

## 5. Detailed Design

### 5.1 First Launch & Menus

- First launch: enter a **driver name** (up to 16 characters), then straight into a **Quick Race** at the Short Track. That's the 10-second path. The control card (3 lines: steer, brake, use item) overlays the countdown.
- Main menu (after the first race): **Race of the Week** (big, top), **Quick Race**, **Garage**, **Family Standings**, **Challenges** (incoming links, or paste/drop a Race Card), **Settings** (sound, spotter voice on/off, camera, auto-throttle, Export/Import JSON).
- **Auto-throttle** (the original design’s accessibility call): on by default. You hold steer and brake only. A toggle in Settings for manual throttle.
- Camera: chase cam (default) and hood cam, toggled with one key or button.

### 5.2 Tracks

| | Superspeedway | Short Track |
|---|---|---|
| Feel | Wide, steep banks, 3 lanes, drafting is the way to pass, packs and the Big One | Tight, high banks, 2 lanes, bumping and beating, braking into turns |
| Lap time target | ~25–30 s | ~12–14 s |
| Feature race | 2 stages × 3 laps | 2 stages × 6 laps |
| Crew radio gates | 2 per lap (frontstretch and backstretch) | 1 per lap (backstretch) |

Night race under lights is the default look for both. Each track is a spline-based oval with banking defined per segment. Lane offsets define the racing lines AI uses (low, middle, high).

### 5.3 Driving Feel (port of the original design’s thesis to an oval)

The rules, as targets the builder tunes to:

- **Input matters.** Steering is tied to the track's frame (not to screen-space), so "staying on track" is about your line, not fighting the camera.
- **Banking holds you.** Speed pushes you up the track in turns; steering down holds the line. The core skill is holding your lane through the turn at speed.
- **The wall and the apron.** Brushing the wall scrapes speed and adds a little damage (sideswipe tier). The apron/grass is slower but never a dead stop (the original design’s floor at 40% top speed).
- **Edge warning.** The car shakes and the rumble sounds before you lose the line, so the boundary is felt before it punishes.
- **Car lean** on steering (the original design’s skew trick) sells responsiveness.
- **Top speed parity.** Every car has roughly the same top speed. Passing comes from drafting, lines, items and mistakes, not a faster car.

### 5.4 Drafting

- **Draft meter.** Running within a short distance directly behind another car (same lane) fills your draft meter and gives a speed bonus that grows with the meter (target: up to about +6% at full).
- **Slingshot.** With a full meter, pulling out of line gives a short burst. The classic last-lap pass.
- **Bump-draft.** Touching the car ahead at a small speed difference pushes both cars forward (both gain). Too big a speed difference, or contact in a turn, turns it into a "bump" that can loosen or spin them (sideswipe tier).
- **Side draft.** Running alongside a car slightly slows it. This makes side-by-side racing a fight.
- **Two-car tandem.** Two cars in line go faster than one alone. AI legends seek drafting partners (see 5.5).

### 5.5 The Field: 15 Named Rivals

Each rival has **personality parameters** (aggression, consistency/error rate, draft affinity, blocking, late-race charge, grudge strength) plus **one signature move** you can recognize. Styles are playful reputations, flavor not fact.

| Driver | # | Era | Archetype | Signature move |
|---|---|---|---|---|
| Rival 3 | 3 | Legend | The Enforcer | Bumps you out of the groove if you block him |
| Rival 43 | 43 | Legend | The Veteran | Almost never makes a mistake; always in the top 5 at the end |
| Rival 24 | 24 | Legend | Gap finder | Finds gaps others don't; dives low through traffic |
| Rival 88 | 88 | Legend | Draft master | Pushes a partner up through the pack on superspeedways |
| Rival 48 | 48 | Legend | The Closer | Quiet early, charges hardest in the final stage |
| Rival 17 | 17 | Legend | The Talker | Spotter taunts when he passes you |
| Rival 9 | 9 | Legend | Speed specialist | Highest raw speed when running alone in clean air |
| Rival 14 | 14 | Legend | The Grudge | Strongest grudge: hit him and he comes back for you |
| Rival 5 | 5 | 2026 | Rim rider | Runs the high line right against the wall |
| Rival 20 | 20 | 2026 | Smooth operator | Consistent, low error, steady passer |
| Rival 11 | 11 | 2026 | Short-track closer | Late-race bump-and-run at the Short Track |
| Rival 12 | 12 | 2026 | The pusher | Superspeedway pusher who often wins at the line |
| Rival 45 | 45 | 2026 | Win machine | Fastest in the field on both tracks (most wins in the reference season) |
| Rival 19 | 19 | 2026 | Grinder | Never gives up a position without a fight |
| Rival 22 | 22 | 2026 | Hard racer | Uses the bumper freely, any lap |

- The private reference roster used a mix of racing eras. This public archive uses neutral labels for the original fifteen slots.
- **In-race grudges:** contact with a rival raises their grudge toward you; high-grudge rivals block and bump you later in the same race. (Persisting between races is Cycle 2.)
- **Mild rubber-banding:** AI pace adjusts slightly to keep the pack close, capped, and fully driven by the seed so it stays fair for ghosts.
- **Player car:** the player's own number and colors from the Garage. A rival whose number matches the player's gets a different number for that race.

### 5.6 Items (6 originals)

Drive through a **crew radio gate** to get one item if you aren't holding one. What you get is weighted by position (trailing cars get stronger help), drawn from the race's seeded random stream.

| Item | What it does | Who gets it most |
|---|---|---|
| **Bump Draft** | A short forward ram boost; hitting a car ahead loosens it (spin chance) | Middle of the pack |
| **Tire Smoke** | Leaves a smoke cloud behind you; cars in it lose sight and slow slightly | Leaders |
| **Debris** | Drops a tire/debris piece behind you; contact makes a car wobble | Leaders |
| **Fresh Tires** | A few seconds of extra grip: hold any line at full speed | Anyone |
| **Slingshot** | Instantly fills the draft meter | Middle and back |
| **Lucky Dog** | A catch-up boost that carries you up to the rear bumper of the car three positions ahead | Last 4 only |

AI rivals also pick up and use items, matched to personality (Rival 3 loves Bump Draft, Rival 43 holds Fresh Tires for the last lap). A **Caution** (yellow flag, field bunches up at pace speed for a few seconds) triggers after any big wreck; it is a race event, not an item, in Cycle 1.

### 5.7 Contact, Damage & Wrecks

- **Three contact tiers** (from the original design): **near-miss** (passing very close without touching; rewards points and a spotter callout, chains multiply), **sideswipe** (touching; small speed loss, sparks, a little damage), **crash** (hard hit at a big speed difference or a hit in a turn; spin).
- **Damage meter:** sideswipes and crashes add damage; at high damage the car's top speed drops a little and smoke trails. The stage-break pit stop can repair it (see 5.8).
- **Spins** cost speed and position but get the car rolling again within ~3 seconds (anti-goal: no full stop).
- **The Big One (Superspeedway):** a crash inside a tight pack can chain into a multi-car pileup. The spotter calls the direction to escape ("Go low!"). Threading through a Big One cleanly is a big score bonus and the moment players will remember.

### 5.8 The Feature Race: Stages & the Pit Stop

- **Stage 1** → **stage break** → **Stage 2.** The top 5 at the end of Stage 1 earn stage points.
- **Pit stop at the stage break:**
  1. **Lug-nut microgame (5 seconds):** tap/press as each lug nut lines up (5 nuts, a rhythm game with a timing challenge). A clean stop gains positions; a fumbled one loses them.
  2. **Crew chief card pick:** pick 1 of 3 cards. Strategy cards mirror real pit calls; perk cards change how you race Stage 2.

Cycle 1 card pool (12):

| Card | Effect |
|---|---|
| Four Tires | Full grip for Stage 2, repairs damage, but costs 2 positions out of the pits |
| Two Tires | Some grip, partial repair, no position change |
| Fuel Only | Gains 3 positions, but grip fades over Stage 2 |
| Damage Repair | Clears all damage |
| Draft Partner | A drafting-type legend (Rival 88 or Rival 12) teams up with you and pushes you for Stage 2 |
| Bump Master | Your bump-drafts push harder and never spin you |
| Spotter's Eye | Wreck warnings come earlier; near-misses score double |
| Crew Radio Pro | You can hold 2 items |
| Clean Air | Bonus speed while leading |
| Late Charge | Speed boost on the final lap |
| Grudge Settler | Your hits on rivals with a grudge against you spin them more easily |
| Lucky Charm | Your next crew radio gate gives the best item for your position |

- In the **Race of the Week**, the 3 cards offered depend only on the seed, so both players see the same offer.

### 5.9 Scoring

A race's score combines:
- **Finish points** on a NASCAR-style scale (1st 40, 2nd 35, then descending by 1 down to 16th).
- **Stage points** (top 5 at the stage break).
- **Bonuses:** laps led, clean passes, near-miss chains, surviving a Big One, a clean pit stop.

The end card counts up the score, shows the previous best struck through, and fires the fanfare and checkered flags on a new best (design note: "the card is the screenshot Dad texts back").

### 5.10 Ghosts

- Every run records a **ghost**: the car's position along the track and across it, sampled about 10 times a second, plus item use and wreck markers.
- In a race with a loaded ghost, the other player's car appears **translucent, carrying their number and colors, and does not collide** with anything. A gap readout at each start/finish line ("−0.8 vs DAD") keeps the duel in view.
- You can load one ghost at a time in Cycle 1.

### 5.11 Challenge Links & Race Cards

- Finishing a race offers **Send Challenge**: it makes a link to the **hosted copy** of the game with the challenge data in the URL's `#` fragment (the fragment never reaches a server). The data: driver name, car look, week id/seed, score, finish position, and the compressed ghost (target under ~4 KB of text).
- It also makes a **Race Card** image (the end card) with the same data embedded in the PNG. Dropping or picking that file in **Challenges** loads it. This works for the offline file and for texts where a long link is awkward.
- Opening a challenge: the game shows the card ("DAD finished 3rd, 412 pts. Race him?") and loads his ghost into that exact race and seed.
- **Hosting** — A future static HTTPS site could support challenge links, tilt and sharing. An unlisted address would still be public.

### 5.12 Race of the Week & Family Standings

- **Race of the Week:** the week id (ISO week, computed in US Eastern time so both players always agree on the week; Claude's call) determines the seed: track, field order, item tables, card offers, AI random streams. Everyone playing that week faces the same conditions. Results still differ because AI reacts to how you drive; the starting conditions and random streams are identical.
- **Family Standings:** every challenge you receive for a week records that driver's best score for that week. Your own best is recorded too. The table shows each week's winner and season points (weekly winner gets points on the same NASCAR-style scale), so the rivalry has a running scoreboard on both phones as long as links keep going both ways.
- You can race the week's race as many times as you like; your best counts. Sending a challenge always sends your current best.

### 5.13 Garage (basic)

- Car number (1–99), primary and secondary colors (presets + free picker), and a **family sponsor** name that appears on the hood and quarter panels.
- Liveries are drawn procedurally to a texture (number, colors, sponsor text), so they cost no image assets.
- The look travels with ghosts and challenge links.

### 5.14 Audio & the Spotter

- Procedural Web Audio: engine drone pitched by speed, draft whoosh, scrape, crash crunch, crowd swell on the last lap, fanfare.
- The **spotter**: short callouts as text bubbles at the top of the screen ("Car high!", "Clear!", "Wreck ahead, go low!", "Smoke's mad at you."), with optional voice via the browser's speech synthesis when available. Off switch in Settings.
- A pluggable audio slot seam (as in the existing scaffold `audio-assets.ts`) so curated music can drop in later.

### 5.15 Jink Standard Scorecard Target (Cycle 1)

Honest targets: ✓ means Cycle 1 ships it; ✕ means not this cycle.

| # | Row | Cycle 1 |
|---|---|---|
| 1 | Tiny footprint, instant load | ✓ (under 5 MB, under 10 s) |
| 2 | Free, no account | ✓ |
| 3 | Any-device browser | ✓ (cross-device rooms N/A: no rooms) |
| 4 | Room link multiplayer | ✕ (not a goal: async by design) |
| 5 | Self-hosted servers | ✕ (no servers needed) |
| 6 | Offline single file | ✓ |
| 7 | Portable saves | ✓ (Export/Import JSON) |
| 8 | Async ghost / challenge sharing | ✓ (the core loop) |
| 9 | Gamepad support | ✓ |
| 10–12 | Couch co-op, 4P split, phone controller | ✕ (roadmap at most) |
| 13 | Motion & gyro play | ✓ (tilt-to-steer option) |

Target: 8/13, with the misses chosen on purpose.

---

## 6. Build Phases (each one playable)

1. **Feel first:** Short Track, player car alone and then with a dumb 15-car pack, driving feel, banking, drafting, contact tiers, touch steering, and the hosted copy up early so testing happens **on a real phone** from day one. **Playtest gate:** The designer (and Dad if possible) drives 3 races on a phone; median race has no full stop, drafting passes feel good, and it holds 60 fps.
2. **The field:** personalities and signature moves, both tracks, items and crew radio gates, wrecks and the Big One, cautions.
3. **The loop:** stages, pit stop microgame and card pick, scoring and end card, ghosts, challenge links and Race Cards, Race of the Week, Family Standings, Garage.
4. **Polish and package:** spotter, audio, juice pass, performance pass, single-file build, hosted copy, Playwright verification.

---

## 7. Designer Calls Made (for the maintainer's review)

- Approach A (Three.js on the existing toolchain).
- The 15-driver roster, numbers, archetypes and signature moves.
- Working track names (Superspeedway, Short Track) and race lengths.
- The 6 items and 12 pit cards.
- Auto-throttle on by default.
- Phone-first: hold-left/right-half touch steering as default, tilt-to-steer as an option, landscape only, home-screen install with offline play, share sheet for challenges.
- Challenge links via a hosted copy on a static site, plus Race Card images.
- Weekly seed by ISO week.
- Scoring on a NASCAR-style points scale.
- Integration with other sites is outside this build.

---

## 8. What's Left to the Builder

- Exact physics constants, tuned to the targets in 5.3–5.4 during the Phase 1 gate.
- Low-poly car, track, grandstand and lighting art direction within the palette.
- The AI's internal structure (state machine, utility scoring), as long as personalities read clearly.
- Ghost encoding and compression format, within the size target.
- PNG data embedding method.
- File/module layout (mirror the existing scaffold `src/` layout where it fits).

---

## 9. Verification Criteria

**Automated (Node + Playwright):**
- The offline file opens via `file://` with zero network requests and zero console errors; it is under 5 MB.
- From first load to green flag in under 10 seconds on the dev machine.
- 60 fps average over a 30-second race with the full field on the dev machine, and under Playwright's phone emulation (landscape, CPU throttled).
- **On a real phone** (Dad's type, iPhone or Android): the hosted copy installs to the home screen, plays offline after the first visit, holds 60 fps with the full field (quality steps allowed), and Send Challenge opens the share sheet.
- Same week id → identical seed-derived conditions (field order, item tables, card offers) in two separate browser profiles.
- Ghost encode/decode round-trips exactly, and a 3-minute ghost link stays within the size target.
- A challenge link opened in a second profile loads the ghost, the race and the card, and updates that profile's Family Standings.
- Save Export → Import round-trips.
- Keyboard, gamepad (simulated) and touch can each finish a race.

**Playtest gates:**
- Phase 1: no full stops in the median race; drafting passes feel good (player feedback).
- Phase 2: after one race, Dad can name at least one rival by how they drove.
- Phase 3: Father and son complete one full week of trading challenge links, and both phones show the same Family Standings.
