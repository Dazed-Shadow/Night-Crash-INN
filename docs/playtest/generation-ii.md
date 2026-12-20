# NCI-16 · Generation II baseline

20 December 2026 · Windows · Chrome in headless mode · Intel Graphics via ANGLE D3D11 · NCI-14 cars and tracks

The study consolidates existing pixel ratio, shadow and effect settings into [adaptive profiles](../../src/render/quality.ts). The simulation runs independently of these choices. Coarse pointers start on Balanced. Other inputs start on High. The governor can move either way as frame times change.

| Level | Profile | Pixel ratio cap | Sun shadow | Particle density |
|---|---|---:|---|---:|
| 0 | High | 2 | On | 100% |
| 1 | Balanced | 1.25 | Off | 100% |
| 2 | Reduced | 1 | Off | 50% |
| 3 | Minimum | 0.7 | Off | 25% |

## First offline study

The type-checked lean study was 1,125,856 bytes. The [performance test](../../tests/perf.mjs) opened the study offline, entered a 16-car Midnight Brawl and measured 30 seconds after three seconds of green. Each row is one run. Draw and triangle counts are end samples. The test rolls a race seed each run. Use a fixed seed and matched inputs for the later comparison of meshes.

| Chrome run | Target | Average | p95 frame | Final profile | Draws | Triangles |
|---|---:|---:|---:|---|---:|---:|
| Desktop 1440×900 | 58 fps | 59.9 fps | 16.8 ms | High | 66 | 177,077 |
| Emulated phone 844×390, 2× density, 4× CPU throttle | 55 fps | 58.7 fps | 16.8 ms | Reduced | 36 | 70,092 |

Both DEC-023 thresholds passed with the original geometry. The study contains no new Phantom mesh. Physical phone performance, heat and player recognition are still unknown. Keep G1, DRIVE-01 and SOUND-03 open.

To rerun from PowerShell in the Generation II checkout, use a fresh terminal so the test URL remains local to the session.

```powershell
npm run study
$env:GAME_URL = ([System.Uri](Resolve-Path -LiteralPath 'reports/generation-ii/Night Crash Inn - Generation II.html').Path).AbsoluteUri + '?verify=1'
node tests/perf.mjs
```

## Next comparison

For PERF-01, record the same race before and after the new body. Retain the cockpit, wheel arches, number and threat cues at every level. Reduce distant trim, secondary reflections and particle cost first. Compare frame times, profile changes and visual recognition at 667×375 and 844×390 before beginning the environment work.
