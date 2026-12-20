import { mkdirSync, readFileSync, writeFileSync, existsSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { strict as assert } from 'node:assert'

const root = fileURLToPath(new URL('../', import.meta.url))
const documents = {
  'PLAN.md': ['project-status'],
  '_ledgers/decision-log.md': ['decisions'],
  '_ledgers/backlog.md': ['backlog'],
  '_ledgers/nci-game-ledger.md': ['speedways', 'modes', 'drivers', 'chassis', 'items'],
  '_ledgers/audio-ledger.md': ['audio'],
  '_ledgers/treblo.md': ['soundtrack'],
  '_ledgers/forms.md': ['forms'],
  '_ledgers/after-hours-reviews.md': ['reviews'],
  '_ledgers/inn-ledger.md': ['inn'],
  'spec.md': [],
  'README.md': [],
  'docs/playtest/night-crash-inn.md': [],
  'docs/playtest/haunted-grounds.md': [],
  'docs/playtest/transformations.md': [],
  'docs/playtest/sound-effects.md': [],
  '_ledgers/README.md': [],
}

function cells(line) {
  return line.trim().slice(1, -1).split('|').map(value => value.trim()
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1').replaceAll('`', ''))
}

// The project uses one row per line. Reject unmatched cells instead of shifting columns.
export function parseTables(markdown, file) {
  const groups = markdown.replaceAll('\r', '').match(/(?:^\|[^\n]+\|[ \t]*(?:\n|$))+/gm) ?? []
  return groups.map(group => {
    const [headers, divider, ...rows] = group.trim().split('\n').map(cells)
    assert.equal(headers[0], 'ID', file + ' needs stable IDs')
    assert.equal(new Set(headers).size, headers.length, file + ' repeats a header')
    assert.ok(divider?.length === headers.length && divider.every(cell => /^:?-{3,}:?$/.test(cell)), file + ' divider')
    assert.ok(rows.length, file + ' has no rows')
    const seen = new Set()
    for (const row of rows) {
      assert.equal(row.length, headers.length, file + ' column count for ' + row[0])
      assert.ok(row[0] && !seen.has(row[0]), file + ' invalid or repeated ID ' + row[0])
      seen.add(row[0])
    }
    return [headers, ...rows]
  })
}

export function snapshot() {
  const markdown = {}
  const tables = {}
  for (const [file, names] of Object.entries(documents)) {
    const content = readFileSync(join(root, file), 'utf8').replace(/^\uFEFF/, '')
    markdown[file] = content
    if (!names.length) continue
    const parsed = parseTables(content, file)
    assert.equal(parsed.length, names.length, file + ' unexpected table count')
    names.forEach((name, index) => { tables[name] = parsed[index] })
  }
  const decisions = new Set()
  for (const [id, , , , , , , reference] of tables.decisions.slice(1)) {
    assert.ok(reference && existsSync(join(root, reference)), id + ' missing reference ' + reference)
    decisions.add(id)
  }
  for (const [id, , , , , , decision] of tables.backlog.slice(1)) {
    assert.ok(decisions.has(decision), id + ' unknown decision ' + decision)
  }
  const slots = new Set(tables.audio.slice(1).map(row => row[1]))
  for (const [id, , , , , slot] of tables.speedways.slice(1)) {
    assert.ok(slots.has(slot), id + ' missing radio slot ' + slot)
  }
  return { markdown, tables }
}

export function csv(rows) {
  return rows.map(row => row.map(cell => '"' + cell.replaceAll('"', '""') + '"').join(',')).join('\r\n') + '\r\n'
}

export function exportLedgers(output) {
  const { markdown, tables } = snapshot()
  function write(path, contents) {
    const target = join(output, path)
    mkdirSync(dirname(target), { recursive: true })
    writeFileSync(target, contents)
  }
  const counts = []
  for (const [name, rows] of Object.entries(tables)) {
    write('tables/' + name + '.csv', csv(rows))
    counts.push(name + '.csv  ' + (rows.length - 1))
  }
  for (const [name, contents] of Object.entries(markdown)) write('markdown/' + name, contents)
  write('README.md', markdown['_ledgers/README.md'])
  write('counts.txt', counts.join('\n') + '\n')
  return counts
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  console.log(exportLedgers(join(root, 'reports', 'Notion')).join('\n'))
}
