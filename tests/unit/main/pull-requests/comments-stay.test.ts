/**
 * Kommentare im Kopf einer Akte bleiben bei jedem Schritt der App, der sie speichert, an ihrem Feld oder Listeneintrag
 * (native-pull-requests/32), mit echter Datei. Dieselben Fälle für das Skript stehen in
 * `tests/unit/scripts/pr-record-kommentare.test.ts`.
 */
import { mkdtemp, realpath, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { absolutePath, type AbsolutePath } from '@src/shared/brands'
import { parseRecord } from '@src/shared/pull-request-record'
import type { PrAction } from '@src/shared/pull-requests'
import { commented, commentPlaces, headOf, uncommented } from '../../shared/commented-head.testutil'
import { azure, base, github, head, id, setup } from './unsavable.testutil'

let folder: AbsolutePath
beforeEach(async () => {
  folder = absolutePath(await realpath(await mkdtemp(join(tmpdir(), 'minimap-pr-kommentare-'))))
})
afterEach(() => rm(folder, { recursive: true, force: true }))

const now = /\d{4}-\d\d-\d\dT[\d:]+\.\d{3}Z/g
const since = '2026-12-01T00:00:00Z'
const own = `text: |
  eins
  # zwei
eigen:
  tief: "# kein Kommentar"
  liste:
    - a
    - b`
const people = ['Kim', 'Rae']
const blocked = `blocked_by:
  - ref: "#7"
    kind: pr
    reason: "wartet # noch"
    since: ${since}
  - ref: "#8"
    kind: pr
    reason: null
    since: ${since}
  - ref: "#9"
    kind: other
    reason: null
    since: ${since}
`

/** Der Dienst mit einer Akte, die Personen, drei Blocker und fremde Felder trägt. */
async function open(paired?: typeof github | typeof azure, keep = commented) {
  const service = await setup(own, { assignees: people, platform: paired ?? null }, folder)
  const text = service.text
    .replace('\nblocked_by: []\n', `\n${blocked}`)
    .replace('\ncollaborators: []\n', '\ncollaborators:\n  - Uwe\n')
    .replace(now, since)
  await service.write(keep(text))
  return { ...service, text: keep(text), saved: async () => (await service.now())!.replace(now, 'jetzt') }
}
type Service = Awaited<ReturnType<typeof open>>

const act =
  (action: PrAction) =>
  async ({ change }: Service) => {
    expect(await change(action)).toHaveProperty('value')
  }
const version = { repository: github.repository, number: 42, login: 'ann', head }
const blockers = (...refs: string[]) => act({ kind: 'dependencies', id, request: { op: 'blockers', refs } })

/** Schritt, Plattform der Akte, was er tut, und die Wege, die er entfernt (samt allem darin). */
const steps: [string, typeof github | typeof azure | undefined, (service: Service) => Promise<void>, string[]][] = [
  ['Stufe', undefined, act({ kind: 'stage', id, stage: 'design' }), []],
  [
    'Titel und Text',
    undefined,
    act({ kind: 'edit', id, title: 'Neu # 2', description: 'Neu', tickets: [], copyPackageTickets: [] }),
    []
  ],
  ['ein Blocker gelöst', undefined, blockers('#7', '#9'), ['/blocked_by[#8]']],
  ['Blocker neu geordnet und ergänzt', undefined, blockers('#9', '#1', '#7', '#8'), []],
  ['alle Blocker gelöst', undefined, blockers(), ['/blocked_by[#7]', '/blocked_by[#8]', '/blocked_by[#9]']],
  ['Basis', undefined, act({ kind: 'dependencies', id, request: { op: 'retarget', base: 'develop' } }), []],
  ['Arbeitsstand', undefined, act({ kind: 'assign', id, contextId: null }), []],
  ['Veröffentlichen', undefined, act({ kind: 'publish', id, head, base }), ['/assignees']],
  ['Koppeln', undefined, act({ kind: 'remote', id, request: { op: 'pair', ...version, base } }), ['/assignees']],
  [
    'Beschreibung von der Plattform',
    github,
    act({ kind: 'remote', id, request: { op: 'pull', ...version, previous: 'x', local: 'y' } }),
    []
  ],
  ['Lösen', github, act({ kind: 'remote', id, request: { op: 'unpair', ...version } }), ['/github/']],
  [
    'Merge auf Azure DevOps',
    azure,
    async (service) => {
      // Gemergt wird nur ohne Blocker.
      await blockers()(service)
      await act({ kind: 'approve', id, head, base })(service)
      await act({ kind: 'merge', id, head, base })(service)
    },
    ['/blocked_by[#7]', '/blocked_by[#8]', '/blocked_by[#9]']
  ],
  [
    'Abgleich, der einen Merge nachträgt',
    azure,
    async ({ sync, service, shown }) => {
      const { item } = await shown()
      const merged = { ...item, id: 'fern', local: false, merged: true, closed: true }
      sync.mockResolvedValue({ value: { items: [merged], login: 'Kim' } })
      expect(await service.sync(folder, new AbortController().signal)).toHaveProperty('value')
    },
    []
  ]
]

describe('Kommentare im Kopf einer Akte', () => {
  it.each(steps)('bleiben bei: %s', async (_name, paired, step, gone) => {
    const service = await open(paired)
    await step(service)
    const text = await service.saved()
    expect(text).not.toBe(service.text)
    const places = commentPlaces(headOf(text))
    const isGone = (comment: string) =>
      gone.some(
        (path) =>
          comment.includes(`@über ${path}`) || comment.includes(`@hinter ${path}`) || comment.includes(`@unter ${path}`)
      )
    expect(places.map(({ comment }) => comment).sort()).toEqual(
      commentPlaces(headOf(service.text))
        .map(({ comment }) => comment)
        .filter((comment) => !isGone(comment))
        .sort()
    )
    for (const { comment, place } of places) expect(comment.replace('#   zweite Zeile:', '#')).toBe(place.trim())
    // Dieselben Zeilen wie ohne Kommentare.
    await rm(join(folder, '.minimap'), { recursive: true })
    const bare = await open(paired, (one) => one)
    await step(bare)
    expect(uncommented(text)).toBe(await bare.saved())
  })

  it('stehen nach dem zweiten Speichern, wo sie nach dem ersten standen', async () => {
    const service = await open()
    await act({ kind: 'stage', id, stage: 'design' })(service)
    const once = await service.saved()
    await act({ kind: 'stage', id, stage: 'refinement' })(service)
    expect(await service.saved()).toBe(
      once.replace('\nstage: design #', '\nstage: refinement #').replaceAll('Stufe: design', 'Stufe: refinement')
    )
  })

  it('# in einem Text bleibt Teil des Werts', async () => {
    const service = await open()
    const title = 'Neu # 2'
    await act({ kind: 'edit', id, title, description: '', tickets: [], copyPackageTickets: [] })(service)
    const read = parseRecord((await service.now())!)!
    expect(read.item.title).toBe(title)
    expect(read.meta['text']).toBe('eins\n# zwei\n')
    expect(read.blockers[0]?.reason).toBe('wartet # noch')
    expect(read.damage).toBeUndefined()
  })
})
