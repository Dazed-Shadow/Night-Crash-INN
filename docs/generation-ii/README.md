# Night Crash Inn · Generation II

**21 December 2026 · NCI-23**

Stylized realism across desktop and mobile. One set of race rules, one driver identity, and visual detail that follows available frame time.

![Phantom Coupe in gray with a pinched waist and broad rounded rear fenders](phantom-concept.png)

*Approved design reference for VIS-02. See the [actual model review](../playtest/phantom-coupe.md) for the game geometry, interactive viewer and measurements. Wheel positions, driver scale and clearances come from the game.*

## First car · Phantom Coupe

The [previous study](../playtest/body-prototypes.md) changed the outline of a box. Begin this car with four tires, the seat and a centerline. Draw the front and rear fender peaks, then a much narrower section at the driver's elbows. Look down from above. If the shoulder runs straight between the axles, change the large surfaces before adding hardware.

1. **Shape the volumes.** Sweep the front fender over the wheel into a scooped door. Let the rear arch climb out of that hollow and roll inward toward the deck. Leave a visible tire gap beneath the lip. Give the tail a real underside above the diffuser.
2. **Give the Phantom its identity.** A low fairing trails the helmet. Two crescent lamps turn inward inside a deep rear pocket. The number occupies the quiet center below the lamps. Reserve clear space for the driver's oversized gear, rotating front wheels and Comet bells.
3. **Inspect the curves.** Orbit one long white light across a neutral satin body. Watch the reflection narrow at the waist and widen over each fender. A kink on a continuous panel or a broad flat door fails this pass. Keep hard edges at real panel breaks, ducts and the splitter.
4. **Try the actual cameras.** Put the unchanged Classic Stock beside it with the same driver and Clean Deck. Compare rear, side, front and rear three-quarter views. Check both race cameras, steering lock, suspension, number projection, equipment and transformation clearance. Review the moving mesh before expanding to scenery.

![Rear and side design references for the open-cockpit Phantom Coupe](phantom-views.png)

*The views are independently generated guides. Resolve their slight proportion differences against the mounted wheels and the chase camera. Preserve the exaggerated driver and stock-car stance when translating the speedster influence.*

## Art direction beyond the car

| Area | Visual target | What must read in traffic |
|---|---|---|
| Materials | Clear-coated paint over curved metal, rough rubber, smoked lenses, carbon and bare exhaust metal | Separate tire, body and driver values in grayscale before adding color |
| Haunted oval | A catch fence close to the camera, stepped seating and trusses behind it, a motor lodge set farther back | An opening in the stands reveals the crooked sign and covered drive on approach |
| Atmosphere | Pools of canopy light, cool moonlight, warm vacancy bulbs, restrained reflections | Track edge, threats, pickups and an escape lane stay clear in both cameras |
| Driver and HUD | Oversized expressive helmet, readable gestures, bold race numerals and compact warning shapes | Identify a rival, a power and its direction without relying on glow |

## Production sequence

1. **Direction established.** DEC-049 sets the visual goal. DEC-050 sets the adaptive strategy. [Baseline results](../playtest/generation-ii.md) describe the current cost.
2. **VIS-02 approved.** The [Phantom shell](../../src/render/phantom.ts) uses smooth sections in Three.js. DEC-051 keeps six sockets empty for future original horror-inspired rewards under VIS-03.
3. **VIS-04 and VIS-05 approved.** The [Daytona architecture](../playtest/daytona-deadlight.md) and [animated section](../playtest/daytona-after-dark.md) establish the scale and motion for the lap.
4. **VIS-06 and VIS-07 approved.** DEC-055 accepts the [full Daytona lap and driver lineup](../playtest/daytona-full-moon.md).
5. **VIS-08 approved.** DEC-056 accepts the [Vegas Phantom 400 lap](../playtest/vegas-phantom-400.md).
6. **VIS-09 approved.** DEC-057 accepts [Bristol Blood Bowl](../playtest/bristol-blood-bowl.md).
7. **VIS-10 approved.** DEC-058 accepts [Charlotte Crypt 600](../playtest/charlotte-crypt-600.md).
8. **VIS-11 approved.** DEC-059 accepts [Talladega Tombstone](../playtest/talladega-tombstone.md).
9. **VIS-12 and VIS-13 in review.** Compare [Brickyard](../playtest/brickyard-banshee.md) and [Darlington](../playtest/darlington-dread.md) individually. Check the track goals, pickup markers and low-detail views.
10. **VIS-14 and VIS-15 in review.** Test [the Arsenal](../playtest/arsenal.md) with the Phantom Coupe. Check launch direction, the result of a Pulse, all seven form pairs and the moment of retraction. Keep FX-01, FORM-01 and the physical phone review open.

## Shared foundation and release boundaries

The local branch `codex/generation-ii` starts at NCI-14 (`bef0201`). The other checkout retains the NCI-15 experiment. Keep simulation, AI, progression, save schema, Studio equipment IDs, transformations and the audio cue map compatible. Git branches share history. A new fix reaches both branches only when deliberately merged or cherry-picked and tested in each.

Run `npm run dev` on port 5176 for Generation II. The original checkout uses 5175. The two development origins keep separate browser storage, so transfer a test profile only by explicit export and import. Use `npm run study` for the isolated lean preview. The standard release build rewrites the portable files in its checkout.

Keep one set of ledger IDs across the branches. Use this checkout for Generation II records. Check the latest project status and IDs before backporting a shared fix. Separate repositories become useful if ownership, access or release cycles diverge enough to justify maintaining a versioned shared library.
