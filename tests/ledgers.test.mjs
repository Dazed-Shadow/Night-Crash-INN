import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { csv, snapshot, parseTables } from '../scripts/export-ledgers.mjs'
import { TRACKS, SKILL_LABELS } from '../src/data/tracks.ts'
import { THEMES } from '../src/audio/synth.ts'
import { DRIVERS } from '../src/data/drivers.ts'
import { CHASSIS } from '../src/data/chassis.ts'
import { FORMS } from '../src/data/forms.ts'
import { ITEMS } from '../src/data/items.ts'

test('game and audio ledgers match the playable catalog', () => {
  const { tables } = snapshot()
  const compare = (key, expected, columns) => {
    const actual = tables[key].slice(1).map(row => columns.map(index => row[index]))
    assert.deepEqual(actual.sort(), expected.sort(), key)
  }
  compare('speedways', TRACKS.map(t => [t.id, t.venue, String(t.track.laps), SKILL_LABELS[t.id], 'track_' + t.id]), [0,1,2,3,5])
  compare('audio', THEMES.map(t => [t.id, t.slot, t.title, String(t.bpm)]), [0,1,2,3])
  compare('drivers', DRIVERS.map(d => [d.id, d.name, String(d.number).padStart(2, '0')]), [0,1,2])
  compare('chassis', CHASSIS.map(c => [c.id, c.name]), [0,1])
  compare('forms', FORMS.map(f => [f.id, f.name, String(f.cup), f.alt.name]), [0,1,3,6])
  assert.equal(tables.soundtrack.length-1,26)
  compare('items', ITEMS.map(i => [i.id, i.name]), [0,1])
})

test('ledger export rejects duplicate IDs and shifted columns, preserves CSV punctuation', () => {
  const header = '| ID | Name |\n|---|---|\n'
  assert.throws(() => parseTables(header + '| one | A |\n| one | B |', 'demo'), /repeated ID/)
  assert.throws(() => parseTables(header + '| one | A | B |', 'demo'), /column count/)
  const [rows] = parseTables(header + '| one | [A, "B"](file.md) |', 'demo')
  assert.equal(csv(rows), '"ID","Name"\r\n"one","A, ""B"""\r\n')
})
