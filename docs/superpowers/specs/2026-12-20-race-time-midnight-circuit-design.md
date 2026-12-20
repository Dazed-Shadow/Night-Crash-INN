# RACE TIME: Midnight Circuit — Full Design & Handoff Specification

**Date:** 2026-12-20
**Target audience for this handoff** — Game developers
**Codebase baseline** — This repository uses TypeScript, Vite, Three.js, WebGL2 and a single-file HTML packager.
**Design references** — Live customization previews, run modifiers, prestige and a dual-edition soundtrack.

---

## 1. Intent, Audience & Creative North Star

### 1.1 Why This Exists
**RACE TIME** is being reimagined as a living gift for the creator's dad — someone who loves **classic horror movies**, **NASCAR stock-car racing**, and **addictive phone racing games** — designed so new drivers, haunted speedways, horror cosmetics, and AI-created soundtracks can be added together over time.

The earlier Cup Tour prototype (`docs/2026-12-18-cup-tour-decisions.md`) intentionally locked down stat parity, forbade permanent upgrades, and kept every race a standalone 2-minute oval with 3 conservative items and 5 drivers. That ceiling made RACE TIME evolve slowly while another prototype encouraged repeat play. This spec lifts those restrictions while preserving the rock-solid **120 Hz deterministic simulation**, **procedural WebGL2 rendering**, and **single-file offline HTML portability**.

### 1.2 Design Mantra: "Woven, Not Glued"
Every mode, pickup, upgrade, cosmetic, and audio cue must plug into **one shared simulation and registry backbone**:
- **Drop-In Play (`Midnight Brawl`)** and **Deep Roguelite Runs (`Cursed Circuit`)** run on the exact same 120 Hz combat, drafting, stat-patch, and item engine.
- **On-track aggression** (*Burnout 3* Takedowns, Aftertouch, "The Big One" chain wrecks) feeds **in-run power** (*Kirby Air Ride* spilling stat patches, 3-piece Legendary Cursed Rides, *Mario Kart* position-aware items) which feeds **long-term ownership** (Chop Shop upgrades, Pit Pacts, Blood Moon Heat modulators, and a deep 3D Horror Garage Studio).
- **Zero-bloat single-HTML architecture:** Car bodies, horror masks, liveries, and haunted track landmarks are generated procedurally in TypeScript + 2D Canvas atlases, while the upcoming AI **After Hours** soundtrack uses the earlier prototype’s dual-edition bundler (`RACE TIME.html` lean + `RACE TIME - After Hours.html` full embedded soundtrack + IndexedDB folder import).

### 1.3 Goals, Non-Goals & Anti-Goals

| Category | Specification |
| --- | --- |
| **Goals** | 1. Instant 3–5 min phone drop-in fun (**Midnight Brawl**) AND addictive 8–12 min roguelite runs (**Cursed Circuit**) with mid-run auto-save.<br>2. Visceral **Burnout 3** crash/takedown/boost/Aftertouch loop.<br>3. High-synergy **Kirby Air Ride** spilling stat patches + 3-piece Legendary Rides + **Mario Kart** 10-item Cursed Arsenal.<br>4. Vibrant **Drive-In Cult-Horror Neon × NASCAR** identity with original horror drivers and haunted midnight speedways.<br>5. Beefy permanent **Chop Shop** progression + **Blood Moon Heat** modulators that genuinely reshape how races play.<br>6. Deep parametric **3D Driver + Car Horror Studio** (250+ procedural choices, custom `00–99` numbers, custom sponsor tags, 6 saved presets).<br>7. Drop-in **After Hours Radio Deck** matching the earlier prototype’s exact manifest & dual-HTML build pipeline. |
| **Non-Goals** | - Real-time online multiplayer or cloud backend/login accounts (saves remain local + JSON export/import).<br>- Photorealistic simulation physics or licensed real-world NASCAR brands/driver likenesses.<br>- External runtime network fetches or multi-file CDN asset dependencies.<br>- Heavy `.glb`/`.png` binary art pipelines that break the lean single-file HTML budget. |
| **Anti-Goals** | - **Phone claw-grip:** Requiring 4+ simultaneous buttons on a touch screen.<br>- **Muddy dark horror lighting:** Making cars, walls, or hazards hard to read on a phone at 200 mph.<br>- **Hollow stat-creep:** Permanent upgrades that eventually make races boring instead of unlocking higher Heat/Modulator stakes.<br>- **Glued-on subsystems:** Mode-specific physics forks or duplicated car renderers between Garage and Track.<br>- **Unrecoverable phone interruptions:** Losing a multi-heat run because a call or app switch closed the tab. |

### 1.4 Hard Technical Constraints
1. **Full Horror-NASCAR Reinvention (Cup Tour Replaced):** `Midnight Brawl` and `Cursed Circuit` **fully replace** the legacy Cup Tour mode (removing the real-world 2025/2026 NASCAR dates, legacy 5 animal-motif pilots, and real driver names in `src/race/roster.ts`). Refactor `src/track/tour.ts`, `src/race/roster.ts`, and `src/ui/tourMenu.ts` directly to one cohesive Drive-In Cult-Horror Neon theme, and update the Playwright verification scripts (`tests/tour-offline.mjs`, `tests/flow.mjs`, `tests/desktop.mjs`) to verify the new modes. Per-track `stars` (`0..3`) in `SaveDataV2.records.trackBests` are earned via: **1★** Finish a Brawl or Circuit Heat on the track, **2★** Complete the track's Horror Skill Goal (e.g., 3 Takedowns at Bristol, 5 s Darlington Stripe), **3★** Win P1 in a Showdown or Heat on the track.
2. **Deterministic 120 Hz Simulation:** `src/sim/` owns all race physics, timers, item rolls, patch drops, and takedowns via seeded PRNG (`src/core/rng.ts`). Presentation, camera shake, audio, and music must never mutate sim state.
3. **Phone-First + Desktop/Gamepad Support:** Playable comfortably on phones (`844×390`, `667×375`, touch + optional tilt), desktop (keyboard + mouse road-drag), and gamepads. Maintain existing portrait-orientation guard on pure-touch devices.
4. **Performance Ceilings:** ≥ 58 fps desktop (1440×900), ≥ 55 fps throttled mobile emulation (844×390, 4× CPU slowdown). Existing `createQualityGovernor` (`src/render/quality.ts`) and car LOD (`src/render/carMesh.ts`) must remain active and cover new FX/studio parts. Zero GPU geometry/texture leaks across restarts and studio previews.
5. **Single-HTML File Budgets:**
   - **Lean portable build (`RACE TIME.html`):** Hard cap `< 4,500,000 bytes` (target `1.5–2.5 MB`), zero embedded audio files, zero external requests, Web Audio procedural fallback.
   - **Full soundtrack build (`RACE TIME - After Hours.html`):** Generated automatically when `assets/after-hours/tracks.manifest.json` is present, embedding base64 audio payloads outside the main JS bundle , with no artificial 5 MB cap on the soundtrack edition.
6. **Save Compatibility:** Auto-migrate existing `race_time_save_v1` profiles into `race_time_save_v2` (converting old XP/stars/races into starter Scrap & milestone credit so no progress is lost). Support JSON export/import and in-memory fallback when `localStorage` is blocked.

---

## 2. Approaches Considered & Selected Architecture

Three build structures were evaluated:
- **Approach A · Shared Engine Contract + 4 Parallel-Ready Phases (SELECTED):** Define one unified data-driven registry layer, `ModulatorPipeline`, and `SaveData v2` contract up front, then deliver 4 playable vertical slices:
  1. **Phase 1:** Feel-first `Midnight Brawl` prototype + Burnout Takedowns/Boost/Aftertouch + Kirby Spilling Patches/Legendary Ride + 10-Item Cursed Arsenal + Horror-NASCAR reskin of 7 speedways & starter drivers.
  2. **Phase 2:** `Cursed Circuit` multi-heat roguelite gauntlet + Pit Road drafting + Pit Pacts + Beefy 5-branch Chop Shop + 6 Chassis Archetypes + Blood Moon Heat modulators & Midnight Encore prestige.
  3. **Phase 3:** Deep Parametric 3D Driver + Car Horror Studio (250+ procedural choices, presets, milestone & crate unlocks).
  4. **Phase 4:** After Hours Radio Deck + compatible manifest/IndexedDB loader + Dual Single-HTML bundler.
  *Why chosen:* Delivers an immediately playable, tuneable horror-arcade prototype in Phase 1 while locking shared contracts so Phases 2–4 weave directly into the engine and can even be built or iterated in parallel.
- **Approach B · Hub, Studio & Radio First (Rejected):** Builds menus/cosmetics before validating the new Burnout/Kirby/Mario Kart on-track feel, risking late physics/economy rework.
- **Approach C · Monolithic One-Shot Build (Rejected):** High debugging surface area and loses the feel-first prototype learning loop.

---

## 3. Shared Engine Contract (Build First — Woven Across All Phases)

Before building Phase 1 features, the development team establishes these shared architectural seams so Phases 2, 3, and 4 require zero rewrites of core simulation or rendering.

### 3.1 Module Layout & Data-Driven Registries
Add a clean `src/data/` registry layer and `src/meta/` orchestration layer alongside existing folders:

