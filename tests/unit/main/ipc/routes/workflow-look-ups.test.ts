/**
 * Was ein Fenster in der Bibliothek der Workflows liest (workflow-board/73): jeder Eintrag fragt seine Operation am Tor
 * und behält seine Antwortform, auch den Eintrag, den der Satz einer Ablehnung nennt.
 */
import { expect, it, vi } from 'vitest'
import { routeWorkflows } from '@src/main/ipc/routes/workflows'
import { absolutePath } from '@src/shared/brands'
import { workflows } from '@src/shared/contract/workflows'
import { createSerially } from '@src/shared/util/serially'
import type { WindowConnection } from '@src/main/ports/connection'
import { servicesOver } from '@tests/fakes/agent-board'
import { fakePage } from '@tests/fakes/connection'
import { memoryFiles } from '@tests/fakes/memory-files'
import { routeHarness } from '@tests/support/route-harness'
import { windowOperations } from '@tests/support/window-operations'
import { workflowProject } from '@tests/support/workflow-project'

const PROJECT = await workflowProject('Review')
const { id, draft, revision, skill, xml } = PROJECT
const FOLDER = '.minimap/workflows'
const page = fakePage(1)

function setup(files = memoryFiles({ ...PROJECT.files, [`${FOLDER}/Kaputt.bpmn`]: '<a' })) {
  const registry = {
    environmentOf: ({ id: window }: Pick<WindowConnection, 'id'>) =>
      window === page.id ? { name: 'Projekt', path: absolutePath('/projekt') } : null
  }
  const operations = windowOperations(servicesOver(files), registry)
  const answer = vi.spyOn(operations.gate, 'answer')
  const { call } = routeHarness<WindowConnection>((router) =>
    routeWorkflows(router, files, operations, createSerially())
  )
  return { call, answer }
}

it('jeder lesende Eintrag fragt seine Operation und behält seine Form', async () => {
  const { call, answer } = setup()
  expect(await call(workflows.list, undefined, page)).toMatchObject({
    items: [{ file: draft }, { version: '1' }],
    problems: [{ entry: 'Kaputt.bpmn', reason: 'xml' }]
  })
  expect(await call(workflows.open, { file: draft }, page)).toMatchObject({ file: draft, revision })
  expect(await call(workflows.version, { id, version: '1' }, page)).toMatchObject({ definition: { version: '1' } })
  expect(await call(workflows.inspect, { text: xml }, page)).toMatchObject({ name: 'Review' })
  const request = { file: draft, revision, personal: false, format: 'xml' as const }
  expect(await call(workflows.exportFile, request, page)).toEqual({ text: expect.stringContaining('<') })
  const state = await call(workflows.skillState, { id, version: '1' }, page)
  expect(state).toMatchObject({ name: skill, targets: [{ target: 'claude' }, { target: 'agents' }] })
  expect(state).not.toHaveProperty('removable')
  expect(answer.mock.calls.map(([{ operation }]) => operation)).toEqual([
    ...['workflows.list', 'workflows.open', 'workflows.version', 'workflows.inspect'],
    ...['workflows.export-file', 'workflows.skill-state']
  ])
})

it('eine Ablehnung nennt weiter die Datei, den Ordner der Bibliothek oder nichts', async () => {
  const { call } = setup()
  expect(await call(workflows.open, { file: 'Fehlt.bpmn' }, page)).toEqual({ reason: 'missing', entry: 'Fehlt.bpmn' })
  expect(await call(workflows.open, { file: '../x.bpmn' }, page)).toEqual({ reason: 'outside', entry: '../x.bpmn' })
  expect(await call(workflows.version, { id, version: '9' }, page)).toEqual({ reason: 'binding', entry: FOLDER })
  expect(await call(workflows.inspect, { text: '<a' }, page)).toEqual({ reason: 'xml', entry: '' })
  const old = { file: draft, revision: 'alt', personal: false, format: 'xml' as const }
  expect(await call(workflows.exportFile, old, page)).toEqual({ reason: 'changed', entry: draft })
  expect(await call(workflows.skillState, { id, version: '9' }, page)).toMatchObject({
    reason: 'not-published',
    removable: [{ target: 'agents', folder: skill }]
  })
})

it('ein nicht lesbarer Ordner der Bibliothek steht als Eintrag in der Ablehnung', async () => {
  const { call } = setup(memoryFiles({ '.minimap/workflows': 'eine Datei' }))
  expect(await call(workflows.list, undefined, page)).toEqual({ reason: 'not-a-file', entry: FOLDER })
  expect(await call(workflows.version, { id, version: '1' }, page)).toEqual({ reason: 'not-a-file', entry: FOLDER })
})

it.each(['denied', 'locked'] as const)('ein Ordner mit dem Grund %s behält ihn im Fenster', async (reason) => {
  const files = memoryFiles(PROJECT.files)
  const { call } = setup({
    ...files,
    list: async (environment, folder, ...rest) =>
      folder === FOLDER ? { reason } : files.list(environment, folder, ...rest)
  })
  expect(await call(workflows.list, undefined, page)).toEqual({ reason, entry: FOLDER })
  expect(await call(workflows.version, { id, version: '1' }, page)).toEqual({ reason, entry: FOLDER })
})

it('eine zu große Datei steht beim Export mit ihrem Namen in der Ablehnung', async () => {
  const { call } = setup(memoryFiles({ [`${FOLDER}/Gross.bpmn`]: 'x'.repeat(1_000_001) }))
  const request = { file: 'Gross.bpmn', revision, personal: false, format: 'xml' as const }
  expect(await call(workflows.exportFile, request, page)).toEqual({ reason: 'too-large', entry: 'Gross.bpmn' })
})

it('ohne Umgebung sagt der Zustand als Skill `folder-not-open`, ohne das Tor zu fragen', async () => {
  const { call, answer } = setup()
  expect(await call(workflows.skillState, { id, version: '1' }, fakePage(2))).toEqual({ reason: 'folder-not-open' })
  expect(answer).not.toHaveBeenCalled()
})
