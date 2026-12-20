# Game design • Driver Studio and stock-car silhouette

18 December 2026 · Prototype recommendation and vehicle test record

## Read the car from the back first

Build an original open-cockpit stock roadster. A player at speed sees a bright helmet tipped into the bank, the driver's shoulders, racing harness, a numbered rear deck, two strong tail-light shapes and a dark diffuser. The broad rear fenders and recessed wheels should register even in a grayscale screenshot. From a front three-quarter garage view, reveal the helmet's shaped visor, cheek guards, gloves on a wheel, louvered hood, intake, splitter and side number. Keep the driver's head clear of the spoiler at every camera angle. The open top is an arcade concession for driver visibility.

[NASCAR's Next Gen design overview](https://media.ndms.nascar.com/nascar/2021/NextGen/NextGen-Overview.pdf) and [technical sheet](https://media.ndms.nascar.com/nascar/2021/NextGen/NextGen-SpecSheet.pdf) suggest a broad stance, short deck, center-lock wheels, rear diffuser and hood vents. Use those proportions and engineering cues in an original body. Omit manufacturer badges, sponsor replicas and likenesses.

## Live customization previews

Reviewed the customization and model code in an earlier single-file game. Its studio separates the temporary preview from the player's saved look. A rotating model, slot-based wardrobe and visible milestone progress connect personal choices to the live game. Its model builder batches colored shapes into shared geometry.

Carry over that structure in three steps. Let players preview the actual car and driver from the front and back. Equip only an earned driver and restore the prior choice when a locked preview closes. Keep the profile name and most recent valid driver through reloads and restarts. Show the next milestone and a matching helmet silhouette on results. Add independently swappable visor, suit, number and paint options after measuring the initial roster. Defer shops and separate currencies.

Every driver needs a distinct silhouette at chase scale. Explore a smooth crown with a broad wrap stripe, a swept center fin, two short side fins or a low ribbed crown. Echo the helmet motif in the suit, car trim and rear deck. Use a consistent original face or visor construction with a high-contrast glint. Give the player a small steering-linked head turn and lean. Keep the rider seated during spins. Cosmetic selection has no effect on top speed.

## Build sequence and limits

1. Replace the box hull in `src/render/carMesh.ts` with a series of cross-sections varying in width, shoulder height, tapered nose, waist and raised rear haunch. Cut semicircular wheel openings into the sides. Recess a dark cockpit between the shoulders. Retain the existing collision footprint. Move the former roof number onto the deck and resize the door graphics between the wheel wells.
2. Batch static pieces by material. Use vertex colors for suit, trim and body. Add a single moving helmet group to the player. Keep the rival helmet fixed in its body batch. [Three.js BufferGeometry](https://threejs.org/docs/pages/BufferGeometry.html) documents that each material group requires another draw call. Target two color draws per visible rival and three to four for the player before shadows. Use [Phong highlights](https://threejs.org/docs/pages/MeshPhongMaterial.html) for paint and visor. Avoid real-time reflected scenery and transparent glass with overlapping layers. A shared silhouette mesh should replace the distant box.
3. Preserve the chase distance. A 0.78 m helmet at 9.5 m projects to about 29 CSS pixels at 390 px height and a 58° vertical field of view, from `height × diameter / (2 × distance × tan(FOV/2))`. Aim for at least 24 px. Inspect actual screenshots in banked turns, straights and hood mode. Give the garage a distinct orbit camera. Render its preview with the same model factory. A pre-rendered portrait would hide mismatches between customization and racing.
4. Share immutable geometry and materials. Dispose every per-car buffer, texture and decal material on restart or preview replacement. Phase 1's cleanup handles only the first body and mapped materials. Test five race restarts, twenty driver switches, locked-preview cancel and storage fallback. Verify near and far silhouettes, legibility, no clipping in hood view, stable GPU counts after warm-up, offline HTML under 5 MB, zero network requests, desktop ≥58 fps and throttled phone emulation ≥55 fps. Real-phone verification remains separate.

## Implementation after review

The build uses five original silhouettes. Ember has swept fox ears, Reef a single fin, Buzz twin antennae, Vex a ribbed crest and Halo paired wings. A rear chevron band and matched bodywork make the player recognizable from behind. The driver leans and turns their helmet while the player's four wheels rotate and the front pair steer. Rival helmets and wheels are baked into a single static body to keep the pack affordable. Hood, door, tail panel and deck share a generated atlas. Every vehicle uses one extra contact patch even when shadow maps are disabled.

In an isolated 900 × 510 Chrome WebGL preview, 22 consecutive driver or angle replacements held at six geometries and two textures. Each highlighted model took eight color draws including four rotating wheels and one contact patch. Complexity ranged from 13,940 to 15,496 triangles. The ordinary Ember rival used three draws and 7,224 triangles. The higher player draw count buys readable motion. Check total frame time separately with the full field, city backdrop and shadow pass. Local screenshots are under `reports/vehicle-low-0-1.jpg` through `reports/vehicle-low-4-1.jpg`.