```text
src/
  data/
    drivers.ts        # 8 playable Horror-NASCAR drivers + 15 AI pack rivals
    chassis.ts        # 6 distinct stock-car chassis archetypes & stat profiles
    tracks.ts         # 7 Haunted Midnight Speedways (extends track/tour.ts)
    items.ts          # 10 Cursed Arsenal pickups & position draw tables
    patches.ts        # 6 Kirby Stat Patches + 2 Legendary 3-piece Cursed Rides
    perks.ts          # 24+ Pit Road Run Perks with build tags & synergy hooks
    pacts.ts          # 8 Pit Pacts / Curses
    chopshop.ts       # 5-branch permanent Chop Shop upgrade tree
    modulators.ts     # Blood Moon Heat modulators & track mutators
    studio.ts         # Driver + Car parametric 3D Studio catalog & milestones
  sim/
    modulators.ts     # Deterministic ModulatorPipeline resolving effective car stats
    takedown.ts       # Shunt, Wall-Slam, Big One chain tracking, Aftertouch, Boost Tanks
    patches.ts        # On-track Stat Patches, spill physics, Crypt Crates, Legendary assembly
    arsenal.ts        # 10 Cursed Items, traps, hooks, projectiles, counters
    (existing: types.ts, tuning.ts, car.ts, contact.ts, draft.ts, ai.ts, world.ts)
  meta/
    economy.ts        # Scrap, Screams, Midnight Trophies, offline salvage, Heat scaling
    run.ts            # Cursed Circuit state machine, Pit Road shop, auto-save/resume
    brawl.ts          # Midnight Brawl event scheduler + 1-lap Showdown Twist rules
  audio/
    audio.ts          # Existing SFX + engine + ducking bus
    radio.ts          # After Hours Radio Deck, slice scheduler, IndexedDB + embedded AAC loader
```

### 3.2 Deterministic `ModulatorPipeline` (`src/sim/modulators.ts`)
To prevent permanent upgrades, run perks, stat patches, and pacts from breaking 120 Hz physics or causing wall-tunneling, every car's live tuning resolves through one pure function `resolveCarStats(baseTrack, loadout, runState, carPatches)` in strict order:

