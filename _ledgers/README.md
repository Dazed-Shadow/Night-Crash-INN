# Night Crash Inn · Ledger workflow

The repository keeps the versioned record of the game. The private Notion project holds working plans, observations and the playable catalog. DEC-047 makes reconciliation part of each development checkpoint. A session performs these updates explicitly. There is no background sync.

## During an iteration

1. Confirm the Notion plugin reports the **NIGHT CRASH INN** workspace and can fetch the expected private **Night Crash Inn** home. Use the workspace and page IDs in the maintainer's private handoff. Follow the home's links to the databases and check their schemas. A connection label or a database title alone is insufficient.
2. Read the relevant rows before editing. Keep ideas in Brainstorm Session and observations in Playtest notebook. Carry agreed decisions and reproducible observations into Markdown with their IDs, excluding private details. Preserve dated evidence and distinguish proposals, implementation, publication and actual device tests.
3. Update [Project status](../PLAN.md), the [backlog](backlog.md), the [decision log](decision-log.md) and affected catalogs as appropriate. Run `npm run ledgers` to validate IDs and references. The local snapshot in `reports/Notion/` is for comparison and recovery. This command makes no network writes.
4. Match by **database and exact ID**. Compare fields against the previous checkpoint and account for display differences such as dates or `#00`. Leave unchanged rows alone. Update only the intended properties on a unique match. Create a missing row only after a complete lookup. Keep curated titles, page bodies, comments, playtest notes and unrelated edits. Flag duplicate IDs, ID collisions or conflicting edits for review. Never delete extra records or overwrite a table to make counts agree.
5. Read back each change and report what was updated, added, skipped or blocked. If a write times out, recheck the ID before retrying. If the target workspace is unavailable, keep a dated list of pending IDs and fields in ignored `reports/` and reconcile at the next opportunity. Keep any private handoff separate from the generated snapshot. No repeat ZIP import is needed.

## Table map

| CSV | Destination | Key to preserve |
|---|---|---|
| project-status.csv | Project status | Phase ID |
| decisions.csv | Decision log | DEC number and date |
| backlog.csv | Backlog | Work ID and Decision |
| speedways.csv | Game registry · Speedways | Speedway ID and Radio slot |
| modes.csv | Game registry · Race modes | Mode ID |
| drivers.csv | Game registry · Drivers | Driver ID and car number as text |
| chassis.csv | Game registry · Chassis | Chassis ID |
| items.csv | Game registry · Power-ups | Item ID |
| soundtrack.csv | After Hours · Treblo recordings | Recording ID and Slot |
| forms.csv | Game registry · Transformations | Form ID and Cups |
| audio.csv | After Hours · Synth themes | Recording ID and Slot |
| reviews.csv | After Hours · Audio reviews | Check ID |
| inn.csv | Game registry · Inn experiments | Idea ID |

## Verified starting point

On 20 December 2026 the NCI-14 import contained 14 documents and 192 records across 13 databases, including 46 decisions and 23 backlog entries. DOC-01 and NCI-09 record that check. Counts will grow. The imported references are text. Check each backlog **Decision** against the decision **ID**, and each speedway **Radio slot** against **Slot** in both music catalogs. Keep driver numbers as text.
