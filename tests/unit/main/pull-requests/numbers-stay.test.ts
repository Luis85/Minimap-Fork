/**
 * Zahlen im Kopf einer Akte behalten in Minimap ihre Schreibweise (native-pull-requests/37), mit echter Datei.
 * Die entsprechenden Skriptaufrufe prüft `tests/unit/scripts/pr-record-zahlen.test.ts`.
 */
import { mkdtemp, realpath, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, expect, it } from 'vitest'
import { absolutePath, type AbsolutePath } from '@src/shared/brands'
import type { PrAction } from '@src/shared/pull-requests'
import { numbers, numbersIn } from '../../shared/numbered-head.testutil'
import { azure, base, github, head, id, setup } from './unsavable.testutil'

let folder: AbsolutePath
beforeEach(async () => {
  folder = absolutePath(await realpath(await mkdtemp(join(tmpdir(), 'minimap-pr-zahlen-'))))
})
afterEach(() => rm(folder, { recursive: true, force: true }))

const own = `eigen:\n${numbers('  ')}`
const blocked = `blocked_by:\n  - ref: "#8"\n    reason: wartet\n    fremd: {since: 0042}\n${numbers('    ')}\n  - ref: "#9"\n    since: 0042\n`

// E335: Nur für die bekannte Zeitangabe im Blocker erwarten wir nun Text.
const written = (text: string) => text.replace('    since: 0042', '    since: "0042"')

async function open(paired: boolean) {
  const service = await setup(own, { platform: paired ? github : null }, folder)
  const text = service.text
    .replace('\nblocked_by: []\n', `\n${blocked}`)
    .replace('\nclaim:\n', `\nclaim:\n${numbers('  ')}\n`)
    .replace('\ngithub:\n', `\ngithub:\n${numbers('  ')}\n`)
  await service.write(text)
  return { ...service, text }
}

const version = { repository: github.repository, number: 42, login: 'ann', head }
const edit = { title: 'Neu', description: 'Neu', tickets: [], copyPackageTickets: [] }
const steps: [name: string, paired: boolean, action: PrAction][] = [
  ['Stufe', true, { kind: 'stage', id, stage: 'design' }],
  ['Titel und Text', true, { kind: 'edit', id, ...edit }],
  ['Blocker', false, { kind: 'dependencies', id, request: { op: 'blockers', refs: ['#9', '#1', '#8'] } }],
  ['Basis', false, { kind: 'dependencies', id, request: { op: 'retarget', base: 'develop' } }],
  ['Arbeitsstand', false, { kind: 'assign', id, contextId: null }],
  ['Veröffentlichen', false, { kind: 'publish', id, head, base }],
  ['Koppeln', false, { kind: 'remote', id, request: { op: 'pair', ...version, base } }],
  ['Holen', true, { kind: 'remote', id, request: { op: 'pull', ...version, previous: 'x', local: 'y' } }]
]

it.each(steps)('steht jede Zahl danach Zeichen für Zeichen da wie vorher: %s', async (_, paired, action) => {
  const { text, change, now } = await open(paired)
  expect(await change(action)).toHaveProperty('value')
  expect(await change({ kind: 'stage', id, stage: 'in-review' })).toHaveProperty('value')
  // Eine neue Kopplung schreibt ihre eigene Nummer dazu.
  const before = [
    ...numbersIn(written(text)),
    ...(action.kind === 'publish' || action.kind === 'remote' ? ['number 42'] : [])
  ]
  expect(new Set(numbersIn((await now())!))).toEqual(new Set(before))
  expect(numbersIn((await now())!).filter((line) => line === ' 0042')).toHaveLength(
    numbersIn(text).filter((line) => line === ' 0042').length
  )
})
it.each(['1.10: "a"\n  0042: "b"', 'b: 1\n  42: a'])(
  'ändert keinen Feldnamen, der wie eine Zahl aussieht: %s',
  async (lines) => {
    const { text, change, now } = await setup(`eigen:\n  ${lines}`, {}, folder)
    expect(await change({ kind: 'stage', id, stage: 'design' })).toEqual({ reason: 'damaged' })
    expect(await now()).toBe(text)
  }
)

it('behält beim Lösen einer Kopplung die Zahlen der bleibenden Felder', async () => {
  const { text, change, now } = await open(true)
  const ownFields = (source: string) => numbersIn(source.replace(/^github:\n(?:^ +.*\n)*/m, ''))
  const action: PrAction = { kind: 'remote', id, request: { op: 'unpair', ...version } }
  expect(await change(action)).toHaveProperty('value')
  expect(await change({ kind: 'stage', id, stage: 'in-review' })).toHaveProperty('value')
  expect(ownFields((await now())!)).toEqual(ownFields(written(text)))
})

it('behält beim Nachtragen eines Azure-DevOps-Merges die Zahlenschreibweisen', async () => {
  const { text, write, now, shown, service, sync } = await setup(own, { platform: azure }, folder)
  const source = text.replace('\n  number: 12\n', `\n  number: 0012\n${numbers('  ')}\n`)
  await write(source)
  const { item } = await shown()
  sync.mockResolvedValue({
    value: {
      items: [{ ...item, id: 'fern', local: false, merged: true, closed: true }],
      login: 'Kim'
    }
  })
  expect(await service.sync(folder, new AbortController().signal)).toHaveProperty('value')
  const saved = (await now())!
  expect(saved).toContain('state: merged')
  expect(numbersIn(saved)).toEqual(numbersIn(source))
})
