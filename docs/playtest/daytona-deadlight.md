# NCI-18 · Daytona Deadlight

20 December 2026 · Generation II · DEC-052 · VIS-04

The approved [Phantom Coupe](phantom-coupe.md) sets the scale for one section of the Daytona home straight. This study changes the outside scenery in Brawl and Circuit. The other six venues, driving rules and saves are unchanged.

## Inspect the section

Run `npm run study:daytona` with Chrome installed. Open **Daytona Deadlight.html** in the generated local study folder. Drag to orbit the Grandstand, Inn, Sign, Reveal or Overview camera. The Night button switches to gray clay, hiding lettering, luminous sprites, the surrounding course and skyline so the structure can be judged alone. Click Clay to restore the night view.

Chase and Hood use the game camera at night. The slider covers 450–675 metres past the line. Switch lanes and use Drive to repeat the approach at 15 m/s for inspection. This is a single-car camera pass. Use `npm run study` for the game with normal speed, traffic and HUD.

| Landmark | Centre past the line | Outside wall offset | Read on approach |
|---|---:|---:|---|
| Section 17 | 545 m | 9 m | Three stepped seating banks, a dark stair entrance, an elevated suite and a projecting canopy on four trusses |
| Vacancy sign | 602 m | 25 m | A tilted diamond, a star and a separate arrow pointing toward the entrance |
| Motor lodge | 672 m | 44 m | Two wings beneath a butterfly roof, a winged keyhole, a recessed balcony and a covered drive |

The first sign at 614 m and 21 m out obscured the entrance near 550 m. Moving it toward the stand and farther from the wall lets the entrance separate earlier. The revised stairs reach grade and the drive has a clear passage under the balcony. The racing wall is continuous. The Inn is scenery and cannot be entered from a race.

## Verification

- **Model.** The [section](../../src/render/daytona.ts) contributes 14,272 triangles nearby. It shares the district atlas, solid draw and atmospheric effects. Palm detail drops at distance. The new solid geometry leaves the draw range beyond the fog. The [venue tests](../../tests/venues.test.mjs) check clearance, rays through the drive, the sign's separation in screen space, draw range restoration and resource disposal on all seven courses.
- **Controlled cameras.** The [viewer check](../../scripts/daytona.mjs) captures five architectural views in two finishes plus 24 camera cases. The cases use 500, 550 and 600 m in both lanes, both cameras and two viewport sizes, 667×375 and 844×390. At 500 m the stand frames the reveal. At 550 m the sign moves to the right of the entrance. By 600 m the Inn occupies the opening as the sign passes out of frame.
- **Moving field.** Run `node tests/daytona-offline.mjs` after building the study. Chrome touch emulation at 844×390 confirmed 16 cars, the selected Phantom, Daytona and a chase → hood → chase pass in Brawl (seed 417) and the first Circuit heat (seed 4084186721). A nearby car filled part of the left hood view in Brawl. The sign and Inn remained visible on the right. Confirm recognition and escape-lane choices with a player.
- **Build.** The 1,148,926-byte lean game passed type checking, 253 tests and the offline viewer and race checks. Vite reports its existing large JavaScript chunk warning. The offline file remains under the DEC-023 size limit.

## Performance

Windows Chrome, Intel Graphics via ANGLE D3D11. Run `node tests/perf.mjs` with `PHANTOM_STUDY=1` and `GAME_URL` pointing to the isolated build's file URL with `?verify=1`. The same controller drives the 16-car Brawl for 30 seconds after three seconds of settling. The [NCI-17 comparison](phantom-coupe.md) used the same seed and loadout.

| Profile | Target | Average | p95 frame | Final quality | Draws | Triangles |
|---|---:|---:|---:|---|---:|---:|
| Desktop 1440×900 | 58 fps | 60.0 fps | 16.8 ms | High | 20 | 146,986 |
| Emulated 844×390, 2× density, 4× CPU throttle | 55 fps | 57.5 fps | 16.9 ms | Balanced | 27 | 115,965 |

Counts are final scene samples. Frame rates cover the run, including the approach. They do not isolate the cost of the grandstand. The remaining stands retain their earlier crowd panels. Review the section before expanding the treatment. G1 still requires physical phone testing.
