# VIS-01 · Two cars and one stretch of Daytona

**Historical experiment · 20 December 2026** · [NCI-15 results](../playtest/body-prototypes.md). DEC-049 retired these prototypes. Use the [Generation II brief](../generation-ii/README.md) for the next car. The Daytona scenery below remains a proposal.

Can a player tell which car is about to shove them, which one is going to slip past, and where they are on the circuit from shape alone? The first review should work in plain gray under neutral light.

## What the comparison reveals

In the [Threejs-Punk Drive preview and stills](https://neongamewall.com/game/threejs-punk-drive) the rear view shows a narrow upper body between broad wheel housings, a distinct lower exhaust assembly and a recessed tail. In the drift view the shoulder runs into the rear wheel arch. The street has a foreground edge, projecting signs and a skyline farther back. These are useful standards for volume, proportion and depth. Keep the open cockpit, oversized driver, stock-car stance and haunted motor lodge original to NCI.

NCI already has detailed wheels, different overhangs and custom trim. The six cars share a body construction in [stockBody.ts](../../src/render/stockBody.ts), and [carMesh.ts](../../src/render/carMesh.ts) uses a single simplified mesh for distant cars. In the Daytona grid view, long crowd panels run beside the track. [district.ts](../../src/render/district.ts) builds the grandstands from panels, the skyline from blocks and the foliage from crossed planes. Those shortcuts matter most when a rival changes distance or a landmark passes the camera.

### NCI-14 baseline · 20 December 2026

The 844×390 garage view gives Classic Stock a clear wheel arch, door number and helmet. On the grid the camera looks straight into the wing and tail, and the nearest rivals overlap. In the Comet view the two rocket bells occupy both rear corners. Reserve the space between them for the car number and keep the helmet clear above it.

I compared the current rival meshes in flat gray at matched scale with the same driver, first with the standard blade and then with Clean Deck. From the side the Hearse has a long deck and the Phantom has a falling nose. From behind all three have a near-rectangular tail. Removing the blade exposes thin rails on the Hearse. At distance the shared mesh puts a blade back on all three. These are observations from orthographic geometry and existing captures. Player recognition, frame times and physical phone behavior remain untested.

| Current chassis | Body reference length | Width scale | Rear deck height |
|---|---:|---:|---:|
| Classic Stock | 4.74 m | 1.00 | 1.017 m |
| Hearse Bruiser | 5.43 m | 1.07 | 1.063 m |
| Phantom Coupe | 4.63 m | 1.09 | 0.967 m |

Lengths run from the rear body station to the front mount in `chassisSpec`. Heights use the center of the deck before trim. All three have a 2 m gameplay width in [chassis.ts](../../src/data/chassis.ts). The Phantom already has the largest width multiplier. Give the Hearse its mass through the height and squareness of its corners. Keep the current tire positions and contact rules.

## What to model first

- **Hearse Bruiser.** Give the heavy shunter an upright prow, broad squared shoulders, deep wheel wells and a long raised rear deck. Frame the rear corners with two thick pillars and leave a sightline between them to the driver. A rival should see mass before contact.
- **Phantom Coupe.** Lower the nose, pinch the body behind the front wheels and flare it back over the rear tires. Taper the deck toward a recessed tail with a visible gap above the diffuser. The silhouette should suggest a light car that thrives in the draft.
- **Daytona Deadlight.** Build a short section of stepped seating with a projecting canopy, exposed trusses and a stair opening. Put the Inn beyond a gap in the stands. Give it a deep covered drive, balcony recesses and a freestanding crooked vacancy sign. Fence posts should whip past while the canopy moves more slowly and the Inn comes into view on the approach to the turn.

### Initial design targets

Start with the rear view, Clean Deck and identical helmets. Hold Classic Stock fixed. Try these dimensions as a first sketch, then repeat with the standard blade to see what it hides.

| Shape | First change to try | What must survive at a distance |
|---|---|---|
| Hearse Bruiser | Replace the thin rear rails with solid, flat-topped shoulders about 0.25 m above the deck. Leave the middle half of the deck open. Keep the pillars inside the current outer edges. | Two high corners with a low central notch framing the driver. |
| Phantom Coupe | Keep the tire envelope. Pull the upper tail inward by about 0.20 m per side after the rear axle. Set the center panel about 0.15 m forward of the trailing edge. | A low center with sloping sides above two exposed wheel arches. |
| Classic Stock | Retain the current body, driver position and attachments. | A level shoulder and straight tail for comparison. |

Use the existing [Batch.loft](../../src/render/coachwork.ts) sections to shape the rear quarters. Keep the number panel, wing sockets and exhaust aligned with the new surfaces. Check Clean Deck, the stock blade and the box wing before adding small trim. For the two study cars, try a cached low-detail mesh per outline in the existing single draw. Omit the false wing on Clean Deck. Check for a sudden change of width or height in both directions through the detail switch.

For Daytona, try **one 32 m bay centered 545 m past the line**, the last stand before the gap on the right (`i = 17`). Split the crowd surface into three stepped banks with one open stair aisle. Carry the canopy on two visible end trusses. Leave the existing fence in front. Test a crooked sign near 609 m and a two-story Inn near 673 m, staggered roughly 25 m and 45 m outside the wall. Use a drive-through opening under a continuous recessed balcony. Check the approach from 500, 550 and 600 m in both lanes. The sign should separate from the roof and the drive should appear through the gap. Check the existing advert, palms and light poles for occlusion. Shift the landmark within the gap if needed. Keep the lagoon and the moon sightline clear. Reuse the district atlas and solid mesh.

### Phone-scale checks

At 844×390 a centered 2 m target projects to about **35, 18 and 9 pixels** at 20, 40 and 80 m with the 58° chase view. The 68° hood view gives about **29, 14 and 7 pixels**. These estimates use viewport height divided by twice the tangent of half the vertical field of view, multiplied by width over distance. The actual detail switch uses drawing-buffer height, so record pixel ratio, quality and field of view. At 20 and 40 m ask which car can shove and which can draft. At 80 m check lane occupancy and continuity as the rival approaches.

Shuffle the cars and ask for a first guess before revealing names. Record the distance at which a guess changes and the feature the player used. If the player needs a rail, a decal or a lamp to tell the roles apart, revisit the main contours. For the stand and Inn, hide lettering and ask where the covered drive appears relative to the stair aisle.

Use Comet first to check both rear corners during deployment, full extension and retraction. [Form placement](../../src/render/formFx.ts) scales the front and rear independently and omits the shell on distant cars and around the hood camera. Preserve those rules. Check that the fins clear the shoulders, the helmet stays visible in chase and the hood view stays clear. Repeat with all seven base and seven alternate forms before widening the study.

## Review before expanding

1. Compare side, rear and rear three-quarter views from the same camera with identical neutral materials. Include Classic Stock as the control. Hide labels, paint, glow and particles. Ask a player to pick the shunter and the drafter and name the landmark.
2. Restore the live game. Compare the same seed and inputs in the garage and both race cameras at 667×375 and 844×390. Check steering clearance, tire contact, driver visibility, decals, attachment points, transformed forms and collision boundaries. Keep the distinctive outline when a rival switches to a cheaper mesh.
3. In a full field check that the player can still identify a threat and pick an escape lane. Compare draw calls, triangles, p95 frame time and quality level. DEC-023 targets 58 fps on desktop and 55 fps in throttled phone emulation. Record real phone results separately. Preserve both modes and the portable build.
4. Review the shapes before adding paint, reflections, rain or spray. Keep the other cars and venues unchanged until the comparison justifies a wider pass. G1, DRIVE-01 and SOUND-03 remain open.
