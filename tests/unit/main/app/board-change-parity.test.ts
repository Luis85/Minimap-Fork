/**
 * Ein Handler, zwei Wege, für das Schreiben (workflow-board/72): Fenster und CLI hinterlassen für jede Art von
 * `workflow.update` und für jedes neue Ticket dieselben Dateien, ein veralteter Stand schreibt nichts, und jede Ablehnung
 * hat ihren Grund und im Fenster ihr altes Wort.
 */
import { describe, expect, it } from 'vitest'
import { KERNEL_OPERATIONS } from '@src/shared/agent-api/kernel-operations'
import type { EnvironmentFiles } from '@src/main/ports/environment-files'
import type { BoardTicketChange } from '@src/shared/workflow/model'
import { sid } from '@tests/fakes/session-id'
import { boardWriters } from '@tests/support/board-writers'

const at = (file: string) => `.scratch/alpha/issues/${file}`
const [OPEN, DONE, CLOSED, ARCHIVED] = [at('01-a.md'), at('02-b.md'), at('03-c.md'), at('04-d.md')]
const [DECLINED, BLOCKED, STARTED] = [at('05-e.md'), at('06-f.md'), at('07-g.md')]
const SUNSET = '.scratch/weg/issues/01-weg.md'
const plan = { kind: 'standard', expectation: 'Ist da', reference: { kind: 'manual' } } as const

/** Ein Ticket mit Status, Frontmatter und Kriterien. */
const ticket = (number: string, status: string, front = '', criteria = '- [ ] a\n- [ ] b\n') =>
  `${front && `---\n${front}\n---\n\n`}# ${number}: T\n\n**Type:** task\n\n**Status:** ${status}\n\n## Abnahmekriterien\n\n${criteria}`
const FILES = {
  '.scratch/alpha/spec.md': '# Alpha\n',
  '.scratch/weg/spec.md': '# Weg\n\n**Status:** sunset\n',
  'docs/alt.md': 'Alt',
  [OPEN]: ticket('01', 'ready-for-agent', 'references: ["docs/alt.md"]\nsessions: ["s1", "s2"]'),
  [DONE]: ticket('02', 'ready-for-human', '', '- [x] a\n'),
  [CLOSED]: ticket('03', 'resolved', 'resolved_from: ready-for-human'),
  [ARCHIVED]: ticket('04', 'archived', 'archived_from: ready-for-agent'),
  [DECLINED]: ticket('05', 'wontfix'),
  [BLOCKED]: ticket('06', 'ready-for-human', 'blocked_by: ["01"]', '- [x] a\n'),
  [STARTED]: ticket('07', 'needs-triage'),
  [SUNSET]: ticket('01', 'ready-for-agent')
}

