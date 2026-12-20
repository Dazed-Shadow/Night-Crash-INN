# Night Crash Inn · Sound effects review

## 2026-12-20 · Pass 1 · Event audit

The previous mix used one pair of detuned saws for every chassis. The gearbox already sent rev drops. The tire and wall shared one band of noise, with only the level changing. The contact code reported wall strikes and the combat system reported detailed pocket, launch, hit and form events. The mixer skipped several of those events, including the transformation itself. A generic pickup sweep gave no clue about what went into the pocket.

Listen for four things in the next build. Can a driver hear load and gear changes, tell a shove from a wreck, recognize a power before it hits and distinguish a base transformation from its variant? Keep the existing music selection, crossfades, separate volume controls, warning priority and wreck recovery. Test the original Treblo mix as well as the small offline edition. No change to the source recordings.

## Pass 2 · Give each action a sound

Created short mono effects at 24 kHz. A click and two notes identify a pocket pickup. Nitro has a jet, Shield rings, Pulse sweeps three times, Slick bubbles, Bomb has a quickening fuse, Hook rattles, Magnet winds up, Spikes clatter three times, Scythe whistles and Thunder crackles. A separate impact follows a successful attack. Chip tones are tied to the six stats.

All seven shifts start with a latch. Listen for a rocket climb, armor locks, ghost voices, a bell sequence, electric arcs, a lantern chime or a gravity dive. Alternate forms add a quick double flash in sound and change how the phrase ends. Each layered clip uses one playback voice. Next check which of these should cut through a crowded pack.

## Pass 3 · Traffic and first mix

The car now uses an eight-pulse exhaust waveform, a separate gear tone and a shared noise loop for flutter, slide and wall grind. Each chassis has its own pitch, filter and gearing. The existing rev drops are preserved. Kept the four-voice budget for transient sounds, with lower priority for nearby rivals. Repeated reports of the same impact now share a cue. The original tests assumed duplicate crashes filled the mixer. The updated tests use four different impacts for preemption and check that ten simultaneous identical crashes produce one sound.

Rendered 32-second Chrome Web Audio scenes over Infused Racer at 70% music, Streets of Shakes at 100% music and a dry pass. Peaks measured 0.617, 0.589 and 0.598 on the first run, below full scale. In the mono preview the short pocket and launch sounds stood apart. The steady engine could use more texture. Review also caught a missing distant Thunder alert, a second bomb impact, a stale scrape after a spin and a delayed form release after muting. Retest after fixes.

## Pass 4 · Fixes and verification

Added turbulence to the combustion pulses and trimmed louder engines. In isolated Chrome renders at 24, 44.1 and 48 kHz the six chassis measured 0.061–0.064 RMS at redline before master gain. Wall grinding stops when spinning or respawning. Sound suspension clears the previous form. The fourth chip now signals readiness once, including when a driver collects several chips in one frame.

Midnight Thunder now warns a player who is in the top seven at launch even when the attacker is outside 30 metres. The strike still resolves against positions one second later. A bomb with a direct victim no longer adds a duplicate detonation. A player’s own bomb has a fuse sound without a false incoming warning. A brief dip in music under the local form change preserves the song and never overrides a stronger warning. The radio crossfade test originally picked up the new engine filters. It now measures only the two radio decks. Both 2.5-second fades passed.

The second 32-second mix check measured peaks of 0.614 with Infused Racer, 0.553 with Streets of Shakes and 0.558 with music disabled. Small differences between runs come from motor noise. These are sample peaks, not a listening verdict on hardware. The 61 cached effects together require 3,024,288 bytes of mono PCM if every cue plays. Neither synth patches nor recordings changed.

### Audition guide

Run `npm run build`, then `npm run verify:sound`. The Chrome offline renderer uses the same motor, effect routing, filters, master and volume stages as a race. It replaces the radio transport with a fixed excerpt starting at 32 seconds. The three WAVs in `reports/` cover the same scripted actions.

- From 0 to 6.5 seconds, listen for the gears, tap, slide, rail, shunt and wreck.
- From 6.5 to 17.5 seconds, each pickup leads into its launch, in the order shown in the item guide.
- From 17.5 to 26.2 seconds, compare a full bank, Comet, Juggernaut, Specter, Hex, Tempest, Revenant and Eclipse.
- The last seconds include form release, an incoming Pulse, a block, all six engine tones and a warning during overlapping impacts.

The local Sound Check companion also plays individual cues over either track. Its controls are independent of the game save. In the game, open After Hours Radio to adjust Music and SFX separately.

## Pass 5 · Game checks and next drive

The build passed type checking and 246 unit tests. The offline game tests matched played samples from the portable HTML to the Magnet launch and the exact form selected by touch and keyboard. The full edition kept all 26 recordings and the same song through green. The standalone, desktop, flow, portrait and Circuit checks passed. After correcting the radio test probe, the radio and performance suites passed separately. Chrome averaged 59.9 fps on desktop and 58.3 fps at 844 × 390 with fourfold CPU throttling. These are emulated conditions on a desktop GPU. A final engine adjustment gives a practice car's displayed chassis priority over its default loadout.

On the next physical drive, try the default 100% SFX and 70% music at a comfortable device level. Try to name a power from the pocket sound. Listen for a threatened Thunder strike while drafting. Compare the warning, base form, alternate form and engine over a full race on both speakers and headphones. Record any missed cue or tiring frequency in SOUND-03. No human or physical-device sign-off yet.
