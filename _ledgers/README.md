# Night Crash Inn · Notion handoff

The repository holds the working Markdown. The maintainer plans to set up the Notion space. This export creates a local snapshot only. No access token or workspace connection is required.

Run `npm run ledgers` in the project folder. Open `reports/Notion/`. The CSV files in `tables/` represent the following databases. Use the source copies in `markdown/` for reading or importing as pages. Links to historical briefs, tests and code resolve in the full repository.

| CSV | Destination | Key to preserve |
|---|---|---|
| project-status.csv | Project Status | Phase ID |
| decisions.csv | _ledger - decision log | DEC number and date |
| backlog.csv | Backlog | Work ID and Decision |
| speedways.csv | _ledger - game registry | Speedway ID and Radio slot |
| modes.csv | Game registry · Modes | Mode ID |
| drivers.csv | Game registry · Drivers | Driver ID and car number as text |
| chassis.csv | Game registry · Chassis | Chassis ID |
| items.csv | Game registry · Power-ups | Item ID |
| soundtrack.csv | After Hours · Treblo | Recording ID and Slot |
| forms.csv | Transformations | Form ID and Cups |
| audio.csv | Synth fallback | Recording ID and Slot |
| reviews.csv | After Hours reviews | Check ID |
| inn.csv | Inn experiments | Idea ID |

## First import

1. Extract the snapshot. Start with Project Status, the decision log and the backlog. Use **ID** as the title or a unique text field in each database. Import the remaining CSVs separately. Preserve driver number **00** as text.
2. Compare counts with **counts.txt**. Spot-check DEC-005 → DEC-012 for the cast change and DEC-032 → INN-01 for the proposed porch. Match backlog **Decision** to **ID** in decisions. Match speedway **Radio slot** to **Slot** in soundtrack and audio. CSV text values do not create database relations.
3. Place the current spec, plan and verification notes near Project Status. Keep early drafts, prompts, personal recordings, browser saves and raw machine logs outside this snapshot.
4. On later updates compare stable IDs before adding rows. Update changed records in place and add only missing IDs. Record any decision made in Notion in the local decision log before exporting again. There is no automatic sync.