/** Je Art: das Ticket, die Änderung des Fensters, die Operation mit ihren Feldern und was danach in der Datei steht. */
const CHANGES: [string, BoardTicketChange, string, object, string][] = [
  [OPEN, { kind: 'stage', stage: 'build' }, 'board.move-ticket', { column: 'build' }, 'stage: build'],
  [OPEN, { kind: 'status', status: 'needs-info' }, 'board.move-ticket', { status: 'needs-info' }, 'needs-info'],
  [
    OPEN,
    { kind: 'criterion', index: 1, label: 'b', checked: true },
    'board.check-criterion',
    { index: 1, label: 'b', checked: true },
    '- [x] b'
  ],
  [
    OPEN,
    { kind: 'removeCriterion', index: 0, label: 'a' },
    'board.remove-criterion',
    { index: 0, label: 'a' },
    'Abnahmekriterien\n\n- [ ] b'
  ],
  [
    OPEN,
    { kind: 'criterionPlan', index: 0, label: 'a', plan },
    'board.plan-criterion',
    { index: 0, label: 'a', plan },
    'Prüfung: standard · Ist da · manual'
  ],
  [OPEN, { kind: 'addCriterion', label: 'c', plan }, 'board.add-criterion', { label: 'c', plan }, '- [ ] c'],
  [DONE, { kind: 'resolve' }, 'board.resolve-ticket', {}, 'resolved'],
  [CLOSED, { kind: 'reopen' }, 'board.reopen-ticket', {}, '**Status:** ready-for-human'],
  [OPEN, { kind: 'archive' }, 'board.archive-ticket', {}, 'archived'],
  [ARCHIVED, { kind: 'restore' }, 'board.restore-ticket', {}, '**Status:** ready-for-agent'],
  [OPEN, { kind: 'addReference', path: 'docs/neu.md' }, 'board.add-reference', { path: 'docs/neu.md' }, 'docs/neu.md'],
  [OPEN, { kind: 'removeReference', path: 'docs/alt.md' }, 'board.remove-reference', { path: 'docs/alt.md' }, 's1'],
  [
    OPEN,
    { kind: 'linkSession', sessionId: sid('s3'), stage: 'build' },
    'board.link-session',
    { session: 's3', column: 'build' },
    's3'
  ],
  [
    OPEN,
    { kind: 'linkSession', sessionId: sid('s3'), linked: true },
    'board.link-session',
    { session: 's3', linked: true },
    's3'
  ],
  [OPEN, { kind: 'unlinkSession', sessionIds: [sid('s1')] }, 'board.unlink-session', { sessions: ['s1'] }, 's2']
]

it('jede schreibende Operation am Ticket ist hier genannt, alle verlangen „Steuern“', () => {
  const writing = KERNEL_OPERATIONS.filter(({ useCase }) => useCase === 'change-a-ticket')
  const named = [...new Set(CHANGES.map(([, , operation]) => operation)), 'board.set-status']
  expect(writing.map(({ id }) => id).toSorted()).toEqual(named.filter((id) => id !== 'board.move-ticket').toSorted())
  for (const { id, access, effect } of writing) expect([access, effect], id).toEqual(['control', 'write'])
})

describe.each(CHANGES)('%s %j', (path, change, operation, more, written) => {
  it('Fenster und CLI schreiben dieselbe Datei und nennen denselben Stand', async () => {
    const [byWindow, byCli] = [await boardWriters(FILES), await boardWriters(FILES)]
    const revision = byCli.revision(path)
    const shown = await byWindow.update(path, revision, change)
    const told = await byCli.cli(operation, { ticket: path, revision, ...more })
    expect(byCli.contents()).toEqual(byWindow.contents())
    expect(byCli.text(path)).not.toBe(FILES[path as keyof typeof FILES])
    expect(byCli.text(path)).toContain(written)
    // Das Fenster bekommt das ganze Ticket, die CLI Status, Spalte und Stand.
    if (shown.kind !== 'saved') throw new Error(shown.kind)
    expect(shown.ticket).toMatchObject({ path, hash: byCli.revision(path), markdown: byCli.text(path) })
    expect(told).toEqual({
      ...{ ticket: path, status: shown.ticket.status, revision: shown.ticket.hash, worktreesKnown: false },
      column: expect.any(String)
    })
  })

  it('mit veraltetem Stand schreibt keiner; das Fenster bekommt den neuen dazu', async () => {
    const world = await boardWriters(FILES)
    const before = world.contents()
    expect(await world.cli(operation, { ticket: path, revision: 'alt', ...more })).toEqual({
      reason: 'revision-changed'
    })
    expect(await world.update(path, 'alt', change)).toMatchObject({
      kind: 'changed',
      ticket: { path, hash: world.revision(path) }
    })
    expect(world.contents()).toEqual(before)
  })

  it('unter „Steuern“ ändert die CLI nichts', async () => {
    for (const level of [null, 'view', 'see'] as const) {
      const world = await boardWriters(FILES, { level })
      const before = world.contents()
      const input = { ticket: path, revision: world.revision(path), ...more }
      expect(await world.cli(operation, input)).toEqual({ reason: 'access-pending' })
      expect(world.contents()).toEqual(before)
    }
  })
})

