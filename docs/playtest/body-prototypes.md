# NCI-15 · Hearse Bruiser and Phantom Coupe

20 December 2026 · Local prototype based on NCI-14 · VIS-01 · DEC-048

**Retired under DEC-049.** Review found the overall body still read as a rectangle with extra edges. This record describes the NCI-15 experiment. The [Generation II worktree](../generation-ii/README.md) starts with NCI-14 geometry.

**Review question.** With identical driver gear and gray materials, which car looks built to shove and which looks built to draft? Start with Clean Deck from the rear. Check the three-quarter and side views before repeating with a blade and Comet. Keep Classic Stock as the control.

## What changed

The Hearse has a taller nose, two beveled rear pillars with vertical lamps and a narrow spoiler between them. The cap tops rise about 0.39 m above the center deck. The Phantom pulls in above the sills, swells over the rear wheels and leaves a roughly 0.12 m recess behind the tail lip. Its door graphic clears the side pipes. Both retain the open cockpit, tire positions and original gameplay dimensions.

The simplified bodies keep the Hearse notch and Phantom taper. Both omit the blade on Clean Deck. Classic Stock still shows its original distant wing. The [design study](../research/daytona-models.md) records the earlier geometry and the pending environment proposal.

## Checks

- **Neutral gray geometry.** Compared the actual rival meshes under matching orthographic views with the same helmet. The Hearse corners frame the driver. The Phantom's taper is clearest without the blade. Comet covers part of each tail while leaving the central number area and helmet visible. The enlarged distant row illustrates the geometry only.
- **Control.** Compared body and distant vertex attributes and indices against the pre-change version for player and rival with Clean Deck, NASCAR Blade and Coffin-Box Wing. Classic Stock, Rat-Rod, Cursed Interceptor and Grave Rig matched in all six configurations per chassis.
- **Node tests.** Checked rear shoulder height, number placement, door clearance, cached distant bodies and Clean Deck. All 14 transformation designs submitted both prototype instances at close range and skipped them at distance. This test checks submission and sizing inputs. It cannot rule out every visual intersection.
- **Chrome phone emulation on Windows.** Used an isolated offline lean build, touch emulation, seed 417 and the existing Daytona track in Midnight Brawl. Opened the garage, entered the grid, switched from chase to hood and back, triggered a charged transformation and simulated through expiry for each chassis at both sizes. All six runs passed. The bottom HUD covers part of the Hearse's lower bumper at 667×375. The number remains visible.

| Emulated viewport | Quality level | Draw calls per sampled grid frame | Classic triangles | Hearse triangles | Phantom triangles |
|---|---:|---:|---:|---:|---:|
| 844×390 | 1 | 48 | 121,047 | 121,513 | 120,983 |
| 667×375 | 1 | 47 | 121,045 | 121,511 | 120,981 |

These are individual grid samples. Frame times and player recognition at speed remain open. No physical phone was tested. Keep G1, DRIVE-01 and SOUND-03 open. Review the bodies before proceeding to the grandstand and Inn.
