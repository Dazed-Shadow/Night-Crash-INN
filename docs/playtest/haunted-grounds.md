# Night Crash Inn · First night on the Grounds

December 20, 2026 · Local offline editions on Chrome. See the [current spec](../../spec.md) and [decision log](../../_ledgers/decision-log.md) for DEC-035 through DEC-038.

## A short first visit

From a fresh profile, open the purple Night Inn poster. Search the porch and put on the welcome mask. Use the map or walk to Wisp Well. Catch three wisps, open the Scrap Yard and choose Magnet Vortex for the grid. Build the Paint Booth at Motor Lodge and enter the gallery. Pick Ice and Outrun, save the car and download a photo. After those two purchases the fresh profile has 100 Scrap, one Ember, two finds and three open bays.

Return to Brawl and use the magnet. Look for the symbol leaving the pocket, the field around your car and the incoming loot. Finish, check the result and return to the well. Try the same car and weapon in Circuit. A Circuit already underway keeps its driver and chassis.

## Local checks

- Both lean entry files are identical at 1,069,529 bytes. The [browser suites](../../tests/verify.mjs) covered offline start, restarts, steering, gestures, orientation, pause, portrait, GIF, Brawl, five accelerated Circuit heats, Pit Road reload, shop, save transfer, radio and frame rate. The lean build reached green in 4.85 seconds. The desktop run averaged 60.0 fps at 1440 × 900. The 844 × 390 emulation with 4× CPU throttling averaged 59.6 fps. Each sample covered 30 seconds on the computer’s GPU.
- The local After Hours file is 84,808,176 bytes. All 26 recordings decoded in Chrome and FFmpeg. Total time is 65 minutes 23 seconds including a separate reward cue. The source WAV checksums matched before and after preparation. The soundtrack edition averaged 59.9 fps on the desktop viewport and 59.4 fps on the throttled phone viewport in separate 30-second samples. Actual handset performance and the listening experience remain unverified.
- The [After Hours test](../../tests/inn-offline.mjs) used offline touch emulation at 844 × 390. It checked lobby and Grounds selections, non-silent song buffers, one start across the green flag, the queue and next control. It completed the first visit, downloaded a 2160 × 1440 PNG, used the item in Brawl, advanced to results and restored the profile on reload. No external requests or browser errors were detected.
- The Grounds and garage were checked at 667 × 375, 844 × 390 and 1366 × 768. Visual checks included the porch, cache reveal, equipped mask, map, an upgraded garage, HUD pocket, car effects and exported art.
- All 228 automated tests passed. [Item tests](../../tests/power-fx.test.mjs) cover ten silhouettes, successful use, unsuccessful locks, reflected hits, victim identity, shields, traps, Thunder and pickup capacity. [Grounds tests](../../tests/grounds.test.mjs) and [garage tests](../../tests/gallery.test.mjs) cover older profiles, existing presets, both modes, Ember payment, duplicates, expansion limits and Studio paint.

## Next playtest

Observe a real phone user from the lobby through the well and back to traffic. Record the first missed action and whether the user can identify a threat and its outcome without instruction. Compare the large file with an imported folder on the same phone. Listen for warnings during boost and final laps on headphones and speakers. Record any stutter, thermal slowdown or restart after switching apps. The [backlog](../../_ledgers/backlog.md) keeps these reviews open.
