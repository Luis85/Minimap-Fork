/**
 * Ein Handler, zwei Wege (workflow-board/73): Fenster und CLI bekommen für jede lesende Operation der Workflows dieselbe
 * Antwort, ein Aufrufer unter ihrer Stufe einen Grund, und keine Antwort nennt ein Geheimnis.
 */
import { describe, expect, it } from 'vitest'
import { boardParts, boardServicesOver, servicesOf } from '@tests/fakes/agent-board'
import { memoryFiles } from '@tests/fakes/memory-files'
import { boardFaces } from '@tests/support/board-faces'
import { done, workflow } from '@tests/support/autopilot-world'
import { workflowProject } from '@tests/support/workflow-project'
import { createWorkflowLibrary } from '@src/main/workflows'
import { KERNEL_OPERATIONS } from '@src/shared/agent-api/kernel-operations'
import * as runs from '@src/shared/agent-api/operations/read-the-workflow-runs'
import { absolutePath } from '@src/shared/brands'

const PROJECT = await workflowProject('Review')
const { id, draft, published, revision, xml, skill } = PROJECT
const EXPORT = { file: draft, revision, personal: false }

/** Je Operation eine Eingabe und etwas, das nur eine wirkliche Antwort enthält. */
const CASES: [string, object, object][] = [
  ['workflows.list', {}, { items: [{ file: draft, name: 'Review' }, { version: '1' }], problems: [] }],
  ['workflows.open', { file: draft }, { file: draft, revision, definition: { id } }],
  ['workflows.open', { file: published }, { file: published, definition: { version: '1' } }],
  ['workflows.version', { id, version: '1' }, { file: published, definition: { id } }],
  ['workflows.inspect', { text: xml }, { name: 'Review', calls: [] }],
  ['workflows.export-file', { ...EXPORT, format: 'xml' }, { text: expect.stringContaining('<') }],
  ['workflows.export-file', { ...EXPORT, format: 'package' }, { text: expect.stringContaining('minimap-workflow') }],
  ['workflows.export-file', { ...EXPORT, format: 'markdown' }, { text: expect.stringContaining('# Review') }],
  [
    'workflows.skill-state',
    { id, version: '1', language: 'de' },
    { name: skill, targets: [{ status: { state: 'missing' } }, { status: { state: 'current' } }], removable: [] }
  ],
  [
    'workflows.skill-state',
    { id, version: '9' },
    { name: null, targets: [], removable: [{ target: 'agents', folder: skill }] }
  ]
]

const over = (more: Record<string, string> = {}) => {
  const files = memoryFiles({ ...PROJECT.files, ...more })
  return { files, services: servicesOf(boardServicesOver(boardParts(files))) }
}

it('jede lesende Operation der Workflows ist hier genannt', () => {
  // Die der Läufe nennt `workflow-run-parity.test.ts` auf dieselbe Weise.
  const ofRuns = new Set<string>(Object.values(runs).map(({ id }) => id))
  const reading = KERNEL_OPERATIONS.filter(
    (one) => one.id.startsWith('workflows.') && one.effect === 'read' && !ofRuns.has(one.id)
  )
  expect([...new Set(CASES.map(([operation]) => operation))].toSorted()).toEqual(
    reading.map((one) => one.id).toSorted()
  )
  for (const { id: operation, access } of reading) expect(access, operation).toBe('see')
})

describe.each(CASES)('%s %#', (operation, input, answer) => {
  it('Fenster und CLI bekommen dieselbe Antwort, und keine Datei ändert sich', async () => {
    const { files, services } = over()
    const before = new Map(files.contents())
    const { window, cli } = await boardFaces(services, 'see')
    const shown = await window(operation, input)
    expect(shown).toMatchObject(answer)
    expect(await cli(operation, input)).toEqual(JSON.parse(JSON.stringify(shown)))
    expect(files.contents()).toEqual(before)
  })

  it('unter „Sehen“ kommt ein Grund, kein Wert; das Fenster braucht keine Stufe', async () => {
    for (const level of [undefined, 'view'] as const) {
      const { cli, window } = await boardFaces(over().services, level)
      expect(await cli(operation, input)).toEqual({ reason: 'access-pending' })
      expect(await window(operation, input)).not.toHaveProperty('reason')
    }
  })
})

it('ein Grund sagt, ob er die genannte Datei meint', async () => {
  const { window, cli } = await boardFaces(over({ '.minimap/workflows/Kaputt.bpmn': '<a' }).services, 'see')
  const file = { path: '/file' }
  expect(await window('workflows.open', { file: 'Fehlt.bpmn' })).toEqual({ reason: 'missing', detail: file })
  expect(await window('workflows.open', { file: 'Kaputt.bpmn' })).toEqual({ reason: 'xml', detail: file })
  expect(await window('workflows.open', { file: '../fremd.bpmn' })).toEqual({ reason: 'outside-scope', detail: file })
  expect(await cli('workflows.open', { file: 'Fehlt.bpmn' })).toEqual({ reason: 'missing' })
  expect(await window('workflows.version', { id, version: '9' })).toEqual({ reason: 'binding' })
  expect(await window('workflows.inspect', { text: '<a' })).toEqual({ reason: 'xml' })
  const old = { ...EXPORT, revision: 'alt', format: 'xml' }
  expect(await window('workflows.export-file', old)).toEqual({ reason: 'changed', detail: file })
})

it('Export und Prüfung eines Texts geben einen Workflow mit einem Geheimnis nicht heraus', async () => {
  const files = memoryFiles(PROJECT.files)
  const library = createWorkflowLibrary(files, absolutePath('/u'))
  const definition = workflow('Geheim', {}, { settings: { completion: 'confirmation', prompt: 'token=ghp_abc123' } })
  const secret = done(await library.create({ file: 'Geheim.bpmn', definition }))
  const { window, cli } = await boardFaces(servicesOf(boardServicesOver(boardParts(files))), 'see')
  const text = new TextDecoder().decode(files.contents().get('.minimap/workflows/Geheim.bpmn'))
  for (const ask of [window, cli]) {
    for (const format of ['xml', 'package', 'markdown']) {
      const input = { file: secret.file, revision: secret.revision, personal: false, format }
      expect(await ask('workflows.export-file', input), format).toEqual({ reason: 'sensitive' })
    }
    expect(await ask('workflows.inspect', { text })).toEqual({ reason: 'sensitive' })
  }
})
