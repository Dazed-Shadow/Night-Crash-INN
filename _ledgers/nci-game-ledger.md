# Night Crash Inn (NCI) — Game Ledger

2026-12-20 · Stock-car racing registry

## 1. Speedways

[NCI-18 · Daytona Deadlight](../docs/playtest/daytona-deadlight.md) adds Section 17, the crooked sign and the motor lodge to the Generation II home straight. The section is scenery outside the right wall. The seven courses retain their IDs, racing surfaces, mechanics, routes and radio slots.

[NCI-19 · Daytona After Dark](../docs/playtest/daytona-after-dark.md) populates that stand and adds window performances within the lodge. The activity follows the race clock. It has no collision, reward, sound cue or effect on Phantom Slipstream.

[NCI-20 · Daytona Full Moon](../docs/playtest/daytona-full-moon.md) extends Daytona to 57 seating sections, adding a timing tower, lighthouse, wreck, midway, chapel and lantern grove. The lagoon gains palm islands and the outer shore gains hotels. The other six venues retain their scenery.

[NCI-21 · Vegas Phantom 400](../docs/playtest/vegas-phantom-400.md) adds 41 stepped sections, six roadside landmarks and animated lighting. Both Roulette Gate pairs retain their positions, colors and rules. The Vegas ID, skill goal, lap count and radio slot stay the same.

[NCI-22 · Bristol Blood Bowl](../docs/playtest/bristol-blood-bowl.md) adds 56 stepped sections, a suspended screen, five landmarks and an infield service road. The three gates, five Brawl laps, three-takedown goal, contact rewards and radio slot stay the same.

[NCI-23 · Charlotte Crypt 600](../docs/playtest/charlotte-crypt-600.md) adds 38 seating sections, six landmarks and lap lighting. The existing Midnight Shift progression drives scenery in both modes. The Charlotte ID, gate positions, six-patch goal, speed and Scrap bonuses, patch counts and radio slot stay the same.

[NCI-24 · Talladega Tombstone](../docs/playtest/talladega-tombstone.md) adds 54 animated seating sections, a rebuilt water tower, a pine cemetery and six roadside landmarks. The wheel and grandstand lights use the existing best chain. The Talladega ID, four Brawl laps, three gates, two-takedown chain goal, wider wrecks and radio slot stay the same.

[NCI-25 · Brickyard Banshee](../docs/playtest/brickyard-banshee.md) adds 54 grandstand sections, six landmarks, the pagoda and pylon. The first successful crossing lights all five panels. [NCI-26 · Darlington Dread](../docs/playtest/darlington-dread.md) adds 27 sections, six landmarks and Dread Mill. Five lamps count completed seconds on the stripe. Both preserve the existing layouts, skill rules, gate positions and radio slots.

[NCI-27 · Pocket powers](../docs/playtest/arsenal.md) adds a model for the first item in the queue, close-range bomb and spike models and distinct outlines for flight and outcome cues. The ten IDs, ammunition rules, alternate actions and outcome events are unchanged. NCI-28 covers the [transformation shells](forms.md).

[NCI-29 · Pickup visibility](../docs/playtest/pickup-visibility.md) adds a direction and distance above the road for the nearest gate. Vegas distinguishes Safe and Risk. Nearby chips and other collectibles have bounded screen sizes. The same gate stations, 2.1 m lateral reach, visit rules, drops and hazard footprints apply in both modes. Only the local study includes the notes panel.

Laps include the Midnight Brawl Showdown. A finish earns one star, meeting the skill goal earns two and winning earns three. The table uses the [speedway IDs and skill labels](../src/data/tracks.ts), [race checks](../src/race/race.ts) and [radio slots](../src/audio/manifest.ts).

| ID | Speedway | Laps | Skill | Mechanic | Radio slot | Status | Source |
|---|---|---:|---|---|---|---|---|
| daytona | Daytona Deadlight | 4 | Slingshot twice | Phantom Slipstream · Draft builds 35% faster | track_daytona | Built | ../src/data/tracks.ts |
| vegas | Vegas Phantom 400 | 5 | Drive through 3 gates | Roulette Gates · Cyan gives one patch. Crimson gives two or springs a trap | track_vegas | Built | ../src/data/tracks.ts |
| talladega | Talladega Tombstone | 4 | Chain 2 takedowns | The Big One · Spinning wrecks can hit rivals across a 50% wider area | track_talladega | Built | ../src/data/tracks.ts |
| charlotte | Charlotte Crypt 600 | 5 | Collect 6 stat patches | Midnight Shift · Each lap raises top speed and Scrap rewards and adds four patches | track_charlotte | Built | ../src/data/tracks.ts |
| indy | Brickyard Banshee | 4 | Boost or shunt over the bricks | Cursed Bricks · Cross the line boosting or shunting for Scrap and a 25% boost refill | track_indy | Built | ../src/data/tracks.ts |
| darlington | Darlington Dread | 5 | Ride the outside stripe for 5 s | Darlington Stripe · Stay within 0.7 m of the outside wall in turns without touching it to charge boost | track_darlington | Built | ../src/data/tracks.ts |
| bristol | Bristol Blood Bowl | 5 | Land 3 takedowns | Bump-and-Run Coliseum · Shunts and wall slams earn double Scrap and extra boost | track_bristol | Built | ../src/data/tracks.ts |

