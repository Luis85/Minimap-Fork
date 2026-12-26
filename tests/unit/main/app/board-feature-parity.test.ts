/**
 * Ein Handler, zwei Wege, für Features und Epics (workflow-board/80): Fenster und CLI hinterlassen dieselben Dateien, ein
 * veralteter Stand schreibt nichts, unter „Steuern“ geschieht nichts, und das Fenster bekommt jede Antwort in seiner alten
 * Form. Dazu gleichzeitige Schreiber und ein Schreiben, das mittendrin scheitert.
 */
import type * as v from 'valibot'
import { describe, expect, it } from 'vitest'
import type { EnvironmentFiles } from '@src/main/ports/environment-files'
import { KERNEL_OPERATIONS } from '@src/shared/agent-api/kernel-operations'
import { workflow } from '@src/shared/contract/workflow'
import { sid } from '@tests/fakes/session-id'
import { boardWriters } from '@tests/support/board-writers'

type World = Awaited<ReturnType<typeof boardWriters>>
type Edit = v.InferInput<typeof workflow.editFeature.input>

const spec = (feature: string) => `.scratch/${feature}/spec.md`
const ticket = (number: string, status: string, front = '') =>
  `${front && `---\n${front}\n---\n\n`}# ${number}: T\n\n**Status:** ${status}\n`
const OPEN = '.scratch/alpha/issues/01-a.md'
const SUNK = '.scratch/weg/issues/01-weg.md'
/** Ein gewöhnliches Feature, das für Tickets ohne Feature, ein eingestelltes und eines ohne `spec.md`. */
const FILES = {
  [spec('alpha')]: '---\ntitle: "Alpha"\nepic: "alt"\nsessions: ["s1", "s2"]\n---\n\n# Alpha\n\nText\n',
  [OPEN]: ticket('01', 'ready-for-agent'),
  '.scratch/alpha/issues/02-b.md': ticket('02', 'resolved'),
  '.scratch/alpha/issues/03-c.md': ticket('03', 'needs-info'),
  [spec('lose')]: '---\ntitle: "Lose"\nimported_bucket: "without-feature"\n---\n\n# Lose\n',
  [spec('weg')]: '# Weg\n\n**Status:** sunset\n',
  [SUNK]: ticket('01', 'wontfix', 'sunset_from: ready-for-agent'),
  '.scratch/ohne/issues/01-o.md': ticket('01', 'needs-triage')
}
const texts = { title: 'Neuer Name', description: 'Neu gesagt.' }

/** Je Fall: Name, das Fenster, Operation mit Eingabe, die geänderte Datei und was danach darin steht. */
const CASES: [string, (world: World) => Promise<unknown>, string, (world: World) => object, string, string][] = [
  [
    'anlegen',
    (world) => world.ask(workflow.createFeature, { slug: 'neu', ...texts, epic: 'welt', startSession: true }),
    'board.create-feature',
    () => ({ feature: 'neu', ...texts, epic: 'welt', firstTicket: true }),
    spec('neu'),
    'epic: "welt"'
  ],
  [
    'ergänzen',
    (world) => world.ask(workflow.createFeature, { slug: 'ohne', ...texts, complete: true, startSession: false }),
    'board.create-feature',
    () => ({ feature: 'ohne', ...texts, complete: true, firstTicket: false }),
    spec('ohne'),
    'Neuer Name'
  ],
  ...(['alpha', 'lose'] as const).map((feature): (typeof CASES)[number] => [
    `${feature} bearbeiten`,
    (world) => world.ask(workflow.editFeature, { feature, hash: world.revision(spec(feature)), ...texts, epic: '' }),
    'board.edit-feature',
    (world) => ({ feature, revision: world.revision(spec(feature)), ...texts, epic: null }),
    spec(feature),
    feature === 'lose' ? 'imported_bucket: "without-feature"' : 'Neuer Name'
  ]),
  [
    'ohne spec.md bearbeiten',
    (world) => world.ask(workflow.editFeature, { feature: 'ohne', hash: '', ...texts }),
    'board.edit-feature',
    () => ({ feature: 'ohne', revision: '', ...texts }),
    spec('ohne'),
    'Neuer Name'
  ],
  [
    'einem Epic zuordnen',
    (world) =>
      world.ask(workflow.assignEpic, {
        epic: 'welt',
        features: [
          { feature: 'lose', hash: world.revision(spec('lose')) },
          { feature: 'ohne', hash: '' }
        ]
      }),
    'board.assign-epic',
    (world) => ({
      epic: 'welt',
      features: [
        { feature: 'lose', revision: world.revision(spec('lose')) },
        { feature: 'ohne', revision: '' }
      ]
    }),
    spec('lose'),
    'epic: "welt"'
  ],
  [
    'einstellen',
    (world) => world.ask(workflow.sunsetFeature, { feature: 'alpha', reason: 'Ersetzt' }),
    'board.sunset-feature',
    () => ({ feature: 'alpha', reason: 'Ersetzt' }),
    OPEN,
    'wontfix'
  ],
  [
    'wiederbeleben',
    (world) => world.ask(workflow.sunsetFeature, { feature: 'weg', restoreTickets: true }),
    'board.revive-feature',
    () => ({ feature: 'weg', restoreTickets: true }),
    SUNK,
    '**Status:** ready-for-agent'
  ],
  [
    'eine Session verknüpfen',
    (world) => world.ask(workflow.linkFeatureSession, { feature: 'lose', sessionId: sid('s9') }),
    'board.link-feature-session',
    () => ({ feature: 'lose', session: 's9' }),
    spec('lose'),
    's9'
  ],
  [
    'Sessions lösen',
    (world) => world.ask(workflow.unlinkFeatureSession, { feature: 'alpha', sessionIds: [sid('s1')] }),
    'board.unlink-feature-session',
    () => ({ feature: 'alpha', sessions: ['s1'] }),
    spec('alpha'),
    's2'
  ]
]

