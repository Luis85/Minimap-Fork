/**
 * Ein Handler, zwei Wege (workflow-board/71, 79): Fenster und CLI bekommen für jede lesende Operation des Boards dieselbe
 * Antwort, ein Aufrufer unter ihrer Stufe einen Grund, und keine Antwort nennt ein Geheimnis aus Minimaps Datenordner.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { KERNEL_OPERATIONS } from '@src/shared/agent-api/kernel-operations'
import { U } from '@tests/support/agent-api-example'
import { boardParts, boardServicesOver, servicesOf } from '@tests/fakes/agent-board'
import { defaultImportFields } from '@src/shared/workflow/import/mapping'
import { memoryMarkdownSource } from '@tests/fakes/markdown-source'
import { memoryFiles } from '@tests/fakes/memory-files'
import { ASSET_ID, HEAD, RETURN_ID, reviewedTicket, reviewSources } from '@tests/support/reviewed-ticket'
import { boardFaces } from '@tests/support/board-faces'

const TICKET = '.scratch/alpha/issues/01-a.md'
/** Ein zweites Ticket, dessen Prüfung alles hat, was sich lesen lässt. */
const REVIEWED = reviewedTicket('.scratch/beta/issues/07-geprueft.md', 'Geprüft')
const OF_REVIEWED = { ticket: REVIEWED.path }
const PNG = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 13])
const FILES = {
  ...REVIEWED.files,
  '.scratch/alpha/spec.md': '# Alpha\n',
  '.scratch/alpha/specs/plan.md': '# Plan\n\n## Anforderungen\n\n- **A1** · muss · Findet\n',
  [TICKET]: '# 01: A\n\n**Type:** task\n\n**Status:** ready-for-agent\n',
  '.scratch/alpha/issues/assets/01-a-1.png': PNG,
  '.minimap/ticket-order.json': '{ "version": 1, "tickets": ["alpha/01"] }',
  '.minimap/templates/eigen.md': '---\nname: Eigen\nentries: [ticket]\n---\n\nText\n'
}

/** Eine Quelle für den Import und ihre Zuordnung (workflow-board/84). */
const SOURCE = `${U}/docs/anforderungen`
const MAPPING = { fields: defaultImportFields, types: { Feature: { level: 'feature' } }, statuses: {} }
const markdownSource = memoryMarkdownSource({ [`${SOURCE}/Suche.md`]: '---\ntype: Feature\n---\n' })

/** Je Operation eine Eingabe und etwas, das nur eine wirkliche Antwort enthält. */
const CASES: [string, object, unknown][] = [
  ['board.watch', {}, { tickets: [{ title: 'A' }, { title: 'Geprüft' }] }],
  ['board.watch', { feature: 'alpha' }, { features: [{ id: 'alpha' }] }],
  ['board.watch-config', {}, { source: 'local' }],
  ['board.watch-templates', {}, { repo: [{ id: 'eigen' }] }],
  ['board.watch-map', { days: 30 }, { folded: {} }],
  ['board.check-root', { root: '.scratch' }, { problem: null }],
  ['board.ticket-image', { ticket: TICKET, src: 'assets/01-a-1.png' }, { mimeType: 'image/png', bytes: 12 }],
  ['board.plan-templates', { origin: 'repo' }, { entries: expect.arrayContaining([expect.anything()]) }],
  ['board.check-files', { paths: [TICKET, 'fehlt'] }, { files: [{ exists: true }, { exists: false }] }],
  ['board.feature-plans', { feature: 'alpha' }, { plans: [{ title: 'Plan' }] }],
  ['board.review-history', {}, { enabled: false }],
  ['board.ticket-copy', { ticket: TICKET }, { worktree: null, file: `${U}/${TICKET}` }],
  ['board.ticket-order', {}, { tickets: ['alpha/01'], problem: null }],
  ['board.point-evidence', OF_REVIEWED, { entries: [{ text: 'Geprüft', files: [{ name: 'bild.png' }, {}] }] }],
  [
    'board.point-asset',
    { ...OF_REVIEWED, id: ASSET_ID },
    { mimeType: 'image/png', data: Buffer.from(REVIEWED.image).toString('base64') }
  ],
  ['board.extra-choices', REVIEWED.scope, { choices: [{ path: 'Geprüft.ts', decision: 'accept' }] }],
  ['board.return-history', OF_REVIEWED, { entries: [{ id: RETURN_ID, action: { task: 'Geprüft' } }] }],
  ['board.recheck-files', { ...OF_REVIEWED, id: RETURN_ID, head: HEAD }, { files: ['b.ts'] }],
  ['board.independent-review', OF_REVIEWED, { enabled: true, state: 'running' }],
  ['board.runbook', OF_REVIEWED, { steps: [{ name: 'Geprüft' }] }],
  ['board.review-notes', OF_REVIEWED, { notes: [{ text: 'Geprüft' }] }],
  ['board.review-design', OF_REVIEWED, { design: { path: REVIEWED.design } }],
  ['board.assignment', OF_REVIEWED, { original: { title: 'Geprüft' }, current: { title: 'Geprüft' } }],
  ['board.open-import-source', { source: SOURCE }, { files: 1, survey: { types: [{ value: 'Feature' }] } }],
  ['board.survey-import', { source: SOURCE, fields: defaultImportFields }, { mapping: { types: { Feature: {} } } }],
  ['board.preview-import', { source: SOURCE, mapping: MAPPING }, { features: 1 }]
]