describe('Ablehnungen', () => {
  const REFUSED: [string, BoardTicketChange, string, object, string, string][] = [
    [
      OPEN,
      { kind: 'criterion', index: 0, label: 'x', checked: true },
      'board.check-criterion',
      { index: 0, label: 'x', checked: true },
      ...(['criterion-not-found', 'gone'] as const)
    ],
    [OPEN, { kind: 'resolve' }, 'board.resolve-ticket', {}, 'criteria-open', 'criteria'],
    [BLOCKED, { kind: 'resolve' }, 'board.resolve-ticket', {}, 'blockers-open', 'blocked'],
    [CLOSED, { kind: 'resolve' }, 'board.resolve-ticket', {}, 'ticket-closed', 'closed'],
    [CLOSED, { kind: 'stage', stage: 'build' }, 'board.move-ticket', { column: 'build' }, 'ticket-closed', 'column'],
    [OPEN, { kind: 'stage', stage: 'weg' }, 'board.move-ticket', { column: 'weg' }, 'column-refused', 'column'],
    [STARTED, { kind: 'stage', stage: 'build' }, 'board.move-ticket', { column: 'build' }, 'in-triage', 'triage'],
    [
      CLOSED,
      { kind: 'status', status: 'needs-info' },
      'board.move-ticket',
      { status: 'needs-info' },
      ...(['ticket-closed', 'closed'] as const)
    ],
    [
      SUNSET,
      { kind: 'status', status: 'needs-info' },
      'board.move-ticket',
      { status: 'needs-info' },
      ...(['feature-sunset', 'sunset'] as const)
    ],
    [OPEN, { kind: 'addReference', path: '../x' }, 'board.add-reference', { path: '../x' }, 'outside-scope', 'outside'],
    [
      OPEN,
      { kind: 'addReference', path: 'docs/a?.md' },
      'board.add-reference',
      { path: 'docs/a?.md' },
      'unsupported',
      'unsupported'
    ]
  ]
  it.each(REFUSED)('%s %j: %s %j ist %s, im Fenster „%s“', async (path, change, operation, more, reason, word) => {
    const world = await boardWriters(FILES)
    const before = world.contents()
    const revision = world.revision(path)
    expect(await world.cli(operation, { ticket: path, revision, ...more })).toEqual({ reason })
    expect(await world.update(path, revision, change)).toEqual({ kind: 'refused', reason: word })
    expect(world.contents()).toEqual(before)
  })

  it('mehr als 200 Referenzen nimmt kein Ticket', async () => {
    const many = JSON.stringify(Array.from({ length: 200 }, (_, one) => `docs/${one}.md`))
    const world = await boardWriters({ ...FILES, [OPEN]: ticket('01', 'ready-for-agent', `references: ${many}`) })
    const revision = world.revision(OPEN)
    expect(await world.cli('board.add-reference', { ticket: OPEN, revision, path: 'neu.md' })).toEqual({
      reason: 'too-many-references'
    })
    expect(await world.update(OPEN, revision, { kind: 'addReference', path: 'neu.md' })).toEqual({
      ...{ kind: 'refused', reason: 'limit' }
    })
  })

  it('ein Ticket, das nicht auf dem Board steht, gibt es nicht', async () => {
    const world = await boardWriters(FILES)
    const gone = at('99-fort.md')
    expect(await world.cli('board.archive-ticket', { ticket: gone, revision: 'a' })).toEqual({ reason: 'not-found' })
    expect(await world.update(gone, 'a', { kind: 'archive' })).toEqual({
      ...{ kind: 'failed', reason: 'missing', entry: gone }
    })
  })
})

