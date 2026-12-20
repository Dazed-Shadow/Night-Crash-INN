# Seven cities for the Cup tour

Environment team · 18 December 2026 · research and design recommendations

## Selection

Use the four races in [NASCAR's Grand Slam](https://www.nascar.com/gallery/nascars-grand-slam-whos-done-it-and-whos-close/) as anchors. Add the Las Vegas spring race for desert color, Talladega in April for drafting on an open horizon, and Bristol in September for tight night racing. These are editorial picks for variety. NASCAR does not supply the ranking used here.

## Track-select data

Each date links to the official Cup **race result** for that edition. Both editions have concluded for all seven races. The table uses NASCAR's local event date, not the article timestamp, qualifying day or a projected date. The race titles match across these two seasons. Use the shared title once above two aligned year columns. Keep year and date together when narrowing the screen.

| Venue city | Track | Cup event | 2025 | 2026 |
|---|---|---|---|---|
| Daytona Beach, FL | Daytona International Speedway | Daytona 500 | [Feb 16](https://www.nascar.com/live-results/nascar-cup-series/daytona-500?section=leaderboard) | [Feb 15](https://www.nascar.com/live-results/nascar-cup-series/2026-daytona-500/?section=results) |
| Las Vegas, NV | Las Vegas Motor Speedway | Pennzoil 400 presented by Jiffy Lube | [Mar 16](https://www.nascar.com/live-results/nascar-cup-series/pennzoil-400) | [Mar 15](https://www.nascar.com/live-results/nascar-cup-series/2026-pennzoil-400/) |
| Lincoln, AL | Talladega Superspeedway | Jack Link’s 500 | [Apr 27](https://www.nascar.com/live-results/nascar-cup-series/jack-links-500/?section=results) | [Apr 26](https://www.nascar.com/live-results/nascar-cup-series/2026-jack-links-500/?section=results) |
| Concord, NC | Charlotte Motor Speedway | Coca-Cola 600 | [May 25](https://www.nascar.com/live-results/nascar-cup-series/coca-cola-600/?section=results) | [May 24](https://www.nascar.com/live-results/nascar-cup-series/2026-coca-cola-600/?section=results) |
| Speedway, IN | Indianapolis Motor Speedway | Brickyard 400 presented by PPG | [Jul 27](https://www.nascar.com/live-results/nascar-cup-series/brickyard-400-presented-by-ppg/?section=leaderboard-race-results1) | [Jul 26](https://www.nascar.com/live-results/nascar-cup-series/2026-brickyard-400-presented-by-ppg/?section=results) |
| Darlington, SC | Darlington Raceway | Cook Out Southern 500 | [Aug 31](https://www.nascar.com/live-results/nascar-cup-series/cook-out-southern-500/) | [Sep 6](https://www.nascar.com/live-results/nascar-cup-series/2026-southern-500/) |
| Bristol, TN | Bristol Motor Speedway | Bass Pro Shops Night Race | [Sep 13](https://www.nascar.com/live-results/nascar-cup-series/bass-pro-shops-night-race/) | [Sep 19](https://www.nascar.com/live-results/nascar-cup-series/2026-bass-pro-shops-night-race/?section=results) |

Use venue addresses for city labels. [Talladega lists Lincoln](https://www.talladegasuperspeedway.com/contact-us/) even though [NASCAR's race recap uses Talladega](https://www.nascar.com/news-media/2026/04/26/cup-series-2026-talladega-spring-race-recap/). [Charlotte lists Concord](https://www.charlottemotorspeedway.com/contact/), [Indianapolis identifies Speedway](https://go.indianapolismotorspeedway.com/PR-Preferences.html), and [Las Vegas uses a Las Vegas address](https://www.lvms.com/about/). This is an address convention, without a claim about municipal boundaries.

The [Charlotte recap](https://www.nascar.com/news-media/2026/05/24/cup-series-2026-charlotte-coca-cola-600-race-recap/) describes rain interrupting racing. Keep the official result date even for weather-affected races. The [Darlington analysis](https://www.nascar.com/news-media/2026/09/06/cup-analysis-bell-pops-the-top-at-darlington/) was published September 7 and refers to Sunday's September 6 event. These labels do not assert a precise checkered-flag timestamp. For future seasons, keep the most recent completed edition primary until the new result posts. Mark any upcoming date as scheduled and never silently advance years.

## Visual brief

Treat each venue as an original arcade interpretation. Exaggerate local silhouettes for readability. The time of day, landmarks and lap geometry below are art direction, with no promise of accurate sight lines or a literal course reconstruction.

| City | First read at speed | A cue to drive by |
|---|---|---|
| Daytona Beach | Turquoise water, staggered beachfront towers, palms and a broad peach sunrise | Long gaps between palms emphasize the final draft stretch. |
| Las Vegas | Plum mountains behind a luminous observation wheel, hotel blades and a violet horizon | Cyan chevrons gather at turn entry. Keep the brightest pink above the cars. |
| Lincoln | A water tower above pine ridges, low hangars, blue haze and camp flags | A wide blank stretch of sky makes a three-wide pack easy to follow. |
| Concord | A sunset skyline with a pointed tower and lit garage blocks | A ribbon of warm pit lights traces the home straight. |
| Speedway | A stepped timing tower, long white roofs and a brick-red industrial district | A brick strip crosses the finish. Save the checker pattern for that line. |
| Darlington | Mill silhouettes, a lattice water tower, red clay and copper dusk | Faded wall stripes compress as the banking rises. Avoid bright wall paint that resembles a boost. |
| Bristol | Deep indigo ridges, terraced arena lights and a suspended scoreboard | Floodlight pylons sweep past closely to sell a tight, fast bowl. Avoid strobing. |

## Integration and checks

- Show full venue and event names together with both dates in the selected track detail. A compact navigator may use shorter labels. Prefer plain text for historical names and original signage in the racing world. Put the game's lap count beside the Start button to distinguish it from numbers in race titles.
- Use the same seeded horizon artwork in track selection and in the distance layer. Keep that layer aligned to world heading. Give nearby structures parallax using merged geometry. Generate textures only when entering a venue, dispose of replaced GPU resources, and prevent visual randomness from consuming the race seed.
- Existing grandstands in `src/render/trackMesh.ts` use fixed distance samples. Derive their positions from lap fractions or segment lengths for different courses. Leave a clear sight line to at least one signature feature on each start grid. Check both cameras and the lowest quality level.
- Keep all graphics local. No remote tile requests, downloaded sponsor art or seven large panorama files. Preserve the existing 5,000,000-byte limit and profile the heaviest environment at 844 × 390 with CPU throttling before claiming it meets performance goals.
- Reject a pure palette swap. In a label-free screenshot, silhouette plus one trackside cue should identify each stop. Reject seven full urban street circuits for this pass because the current sim assumes oval turns. Exclude one-off venues that cannot show two comparable results. [NASCAR's 2026 schedule announcement](https://www.nascar.com/news-media/2025/08/20/nascar-releases-2026-schedule-adding-chicagoland-and-shifting-all-star-to-dover/) explains changes including Chicagoland's return.
- Audit all 14 displayed dates against the table. Test Darlington's month change explicitly. Select, race, restart and return through all seven venues twice. Check that the horizon, track geometry, save key and displayed event agree, with no accumulation of stale scenes or textures.