it('jede Operation ist hier genannt, alle verlangen „Steuern“', () => {
  const writing = KERNEL_OPERATIONS.filter(({ useCase }) => useCase === 'change-a-feature')
  const named = [...new Set(CASES.map(([, , operation]) => operation)), 'board.link-epic-session']
  expect(writing.map(({ id }) => id).toSorted()).toEqual(named.toSorted())
  for (const { id, access, effect } of writing) expect([access, effect], id).toEqual(['control', 'write'])
})

describe.each(CASES)('%s', (_name, shown, operation, inputOf, path, written) => {
  it('Fenster und CLI schreiben dieselben Dateien; die CLI nennt den neuen Stand', async () => {
    const [byWindow, byCli] = [await boardWriters(FILES), await boardWriters(FILES)]
    const answer = await shown(byWindow)
    for (const one of Array.isArray(answer) ? answer.map(({ result }) => result as object) : [answer])
      expect(['saved', 'created']).toContain((one as { kind: string }).kind)
    const before = byCli.contents()
    const told = (await byCli.cli(operation, inputOf(byCli))) as {
      revision?: string
      feature?: string
      features?: { feature: string; revision?: string }[]
    }
    expect(byCli.contents()).toEqual(byWindow.contents())
    expect(byCli.contents()).not.toEqual(before)
    expect(byCli.text(path)).toContain(written)
    for (const { feature, revision } of told.features ?? [{ feature: told.feature!, revision: told.revision }])
      expect(revision, feature).toBe(byCli.revision(spec(feature)))
  })

  it('unter „Steuern“ ändert die CLI nichts', async () => {
    for (const level of [null, 'view', 'see'] as const) {
      const world = await boardWriters(FILES, { level })
      const before = world.contents()
      expect(await world.cli(operation, inputOf(world))).toEqual({ reason: 'access-pending' })
      expect(world.contents()).toEqual(before)
    }
  })
})

describe('Antworten', () => {
  it('das Fenster bekommt Ordner, Ticket und Zahl der Tickets wie vorher', async () => {
    const world = await boardWriters(FILES)
    expect(await world.ask(workflow.createFeature, { slug: 'neu', ...texts, startSession: true })).toEqual({
      ...{ kind: 'created', path: '.scratch/neu', ticket: '.scratch/neu/issues/01-erstes-konzept.md' }
    })
    expect(await world.ask(workflow.sunsetFeature, { feature: 'alpha', reason: '' })).toEqual({
      ...{ kind: 'saved', tickets: 2 }
    })
    expect(await world.cli('board.revive-feature', { feature: 'alpha', restoreTickets: true })).toEqual({
      ...{ feature: 'alpha', tickets: 2, worktreesKnown: false, revision: world.revision(spec('alpha')) }
    })
    expect(world.text(OPEN)).toContain('**Status:** ready-for-agent')
  })

  it('board.show nennt den Stand jedes Features, leer ohne spec.md', async () => {
    const world = await boardWriters(FILES)
    const { features } = (await world.cli('board.show', {})) as { features: { id: string; revision: string }[] }
    expect(Object.fromEntries(features.map(({ id, revision }) => [id, revision]))).toEqual({
      ...Object.fromEntries(['alpha', 'lose', 'weg'].map((id) => [id, world.revision(spec(id))])),
      ohne: ''
    })
  })

  it('die Session eines Epics steht nur im Profil, keine Datei des Projekts ändert sich', async () => {
    const world = await boardWriters(FILES)
    const before = world.contents()
    expect(await world.cli('board.link-epic-session', { epic: 'welt', session: 's1' })).toEqual({ epic: 'welt' })
    expect(await world.ask(workflow.linkEpicSession, { epic: 'welt', sessionId: sid('s2') })).toEqual({ kind: 'saved' })
    expect(world.contents()).toEqual(before)
    expect(world.parts.costProfile.epics.of(world.environment)).toEqual({ welt: ['s1', 's2'] })
  })

  it('lässt sich die Session eines Epics nicht merken, sagen es beide', async () => {
    const world = await boardWriters(FILES)
    world.parts.costProfile.epics.link = () => ({ kind: 'failed' })
    expect(await world.cli('board.link-epic-session', { epic: 'welt', session: 's1' })).toEqual({
      reason: 'write-failed'
    })
    expect(await world.ask(workflow.linkEpicSession, { epic: 'welt', sessionId: sid('s1') })).toEqual({
      kind: 'failed'
    })
  })
})

