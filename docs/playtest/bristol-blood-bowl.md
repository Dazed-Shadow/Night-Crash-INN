# NCI-22 · Bristol Blood Bowl

21 December 2026 · Generation II · DEC-056 · VIS-09

[Vegas Phantom 400](vegas-phantom-400.md) is approved. Bristol now has an enclosed coliseum around its 1,797.8 m oval. The 28° banks, three gates, five Brawl laps, three-takedown goal and Bump-and-Run Coliseum rewards are unchanged. The infield service road and pit boxes are scenery.

## Review the oval

Run `npm run study:bristol` with Chrome installed. Open **Bristol Blood Bowl.html** in the generated Bristol folder. Drag around the Warden, then try the other landmarks. Use Night to switch to the static clay model. Freeze pauses the performances. The viewer starts still with reduced motion enabled.

Choose Chase or Hood, use Inside and Outside to switch lanes and select Drive for a lap at 47 m/s. Gate 1, Gate 2 and Gate 3 pause the car 40 m before each pickup. For traffic and the race HUD, build with `npm run study`, open the offline Generation II game and select **Brawl Track → Bristol Blood Bowl → Midnight Brawl**.

| Station | View | What to watch |
|---:|---|---|
| 0 m | Finish | The title clears the winged emblem and the home straight runs between the pits and the grandstands. |
| 203 m | Foundry | Flame tips move above the grates on the approach to the first bank. |
| 342 m | Gate 1 | Check the outside pickup against the catch fence and any highlighted rivals. |
| 568 m | Bell | A bronze bell swings across the arch. The clapper lags behind on its own pivot. |
| 899 m | Gate 2 | Watch for the middle pickup between the center screen and the Warden. |
| 940 m | Warden | The horned skull opens its jaw above the backstretch. Its eyes brighten on a separate cycle. |
| 1,293 m | Sands | A thin stream of embers falls between the two halves of the winged hourglass. |
| 1,438 m | Gate 3 | Check for the inside pickup over a rival's roof in Hood. |
| 1,583 m | Box | The banners and torch bowls mark the last turn before the finish arch. |

The [Bristol model](../../src/render/bristol.ts) wraps 56 stepped seating sections around the oval. A stair fills each wedge between the tangent sections. The [animated crowd](../../src/render/daytonaLife.ts) uses the existing 435-person layout per section. Up to ten visible sections share a draw, with the nearest receiving the most detail. The upper gallery uses the crowd texture behind a row of arches. The static clay study contains 73,704 triangles including the finish. The bell, clapper, Warden, flags, fire, falling embers and lighting use the race clock.

The first orbit exposed reversed lettering on the four-sided screen. Turning each face outward fixed the view from both straights. A continuous outer wall now closes the gaps behind the five landmarks. The service road and pits show the drop from the banking to the infield.

## Reproduce the checks

- `node --test tests/*.test.mjs` passed 260 tests. [Venue tests](../../tests/venues.test.mjs) include seating selection across the lap seam, clearance along the infield and overhead cable edges, landmark and gate projection from both lanes and cameras, resource cleanup and separation from other venues.
- `node tests/daytona-offline.mjs --bristol` completed a 16-car lap of Midnight Brawl and a 16-car lap of Circuit heat three in 844×390 touch browser emulation. The test alternates cameras at 12 stations with the opposite camera on the second run. Both used an isolated test profile and seed 417. The Brawl Track selector also opened Bristol in a fresh offline browser.
- The [viewer check](../../scripts/daytona.mjs) captures 96 combinations of 12 stations, two lanes, two cameras and landscape sizes of 844×390 and 667×375. It checks the gate shortcuts, reduced motion, fixed timestamps and animation at the crowd, Warden, bell, foundry, hourglass and center screen.
- `node scripts/daytona-film.mjs --bristol` produces 34 seconds of silent highlights. Add `--lap` for a 39-second single-car Chase lap. Both videos use fixed viewer timestamps at 1280×720 and 24 fps. Use the offline race checks to assess traffic.
- The offline file is 1,207,714 bytes. The build completed with a size warning for the 1,025 kB JavaScript bundle.

## Frame budget

The [performance check](../../tests/perf.mjs) records 30 seconds of moving play with a 16-car field, the Phantom Coupe and seed 417. Set `GAME_URL` to the offline build with `?verify=1`, `PHANTOM_STUDY=1` and `STUDY_STOP=bristol` before running `node tests/perf.mjs`.

| Browser | Target | Average | p95 | Final profile |
|---|---:|---:|---:|---|
| Desktop 1440×900 | 58 fps | 60.0 fps | 16.9 ms | High |
| Emulated 844×390 at 2× density and 4× CPU throttle | 55 fps | 59.5 fps | 16.8 ms | High |

G1 needs a physical phone check for steering, threat recognition and sustained performance. DRIVE-02 still needs a player to compare glancing hits, square hits and counter-shunts in traffic. Hold the next speedway until Bristol has been reviewed.