1. **Track Baseline** (`track.def.topSpeed`, `TUNING` defaults).
2. **Chassis Archetype Multipliers** (e.g., `topSpeedMult`, `accelMult`, `steerMult`, `mass`, `shuntForce`, `hullMax`, `boostCapBase`, `apronPenaltyMult`).
3. **Permanent Chop Shop Ranks** (applied in `Cursed Circuit` always; in `Midnight Brawl` applied when `Garage Loaded` is selected; when `Pure Arcade` is selected, Chop Shop stat ranks and starting bonus patches are bypassed for fair arcade parity, while Driver Passives, Chassis Archetypes, Studio cosmetics, and unlocked Cursed Arsenal items #7–10 remain active).
4. **Driver Signature Passive + Active Stolen Soul Power** (hook-based modifiers and event triggers; Stolen Soul Power gained from a Last-Chance Aftertouch KO persists for the remainder of the race until the next Hull Break).
5. **Active Pit Pact + Blood Moon Heat Modulators** (rule toggles + reward multipliers + risk penalties).
6. **In-Run Pit Road Perks** (additive/multiplicative synergies accumulated across heats).
7. **In-Run Kirby Stat Patches** (per-stat stacks `0..12` with diminishing returns after stack 6: `delta = sum(k=1..n) step / (1 + 0.12 * max(0, k - 6))`).
8. **Legendary Cursed Ride Override** (when `3/3` parts are assembled in-heat, applies a flat dramatic performance floor & aura).
9. **Hard Safety Clamps (Non-Negotiable):**
   - Effective sustained top speed capped at **`1.42 × track.def.topSpeed`** (transient nitro/slingshot/charge burst cap **`1.55 × track.def.topSpeed`**) so 120 Hz swept contact checks never skip a `5.2 m` car hull (`1.55 * 89 / 120 = 1.15 m/tick`).
   - Lateral steering velocity capped at `14.5 m/s` (excluding brief `0.22 s` active Shunt Slam impulse).
   - Minimum speed floor during non-wreck crashes/traps remains `0.38 × track.def.topSpeed`.

### 3.2.1 Chassis-Parametric Socket & Decal Contract (`src/render/stockBody.ts`, `src/render/carMesh.ts`)
To prevent Phase 3 Studio attachments from fighting Phase 2's 6 distinct Chassis geometries (such as the extended `Hearse Bruiser` or raised `Grave-Rig Monster`), **Phase 1 must establish a chassis-parametric mount contract** on `ChassisRenderSpec`:
- Each Chassis defines explicit local anchor sockets: `frontMount`, `hoodMount`, `rearMount`, `cockpitMount`, `wheelMounts[4]` (position + tire radius scale), `underglowBounds`, and `decalQuads` (door/hood/deck/bumper UV quads fitted to that hull).
- Every Car Studio attachment (10 noses, 10 hood features, 10 spoilers, 10 rim/tire styles) builds in local anchor space and snaps to the active Chassis's sockets.
- **Driver Passive Decoupling (My Call):** Driver Passives (`driverId`) are **decoupled from Studio visuals** (appearance and abilities can change independently), so Dad can pair any Driver Passive with any custom horror mask/suit. Each of the **6 Garage Presets** stores a complete `{ name, driverId, chassisId, studio }` tuple for one-tap loadout switching.

### 3.3 Save Schema v2 & Mid-Run Auto-Save (`src/core/storage.ts`)
Retain key `race_time_save_v1` as migration source and persist new saves under `race_time_save_v2` (and include `game: 'race_time_save_v2'` in JSON backups while still importing `v1` backups cleanly):

```ts
export type SaveDataV2 = {
  schemaVersion: 2
  driverName: string
  settings: {
    autoThrottle: boolean
    steerMode: 'touch' | 'tilt'
    camera: 'chase' | 'hood'
    sound: boolean
    sfxVolume: number         // 0..1
    musicVolume: number       // 0..1
    radioMode: 'default' | 'playlist' | 'hybrid'
    reducedMotion: boolean
    brawlRule: 'loaded' | 'arcade'
  }
  currencies: {
    scrap: number             // Primary upgrade & common studio currency
    screams: number           // Mid-tier unlock currency (drivers, chassis, rare pool)
    trophies: number          // Prestige currency (Blood Moon clears)
    spectralStars: number     // Permanent Midnight Encore prestige count
  }
  loadout: {
    driverId: string          // e.g. 'jason-vance' (decoupled from Studio visuals)
    chassisId: string         // e.g. 'classic-stock'
    activePreset: number      // 0..5
    studio: StudioLoadout     // Full Driver + Car parametric customization
    presets: GaragePreset[]   // 6 saved loadouts: { name, driverId, chassisId, studio }
  }
  chopShop: Record<string, number> // Resettable stat ranks (nodeId -> 0..maxRank)
  unlocks: {
    drivers: string[]
    chassis: string[]
    items: string[]           // Permanent Scream-unlocked Cursed Arsenal pool (#7..10)
    studioParts: string[]     // Owned studio part IDs
    claimedMilestones: string[]
    heatKeyOwned: boolean     // Permanent unlock for Blood Moon Modulator panel
    heatMaxCleared: number    // 0..12 highest Blood Moon Heat cleared
  }
  records: {
    trackBests: Record<string, { bestPos: number; bestBrawlScore: number; bestHeat: number; stars: number }>
    totalRaces: number
    totalTakedowns: number
    biggestBigOne: number
    aftertouchKOs: number
    circuitsCleared: number
    xp: number
  }
  activeRun: ActiveCircuitRun | null // Auto-saved at every Pit Road / Heat transition!
  lastVisitMs: number         // Enables "Welcome Back! +Scrap Salvage" (capped 8h)
  radioQueue: string[]        // Saved After Hours track IDs
}
```

**Migration from `v1`:** Copy `driverName`, `settings`, `xp`, `races`, and `bests`; convert `xp` and stars into starter `scrap = Math.max(250, v1.xp * 2)` and `screams = Math.floor(totalV1Stars / 3)` with a welcome toast honoring prior progress.

### 3.4 Phone-First Ergonomic Control Contract (`src/input/`)
Every new mechanic MUST fit comfortably under two thumbs on a phone without adding clutter:

| Action | Touch (Landscape Phone) | Keyboard (Desktop) | Gamepad |
| --- | --- | --- | --- |
| **Steer Left / Right** | Left / Right road halves (or Tilt) | `A` / `D` or `←` / `→` (or mouse drag on road) | Left Stick / D-Pad |
| **Throttle** | Auto-throttle ON by default | Auto ON (or hold `W` / `↑` if manual) | Right Trigger (if manual) |
| **Corner Brake-Charge** | Hold bottom-left **BRAKE / SHUNT** pad `>= 0.18 s` in a bend (release at Tier 1 / Tier 2) | Hold `Space` / `S` / `↓` (or Right-Click) | Left Trigger / `A` |
| **Burnout Shunt Slam** | **Tap** (`< 0.18 s`) BRAKE/SHUNT while steering toward a rival (active lateral dash, zero braking!) or quick double-tap steer edge | Tap `Q` or quick double-tap `A`/`D` | Left Bumper / `X` |
| **Aftertouch Steering** | Steer left/right during slow-mo wreck window | `A` / `D` or `←` / `→` | Left Stick |
| **Use Cursed Item** | Tap bottom-right **ITEM** trigger (fires front slot FIFO; optional tap on rear slot mini-icon swaps order when holding 2 items) | `E` or Left-Click item icon (`Tab`/`R` optional slot swap) | Right Bumper / `B` |
| **Ignite Burnout Nitro** | Tap/Hold glowing **BOOST** pill above Item (or auto-ignite toggle in Settings for 1-thumb casual play!) | Hold `Shift` or `W` tap when Boost ready | `Y` or Right Trigger |
| **Camera / Pause** | Top-right HUD icons | `C` camera, `P`/`Esc` pause, `F` fullscreen | Select / Start |

> **Builder Note (My Call):** Include an optional **Settings → Auto-Boost** toggle (OFF by default for tactical Burnout control, ON for ultra-relaxed phone play where Burnout ignites automatically at full tank). This ensures Dad can dial the input intensity to his exact comfort level.

---

## 4. The Horror-NASCAR World & Roster (Drive-In Cult-Horror Neon)

### 4.1 Visual Palette & Readability Rules
Adopt **Drive-In Cult-Horror Neon**: rich midnight-indigo/violet skies (`#0b0a1f` to `#221238`) with glowing retro drive-in accents — **Pumpkin Orange (`#ff6a1a`)**, **Ectoplasm Cyan (`#26ffe6`)**, **Slasher Crimson (`#ff1f4b`)**, **Toxic Lime (`#8dff2b`)**, and **Bone White (`#f7f3e8`)**.
- Track asphalt stays high-contrast charcoal with bright painted lane stripes, glowing neon curb strips, and crisp headlight cones on cars so every corner, rival, spilled patch, and wall edge reads effortlessly on a 6-inch phone screen.
- All 7 venues reuse and upgrade `src/render/district.ts` and `src/render/sky.ts` with haunted procedural landmarks (moonlit drive-in screen, glowing jack-o'-lantern balloons, neon crypt arches, lightning flashes on the horizon, animated ghost-fog strips).

### 4.2 Seven Haunted Midnight Speedways
Preserve the **authentic NASCAR racing feel** of all 7 tracks in `src/track/tour.ts`, transformed into iconic horror-movie speedways, each with a **Signature Track Quirk** that modulates tactics:

| ID | Haunted Speedway | NASCAR DNA & Geometry | Drive-In Horror Backdrop | Signature Track Quirk |
| --- | --- | --- | --- | --- |
| `daytona` | **Daytona Deadlight** | 31° high-banked superspeedway; tight multi-lane pack drafting | Ghost-lit beach palms, eerie turquoise swamp lagoon, towering Drive-In Movie Screen | **Phantom Slipstream:** Drafting fills 35% faster; slingshots trigger brief spectral trail. |
| `vegas` | **Vegas Phantom 400** | 20° fast mile-and-a-half; smooth sweeping arcs | Haunted neon Ferris wheel, flickering skull casino marquee, purple desert mist | **Roulette Gates:** Two gates per lap — Safe Cyan (standard) vs. High-Risk Crimson (2× patches OR ambush trap). |
| `talladega` | **Talladega Tombstone** | 33° wide monster superspeedway; top-speed pack chaos | Moonlit graveyard pines, haunted water tower, blood-red harvest moon | **The Big One:** Every Takedown creates a 1.5× wider tumble shockwave, chaining massive multi-car pileups. |
| `charlotte` | **Charlotte Crypt 600** | 24° endurance oval; long rhythm runs | Gothic haunted skyline, gargoyle catchfence towers, shifting dusk-to-midnight sky | **Midnight Shift:** Sky darkens each lap (Dusk → Twilight → Blood Moon); speed cap, patch density, and Scrap escalate every lap. |
| `indy` | **Brickyard Banshee** | Flat 10° tight 4-corner rectangle + long chutes | Glowing haunted pagoda timing tower, spectral yard of red bricks at S/F | **Cursed Bricks:** Crossing the Start/Finish Yard of Bricks while Boosting or Shunting awards instant Scrap + 25% Boost refill. |
| `darlington` | **Darlington Dread** | Asymmetric egg-shaped turns (*"The Lady in Black"*) | Haunted mill smokestacks billowing ecto-fog, flickering amber floodlights | **Darlington Stripe:** Running within `0.7 m` of the outer wall in turns without scraping rapidly charges Burnout Boost (+2× rate). |
| `bristol` | **Bristol Blood Bowl** | Tight 28° short-track coliseum; relentless contact | Enclosed roaring coliseum stands, towering crimson-lit overhead jumbotron | **Bump-and-Run Coliseum:** Short laps, packed grid, 2× Scrap & Boost bonus on Wall Slams and Shunts. |

### 4.3 Eight Original Horror-NASCAR Playable Drivers
All 8 drivers use procedural open-cockpit helmets (`src/render/pilot.ts`) built from batched shapes so silhouettes read clearly from chase camera:

| ID | # | Driver Name | Horror Archetype & 3D Helmet Silhouette | Signature Passive | Unlock Route |
| --- | --- | --- | --- | --- | --- |
| `jason-vance` | `#13` | **Camp Vance** | Cracked neon-white hockey mask with crimson chevrons & axe-fin crest | **Relentless Shunt:** +20% Shunt knockback & wider Wall-Slam takedown window. | Starter |
| `carrie-clutch` | `#52` | **Carrie Clutch** | Retro winged open-face helmet, fierce glowing eyes, crimson bandana tail | **Final Girl:** Auto-triggers a free Wraith Shield + +10% top speed on the Final Lap. | Starter |
| `jack-lantern` | `#31` | **Jack O'Apex** | Carved glowing jack-o'-lantern shell with twisted green vine-fin | **Trick or Treat:** Cursed Gates drop +1 bonus Stat Patch and +20% rare-item odds. | 150 Screams or 3 Brawl finishes |
| `count-apex` | `#66` | **Count Apex** | Swept bat-wing vampire cowl, pale visor, twin glowing crimson fangs | **Night Siphon:** Drafting drains rival speed into your Boost; Takedowns heal 10% hull. | 250 Screams or 15 Takedowns |
| `stitch-rev` | `#99` | **Stitch Rev** | Flat-top bolted Frankenstein helmet with glowing lime side-electrodes | **Overcharged:** Corner Brake-Charge fills 25% faster; Tier-2 release emits a knockback spark. | 300 Screams or 25 Turn Boosts |
| `sawtooth-bubba` | `#77` | **Sawtooth Bubba** | Welded iron chainsaw-tooth faceplate with amber work-visor | **Scrapyard King:** +30% Scrap from all sources; side-grinding rivals sparks extra damage. | 350 Screams or Clear 1 Cursed Circuit |
| `pit-grim` | `#00` | **Pit Grim** | Deep shadowed reaper hood, glowing skull eyes, swept scythe crown | **Soul Harvest:** Takedowns spill +2 extra Stat Patches; Aftertouch duration +50%. | 500 Screams or 5 Aftertouch KOs |
| `baron-phantom` | `#44` | **Baron Phantom** | Translucent ecto-cyan phantom visor with spiked gothic crown | **Phase Shift:** Igniting 4× Burnout phases cleanly through wrecks & traps for 2.5 s. | Clear Blood Moon Heat 3 |

### 4.4 AI Pack Personalities, Scaling & Nemesis System (`src/sim/ai.ts`)
Replace the 15 real-world names in `src/race/roster.ts` with 15 original Horror-NASCAR pack rivals (e.g., *#06 Morticia Gear*, *#23 Krueger Drift*, *#41 Dr. Jekyll Torque*, *#88 Bride of Burnout*, *#19 Wolfman Draft*, *#04 Mummy Wrap*, *#55 Blob Banger*, etc.), each assigned one of **4 AI behaviors** (which also define the Mega Man-style **Soul Steal** power gained if you take them down during a Hull-Break Last-Chance Aftertouch — see §5.1):
- **Brawler:** Actively attempts side Shunts when alongside; favors high-contact lanes.
- **Drafter:** Chains slipstreams, executes slingshots, and hunts high-speed lanes.
- **Scavenger:** Aggressively diverts toward spilled Stat Patches, Item Gates, and Crypt Crates.
- **Assassin:** Saves offensive items for leaders and targets players on high Boost multipliers.

**AI Scaling & Pack Cohesion (Playtest-Tunable via `src/data/`):**
- **Early Power Fantasy:** At Blood Moon `Heat 0` (and Heat 1 of a Cursed Circuit), base AI pace starts approachable (`0.96–1.00 × track.topSpeed`) so Dad genuinely *feels* his Chop Shop upgrades pay off.
- **Heat & Patch Scaling:** AI base pace and Shunt/item skill scale cleanly by **Circuit Heat number** (`+2.5%` per heat across Heats 1–5) and **Blood Moon Heat tier** (`+1.5%` per active Heat point, up to safe sim caps), AND AI actively scavenges Stat Patches on track.
- **Gentle Pack Cohesion (No Unfair Burnout 3 Rubber-Banding):** Trailing AI cars receive a mild draft-assist catch-up (`+3%` max) only when more than `80 m` behind the leader so packs stay thick for drafting and *"The Big One"* chain wrecks without teleporting past a skilled leader. All AI scaling multipliers live in a single data table in `src/data/modulators.ts` for easy playtest tuning.

**Nemesis / Revenge Tag (Burnout Revenge Loop):**
- Whenever an AI rival takes you down or hits you with a Cursed Item, they become your **NEMESIS** (marked by a pulsing crimson skull chevron above their car + HUD arrow).
- Taking down your Nemesis triggers a **`REVENGE TAKEDOWN!`** — instant +1× Boost Cap, full Burnout refill, 3× Scrap bonus, and clears the tag.

---

## 5. Phase 1 Specification — Feel-First Prototype (`Midnight Brawl` & Core Combat)

**Goal of Phase 1:** Ship a wildly fun, phone-testable single-file build that nails the Burnout + Kirby + Mario Kart on-track loop before Phase 2's roguelite meta-screens are layered on top.

### 5.1 Burnout 3 Crash, Takedown, Boost Economy & Hull-Break "Soul Steal" Aftertouch (`src/sim/takedown.ts`)
- **Dual-Layer Boost Gauge (`1×` to `4×` Burnout Segments) + Instant Momentum Kicks:**
  - Every car starts with `1×` max Boost capacity (expandable via Chop Shop up to `2×` start, and up to `4×` max in-race).
  - **Micro-Risks fill current Boost AND preserve snappy arcade kicks:** Drafting (`+8%/s`), Near-Miss Clean Pass (`+15%` tank + crisp `0.5 s` `+1.5 m/s` kick), Corner Brake-Charge Tier 1/2 (`+12% / +24%` tank + immediate `0.5 s` `+2.5 / +5 m/s` exit kick), Darlington outer-wall graze (`+14%/s`), Shunt bump (`+10%`). All speed kicks and nitro share the unified `1.55×` burst safety cap.
  - **Active Burnout Nitro:** Holding/tapping Boost above 25% charge drains Boost at `38%/s`, delivering **`+14%` top speed**, vivid twin exhaust flames (using equipped Studio Flame FX), camera FOV kick (`58° → 67°`), and **Boost-Ramming** (higher Shunt power while boosting).
  - **Active Burnout Shunt Slam (My Call):** Tapping `BRAKE / SHUNT` (`< 0.18 s` press) while steering triggers an **active lateral impulse dash** (`+5.5 m/s` burst for `0.22 s`, `1.2 s` cooldown, **zero braking** on tap) so Dad can intentionally slam adjacent rivals on a phone tap even from zero lateral closing speed. Holding `>= 0.18 s` in a turn transitions smoothly into Corner Brake-Charge (and normal braking on straights or past `0.85 s`).
  - **Macro-Risks — Takedowns:** A Takedown triggers when you cause a rival to spin/wreck via:
    1. **Wall Slam:** Shunting or grinding a rival into the outer wall (`car.onWall` within `0.6 s` of lateral hit).
    2. **Shunt Takedown:** High-impulse side-slam (`closingX >= SIDE_CRASH_DVX`) or boosted rear-quarter PIT maneuver.
    3. **Pack Takedown / "The Big One":** Slamming Rival A into Rival B so Rival B wrecks too (chains `x2`, `x3`, `x4`!).
    4. **Item Takedown:** Wrecking a rival with Pumpkin Bomb, Oil Slick, Reaper Scythe, or Chain Hook.
    5. **Aftertouch Takedown:** Steering your own wreck into an oncoming rival during Aftertouch.
  - **Takedown Reward:** Instantly **refills current Boost tank + expands Max Boost Cap by `+1×` (up to `4×`)**, heals `5%` hull (more with perks), awards Scrap + Score, fires a crisp **0.18 s visual impact punch** (subtle hitstop zoom + spark shower + bold top-center callout, **never** cutting away from steering control!).
- **Hull, Wrecking, AI Respawns & Boss Lifecycle:**
  - **Non-Lethal Takedown (Hull > 0%):** Being taken down while Hull remains above `0%` deals `~30%` Hull damage (scaled by Armor), drops Max Boost by `1×` (floor `1×`), spills 2–3 Stat Patches, and triggers a standard **1.2 s Aftertouch Wreck** (`±6.5 m/s` lateral wreck steering; hitting a rival scores an `AFTERTOUCH TAKEDOWN!` that restores your lost Boost tier and launches you back at `75%` top speed with `2.0 s` ghost immunity).
  - **AI Rival Respawns vs. Bosses:** Regular AI rivals tumble for `1.2 s` as live "Big One" hazards and recover/respawn smoothly after `2.5 s` with `2.0 s` ghost immunity so the 16-car pack stays dense throughout the race (the only permanent mid-race AI eliminations are during Midnight Brawl's `Elimination Lap` Showdown Twist). In **Heat 5 (Boss Finale)**, the named **Horror Rival Boss** has a visible multi-takedown **Boss Hull Bar** (`300%` effective hull; Phase 2 fury triggers at `50%` Boss Hull): Dad wins the Finale either by **crossing the finish line ahead of the Boss OR reducing the Boss Hull Bar to `0%`**!
- **Hull Break (`0%` Hull) → "Last-Chance Aftertouch" & Mega Man-Style Soul Steal:**
  - Whenever the player's Hull hits **`0%` (Hull Break)** in either Midnight Brawl or Cursed Circuit, the car erupts into a dramatic **1.8 s Last-Chance Aftertouch** window (extended by `Aftertouch Rig` / `Pit Grim` passive) with crimson-cyan slow-mo FX and low-pass audio sweep while steering guides the blazing wreck across the pack:
    - **If you miss every rival:**
      - In **Midnight Brawl:** Respawns at `100%` Hull after a `1.5 s` penalty, resetting Boost Cap to `1×` and clearing any active Stolen Soul Power.
      - In **Cursed Circuit:** If Chop Shop's `Spare Tire` has a charge left, it revives you once at `35%` Hull; otherwise **Wreck-Out** ends the run and pays out Salvaged Scrap & Screams.
    - **If you slam a rival (`SOUL STEAL AFTERTOUCH!`):** You **cheat death** — reviving immediately at **`25%` Hull** in Cursed Circuit (`100%` Hull in Midnight Brawl) at `80%` top speed with `2.5 s` ghost immunity, restoring `+1×` Boost, **AND absorbing a unique Mega Man-style Stolen Soul Power based on the character you just took down!**
    - **Persistence Rule:** Your Stolen Soul Power stays **permanently active for the remainder of that race** (displayed as a glowing HUD badge + spectral trim aura on your car) **until your next Hull Break**, at which point a new Last-Chance Aftertouch replaces it with the next victim's Soul Power:

| Victim Taken Down on Hull Break | Stolen Soul Power (Active Until Next Hull Break) |
| --- | --- |
| **Any `Brawler` Rival** | **`IRON JUGGERNAUT`:** `+25%` Shunt knockback, `-30%` wall-scrape damage, glowing crimson ram aura. |
| **Any `Drafter` Rival** | **`PHANTOM SLIPSTREAM`:** `+35%` Draft fill rate, `35 m` slipstream range, ecto-cyan draft trail. |
| **Any `Scavenger` Rival** | **`GRAVE MAGNET`:** `+10 m` permanent Stat Patch & Scrap vacuum; spilled patches grant `+1` bonus stack. |
| **Any `Assassin` Rival** | **`CURSED OVERCLOCK`:** `+30%` Cursed Item power/duration + immediately loads a free `Nitro Skull`. |
| **Named Horror Driver / Boss** (when racing as AI or in Heat 5) | **Unique Boss Soul Power** matching that character's signature motif (e.g., *Camp Vance → Hockey-Mask Mega Slam*, *Count Apex → Vampire Hull Siphon*, *Jack O'Apex → Pumpkin Cluster Bombs*, *Carrie Clutch → Final-Lap Turbo Shield*, *Stitch Rev → Lightning Corner Charge*, *Sawtooth Bubba → Chainsaw Side-Grind*, *Pit Grim → Soul Patch Piñata*, *Baron Phantom → Spectral Wreck Phase*). |

  - *(Determinism rule: Aftertouch & Soul Steal operate strictly inside the 120 Hz car/world state machine without mutating the global simulation timestep.)*

### 5.2 Kirby Air Ride Spilling Stat Patches & 3-Piece Legendary Rides (`src/sim/patches.ts`)
- **6 On-Track Stat Patches** (floating neon glowing chevron chips with color + icon so colorblind players read them easily):
  1. **Top Speed (`SPD`, Crimson):** `+2.5%` top speed per stack.
  2. **Shunt Force (`SHN`, Orange):** `+10%` lateral knockback & ram damage per stack.
  3. **Corner Grip (`GRP`, Cyan):** `-12%` centrifugal push & low-lane corner scrub per stack.
  4. **Charge & Boost (`BST`, Violet):** `+10%` Boost fill rate & faster Brake-Charge per stack.
  5. **Armor & Repair (`ARM`, Lime):** Repairs `15%` hull immediately + `+8%` damage resistance per stack.
  6. **Magnet & Luck (`LCK`, Gold):** `+1.5 m` pickup magnet radius + `+10%` Scrap & rare-item luck per stack.
- **Spill-on-Wreck Rule (Signature Kirby Chaos):**
  - Every car starts with 0 patches and accumulates stacks during the race (shown as compact icon counters along the bottom HUD).
  - Whenever **any car** is taken down, **2 to 4 of its Stat Patches (or bonus default patches if it held none) physically burst forward/sideways onto the track** with a 0.4 s scatter arc and sit glowing on the asphalt for 14 seconds!
  - Driving through the debris cloud vacuums them up with rising synth chimes, creating exhilarating mid-pack scavenging scrambles.
- **3-Piece Legendary Cursed Rides:**
  - Starting on Lap 2 of Midnight Brawl (or Heat 3+ of Cursed Circuit), rare pulsing **Crimson Crypt Crates** spawn in risky outer/apex lanes containing `1/3`, `2/3`, `3/3` parts of a Legendary Ride (randomly chosen per session):
    - **THE HELLCAT HEARSE:** Car morphs with glowing crimson iron ram-cage + flame trails; immune to spins, every side-contact is an instant Takedown, `+22%` top speed.
    - **THE PHANTOM DRAGOON:** Car turns spectral ecto-cyan with bat-wing energy fins; permanent draft surge, ignores wall/apron drag, `+28%` top speed, fires free Phantom Pulses on clean passes.
  - If a car carrying `1/3` or `2/3` parts gets taken down, **1 Legendary Part spills onto the track** for rivals (or you!) to steal! Once `3/3` is assembled, the transformation locks in for the rest of the heat.

### 5.3 Mario Kart-Style Cursed Arsenal (`src/sim/arsenal.ts`)
Replace the single outer radio gate with **2–3 Cursed Item Gates / Floating Crates per lap** (placed on risk-reward lines: outer speedway wall, tight inner apex, or mid-straight chicane). Position-weighted RNG ensures exciting comebacks without punishing skillful leads:

| # | Item | Category | Pool | Effect & Counterplay |
| --- | --- | --- | --- | --- |
| 1 | **Nitro Skull** | Speed | Starter | Instant `+6 m/s` burst + 1.5 s flame boost + brief ram bonus. |
| 2 | **Wraith Shield** | Defense | Starter | 3.5 s spectral ring; absorbs 1 item/crash and reflects Pulse back at attacker. |
| 3 | **Phantom Pulse** | Offense | Starter | Locks onto rival `6–40 m` ahead in lane; 0.75 s warning → `-10%` speed & `15%` hull hit. Dodge by changing lanes or Shield. |
| 4 | **Oil & Blood Slick** | Trap | Starter | Drops wide slick behind car (persists 18 s); trailing rival spins unless Shielded or in Grave-Rig chassis. |
| 5 | **Pumpkin Bomb** | Offense/Trap | Starter | Launches glowing jack-o'-lantern `22 m` forward (or drops behind if braking); explodes in `3.5 m` radius, causing Takedown spin & spilling patches! |
| 6 | **Chain Hook** | Tactical | Starter | Fires spectral tow-chain up to `38 m` ahead; reels you violently into rival's draft (`+8 m/s` slingshot) and jolts them sideways. |
| 7 | **Magnet Vortex** | Utility | Unlock (Chop Shop) | 5 s field pulling all Stat Patches, Scrap coins, and spilled Legendary Parts within `14 m` straight into your car. |
| 8 | **Grave Spikes** | Trap (3×) | Unlock (Chop Shop) | 3 rapid-fire barbed strips dropped behind; slows & shreds rival hull (`12%`) and pops their boost. |
| 9 | **Reaper Scythe** | Melee Chaos | Unlock (Chop Shop) | Twin spinning neon energy blades extend `1.8 m` from car sides for 4.5 s; any sideswipe becomes an instant Takedown! |
| 10 | **Midnight Thunder** | Comeback (P11–16) | Unlock (Chop Shop) | 1.0 s sky-flash warning, then strikes cars ahead of P8 (brief speed cut + spills 1 patch each) while filling user's Burnout to `2×`. |

### 5.4 Midnight Brawl Mode Flow (`src/meta/brawl.ts`)
- **Length:** ~3–4.5 minutes total.
- **Stage 1 · Pack Scavenge (3–4 Laps depending on track):** Full 16-car horror pack. Mid-race (at 50% race distance), a **Drive-In Mid-Race Event** triggers with a neon marquee banner:
  - *Patch Rain:* 18 Stat Patches rain across the corners over 10 seconds.
  - *Bounty Hunter:* The current race leader glows gold — taking them down pays 3× Scrap + 4 Patches.
  - *Drive-In Fog:* Atmospheric neon fog rolls in; headlights blaze brighter, drafting bonus doubles.
  - *Big One Frenzy:* Shunt knockback +50% for 20 seconds; chain wrecks rain Scrap.
- **Stage 2 · Sudden 1-Lap Showdown Twist:** When the scavenge laps complete, cars keep all accumulated Stat Patches (and Legendary Ride if built!), brief 2-second rolling-grid regroup (`GREEN-WHITE-CHECKERED!`), and immediately launch into one randomly rolled climax:
  - **Drag Shootout:** 1 blistering flat-out lap, infinite item gates, first across the line wins.
  - **Takedown Derby:** 35-second sudden-death lap; highest Takedowns + Finish Position score takes the crown.
  - **Elimination Lap:** Every 8 seconds the last 3 cars explode in green hellfire; survive to the checkered flag!
  - **Boss Ambush:** The track's Horror Rival Boss drops onto the pole with a full shield; beat or wreck them across 1 lap for bonus Screams!

---

## 6. Phase 2 Specification — Roguelite Loop (`Cursed Circuit`), Beefy Chop Shop & Modulators

**Goal of Phase 2:** Deliver the deeply addictive "one more run + permanent growth" progression engine woven cleanly onto Phase 1's sim.

### 6.1 `Cursed Circuit` Multi-Heat Gauntlet (`src/meta/run.ts`)
- **Run Setup Screen:** Pick **Driver**, **Chassis Archetype**, and active **Blood Moon Heat Modulators** (`Heat 0` to `Heat 12`, once `Heat Key` is unlocked).
- **5-Heat Escalating Structure — Full 16-Car Grid Every Heat** (each heat is crisp `2–4` laps, ~90 s each; full run ~8–12 minutes; all 5 heats race a full **16-car field** so pack drafting and *"The Big One"* chain wrecks stay intense all the way to the finale, while qualification cutoffs tighten):
  - **Heat 1:** Opening Superspeedway (Cutoff: Top 12) → *Pit Road + Pit Pact Offer #1*
  - **Heat 2:** Mid-Circuit Speedway (Cutoff: Top 9) → *Pit Road*
  - **Heat 3:** Short-Track Brawl / Bristol or Darlington (Cutoff: Top 6, Crypt Crates begin spawning!) → *Pit Road + Pit Pact Offer #2*
  - **Heat 4:** Endurance Night Run (Cutoff: Top 4) → *Pit Road (Final Prep)*
  - **Heat 5 · THE MIDNIGHT FEATURE (Boss Finale):** 4-lap championship feature against a named **Horror Rival Boss** (300% Boss Hull bar, custom boss livery, Phase 2 fury at 50% Boss Hull) leading a full 16-car pack. Win by **finishing ahead of the Boss OR wrecking the Boss Hull bar to 0%**, awarding a **Midnight Trophy** + massive Scrap & Screams!
- **Persistence & Interruption Safety:** Hull damage, Stat Patches (carry over 50% between heats so builds snowball!), Pit Bolts, Run Perks, and active Pit Pacts persist across heats and **auto-save to `save.activeRun` immediately upon entering Pit Road**. (Active Stolen Soul Powers reset between heats — they are per-race adrenaline surges.) If the browser closes mid-race, reopening offers **"Resume Cursed Circuit (Heat X · Pit Road)"**.
- **Failure / Wreck-Out Handling:** Missing a heat cutoff or failing a `0%` Hull Break Last-Chance Aftertouch (with no `Spare Tire` left) ends the run cleanly, converting all earned **Pit Bolts + Takedowns + Heat distance** into **Salvaged Scrap & Screams** (scaled by Chop Shop Salvage Insurance) so every attempt moves Dad closer to his next unlock!

### 6.2 Pit Road Interstitial (Fast 15-Second Tactical Draft)
Between heats, the camera glides into a glowing neon Pit Road view over Dad's actual 3D car (showing visible scorch marks if damaged!). Three clean touch-friendly cards appear:
1. **Service Bay (spend run Pit Bolts):**
   - *Quick Patch (`+40% Hull`)* or *Full Overhaul (`100% Hull`)*
   - *Buy Stat Patch Pack (`+2 random patches`)*
   - *Reroll Perks* (free rerolls come from Chop Shop!)
2. **Draft 1 of 3 Run Perks** (from a pool of **24+ synergistic perks** across 4 build identities):
   - **Wrecker Build:** *Spiked Bumpers* (+30% Shunt), *Vampiric Wreck* (Takedowns heal 15% hull), *Chain Reaction* (Big Ones trigger a free Nitro Skull), *Aftertouch Ace* (Aftertouch KOs grant +2× Boost), *Pinball Chaos* (wall bounces preserve 85% speed).
   - **Draft / Ghost Build:** *Slipstream Demon* (+40% draft fill), *Slingshot Nova* (slingshots spill 1 enemy patch), *Wall Whisperer* (outer wall proximity builds boost on every track), *Ghost Engine* (passing 3 cars cleanly grants Wraith Shield), *Phantom Draft* (draft range doubled to 40 m).
   - **Trickster / Item Build:** *Double Rack* (hold 2 Cursed Items FIFO — hard cap of 2 slots; if permanent Chop Shop `Twin Rack` is already owned, this perk is automatically replaced in the draft pool by *Overloaded Rack*: `+20%` item power & blast radius!), *Loaded Dice* (gates roll twice, pick higher rarity), *Bumper Trap* (taking damage auto-drops Oil Slick), *Scavenger Magnet* (+8 m permanent patch vacuum), *Overclocked Crate* (using an item grants +15% Burnout).
   - **Apex / Charge Build:** *Hair-Trigger Charge* (-25% charge hold time), *Arc Lightning* (Tier-2 corner release fires a free Phantom Pulse ahead), *Burnout Overdrive* (4× Burnout lasts 40% longer), *Tire Shredder* (corner release grants 1.5 s immunity to traps), *Redline Greed* (+8% top speed, +15% incoming damage).
3. **Pit Pacts / Curses (offered after Heat 1 & Heat 3):** Choose 1 of 2 risky Pacts OR *Steady Engine* (safe baseline), or keep current Pact:

| Pit Pact | High Reward | Risk / Twist |
| --- | --- | --- |
| **Glass Chassis** | `1.80×` Scrap, Screams & Pit Bolts | Shatters permanently on your first Wreck (losing bonus + `-25%` hull). |
| **Blood Draft** | `+25%` Draft & Slingshot speed, `1.45×` payouts | No Wraith Shields can drop from Item Gates. |
| **No Mercy** | `2.0×` Takedown Scrap & Boost refills | Every rival you hit becomes a permanent Nemesis hunting you. |
| **Dead Man's Throttle** | Brake-Charge fills 2× faster, `1.50×` payouts | Hard braking disabled — only charge releases or steering. |
| **Cursed Cargo** | Start every heat with `1/3` Legendary Part & `+2` Patches | Wrecking spills double patches (`6` instead of `3`). |
| **Blackout Night** | `1.60×` payouts & +1 Pit Road Perk choice | Deep Drive-In Fog enabled (headlight-cone visibility). |
| **Bounty Crown** | Start P1 every heat, `1.40×` payouts | Entire pack gets +5% catch-up aggression targeting you. |
| **Steady Engine** | `1.15×` Scrap & Screams | None (safe option). |

### 6.3 Beefy Permanent Meta-Progression — The Chop Shop (`src/data/chopshop.ts`)
Every race (Brawl or Circuit) feeds **3 Currencies**:
- **Scrap** (earned constantly: finish, takedowns, clean passes, Big Ones, salvage, plus **Offline Garage Salvage** accruing up to 8 hours with a warm *"Welcome back! Your Pit Crew salvaged +X Scrap"* banner!).
- **Screams** (earned from Showdown wins, Boss KOs, Pit Pact clears, Heat milestones).
- **Midnight Trophies** (earned from clearing full Cursed Circuits and new Blood Moon Heat levels).

**5-Branch Permanent Chop Shop Tree (25 upgrade nodes, 75+ total ranks — upgrades Dad genuinely *feels*):**

| Branch | Upgrade Nodes (Ranks & Felt Effect) |
| --- | --- |
| **1. Engine & Nitro** | `Starter Tank` (Lv 1–3: start races with 35%/70%/100% Boost & up to 2× starting cap) · `Burnout Injector` (Lv 1–5: +3% Burnout thrust & -5% drain/rank) · `Apex Coil` (Lv 1–4: faster corner Brake-Charge & stronger exit kick) · `Redline Block` (Lv 1–5: +1.5% base top speed & +3% acceleration/rank) · `Overdrive Valve` (Lv 1–2: unlock 4× Super Burnout shockwave on ignition) |
| **2. Armor & Wrecking** | `Reinforced Cage` (Lv 1–5: +15% max Hull integrity/rank) · `Battering Ram` (Lv 1–4: +12% Shunt force & knockback/rank) · `Aftertouch Rig` (Lv 1–3: +0.35 s Aftertouch window & +25% wreck steering authority) · `Wall Rollers` (Lv 1–3: -20% outer-wall scrape drag & damage/rank) · `Spare Tire` (Lv 1–2: survive 1 fatal 0%-Hull wreck per Circuit run at 35% Hull!) |
| **3. Scavenger & Arsenal** | `Patch Magnet` (Lv 1–4: +1.5 m base Stat Patch vacuum radius) · `Piñata Smash` (Lv 1–3: Takedowns spill +1/+2/+3 extra patches) · `Arsenal Unlocks` (**Permanent Scream Unlocks — never reset on Encore:** permanently adds **Magnet Vortex**, **Grave Spikes**, **Reaper Scythe**, and **Midnight Thunder** to the global item drop pool) · `Twin Rack` (Lv 1: unlock 2nd held Item Slot FIFO in all Loaded modes; hard cap of 2 slots) |
| **4. Pit Crew & Economy** | `Salvage Insurance` (Lv 1–5: keep 40% → 90% of run earnings on wreck-out) · `Pit Rerolls` (Lv 1–3: +1/+2/+3 free Pit Road Perk rerolls per run) · `Starting Bolts` (Lv 1–4: start Cursed Circuits with bonus Pit Bolts) · `Crew Speed` (Lv 1–3: -15% Pit Road repair & crate costs) · `Night Shift Crew` (Lv 1–3: increases 8-hour offline Scrap salvage rate) |
| **5. Curse Mastery** | `Crypt Sense` (Lv 1–3: higher Legendary Cursed Crate spawn odds & HUD radar indicator) · `Pact Broker` (Lv 1–2: +1 Pit Pact offer choice & +15% Pact multipliers) · `Drafted Start` (Lv 1–3: start every Circuit & Loaded Brawl with 1/2/3 free random Stat Patches) · `Boss Hunter` (Lv 1–3: +15% Shunt/Item damage vs. Rival Bosses) · `Heat Key` (**Permanent Scream Unlock — never reset on Encore:** unlocks the Blood Moon Heat Modulator panel up to Heat 12) |

### 6.4 Six Distinct Chassis Archetypes (`src/data/chassis.ts`)
Each chassis changes both **3D body proportions** (`src/render/stockBody.ts`) AND **driving physics**, giving Dad 6 wildly different ways to race:

| Chassis | Physical Shape | Core Strength | Tradeoff | Unlock |
| --- | --- | --- | --- | --- |
| **Classic Stock** | Modern Next-Gen stock roadster | Balanced all-rounder | No extreme peak | Starter |
| **Hearse Bruiser** | Extended rear deck, squared gothic roof-rails, heavy bullbar | +35% Mass/Shunt, +40% Hull | -5% turn responsiveness | 150 Screams |
| **Phantom Coupe** | Tapered low-slung nose, wide swept fenders | +12% Draft & Slingshot, +5% top speed | -20% Hull, lighter in shunts | 200 Screams |
| **Short-Track Rat-Rod** | Chopped hood, exposed side pipes, wide stance | +30% Brake-Charge & tight corner grip | -4% straightaway top speed | 250 Screams |
| **Cursed Interceptor** | Sharp wedge nose, oversized twin exhausts | +30% Boost fill rate, starts at `2×` cap | Faster Burnout drain | 350 Screams |
| **Grave-Rig Monster** | Raised suspension arches, giant lugged tires | Ignores Apron drag, Oil Slicks & Spikes | Wider hitbox, slower accel | 2 Trophies |

### 6.5 Blood Moon Heat Modulators & Midnight Encore Prestige
To guarantee that a maxed-out Chop Shop **never** makes the game stale, purchasing the permanent **`Heat Key`** unlocks the **Blood Moon Heat Modulator panel** (`Heat 0` up to **`Heat 12`**, the sum of all 10 toggleable modulators) — inspired by *Hades*'s Pact of Punishment and the earlier prototype’s prestige system. Each modulator declares `modes: ('circuit' | 'brawl')[]` so Midnight Brawl automatically shows only the **7 Brawl-compatible** modulators while Cursed Circuit shows all **10**:
- **10 Toggleable Heat Modulators (each adds +1 or +2 Heat & +20% to +40% Scrap/Screams):**
  - *Feral Pack (+1, Circuit & Brawl)*: AI pace +4% and aggressive Shunt frequency doubled.
  - *Blood Moon Fog (+1, Circuit & Brawl)*: Deep gothic fog + blazing headlight cones.
  - *Explosive Walls (+2, Circuit & Brawl)*: Scraping the outer wall triggers an instant spark explosion (`-12%` hull).
  - *Short Fuse (+1, Circuit & Brawl)*: Incoming Phantom Pulse & Pumpkin Bomb warnings 25% tighter.
  - *Cursed Draft (+1, Circuit & Brawl)*: Side-drafting drains Boost unless you pull out cleanly.
  - *Glass Pack (+1, Circuit & Brawl)*: All cars (including you) take 1.5× Shunt knockback — nonstop "Big One" chaos!
  - *No Mercy Grid (+1, Circuit & Brawl)*: Always start dead last (P16 of 16).
  - *Rival Swarm (+2, Circuit only)*: Two named Horror Bosses join every heat in the circuit.
  - *Iron Pit (+1, Circuit only)*: Pit Road repairs cost 2× Pit Bolts.
  - *Midnight Overtime (+1, Circuit only)*: Every heat ends with an automatic 1-lap Showdown Twist!
- **Midnight Encore (Optional Prestige Loop):** Once Dad has earned 5+ Midnight Trophies, he can trigger **Midnight Encore**:
  - **Resets:** Resettable Chop Shop stat ranks (`save.chopShop`) and current `Scrap`.
  - **Permanently Preserved:** ALL Drivers, Chassis, **4 Scream-bought Arsenal Item pool unlocks**, **`Heat Key` & `heatMaxCleared`**, Studio Cosmetics, Milestones, Trophies, High Scores, and Radio Queues.
  - **Prestige Reward:** Grants +1 permanent **Spectral Star** (`+25%` base Scrap/Screams forever, `+1` starting Stat Patch, and unlocks exclusive **Spectral Chrome / Haunted Gold** Studio finishes!).

---

## 7. Phase 3 Specification — Deep Parametric 3D Horror Studio

**Goal of Phase 3:** Surpass the earlier prototype’s 128-piece Design Studio by giving Dad a **dual-tab Driver + Car 3D Customization Studio** with **270+ procedural choices**, custom numbers & sponsor tags, milestone trophies, and 6 saved garage presets — all built in pure procedural geometry & 2D Canvas textures so the lean single HTML stays well under 3 MB!

### 7.1 Procedural Architecture (Zero Asset Bloat)
- **Driver Mesh (`src/render/pilot.ts`):** Refactor `makeHelmet(batch, driverStudio, hero)` and `makeDriver(batch, driverStudio, hero)` to read a parametric `DriverStudioConfig` instead of a single integer `pilot: 0..4`. Compose from shared `Batch` primitives (shell base + headgear attachment + visor/eye overlay + suit torso + gloves/wheel).
- **Car Coachwork (`src/render/stockBody.ts`):** Refactor `makeStockBody(batch, carStudio, hero)` to compose chassis frame + front bumper/bullbar + hood attachment + rear spoiler + wheel rim style into the same batched `BufferGeometry` (keeping draw calls low: ≤ 6 draws for player car, ≤ 3 draws for rivals!).
- **Parametric Livery Compositor (`src/render/livery.ts`):** Expand `drawLivery(carStudio, size)` into a layered 2D Canvas generator supporting 16 procedural patterns + 4 custom number fonts (`00`–`99`) + custom door/hood sponsor text (up to 12 chars — e.g., Dad's name or nickname!) + 3 independent color channels.
- **Material Finishes & FX (`src/render/carMesh.ts`, `src/render/crewFx.ts`):** Pre-share 6 lightweight Three.js material presets (Gloss, Matte, Metallic, Spectral Chrome, Neon Rim, Cursed Iridescent) + pooled animated Underglow plane & Exhaust Flame particles.
- **Live Interactive Studio Camera:** Touch-drag or buttons rotate 360°; quick camera preset buttons (`Front 3/4`, `Rear Deck`, `Helmet Close-Up`, `Full Side`); live **"Rev Engine"** button spins wheels, pulses headlights/underglow, and fires exhaust flames; track-backdrop selector lets Dad preview his ride under any of the 7 haunted speedway lights!

### 7.2 Studio Catalog Breakdown (270+ Procedural Options)

| Tab | Category | Option Count | Concrete Examples |
| --- | --- | ---: | --- |
| **Driver** | **1. Helmet / Mask Base** | 14 | Hockey Mask, Cracked Skull, Jack-o'-Lantern, Vampire Cowl, Stitched Monster, Retro Open-Face, Welded Cage, Plague Mask, Demon Shell, Mummy Wrap, Drive-In Clown, Scarecrow Burlap, Reaper Hood, Cyber-Slasher |
| **Driver** | **2. Headgear / Crest** | 12 | None, Axe Fin, Bat Wings, Twin Demon Horns, Chainsaw Crest, Spiked Halo, Witch Hat Brim, Stag Antlers, Chrome Neck Bolts, Ghost Flame Plume, Cleaver Wedge, Shark Fin |
| **Driver** | **3. Visor & Eye Glow** | 12 | Classic Tint, Glowing Slits, Hollow Skull Sockets, X-Scarred Eyes, Slit Cat Pupils, Pumpkin Triangles, Stitched Visor, Cracked Neon, Cyclops Laser, Vampire Red, Ecto Void, Goggles |
| **Driver** | **4. Racing Suit** | 12 | Classic Fire-Suit, Leather Slasher Jacket, Ribcage Skeleton Suit, Tattered Vampire Cape, Welded Pit-Boss Vest, Striped Jumpsuit, Mummy Bandages, Tuxedo Blazer, Neon Racing Harness, Rusted Armor, Haunted Letterman, Ghoul Hoodie |
| **Driver** | **5. Gloves & Wheel** | 8 | Stock Suede, Skeleton Bone Gloves, Spiked Leather, Neon Grip Tape, Chain-Link Wheel, Wooden Classic Wheel, Chrome Skull Wheel, Tape-Wrapped Short-Track |
| **Driver** | **6. Driver Palette & Glow** | 24+ | Independent Suit Primary, Suit Trim, Helmet Color, and Visor Glow swatches |
| **Car** | **7. Front Nose / Ram** | 10 | Stock Splitter, Spiked Bullbar, Coffin Ram, Fang Grille, Chainsaw Plow, Twin Rally Fog-Bar, Retro Chrome Bumper, Skull Battering Ram, Split Canards, Welded Steel Bar |
| **Car** | **8. Hood Feature** | 10 | Stock Louvers, Towering Supercharger Blower, Glowing Skull Ornament, Twin Exhaust Stacks, Coffin-Lid Scoop, Cracked Ecto Core, Caged V8 Intake, Flame Vent, Ghost Lantern, Shovel Scoop |
| **Car** | **9. Rear Spoiler / Tail** | 10 | NASCAR Blade, Bat-Wing Foil, Coffin-Box Wing, Twin Rear Fins, Drag Parachute Pack, Bone Rib Spoiler, Short-Track Ducktail, Chainsaw Bar, Glowing Neon Strip, Clean Deck |
| **Car** | **10. Rims & Tire Walls** | 10 | Center-Lock Stock, Sawblade Rims, Cobweb Spokes, Deep-Dish Chrome, Skull Hubcaps, Neon Rim Rings, Steelies, Star Mags + Classic / Whitewall / Redline / Neon-Tread sidewalls |
| **Car** | **11. Livery Patterns** | 16 | Classic Diagonal, Hellfire Flames, Blood Splatter, Checkered Skulls, Cobweb Lace, Hazard Stripes, Ecto-Drip, Gothic Pinstripe, Lightning Cracks, Claw Rip, Bone Ribs, Zombie Camo, Drive-In Marquee, Two-Tone Vintage, Ghost Fade, Starburst |
| **Car** | **12. Paint Finish** | 6 | Gloss Lacquer, Matte Primer, Metallic Flake, Spectral Chrome, Neon Edge-Glow, Cursed Iridescent |
| **Car** | **13. Number & Sponsor** | 100 × 4 | Custom `00`–`99` car number × 4 fonts (Stock Block, Slasher Drip, Gothic Serif, Neon Italic) + custom 12-char Sponsor Tag |
| **Car** | **14. Underglow Neon** | 10 | Off, Blood Crimson, Ecto Cyan, Pumpkin Orange, Toxic Lime, Midnight Violet, Bone White, Fire Flicker, Police/Caution Flash, Spectral Rainbow |
| **Car** | **15. Exhaust & Boost FX** | 8 | Classic Blue, Hellfire Orange, Ecto Green, Soul Purple, Lightning Arcs, Ash & Embers, Neon Crimson, White-Hot Afterburner |

### 7.3 Ownership, Previews, Milestones & Garage Presets
- **Unlock Distribution:** ~40% free from Day 1, ~30% purchasable in Studio with Scrap/Screams, ~20% **Milestone Rewards** (with a dedicated **Rewards** tab + notification badge and one-tap **Claim & Equip** — e.g., *Trigger a 3-Car Big One → Chainsaw Plow*, *Win Bristol Blood Bowl → Blood Splatter Livery*, *Land 5 Aftertouch KOs → Reaper Hood*, *Clear Heat 5 → Spectral Chrome*), ~10% **Crypt Drop Exclusives** (found inside rare Crypt Crates on track!).
- **Safe Unowned Previews:** Selecting any locked or unowned part previews it live on the 3D car/driver; closing the Studio without buying/claiming automatically reverts only unowned slots to the saved loadout.
- **6 Saved Garage Presets:** Save, rename, and one-tap switch between 6 full Driver+Car loadouts.

---

## 8. Phase 4 Specification — After Hours Radio Deck & Dual Single-HTML Media Pipeline

**Goal of Phase 4:** Mirror the earlier prototype’s proven `After Hours` soundtrack pipeline so the user can drop in their AI-generated horror-NASCAR playlist later today and ship a single double-clickable offline HTML file with zero rework.

### 8.1 Audio Folder & Manifest Contract (`assets/after-hours/tracks.manifest.json`)
Match the `tracks.manifest.json` schema below verbatim so existing authoring scripts work seamlessly:

```json
{
  "tracks": [
    {
      "id": "rt-after-daytona",
      "file": "track_daytona.m4a",
      "title": "Deadlight 500",
      "artist": "RACE TIME After Hours",
      "source": "bundled",
      "bpm": 128,
      "slot": "track_daytona",
      "slices": [
        { "index": 1, "label": "Warm intro", "startSec": 0, "durationSec": 15.0, "energy": 1 },
        { "index": 2, "label": "Main motif", "startSec": 15.0, "durationSec": 15.0, "energy": 1 },
        { "index": 3, "label": "Full groove", "startSec": 30.0, "durationSec": 15.0, "energy": 2 },
        { "index": 4, "label": "Variation", "startSec": 45.0, "durationSec": 15.0, "energy": 2 },
        { "index": 5, "label": "Drop", "startSec": 60.0, "durationSec": 15.0, "energy": 3 },
        { "index": 6, "label": "Breakdown", "startSec": 75.0, "durationSec": 15.0, "energy": 2 },
        { "index": 7, "label": "Final lift", "startSec": 90.0, "durationSec": 15.0, "energy": 3 }
      ]
    }
  ]
}
```

**Supported Slot IDs:**
- **Hub & Loops:** `menu`, `garage`, `pit_road`, `brawl`, `showdown`, `boss`, `victory`
- **7 Haunted Speedways:** `track_daytona`, `track_vegas`, `track_talladega`, `track_charlotte`, `track_indy`, `track_darlington`, `track_bristol`
- **Custom Queue:** Any additional tracks with `slot: "playlist"` appear in the After Hours Radio Deck for Custom Playlist or Hybrid rotation.
- **Supported Codecs:** AAC-LC `.m4a` (preferred), `.mp3`, `.ogg`, `.webm`. Missing slots fall back cleanly to lightweight procedural Web Audio horror-synth/bass loops (capped at ≤ 6 music voices).

### 8.2 Dual Single-HTML Build in `build.mjs`
Extend `RACE TIME/build.mjs` using the existing build pipeline:
1. Always build `dist/` and the lean portable **`RACE TIME.html`** (enforcing the `< 4,500,000 byte` budget, with zero audio files embedded).
2. If `assets/after-hours/tracks.manifest.json` exists, also emit **`RACE TIME - After Hours.html`** by appending one `<script type="application/octet-stream" id="aac-<id>">base64...</script>` block per track before `</body>` (never inflating `RACE TIME.html` or the main JS bundle).
3. At runtime, `src/audio/radio.ts` resolves audio in priority order: **(a)** User-imported IndexedDB recording -> **(b)** Embedded `#aac-<id>` payload in HTML -> **(c)** Hosted `./assets/after-hours/<file>` (when running via Vite/Netlify) -> **(d)** Procedural Web Audio synth fallback.

### 8.3 Radio Deck UI & Dynamic Race Integration
- **Accessible from:** Hub header ("Now Playing" pill), Pause Menu, and Settings.
- **Modes:** `Game Default` (scene-aware track + energy slice switching: `energy 1` on grid/Pit Road, `energy 2` green-flag racing, `energy 3` during 4× Burnout, Showdown, Boss, or Final Lap!), `Custom Playlist` (plays user's saved queue), `Hybrid` (alternates queue & track themes).
- **Controls:** Play/Pause, Next/Prev, 7 Slice Cue buttons, **Import Folder** (batch-imports `tracks.manifest.json` + audio files into IndexedDB for the lean HTML edition!), independent Music & SFX volume sliders.
- **Audio Priority & Ducking (`src/audio/audio.ts`):** Single shared gesture-unlocked `AudioContext`. Music feeds a dedicated `musicGain` into `master`. Incoming Phantom Pulse warnings, Takedown impacts, and Aftertouch slow-mo immediately duck `musicGain` (-8 dB / low-pass sweep during Aftertouch) and recover smoothly — SFX warnings are **never** quantized or delayed to a music beat. Pause/tab-hide suspends cleanly without replaying stale cues.

---

## 9. Phased Verification & Acceptance Gates

Every phase must pass `npm test`, `npm run build`, and `npm run verify` (automated offline Chrome verification) before moving to the next phase:

| Phase | Required Unit Tests (`tests/*.test.mjs`) | Required Browser / Offline Checks (`tests/verify.mjs`) |
| --- | --- | --- |
| **Phase 1** | Deterministic 120 Hz replay; Takedown detection (Wall Slam, Shunt Dash, Big One chain, Revenge); Hull Break Last-Chance Aftertouch + Mega Man-style Soul Steal persistence/replacement across archetypes & named drivers; Boost 1×–4× cap & hybrid kicks; Stat Patch diminishing returns & spill-on-wreck; 3-piece Legendary Ride assembly & drop-on-wreck; all 10 Cursed Items & counters; Brawl Showdown transitions; chassis-parametric socket contract. | Full 16-car Midnight Brawl playthrough on desktop (`1366×768`) & phone (`844×390`); ≥ 55 fps mobile emulation / ≥ 58 fps desktop; zero console errors; zero external fetches; lean HTML < 4.5 MB; 5 restarts with stable geometry/texture counts. |
| **Phase 2** | `SaveData v1 → v2` migration & malformed JSON resilience; `ModulatorPipeline` clamp invariants; Cursed Circuit 5-heat progression (16-car grid, tightening cutoffs, Heat 5 Boss Hull Bar win/KO paths); mid-run `activeRun` auto-save/resume; all 8 Pit Pacts; 2-slot FIFO queue & `Twin Rack`/`Double Rack` filtering; Chop Shop currency math & offline 8h salvage cap; Blood Moon Heat `0..12` mode filtering & Midnight Encore reset vs. permanent preservation. | Complete end-to-end Cursed Circuit run (Heat 1 → Pit Road reload/resume test → Boss clear → Chop Shop purchase → reload persistence); verified JSON export/import round-trip. |
| **Phase 3** | Studio catalog integrity (unique IDs, valid unlock routes, milestone triggers); unowned preview revert logic; preset save/load; procedural geometry & CanvasTexture disposal guard. | 30 consecutive Driver + Car part swaps & orbit turns in Studio showing zero GPU geometry/texture leaks; screenshots of front/rear/chase views verifying silhouette & custom number readability at phone size (`844×390`). |
| **Phase 4** | Manifest schema parser; slice energy selector; fallback-to-synth on missing/corrupt track; dual-build payload injector & lean HTML size guard. | Offline `file://` verification of both `RACE TIME.html` (synth fallback + IndexedDB folder import mock) and `RACE TIME - After Hours.html` (embedded track decode, ducking on Pulse/Takedown, pause/resume cleanliness). |

---

## 10. Decisions Made & What Is Left to the development team (Builder Freedom)

### Settled Calls (Reviewable by Creator)
- **Full Cup Tour Replacement:** Legacy Cup Tour (real 2025/2026 NASCAR dates, legacy 5 pilots, real driver names) is cleanly replaced by `Midnight Brawl` + `Cursed Circuit` so the entire game shares one cohesive Drive-In Cult-Horror Neon theme and stays lean.
- **Decoupled Driver Passives + Chassis-Parametric Sockets:** Driver Passives are decoupled from Studio visuals (full transmog freedom), Garage Presets save `{ name, driverId, chassisId, studio }`, and Phase 1 defines chassis-parametric mount sockets & decal UVs so all 30+ Car Studio attachments mount cleanly onto all 6 Chassis shapes.
- **Active Shunt Slam + Hybrid Boost Kicks:** Tapping `BRAKE / SHUNT` (`< 0.18 s`) fires an active lateral impulse dash with zero braking (`1.2 s` cooldown); Corner Brake-Charge & Clean Passes grant both an immediate short momentum kick AND Burnout Tank fill (all under the `1.55×` burst clamp).
- **2-Slot FIFO Item Queue:** Hard cap of 2 held items (`Twin Rack` filters `Double Rack` into `Overloaded Rack` in Pit Road), firing FIFO from the single phone `ITEM` trigger (with optional tap-to-swap on the mini rear icon / `Tab` on desktop).
- **Clean Meta-Progression Boundaries:** `Heat Key` permanently unlocks the Blood Moon Modulator panel (`Heat 0..12`, tagged by compatible mode); `Pure Arcade` Brawl disables Chop Shop stat ranks & starting bonus patches while keeping Drivers, Chassis, Studio, and unlocked Arsenal Items active; `Midnight Encore` resets only Chop Shop stat ranks + Scrap while preserving Arsenal Unlocks, `Heat Key`, Drivers, Chassis, and Studio items.
- **Auto-Boost Accessibility Toggle:** Included in Settings (OFF by default) so Dad can optionally play with even simpler phone controls.
- **Stat Patch Diminishing Returns & Speed Safety Clamps:** Capped sustained top speed at `1.42×` (`1.55×` burst) so heavy roguelite builds feel exhilarating without breaking 120 Hz contact sweeps.
- **Aftertouch Determinism:** Implemented via player-local wreck physics & audio/camera FX rather than mutating global world clock, preserving deterministic 120 Hz sim replays.
- **50% Stat Patch Carry-Over Between Circuit Heats:** Keeps roguelite builds escalating smoothly across 5 heats without maxing out on Heat 2.
- **Offline Garage Salvage (8-hour cap):** Mirrors the earlier prototype’s warm "Welcome back!" idle reward loop for daily phone check-ins.

### Explicitly Left to the development team (Builder Discretion)
- Exact CSS layout, neon typography polish, HUD animations, and Drive-In marquee visual styling (as long as touch targets stay ≥ 48×48 CSS px and clear of safe areas).
- Exact numerical tuning constants for individual Chop Shop costs, Pit Bolt prices, Perk percentages, and AI rival names/colors (within the safety clamps and balance gates in §3.2 and §9).
- Exact procedural Web Audio synthesis patches for the lean-edition fallback soundtrack and new item/takedown SFX.
- Internal helper decomposition inside `src/sim/`, `src/render/`, and `src/ui/` as long as the registry boundaries (`src/data/`), `ModulatorPipeline`, `SaveDataV2`, and dual-build `build.mjs` contracts are honored.