describe('Ablehnungen', () => {
  const create = (slug: string) => [
    ...([(world: World) => world.ask(workflow.createFeature, { slug, ...texts }), 'board.create-feature'] as const),
    { feature: slug, ...texts }
  ]
  const REFUSED = [
    ['ein vorhandener Ordner', ...create('alpha'), 'name-taken', { kind: 'exists', path: '.scratch/alpha' }],
    ['ein Name mit Großbuchstaben', ...create('Groß'), 'invalid-name', { kind: 'invalid', reason: 'name' }],
    ['ein Name von Windows', ...create('con'), 'reserved-name', { kind: 'invalid', reason: 'reserved' }],
    [
      'ein veralteter Stand',
      (world: World) => world.ask(workflow.editFeature, { feature: 'alpha', hash: 'alt', ...texts }),
      'board.edit-feature',
      { feature: 'alpha', revision: 'alt', ...texts },
      'revision-changed',
      { kind: 'changed' }
    ],
    [
      'eine spec.md, die inzwischen entstand',
      (world: World) => world.ask(workflow.editFeature, { feature: 'alpha', hash: '', ...texts }),
      'board.edit-feature',
      { feature: 'alpha', revision: '', ...texts },
      'revision-changed',
      { kind: 'changed' }
    ],
    ...[
      [workflow.editFeature, { hash: '', ...texts }, 'board.edit-feature', { revision: '', ...texts }],
      [workflow.sunsetFeature, { reason: '' }, 'board.sunset-feature', {}],
      [workflow.sunsetFeature, {}, 'board.revive-feature', {}],
      [workflow.linkFeatureSession, { sessionId: 's1' }, 'board.link-feature-session', { session: 's1' }],
      [workflow.unlinkFeatureSession, { sessionIds: ['s1'] }, 'board.unlink-feature-session', { sessions: ['s1'] }]
    ].flatMap(([entry, input, operation, more]) =>
      (
        [
          ['fehlt', 'not-found', 'gone'],
          ['../alpha', 'outside-scope', 'outside']
        ] as const
      ).map(([feature, reason, word]) => [
        `${operation as string} an ${feature}`,
        (world: World) => world.ask(entry as typeof workflow.editFeature, { feature, ...(input as object) } as Edit),
        ...[operation, { feature, ...(more as object) }, reason, { kind: 'refused', reason: word }]
      ])
    )
  ] as [string, (world: World) => Promise<unknown>, string, object, string, object][]

  it.each(REFUSED)('%s', async (_name, shown, operation, input, reason, answer) => {
    const world = await boardWriters(FILES)
    const before = world.contents()
    expect(await world.cli(operation, input)).toEqual({ reason })
    expect(await shown(world)).toEqual(answer)
    expect(world.contents()).toEqual(before)
  })

  it('beim Zuordnen hält ein Feature die anderen nicht auf; jedes nennt Stand oder Grund', async () => {
    const world = await boardWriters(FILES)
    const at = { feature: 'weg', revision: world.revision(spec('weg')) }
    const features = [{ feature: 'alpha', revision: 'alt' }, { feature: 'fehlt', revision: '' }, at]
    expect(await world.cli('board.assign-epic', { epic: 'welt', features })).toEqual({
      features: [
        { feature: 'alpha', reason: 'revision-changed' },
        { feature: 'fehlt', reason: 'not-found' },
        { feature: 'weg', revision: world.revision(spec('weg')) }
      ]
    })
    expect(world.text(spec('weg'))).toContain('epic: "welt"')
    const hashed = features.map(({ feature, revision }) => ({ feature, hash: revision }))
    expect(await world.ask(workflow.assignEpic, { epic: '', features: hashed })).toEqual([
      { feature: 'alpha', result: { kind: 'changed' } },
      { feature: 'fehlt', result: { kind: 'refused', reason: 'gone' } },
      { feature: 'weg', result: { kind: 'changed' } }
    ])
  })
})

