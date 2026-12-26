/**
 * Ein Handler, zwei Wege (workflow-board/71, 79): Fenster und CLI bekommen für jede lesende Operation des Boards dieselbe
 * Antwort, ein Aufrufer unter ihrer Stufe einen Grund, und keine Antwort nennt ein Geheimnis aus Minimaps Datenordner.
 */
import { describe, expect, it } from 'vitest'
import { KERNEL_OPERATIONS } from '@src/shared/agent-api/kernel-operations'
import { boardParts, boardServicesOver, servicesOf } from '@tests/fakes/agent-board'
import { memoryFiles } from '@tests/fakes/memory-files'
import { boardFaces } from '@tests/support/board-faces'

const TICKET = '.scratch/alpha/issues/01-a.md'
const PNG = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 13])
const FILES = {
  '.scratch/alpha/spec.md': '# Alpha\n',
  '.scratch/alpha/specs/plan.md': '# Plan\n\n## Anforderungen\n\n- **A1** · muss · Findet\n',
  [TICKET]: '# 01: A\n\n**Type:** task\n\n**Status:** ready-for-agent\n',
  '.scratch/alpha/issues/assets/01-a-1.png': PNG,
  '.minimap/templates/eigen.md': '---\nname: Eigen\nentries: [ticket]\n---\n\nText\n'
}

/** Je Operation eine Eingabe und etwas, das nur eine wirkliche Antwort enthält. */
const CASES: [string, object, unknown][] = [
  ['board.watch', {}, { tickets: [{ title: 'A' }] }],
  ['board.watch', { feature: 'alpha' }, { features: [{ id: 'alpha' }] }],
  ['board.watch-config', {}, { source: 'local' }],
  ['board.watch-templates', {}, { repo: [{ id: 'eigen' }] }],
  ['board.watch-map', { days: 30 }, { folded: {} }],
  ['board.check-root', { root: '.scratch' }, { problem: null }],
  ['board.ticket-image', { ticket: TICKET, src: 'assets/01-a-1.png' }, { mimeType: 'image/png', bytes: 12 }],
  ['board.plan-templates', { origin: 'repo' }, { entries: expect.arrayContaining([expect.anything()]) }],
  ['board.check-files', { paths: [TICKET, 'fehlt'] }, { files: [{ exists: true }, { exists: false }] }],
  ['board.feature-plans', { feature: 'alpha' }, { plans: [{ title: 'Plan' }] }],
  ['board.review-history', {}, { enabled: false }]
]

const services = () => servicesOf(boardServicesOver(boardParts(memoryFiles(FILES))))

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
  const many = Object.fromEntries([2, 3, 4, 5, 6].map((n) => [`.scratch/beta/issues/0${n}-g.md`, text]))
  const over = servicesOf(boardServicesOver(boardParts(memoryFiles({ ...FILES, ...many }))))
  const { window, cli } = await boardFaces(over, 'see')
  expect(await window('board.watch', {})).toMatchObject({ tickets: { length: 6 } })
  expect(await cli('board.watch', {})).toEqual({ reason: 'reply-too-large' })
  expect(await cli('board.watch', { feature: 'alpha' })).toMatchObject({ tickets: { length: 1 } })
})
