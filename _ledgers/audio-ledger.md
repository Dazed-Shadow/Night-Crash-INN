# Night Crash Inn — Audio ledger

**2026-12-20** · After Hours Radio · 14 live synth themes · 98 cues · No real recordings supplied

## Synth catalog

| ID | Slot | Title | BPM | Scene | Source | Review |
|---|---|---|---|---|---|---|
| synth-menu | menu | Dead Air Drive-In | 100 | Main hub | synth | Listening pending |
| synth-garage | garage | Graveyard Shift | 108 | Studio, Chop Shop and Blood Moon | synth | Listening pending |
| synth-pit-road | pit_road | Midnight Service | 96 | Pit Road between Circuit heats | synth | Listening pending |
| synth-brawl | brawl | Bumper Harvest | 138 | Library and queue only | synth | Listening pending |
| synth-showdown | showdown | Last Lane Standing | 146 | Showdown twist without an active boss | synth | Listening pending |
| synth-boss | boss | King of the Wrecks | 144 | Circuit boss or active Boss Ambush | synth | Listening pending |
| synth-victory | victory | Checkered Dawn | 122 | Results at any finishing position | synth | Listening pending |
| synth-track-daytona | track_daytona | Deadlight 500 | 128 | Daytona Deadlight | synth | Listening pending |
| synth-track-vegas | track_vegas | Snake Eyes | 134 | Vegas Phantom 400 | synth | Listening pending |
| synth-track-talladega | track_talladega | The Long Blacktop | 132 | Talladega Tombstone | synth | Listening pending |
| synth-track-charlotte | track_charlotte | Queen of Spades | 126 | Charlotte Crypt 600 | synth | Listening pending |
| synth-track-indy | track_indy | Brickyard Séance | 124 | Brickyard Banshee | synth | Listening pending |
| synth-track-darlington | track_darlington | Paint the Wall | 136 | Darlington Dread | synth | Listening pending |
| synth-track-bristol | track_bristol | Coffin Bowl | 148 | Bristol Blood Bowl | synth | Listening pending |

The first table is the CSV import list. [Synth scores](../src/audio/synth.ts) follow the [slot list](../src/audio/manifest.ts) in order. Use **ID** for a specific track and **Slot** for its scene binding. Keep the underscores in slot names.

## What Game Default plays

The [game](../src/main.ts) selects 13 of the 14 slots automatically. Both Brawl and Circuit start with the [venue](../src/data/tracks.ts) theme. Adding a recording to `brawl` makes it available in the library and queue. To change the opening music at Daytona, bind the recording to `track_daytona`.

- The hub, Studio, Chop Shop, Blood Moon and Pit Road use energy 1. Every results screen uses `victory` at energy 2.
- During a race, `boss` takes priority over `showdown`, which takes priority over the venue. Countdown uses energy 1. Normal green-flag racing uses 2. A boss, a Showdown twist, the final lap or burning boost with overdrive raises it to 3.
- Each synth cue lasts 32 beats, or `1920 / BPM` seconds. The [radio](../src/audio/radio.ts) cycles through cues 1 and 2 at energy 1, cues 3, 4 and 6 at energy 2, and cues 5 and 7 at energy 3. Shorter cue sheets use the nearest available energy.

**Custom Playlist** plays queued tracks in order. **Hybrid** alternates scene music with the queue. Both follow the scene when the queue has no playable entries. The extra import slot `playlist` keeps a track available for manual selection without assigning it to a game scene.

## Editions and local imports

[Packaging](../build.mjs) keeps `Night Crash Inn.html` free of recorded audio. It supports live synth and local imports. With a supplied `assets/after-hours/tracks.manifest.json` and its files, the build can also embed recordings in `Night Crash Inn - After Hours.html` and copy them to the web distribution for on-demand playback.

In [After Hours Radio](../src/ui/radio.ts), choose **Import Folder**. The [importer](../src/audio/library.ts) checks the entire folder before saving it to IndexedDB on this device. Reimporting an ID updates that entry and preserves unrelated entries. Game Default takes the first match for the slot, with imports ahead of bundled tracks and synth last.

The player decodes the selected recording on demand. If an import fails, it can try a bundled copy with the **same ID**, first embedded and then hosted when online over HTTP or HTTPS. If no copy plays, the synth takes over for that slot. A failed `playlist` entry uses the current scene’s synth.

## Future recording intake

- [ ] Confirm the artist credit, source and permission to use the recording. Give it a stable ID distinct from the synth ID and choose a slot from the table or `playlist`.
- [ ] Supply one `tracks.manifest.json` with a `tracks` array and the nonempty files it references. Include `id`, `slot`, `title`, `artist`, `source`, positive `bpm`, relative `file` and `slices`. Accepted extensions are `.m4a`, `.mp3`, `.ogg` and `.webm`.
- [ ] Give each track one to seven cues. Each needs a unique `index` from 1 to 7, a `label`, nonnegative `startSec`, positive `durationSec` and `energy` of 1, 2 or 3.
- [ ] Check decoding, cue boundaries, levels and gameplay transitions. Record the actual listening decision in [After Hours reviews](after-hours-reviews.md) before choosing a default.