describe('wontfix entscheidet nur der Mensch', () => {
  it('das Fenster setzt es und nimmt es zurück, die CLI bekommt human-only', async () => {
    const world = await boardWriters(FILES)
    const set = { ticket: OPEN, revision: world.revision(OPEN), status: 'wontfix' }
    const before = world.contents()
    expect(await world.cli('board.set-status', set)).toEqual({ reason: 'human-only' })
    expect(await world.cli('board.move-ticket', set)).toEqual({ reason: 'invalid-input' })
    expect(world.contents()).toEqual(before)
    expect(await world.update(OPEN, set.revision, { kind: 'status', status: 'wontfix' })).toMatchObject({
      ...{ kind: 'saved', ticket: { status: 'wontfix' } }
    })
    const revision = world.revision(DECLINED)
    const back = { ticket: DECLINED, revision, status: 'needs-info' }
    expect(await world.cli('board.move-ticket', back)).toEqual({ reason: 'ticket-closed' })
    expect(await world.update(DECLINED, revision, { kind: 'status', status: 'needs-info' })).toMatchObject({
      ...{ kind: 'saved', ticket: { status: 'needs-info' } }
    })
  })
})

describe('wontfix gilt nicht als erledigt', () => {
  it('schließen kann es nur das Fenster; für die CLI bleibt es, und was daran hängt, bleibt blockiert', async () => {
    const world = await boardWriters({
      ...FILES,
      [DECLINED]: ticket('05', 'wontfix', '', '- [x] a\n'),
      [BLOCKED]: ticket('06', 'ready-for-agent', 'blocked_by: ["05"]')
    })
    const input = { ticket: DECLINED, revision: world.revision(DECLINED) }
    const before = world.contents()
    expect(await world.cli('board.resolve-ticket', input)).toEqual({ reason: 'ticket-closed' })
    expect(world.contents()).toEqual(before)
    const { tickets } = (await world.cli('board.show', {})) as { tickets: { ticket: string; openBlockers: string[] }[] }
    expect(tickets.find((one) => one.ticket === BLOCKED)?.openBlockers).toEqual(['05'])
    expect(await world.update(DECLINED, input.revision, { kind: 'resolve' })).toMatchObject({
      ...{ kind: 'saved', ticket: { status: 'resolved' } }
    })
  })
})

it('ist das Ticket nach dem Schreiben kurz nicht lesbar, meldet das Fenster es trotzdem als gespeichert', async () => {
  let blocked = 0
  const wrap = (files: EnvironmentFiles): EnvironmentFiles => ({
    ...files,
    update: (async (...input: Parameters<typeof files.update>) => {
      const done = await files.update(...input)
      blocked = 2
      return done
    }) as typeof files.update,
    readText: async (environment, entry, ...rest) =>
      entry === OPEN && blocked-- > 0 ? { reason: 'failed' } : files.readText(environment, entry, ...rest)
  })
  const world = await boardWriters(FILES, { wrap })
  const change = { kind: 'addCriterion', label: 'neu', plan } as const
  expect(await world.update(OPEN, world.revision(OPEN), change)).toMatchObject({
    ...{ kind: 'saved', ticket: { path: OPEN } }
  })
  expect(world.text(OPEN)?.match(/- \[ \] neu/g)).toHaveLength(1)
})

it('das Wiederöffnen steht im Prüfverlauf, auch wenn die CLI es tat', async () => {
  const world = await boardWriters(FILES)
  world.parts.reviewProfile.history.set(world.environment, true)
  const input = { ticket: CLOSED, revision: world.revision(CLOSED) }
  expect(await world.cli('board.reopen-ticket', input)).toMatchObject({ status: 'ready-for-human' })
  // Ein offenes Ticket wieder öffnen ändert nichts und zählt nicht.
  await world.cli('board.reopen-ticket', { ticket: OPEN, revision: world.revision(OPEN) })
  expect(await world.cli('board.review-history', {})).toMatchObject({ events: [{ kind: 'reopened' }] })
})