describe('die Marken setzt nur der Mensch', () => {
  it('keine Operation nimmt autopilot oder fastlane; „Feature bearbeiten“ setzt und entfernt sie weiter', async () => {
    const world = await boardWriters(FILES)
    const before = world.contents()
    for (const mark of ['autopilot', 'fastlane'] as const) {
      for (const [, , operation, inputOf] of CASES)
        expect(await world.cli(operation, { ...inputOf(world), [mark]: true }), operation).toEqual({
          reason: 'invalid-input'
        })
      expect(world.contents()).toEqual(before)
    }
    const edit = (more: object) =>
      world.ask(workflow.editFeature, {
        ...{ feature: 'alpha', hash: world.revision(spec('alpha')), ...texts, ...more }
      })
    expect(await edit({ autopilot: true, fastlane: true })).toEqual({ kind: 'saved' })
    expect(world.text(spec('alpha'))).toMatch(/autopilot: true\n(.*\n)*fastlane: true\n/)
    expect(world.text(spec('alpha'))).toContain('Neuer Name')
    // Ein anderer Aufrufer lässt sie stehen.
    const input = { feature: 'alpha', revision: world.revision(spec('alpha')), title: 'Drei', description: '' }
    expect(await world.cli('board.edit-feature', input)).toMatchObject({ feature: 'alpha' })
    expect(world.text(spec('alpha'))).toContain('autopilot: true')
    expect(await edit({ autopilot: false, fastlane: false })).toEqual({ kind: 'saved' })
    expect(world.text(spec('alpha'))).not.toMatch(/autopilot|fastlane/)
  })

  it('bleibt das Feature, wie es ist, bleiben es auch die Marken', async () => {
    const world = await boardWriters(FILES)
    const before = world.contents()
    const input = { feature: 'alpha', hash: 'alt', ...texts, autopilot: true }
    expect(await world.ask(workflow.editFeature, input)).toEqual({ kind: 'changed' })
    expect(world.contents()).toEqual(before)
  })
})

describe('zugleich', () => {
  it('Fenster und CLI legen dasselbe Feature nur einmal an, mit einem ersten Ticket', async () => {
    const world = await boardWriters(FILES)
    const made = await Promise.all([
      world.ask(workflow.createFeature, { slug: 'neu', ...texts, startSession: true }),
      world.cli('board.create-feature', { feature: 'neu', ...texts, firstTicket: true, complete: true }),
      world.cli('board.create-feature', { feature: 'neu', ...texts, firstTicket: true, complete: true })
    ])
    expect(made[0]).toMatchObject({ kind: 'created' })
    const tickets = Object.keys(world.contents()).filter((path) => path.startsWith('.scratch/neu/issues/'))
    expect(tickets).toEqual(['.scratch/neu/issues/01-erstes-konzept.md'])
  })

  it('Ergänzen lässt eine vorhandene spec.md stehen und nennt ihren Stand', async () => {
    const world = await boardWriters(FILES)
    const [before, revision] = [world.text(spec('lose')), world.revision(spec('lose'))]
    const input = { feature: 'lose', ...texts, complete: true, firstTicket: false }
    expect(await world.cli('board.create-feature', input)).toMatchObject({ revision })
    expect(world.text(spec('lose'))).toBe(before)
  })

  it('Verknüpfen und Zuordnen an derselben spec.md verlieren nichts', async () => {
    const world = await boardWriters(FILES)
    const sessions = ['a', 'b', 'c', 'd']
    await Promise.all([
      ...sessions.slice(0, 2).map((session) => world.cli('board.link-feature-session', { feature: 'lose', session })),
      ...sessions
        .slice(2)
        .map((one) => world.ask(workflow.linkFeatureSession, { feature: 'lose', sessionId: sid(one) }))
    ])
    for (const session of sessions) expect(world.text(spec('lose'))).toContain(`"${session}"`)
  })

  it('zwei Bearbeiter desselben Stands: Einer gewinnt, der andere erfährt es', async () => {
    const world = await boardWriters(FILES)
    const revision = world.revision(spec('alpha'))
    const [shown, told] = await Promise.all([
      world.ask(workflow.editFeature, { feature: 'alpha', hash: revision, title: 'F', description: '' }),
      world.cli('board.edit-feature', { feature: 'alpha', revision, title: 'C', description: '' })
    ])
    const late = [shown.kind === 'changed', (told as { reason?: string }).reason === 'revision-changed']
    expect(late.filter(Boolean)).toHaveLength(1)
    expect(world.text(spec('alpha'))).toContain(late[0] ? '# C' : '# F')
  })

  it('Einstellen und Wiederbeleben zugleich enden in einem der beiden Zustände, nie dazwischen', async () => {
    const world = await boardWriters(FILES)
    await Promise.all([
      world.cli('board.sunset-feature', { feature: 'alpha' }),
      world.ask(workflow.sunsetFeature, { feature: 'alpha', restoreTickets: true })
    ])
    const sunset = world.text(spec('alpha'))!.includes('sunset')
    expect(world.text(OPEN)!.includes('wontfix')).toBe(sunset)
  })
})

