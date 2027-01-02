// Doppelte Ticket- und ADR-Nummern zwischen Branches (native-pull-requests/39).
// Von Hand: node --test .minimap/checks/nummern-kollision.test.mjs
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { findCollisions, numberKey, report } from './nummern-kollision.mjs'

const old = '.scratch/git/issues/04-alt.md'
const mine = '.scratch/git/issues/05-meins.md'
const theirs = '.scratch/git/issues/5-anderes.md'
const own = (head, number) => ({ base: [old], head, number })

test('kennt Nummern von Tickets und ADRs, sonst nichts', () => {
  assert.equal(numberKey(mine), 'git/5')
  assert.equal(numberKey('docs/adr/0068-checks.md'), 'adr/68')
  assert.equal(numberKey('docs/adr/README.md'), undefined)
  assert.equal(numberKey('.scratch/git/issues/assets/05-bild.png'), undefined)
})

test('meldet eine Nummer, die auf main eine andere Datei trägt', () => {
  assert.deepEqual(findCollisions({ own: own([old, mine]), main: [old, theirs], others: [] }), [
    { key: 'git/5', file: mine, other: theirs, where: 'auf main', blocks: true }
  ])
})

test('meldet zwei neue Dateien im selben Branch', () => {
  assert.equal(findCollisions({ own: own([old, mine, theirs]), main: [old], others: [] }).length, 2)
})

test('lässt von zwei Pull Requests nur den jüngeren scheitern', () => {
  const other = { number: 10, base: [old], head: [old, theirs] }
  const blocks = (number) =>
    findCollisions({ own: own([old, mine], number), main: [old], others: [other] }).map((found) => found.blocks)
  assert.deepEqual(blocks(11), [true])
  assert.deepEqual(blocks(9), [false])
})

test('lässt einen nur lokal bekannten Branch nicht scheitern', () => {
  const other = { branch: 'feature/x', base: [old], head: [old, theirs] }
  const [found] = findCollisions({ own: own([old, mine]), main: [old], others: [other] })
  assert.equal(found.where, 'im Branch feature/x')
  assert.equal(found.blocks, false)
})

test('zählt dieselbe Datei, Geerbtes und alte Dopplungen nicht', () => {
  const base = [old, '.scratch/git/issues/04-schon-doppelt.md']
  const head = [...base, mine]
  assert.deepEqual(findCollisions({ own: { base, head }, main: base, others: [{ number: 1, base, head }] }), [])
})

test('zählt eine Umbenennung mit gleicher Nummer nicht', () => {
  const renamed = '.scratch/git/issues/04-neuer-titel.md'
  assert.deepEqual(findCollisions({ own: own([renamed]), main: [old], others: [] }), [])
})

test('trennt gleiche Nummern verschiedener Bereiche', () => {
  const elsewhere = '.scratch/checks/issues/05-anderes.md'
  assert.deepEqual(findCollisions({ own: own([old, mine]), main: [old, elsewhere], others: [] }), [])
})

test('nennt im Bericht beide Dateien, den Ort und die Hinweise', () => {
  const text = report(findCollisions({ own: own([old, mine]), main: [old, theirs], others: [] }), ['ohne Netz'])
  for (const part of ['Hinweis: ohne Netz', 'DOPPELT: git/5', `hier: ${mine}`, `auf main: ${theirs}`])
    assert.ok(text.includes(part), part)
})
