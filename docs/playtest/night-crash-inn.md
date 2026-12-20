# Night Crash Inn · Local verification

December 20, 2026 · Windows, Chrome, Intel graphics through Direct3D 11. The [earlier report](midnight-circuit.md) covers the driving changes before the rename.

## Build and compatibility

All 212 automated tests passed, including the ledger comparisons against game content. The TypeScript check and build passed. The seven browser suites below completed successfully.

The lean build measured **984,684 bytes** against the 4,500,000-byte limit. `Night Crash Inn.html` and `RACE TIME.html` matched byte for byte. Their SHA-256 was `3ED5C5C87E2B8A0C04C2CE671107B55B9361B59ADC0B0937B1F0F089FB666DE7`. The old path, save keys and audio database remain available. Browser storage may vary by file path. Use the [backup instructions](../../README.md) for an existing profile.

## Browser verification

| Check | Observed result |
|---|---|
| Standalone | Reached green in 6.165 s offline. Five seconds of driving produced zero external requests and zero errors. |
| Desktop | Five restarts held 29 geometries and 19 textures. Daytona Boss Ambush finished P12. |
| Landscape touch | Thirty part swaps and orbits held 14 geometries and 6 textures. Multi-touch shunt, held charge, rotation, simulated background pause and resume passed. Daytona Derby finished P8. |
| Portrait | Locked previews, pose and background persistence, animated GIF frames, timing tower and live animation passed. |
| Circuit | The simulated five heats finished P1, P1, P1, P2 and P2. Confirmed Pit Road reload, boss clear, shop purchase and backup restoration. |
| After Hours | Generated samples exercised lean, imported and embedded playback, overrides, corrupt fallback, transport and layout. [Listening](../../_ledgers/after-hours-reviews.md) is still pending. |
| Performance | Both 30-second green-flag samples passed at quality 0. See measurements below. |

| Viewport | CPU | Frames | Average | Minimum required | 95th percentile frame |
|---|---|---:|---:|---:|---:|
| 1440 × 900 | Desktop | 1,801 | 60.0 fps | 58 fps | 16.8 ms |
| 844 × 390 | Emulated phone, 4× throttle | 1,788 | 59.5 fps | 55 fps | 16.8 ms |

Reproduce with `npm test`, `npm run build` and `npm run verify`. The local browser log is `reports/night-crash-inn.log`. The browser harness accelerates longer race checks. Performance sampling runs in real time.

## Still to test

[Backlog G1](../../_ledgers/backlog.md) needs a physical phone for reach, tilt, interruptions and sustained frame rate. Ask the driver to describe the weight transfer after the first overtake before explaining the controls. Record the difference between the two chassis in DRIVE-01. Real music and the player's existing save were not used in automated checks.