describe('scheitert das Schreiben mittendrin', () => {
  const full = { reason: 'no-space' } as const

  it.each([
    ['spec.md', { createExclusive: async () => full }],
    ['issues', undefined]
  ])('beim Anlegen an %s: Vom Feature bleibt nichts, und beide nennen Datei und Grund', async (name, broken) => {
    const wrap = (files: EnvironmentFiles): EnvironmentFiles => ({
      ...files,
      ...(broken ?? {
        makeFolder: async (...given: Parameters<EnvironmentFiles['makeFolder']>) =>
          given[1].endsWith('/issues') ? full : files.makeFolder(...given)
      })
    })
    const world = await boardWriters(FILES, { wrap })
    const before = world.contents()
    const entry = `.scratch/neu/${name}`
    expect(await world.cli('board.create-feature', { feature: 'neu', ...texts })).toEqual({ reason: 'write-failed' })
    expect(await world.ask(workflow.createFeature, { slug: 'neu', ...texts })).toEqual({
      ...{ kind: 'failed', reason: 'no-space', entry, created: [] }
    })
    expect(world.contents()).toEqual(before)
    const { features } = (await world.cli('board.show', {})) as { features: { id: string }[] }
    expect(features.map(({ id }) => id)).not.toContain('neu')
  })

  it('beim Einstellen: Das Feature bleibt aktiv, beide nennen, wie weit es kam, und ein zweiter Aufruf macht weiter', async () => {
    let room = 1
    const wrap = (files: EnvironmentFiles): EnvironmentFiles => ({
      ...files,
      update: (async (...given: Parameters<EnvironmentFiles['update']>) =>
        room-- > 0 ? files.update(...given) : full) as EnvironmentFiles['update']
    })
    const [byWindow, byCli] = [await boardWriters(FILES, { wrap }), await boardWriters(FILES, { wrap })]
    expect(await byWindow.ask(workflow.sunsetFeature, { feature: 'alpha', reason: '' })).toEqual({
      ...{ kind: 'failed', reason: 'no-space', entry: '.scratch/alpha/issues/03-c.md', tickets: 1 }
    })
    room = 1
    expect(await byCli.window('board.sunset-feature', { feature: 'alpha' })).toEqual({
      reason: 'write-failed',
      detail: { file: { ...full, entry: '.scratch/alpha/issues/03-c.md', done: 1 } }
    })
    expect(byCli.text(spec('alpha'))).toBe(FILES[spec('alpha') as keyof typeof FILES])
    room = 10
    expect(await byCli.cli('board.sunset-feature', { feature: 'alpha' })).toMatchObject({ tickets: 1 })
    expect(byCli.text(spec('alpha'))).toContain('sunset')
  })

  it('beim Bearbeiten bleibt spec.md, wie sie ist', async () => {
    const wrap = (files: EnvironmentFiles): EnvironmentFiles => ({ ...files, update: async () => full })
    const world = await boardWriters(FILES, { wrap })
    const before = world.contents()
    const revision = world.revision(spec('alpha'))
    expect(await world.window('board.edit-feature', { feature: 'alpha', revision, ...texts })).toEqual({
      reason: 'write-failed',
      detail: { file: { ...full, entry: spec('alpha') } }
    })
    expect(await world.ask(workflow.editFeature, { feature: 'alpha', hash: revision, ...texts })).toEqual({
      ...{ kind: 'failed', ...full, entry: spec('alpha') }
    })
    expect(world.contents()).toEqual(before)
  })
})
