/**
 * Zahlen im Kopf einer Akte behalten in Minimap ihre Schreibweise, und mit einer in einem Textfeld bleibt die Datei, wie
 * sie ist (native-pull-requests/37), mit echter Datei. Für das Skript steht dasselbe in
 * `tests/unit/scripts/pr-record-zahlen.test.ts`.
 */
import { mkdtemp, realpath, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { absolutePath, type AbsolutePath } from '@src/shared/brands'
import type { PrAction } from '@src/shared/pull-requests'
import { numbers, numbersIn, textFields } from '../../shared/numbered-head.testutil'
import { base, github, head, id, setup } from './unsavable.testutil'

let folder: AbsolutePath
beforeEach(async () => {
  folder = absolutePath(await realpath(await mkdtemp(join(tmpdir(), 'minimap-pr-zahlen-'))))
})
afterEach(() => rm(folder, { recursive: true, force: true }))

const own = `eigen:\n${numbers('  ')}`
const blocked = `blocked_by:\n  - ref: "#8"\n    reason: wartet\n${numbers('    ')}\n  - ref: "#9"\n    since: 0042\n`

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
  const before = [...numbersIn(text), ...(action.kind === 'publish' || action.kind === 'remote' ? ['number 42'] : [])]
  expect(new Set(numbersIn((await now())!))).toEqual(new Set(before))
  expect(numbersIn((await now())!).filter((line) => line === ' 0042')).toHaveLength(
    numbersIn(text).filter((line) => line === ' 0042').length
  )
})

describe('eine Zahl in einem bekannten Textfeld', () => {
  it.each(['0042', '1.10'].flatMap((number) => textFields(number).map((field) => [number, ...field] as const)))(
    'lässt die Datei bytegleich und nennt sie mit dem Feld: %s in %s',
    async (_, field, from, to) => {
      const service = await setup('eigen: x', {}, folder)
      const text = service.text.replace(from, to)
      await service.write(text)
      const { item } = await service.shown()
      expect(item.damage).toMatchObject({ kind: 'not-valid', field, file: `.minimap/pull-requests/${id}.md` })
      const action: PrAction = { kind: 'stage', id: item.id, stage: 'design' }
      expect(await service.change(action)).toEqual({ reason: 'damaged' })
      expect(await service.now()).toBe(text)
    }
  )

  it('verhindert eine zweite Akte für den Branch, wie er dasteht', async () => {
    const { service, text, write } = await setup('eigen: x', {}, folder)
    await write(text.replace(/^branch: .*$/m, 'branch: 0042'))
    expect(await service.permits(folder, '0042')).toMatchObject({
      ...{ reason: 'damaged', damage: { kind: 'not-valid', field: 'branch' } }
    })
    expect(await service.permits(folder, 'anders')).toEqual({ value: true })
  })
})

it.each(['1.10: "a"\n  0042: "b"', 'b: 1\n  42: a'])(
  'ändert keinen Feldnamen, der wie eine Zahl aussieht: %s',
  async (lines) => {
    const { text, change, now } = await setup(`eigen:\n  ${lines}`, {}, folder)
    expect(await change({ kind: 'stage', id, stage: 'design' })).toEqual({ reason: 'damaged' })
    expect(await now()).toBe(text)
  }
)