## 2. Modes

[NCI-37 · Netlify preparation](../docs/playtest/netlify.md) separates the branch playtest from the private Family Edition. The public web build includes the local notebook. The family package includes the portrait and all three Double Features. Each origin has separate browser storage.

[NCI-36 · Two more Double Features](../docs/playtest/second-bill.md) expands the private cinema to three films. The key pairs Christine with Cursed Circuit. The bell pairs Psycho with Night Inn. Each has a separate discovery flag, framed print and short. The eight Grounds caches and race rewards are unchanged.

[NCI-35 · Interactive keepsakes](../docs/playtest/keepsakes.md) adds a menu portrait in the private study, a folding letter, an engine preview, a Crypt ticket and a projector in the Inn. The first Double Feature remains the only movie pairing.

[NCI-34 · Dad’s Double Feature](../docs/playtest/double-feature.md) changes two places in the private study. Night Inn offers one film at the Crypt and a framed display on return. Midnight Brawl can pair that print with The Last Slip after discovery. The same countdown and track choices apply.

[NCI-33 · Family welcome](../docs/playtest/welcome.md) opens before the lobby. Midnight Brawl shows Pit Grim in The Last Slip. Cursed Circuit shows Carrie Clutch and the key to room 13. Night Inn shows Jack O'Apex at the desk. Holding an arrival keeps its destination waiting. Progression, race rules and track choices stay unchanged.

[NCI-32 · Bristol follow-up](../docs/playtest/bristol-contact.md) applies to both modes. Tap either Shunt direction or steer and press Q. A missed lunge costs extra speed. Pressed doors exchange speed and scrub under load. A successful player Aftertouch holds the rival in view. All seven form pairs have distinct activation effects on the banking. Bristol practice uses a disposable profile.

[NCI-31 · Driving feel and Aftertouch](../docs/playtest/driving-feel.md) applies in both modes. The player’s wreck slows the whole local race briefly and shows reachable lanes. Only the separate offline practice file offers fixed approaches and blind passes. The seven venues, drivers, cars, perk values and AI rules are unchanged.

[NCI-30 · Gameplay review](../docs/playtest/gameplay-review.md) records Brawl and Circuit proposals under PLAY-02 and PLAY-03. The seven speedways, mode rules, progression and power catalog below remain the playable baseline.

| ID | Mode | Race format | Rules |
|---|---|---|---|
| brawl | [Midnight Brawl](../src/meta/brawl.ts) | One speedway, a midrace event and a final Showdown | Garage Loaded applies Chop Shop ranks and starting bonuses. Pure Arcade removes ranks and starting patches while retaining the driver, chassis and unlocked items. |
| circuit | [Cursed Circuit](../src/meta/run.ts) | Five heats of 2, 3, 3, 3 and 4 laps | Finish in the top 12, 9, 6 and 4, then beat the boss to the line or break its hull. Pit Road carries over hull, perks and half the patches. |

The Heat Key unlocks [Blood Moon modifiers](../src/data/modulators.ts) for both modes. Midnight Overtime adds a Showdown lap to each Circuit heat.

## 3. Drivers

VIS-07 updates the shared [driver geometry](../src/render/pilot.ts) for all eight identities, including the helmet profiles, rear silhouettes, shoulder trim and seats. The rotating display uses roster gear. In play, equipped Studio items still take precedence. Driver IDs, numbers, powers, progression and the separate illustrated portraits are unchanged.

The [driver roster](../src/data/drivers.ts) includes eight selectable drivers and 15 AI rivals. The [16-car grid](../src/race/race.ts) uses rival slots for bosses.