/** Der Auftrag von jetzt nennt seine Zeit; für zwei gleiche Antworten steht die Uhr. */
beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'], now: 1_000 })
})
afterEach(() => vi.useRealTimers())

function services() {
  const parts = boardParts(memoryFiles(FILES))
  REVIEWED.save(parts.reviewProfile, U)
  return servicesOf(boardServicesOver({ ...parts, markdownSource, review: reviewSources() }))
}

it('jede lesende Operation des Boards ist hier genannt', () => {
  const reading = KERNEL_OPERATIONS.filter(({ id, effect }) => id.startsWith('board.') && effect === 'read')
  const known = reading.map(({ id }) => id).filter((id) => id !== 'board.show')
  expect([...new Set(CASES.map(([id]) => id))].toSorted()).toEqual(known.toSorted())
  for (const { id, access } of reading) expect(access, id).toBe('see')
})

describe.each(CASES)('%s %j', (operation, input, answer) => {
  it('Fenster und CLI bekommen dieselbe Antwort', async () => {
    const { window, cli } = await boardFaces(services(), 'see')
    const shown = await window(operation, input)
    expect(shown).toMatchObject(answer as object)
    expect(await cli(operation, input)).toEqual(JSON.parse(JSON.stringify(shown)))
  })

  it('unter „Sehen“ kommt ein Grund, kein Wert; das Fenster braucht keine Stufe', async () => {
    for (const level of [undefined, 'view'] as const) {
      const { cli, window } = await boardFaces(services(), level)
      expect(await cli(operation, input)).toEqual({ reason: 'access-pending' })
      expect(await window(operation, input)).not.toHaveProperty('reason')
    }
  })
})

it('ein Board über der Grenze einer Antwort: Das Fenster zeigt es, eine CLI liest je Feature', async () => {
  const text = `# 02: Groß\n\n**Status:** ready-for-agent\n\n${'x'.repeat(900_000)}\n`
  const many = Object.fromEntries([2, 3, 4, 5, 6].map((n) => [`.scratch/gross/issues/0${n}-g.md`, text]))
  const over = servicesOf(boardServicesOver(boardParts(memoryFiles({ ...FILES, ...many }))))
  const { window, cli } = await boardFaces(over, 'see')
  expect(await window('board.watch', {})).toMatchObject({ tickets: { length: 7 } })
  expect(await cli('board.watch', {})).toEqual({ reason: 'reply-too-large' })
  expect(await cli('board.watch', { feature: 'alpha' })).toMatchObject({ tickets: { length: 1 } })
})

it('der Strom des Boards nennt am Feature „Ohne Feature“ die Marke `withoutFeature`', async () => {
  const spec = '---\ntitle: "Lose"\nimported_bucket: "without-feature"\n---\n\n# Lose\n'
  const marked = servicesOf(boardServicesOver(boardParts(memoryFiles({ ...FILES, '.scratch/lose/spec.md': spec }))))
  const { window, cli } = await boardFaces(marked, 'see')
  for (const ask of [window, cli])
    expect(await ask('board.watch', { feature: 'lose' })).toMatchObject({ features: [{ withoutFeature: true }] })
})
