/** Zu welchen Features ein Pull Request gehört (remote-control/324). */
import { featureFoldersOf, featureNamesOf } from '@src/shared/pull-request-features'
import { parseRecord } from '@src/shared/pull-request-record'
import { expect, it } from 'vitest'

const ROOT = '.scratch'
const tickets = ['.scratch/eilig/issues/01-a.md', '.scratch/eilig/issues/02-b.md', '.scratch/ruhig/issues/01-a.md']

it('nimmt ohne eigene Angabe die Bereiche der Tickets, jeden einmal', () => {
  expect(featureNamesOf(tickets)).toEqual(['eilig', 'ruhig'])
  expect(featureFoldersOf({ tickets }, ROOT)).toEqual(['.scratch/eilig', '.scratch/ruhig'])
  expect(featureFoldersOf({ tickets: [] }, ROOT)).toEqual([])
})

it('nimmt mit eigener Angabe nur sie; leer heißt bewusst keinem', () => {
  expect(featureFoldersOf({ tickets, features: ['anderes', 'anderes'] }, ROOT)).toEqual(['.scratch/anderes'])
  expect(featureFoldersOf({ tickets, features: [] }, ROOT)).toEqual([])
  expect(featureFoldersOf({ tickets, features: ['anderes'] }, '')).toEqual(['anderes'])
})

it('zählt einen unbekannten oder umbenannten Namen nicht und weicht nicht auf die Tickets aus', () => {
  const known = new Set(['.scratch/eilig', '.scratch/neu'])
  expect(featureFoldersOf({ tickets, features: ['alt', 'neu', '../eilig'] }, ROOT, known)).toEqual(['.scratch/neu'])
  expect(featureFoldersOf({ tickets, features: ['alt'] }, ROOT, known)).toEqual([])
  expect(featureFoldersOf({ tickets }, ROOT, known)).toEqual(['.scratch/eilig'])
})

const record = (line: string) =>
  `---\nschema_version: 3\nid: csv\ntitle: Test\n${line}---\n# Test\n\nGehört zu Feature kosten.\n\n## Tickets\n\n- \`${tickets[0]!}\`\n`

it.each([
  ['ohne das Feld', '', undefined],
  ['mit Namen', 'features: [kosten, " git ", git]\n', ['kosten', 'git']],
  ['mit leerer Liste', 'features: []\n', []],
  ['mit etwas anderem', 'features: kosten\n', undefined],
  ['ohne Wert', 'features:\n', undefined],
  ['mit fremden Werten', 'features: [1, {a: b}]\n', undefined]
])('liest eine Akte %s, ohne den Fließtext zu deuten', (_name, line, features) => {
  expect(parseRecord(record(line))?.item.features).toEqual(features)
})