| ID | Driver | No. | Passive | Unlock |
|---|---|---|---|---|
| jason-vance | Camp Vance | 13 | Relentless Shunt · 20% more knockback and a longer Wall Slam window | Starter |
| carrie-clutch | Carrie Clutch | 52 | Final Girl · Shield and 10% more speed on the final lap | Starter |
| jack-lantern | Jack O'Apex | 31 | Trick or Treat · A patch at each gate and better rare item odds | Finish 3 Brawls or pay 150 Screams |
| count-apex | Count Apex | 66 | Night Siphon · Steal speed while drafting and heal 10% hull per takedown | 15 takedowns or 250 Screams |
| stitch-rev | Stitch Rev | 99 | Overcharged · Charge 25% faster and zap rivals at Tier 2 | 25 turn boosts or 300 Screams |
| sawtooth-bubba | Sawtooth Bubba | 77 | Scrapyard King · 30% more Scrap and stronger side grinds | Clear a Cursed Circuit or pay 350 Screams |
| pit-grim | Pit Grim | 00 | Soul Harvest · Spill two extra patches and extend Aftertouch by 50% | 5 Aftertouch KOs or 500 Screams |
| baron-phantom | Baron Phantom | 44 | Phase Shift · Ignore wrecks and traps for 2.5 s on 4× ignition | Clear Blood Moon Heat 3 or higher |

## 4. Chassis

[Chassis data](../src/data/chassis.ts) sets the base values for [car stats](../src/sim/modulators.ts).

[NCI-17 · Generation II](../docs/playtest/phantom-coupe.md) replaces the Phantom Coupe body in the local study. Classic Stock retains its NCI-14 shell as the control. The [NCI-15 silhouette experiment](../docs/playtest/body-prototypes.md) is retired. Six empty accent mounts await review under VIS-03. Chassis IDs, unlocks and driving stats remain unchanged.

| ID | Chassis | Handling and performance | Unlock |
|---|---|---|---|
| classic-stock | Classic Stock | Balanced baseline | Starter |
| hearse-bruiser | Hearse Bruiser | +35% mass and shunt, +40% hull, −5% steering | 150 Screams |
| phantom-coupe | Phantom Coupe | +12% draft, +5% speed, −20% hull, −15% mass | 200 Screams |
| rat-rod | Short-Track Rat-Rod | +30% charge, better corner grip, −4% top speed | 250 Screams |
| cursed-interceptor | Cursed Interceptor | +30% boost fill, double tank capacity, 20% faster drain | 350 Screams |
| grave-rig | Grave-Rig Monster | Ignores apron drag, oil and spikes. Wider body and 15% less acceleration | 2 Midnight Trophies |

## 5. Items and alt fire

Press **E** to fire or **X** for the four alternate actions. Pulse and Hook stay in the rack if they cannot [lock onto a target](../src/sim/targeting.ts). Values below use base [item power](../src/sim/arsenal.ts).

| ID | Item | Primary fire | Alt fire | Access |
|---|---|---|---|---|
| nitro | Nitro Skull | Gain 6 m/s and ram boost for 1.5 s | — | Starter |
| shield | Wraith Shield | Block one hit or reflect a Pulse within 3.5 s | — | Starter |
| pulse | Phantom Pulse | Fire at a rival 6–40 m ahead in your lane | Fire back at a rival 6–40 m behind in your lane | Starter |
| oil | Oil & Blood Slick | Drop a slick lasting up to 18 s | — | Starter |
| bomb | Pumpkin Bomb | Launch 22 m ahead | Drop a mine 4 m behind. Brake plus primary fire also works | Starter |
| hook | Chain Hook | Reel toward a rival 1–38 m ahead | Slow a chaser 1–24 m behind and within 3 m laterally. Cut their boost | Starter |
| magnet | Magnet Vortex | Pull in loose loot within 14 m for 5 s | — | Arsenal 1 or Scrap Yard |
| spikes | Grave Spikes | Trail three strips that damage hull and cut boost | Lay a wide row of three strips 8 m behind | Arsenal 2 or Bone Orchard |
| scythe | Reaper Scythe | Deploy side blades for 4.5 s | — | Arsenal 3 or Reaper Mill |
| thunder | Midnight Thunder | Strike rivals in the top seven and fill at least two tanks | — | Arsenal 4 or Storm Station |

[Arsenal Unlocks](../src/data/chopshop.ts) adds remaining items in [roster order](../src/data/items.ts), skipping any found on the Grounds. Opening a cache for an owned part is free. Any unlocked item can start on the grid except Midnight Thunder, which only drops at gates in positions 11–16. Blood Draft replaces a starting Shield with Nitro.

## 6. Studio and progression

- [Studio](../src/ui/studio.ts) handles car styling, driver portraits, rewards and GIF export. Each of the six [presets](../src/data/studio.ts) saves a driver, chassis and owned styling.
- [Race results](../src/meta/run.ts) update speedway records and payouts. Spend Pit Bolts on Pit Road, Scrap on upgrades and Screams on unlocks. [Encore](../src/meta/economy.ts) grants a Spectral Star for each five lifetime trophies and resets Scrap and Chop Shop ranks.
- The [local save](../src/core/storage.ts) stores records, unlocks, presets and the active Circuit checkpoint.
