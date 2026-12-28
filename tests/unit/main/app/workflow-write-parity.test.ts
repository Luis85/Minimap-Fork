/**
 * Ein Handler, zwei Wege, für das Schreiben an der Bibliothek der Workflows (workflow-board/85): Fenster und CLI
 * hinterlassen dieselben Dateien, geschrieben wird nur über den gelesenen Stand und je Projekt nacheinander, und eine
 * veröffentlichte Fassung bleibt Byte für Byte, wie sie ist.
 */
import { describe, expect, it } from 'vitest'
import { routeWorkflows } from '@src/main/ipc/routes/workflows'
import type { WindowConnection } from '@src/main/ports/connection'
import type { EnvironmentFiles } from '@src/main/ports/environment-files'
import { traitsOf } from '@src/shared/agent-api/define-operation'
import { KERNEL_OPERATIONS } from '@src/shared/agent-api/kernel-operations'
import type { GrantLevel } from '@src/shared/agent-api/access'
import { workflows, type LibraryProblem, type WorkflowDocument } from '@src/shared/contract/workflows'
import { createSerially } from '@src/shared/util/serially'
import type { WorkflowDefinition } from '@src/shared/workflows/model'
import { boardParts, boardServicesOver, servicesOf } from '@tests/fakes/agent-board'
import { fakePage } from '@tests/fakes/connection'
import { memoryFiles } from '@tests/fakes/memory-files'
import { codex, ownAgent, U } from '@tests/support/agent-api-example'
import { done, workflow } from '@tests/support/autopilot-world'
import { boardFaces } from '@tests/support/board-faces'
import { deferred } from '@tests/support/deferred'
import { routeHarness } from '@tests/support/route-harness'
import { gateOfBoard, windowOperations } from '@tests/support/window-operations'
import { workflowProject } from '@tests/support/workflow-project'

const PROJECT = await workflowProject('Review')
const { draft, published, revision, publishedRevision, definition, xml } = PROJECT
const DRAFT = { file: draft, revision }
const VERSION = { file: published, revision: publishedRevision }
const LIBRARY = '.minimap/workflows'
const other = (id: string): WorkflowDefinition => ({ ...workflow('Neu'), id })
const file = { path: '/file' }

/** Ein Projekt im Speicher mit dem Fenster und der CLI darüber. */
async function world(options: { level?: GrantLevel; wrap?: (files: EnvironmentFiles) => EnvironmentFiles } = {}) {
  const { level = 'control', wrap = (files) => files } = options
  const memory = memoryFiles(PROJECT.files)
  const page = fakePage(1) as WindowConnection
  const parts = boardParts(wrap(memory), [{ page, environment: { path: U, name: 'U' } }])
  const projectWrites = createSerially()
  const services = servicesOf(boardServicesOver({ ...parts, projectWrites }), () => [U])
  const operations = windowOperations(services, parts.registry as never)
  const { call } = routeHarness<WindowConnection>((router) =>
    routeWorkflows(router, parts.files, operations, projectWrites)
  )
  const { cli } = await boardFaces(services, level)
  const gate = gateOfBoard(services)
  return {
    ...{ projectWrites, page },
    cli: (verb: string, input: object) => cli(`workflows.${verb}`, input),
    ask: (verb: string, input: object, caller = codex) =>
      gate.answer({ operation: `workflows.${verb}`, caller, input, folder: U }),
    window: (entry: Parameters<typeof call>[0], input: unknown) =>
      call(entry, input as never, page) as Promise<WorkflowDocument | LibraryProblem>,
    contents: () =>
      Object.fromEntries([...memory.contents()].map(([path, data]) => [path, Buffer.from(data).toString()]))
  }
}
type World = Awaited<ReturnType<typeof world>>
const list = async (one: World) => (await one.cli('list', {})) as { items: { id: string; version?: string }[] }

/** Je Operation der Eintrag des Fensters und eine Eingabe, die gelingt. */
const CASES = [
  ['create', workflows.create, { file: 'Neu.bpmn', definition: other('neu') }, 'Neu.bpmn'],
  ['save', workflows.save, { ...DRAFT, definition: { ...definition, name: 'Neuer Name' } }, draft],
  ['copy', workflows.copy, { ...DRAFT, next: 'Kopie.bpmn', id: 'kopie' }, 'Kopie.bpmn'],
  ['rename', workflows.rename, { ...DRAFT, next: 'Anders.bpmn' }, 'Anders.bpmn'],
  ['archive', workflows.archive, { ...DRAFT, archived: true }, draft],
  ['publish', workflows.publish, { ...DRAFT, version: '2' }, undefined],
  ['restore', workflows.restore, { ...VERSION, next: 'Wieder.bpmn', id: 'wieder' }, 'Wieder.bpmn'],
  ['import-draft', workflows.importDraft, { text: xml, file: 'Neu.bpmn', id: 'neu', mappings: [] }, 'Neu.bpmn']
] as const

describe.each(CASES)('workflows.%s', (verb, entry, input, name) => {
  /** Das Fenster sagt beim Import zusätzlich, für welchen Ordner. */
  const shown = verb === 'import-draft' ? { ...input, activateFor: '' } : input

  it('Fenster und CLI schreiben dasselbe; die CLI erfährt den Stand, das Fenster das Dokument', async () => {
    const [byWindow, byCli] = [await world(), await world()]
    const before = byCli.contents()
    const document = done(await byWindow.window(entry, shown))
    const told = await byCli.cli(verb, input)
    const { id, version } = document.definition
    expect(told).toEqual({ file: document.file, revision: document.revision, id, ...(version && { version }) })
    if (name) expect(document.file).toBe(name)
    expect(byCli.contents()).toEqual(byWindow.contents())
    expect(byCli.contents()).not.toEqual(before)
    expect(byCli.contents()[`${LIBRARY}/${published}`]).toBe(before[`${LIBRARY}/${published}`])
  })

  it('unter „Steuern“ schreibt niemand; ein eigener Agent mit der Stufe schon', async () => {
    for (const level of ['view', 'see'] as const) {
      const one = await world({ level })
      const before = one.contents()
      expect(await one.cli(verb, input)).toEqual({ reason: 'access-pending' })
      expect(one.contents()).toEqual(before)
    }
    expect(await (await world()).ask(verb, input, ownAgent as never)).toMatchObject({ ok: true })
  })
})

it('jede schreibende Operation der Bibliothek ist hier genannt; endgültig löscht nur eine', () => {
  const writing = KERNEL_OPERATIONS.filter(({ useCase }) => useCase === 'write-the-workflows')
  expect(writing.map(({ id }) => id).toSorted()).toEqual(
    [...CASES.map(([verb]) => `workflows.${verb}`), 'workflows.remove'].toSorted()
  )
  for (const one of writing) {
    expect(one).toMatchObject({ access: 'control', effect: 'write' })
    expect(traitsOf(one).destructive, one.id).toBe(one.id === 'workflows.remove')
  }
})

it('Löschen über Fenster und CLI: Der Entwurf ist weg, die Fassung bleibt', async () => {
  const [byWindow, byCli] = [await world(), await world()]
  expect(await byWindow.window(workflows.remove, DRAFT)).toEqual({ removed: true })
  expect(await byCli.cli('remove', DRAFT)).toEqual({ file: draft })
  expect(byCli.contents()).toEqual(byWindow.contents())
  expect((await list(byCli)).items).toMatchObject([{ version: '1' }])
  const reader = await world({ level: 'see' })
  expect(await reader.cli('remove', DRAFT)).toEqual({ reason: 'access-pending' })
  expect(reader.contents()).toHaveProperty([`${LIBRARY}/${draft}`])
})

describe('eine Fassung ist unveränderlich', () => {
  it('ein zweites Veröffentlichen derselben Fassung ist exists, auch nach einer Änderung am Entwurf', async () => {
    const one = await world()
    const before = one.contents()
    expect(await one.ask('publish', { ...DRAFT, version: '1' })).toEqual({
      reason: 'exists',
      detail: { path: '/file', file: { reason: 'exists', entry: `${LIBRARY}/${draft}` } }
    })
    expect(await one.window(workflows.publish, { ...DRAFT, version: '1' })).toEqual({ reason: 'exists', entry: draft })
    const saved = (await one.cli('save', { ...DRAFT, definition: { ...definition, name: 'Neu' } })) as typeof DRAFT
    expect(await one.cli('publish', { file: draft, revision: saved.revision, version: '1' })).toEqual({
      reason: 'exists'
    })
    const after = one.contents()
    expect(after[`${LIBRARY}/${published}`]).toBe(before[`${LIBRARY}/${published}`])
    expect((await list(one)).items).toHaveLength(2)
  })

  it('keine Operation schreibt in ihre Datei, weder als Quelle noch als Ziel', async () => {
    const one = await world()
    const before = one.contents()
    const immutable = { reason: 'immutable', detail: file }
    expect(await one.ask('save', { ...VERSION, definition })).toEqual(immutable)
    expect(await one.ask('rename', { ...VERSION, next: 'Frei.bpmn' })).toEqual(immutable)
    expect(await one.ask('archive', { ...VERSION, archived: true })).toEqual(immutable)
    expect(await one.ask('remove', VERSION)).toEqual(immutable)
    expect(await one.ask('rename', { ...DRAFT, next: published })).toEqual({
      reason: 'immutable',
      detail: { path: '/next' }
    })
    expect(await one.ask('create', { file: published, definition: other('neu') })).toEqual(immutable)
    expect(await one.window(workflows.save, { ...VERSION, definition })).toEqual({
      reason: 'immutable',
      entry: published
    })
    expect(one.contents()).toEqual(before)
  })
})

describe('gleichzeitige Schreiber', () => {
  it('Fenster und CLI speichern zugleich: Einer gewinnt, der andere erfährt es, nichts geht verloren', async () => {
    const one = await world()
    const [shown, told] = await Promise.all([
      one.window(workflows.save, { ...DRAFT, definition: { ...definition, name: 'Fenster' } }),
      one.cli('save', { ...DRAFT, definition: { ...definition, name: 'CLI' } })
    ])
    const won = 'reason' in shown ? 'CLI' : 'Fenster'
    expect([shown, told].filter((answer) => 'reason' in (answer as object))).toMatchObject([{ reason: 'changed' }])
    expect(one.contents()[`${LIBRARY}/${draft}`]).toContain(won)
  })

  it('zwei Entwürfe mit derselben Kennung zugleich: Nur einer entsteht, auch wenn sie verschieden heißen', async () => {
    const one = await world()
    const answers = await Promise.all([
      one.window(workflows.create, { file: 'Eins.bpmn', definition: other('neu') }),
      one.cli('create', { file: 'Zwei.bpmn', definition: other('neu') }),
      one.cli('copy', { ...DRAFT, next: 'Drei.bpmn', id: 'neu' })
    ])
    expect(answers.filter((answer) => (answer as { reason?: string }).reason === 'exists')).toHaveLength(2)
    expect((await list(one)).items.filter(({ id }) => id === 'neu')).toHaveLength(1)
  })

  it('dieselbe Fassung zugleich veröffentlicht: eine entsteht; zwei verschiedene entstehen beide', async () => {
    const one = await world()
    const same = await Promise.all(['2', '2'].map((version) => one.cli('publish', { ...DRAFT, version })))
    expect(same.filter((answer) => (answer as { reason?: string }).reason === 'exists')).toHaveLength(1)
    await Promise.all([
      one.cli('publish', { ...DRAFT, version: '3' }),
      one.window(workflows.publish, { ...DRAFT, version: '4' })
    ])
    expect((await list(one)).items.flatMap(({ version }) => version ?? []).toSorted()).toEqual(['1', '2', '3', '4'])
  })

  it('die CLI wartet, solange ein Skill oder die Einrichtung in dasselbe Projekt schreibt', async () => {
    const one = await world()
    const busy = deferred<void>()
    const before = one.contents()
    const holding = one.projectWrites(U, () => busy.promise)
    const writing = one.cli('archive', { ...DRAFT, archived: true })
    await new Promise((resolve) => setTimeout(resolve, 20))
    expect(one.contents()).toEqual(before)
    busy.resolve()
    await holding
    expect(await writing).toMatchObject({ file: draft })
  })
})

describe('scheitert das Schreiben mittendrin', () => {
  it('bleibt jede Datei, wie sie war, und der Grund nennt sie', async () => {
    const one = await world({
      wrap: (files) => ({ ...files, update: (async () => ({ reason: 'no-space' })) as EnvironmentFiles['update'] })
    })
    const before = one.contents()
    const at = (entry: string, path?: string) => ({
      reason: 'write-failed',
      detail: { ...(path && { path }), file: { reason: 'no-space', entry } }
    })
    expect(await one.ask('save', { ...DRAFT, definition: { ...definition, name: 'Neu' } })).toEqual(
      at(`${LIBRARY}/${draft}`, '/file')
    )
    expect(await one.ask('publish', { ...DRAFT, version: '2' })).toMatchObject({
      reason: 'write-failed',
      detail: { file: { reason: 'no-space', entry: expect.stringContaining(`${LIBRARY}/`) as string } }
    })
    expect(await one.window(workflows.create, { file: 'Neu.bpmn', definition: other('neu') })).toEqual({
      reason: 'no-space',
      entry: 'Neu.bpmn'
    })
    expect(one.contents()).toEqual(before)
  })

  it('geht beim Umbenennen die alte Datei nicht weg, sagen beide, welche Kopie stehen blieb', async () => {
    const wrap = (files: EnvironmentFiles): EnvironmentFiles => ({
      ...files,
      remove: async () => ({ reason: 'locked' })
    })
    const input = { ...DRAFT, next: 'Anders.bpmn' }
    expect(await (await world({ wrap })).window(workflows.rename, input)).toEqual({
      ...{ reason: 'locked', entry: draft, created: 'Anders.bpmn' }
    })
    const one = await world({ wrap })
    const before = one.contents()
    expect(await one.ask('rename', input)).toEqual({
      reason: 'write-failed',
      detail: {
        path: '/file',
        file: { reason: 'locked', entry: `${LIBRARY}/${draft}`, left: [`${LIBRARY}/Anders.bpmn`] }
      }
    })
    expect(one.contents()).toEqual({ ...before, [`${LIBRARY}/Anders.bpmn`]: before[`${LIBRARY}/${draft}`] })
  })
})

describe('Gründe', () => {
  it('Umbenennen: Geht der neue Name nicht, zeigt die Ablehnung auf /next und nennt ihn, nicht die Quelle', async () => {
    const one = await world()
    const copy = { ...DRAFT, next: 'Kopie.bpmn', id: 'kopie' }
    expect(await one.ask('copy', copy)).toMatchObject({ ok: true })
    const before = one.contents()
    const taken = (next: string) => ({
      reason: 'exists',
      detail: { path: '/next', file: { reason: 'exists', entry: `${LIBRARY}/${next}` } }
    })
    for (const next of ['Kopie.bpmn', draft]) {
      expect(await one.ask('rename', { ...DRAFT, next }), next).toEqual(taken(next))
      expect(await one.window(workflows.rename, { ...DRAFT, next })).toEqual({ reason: 'exists', entry: next })
    }
    expect(await one.ask('rename', { ...DRAFT, next: '../fremd.bpmn' })).toEqual({
      ...{ reason: 'outside-scope', detail: { path: '/next' } }
    })
    // Ein veralteter Stand bleibt eine Sache der Quelle.
    expect(await one.ask('rename', { ...DRAFT, revision: 'alt', next: 'Neu.bpmn' })).toMatchObject({
      ...{ reason: 'changed', detail: file }
    })
    expect(one.contents()).toEqual(before)

    const full = await world({
      wrap: (files) => ({ ...files, update: async () => ({ reason: 'no-space' }) })
    })
    expect(await full.ask('rename', { ...DRAFT, next: 'Neu.bpmn' })).toEqual({
      reason: 'write-failed',
      detail: { path: '/next', file: { reason: 'no-space', entry: `${LIBRARY}/Neu.bpmn` } }
    })
  })

  it('veralteter Stand, fehlende Datei und ein Name nach draußen: dasselbe in den Worten von Fenster und Agent', async () => {
    const one = await world()
    const before = one.contents()
    expect(await one.ask('archive', { file: draft, revision: 'alt', archived: true })).toMatchObject({
      ...{ reason: 'changed', detail: file }
    })
    expect(await one.window(workflows.archive, { file: draft, revision: 'alt', archived: true })).toEqual({
      ...{ reason: 'changed', entry: draft }
    })
    expect(await one.ask('remove', { file: 'Fehlt.bpmn', revision: 'a' })).toMatchObject({ reason: 'missing' })
    for (const next of ['../fremd.bpmn', 'ohne-endung']) {
      expect(await one.ask('rename', { ...DRAFT, next })).toMatchObject({ reason: 'outside-scope' })
      expect(await one.ask('create', { file: next, definition: other('neu') })).toEqual({
        ...{ reason: 'outside-scope', detail: file }
      })
      expect(await one.window(workflows.create, { file: next, definition: other('neu') })).toEqual({
        ...{ reason: 'outside', entry: next }
      })
    }
    expect(one.contents()).toEqual(before)
  })

  it('Import: ein persönliches Paket nur mit Bestätigung, ein unbrauchbarer Text gar nicht', async () => {
    const one = await world()
    const exported = { ...DRAFT, personal: true, format: 'package' }
    const { text } = (await one.cli('export-file', exported)) as { text: string }
    const input = { text, file: 'Neu.bpmn', id: 'neu', mappings: [] }
    expect(await one.cli('import-draft', input)).toEqual({ reason: 'activation' })
    expect(await one.window(workflows.importDraft, { ...input, activateFor: '/anders' })).toEqual({
      ...{ reason: 'activation', entry: '' }
    })
    expect(await one.cli('import-draft', { ...input, personal: true })).toMatchObject({ id: 'neu' })
    const again = await world()
    expect(await again.window(workflows.importDraft, { ...input, activateFor: U })).toMatchObject({ file: 'Neu.bpmn' })
    expect(await one.cli('import-draft', { ...input, text: '<a', file: 'Zwei.bpmn' })).toEqual({ reason: 'xml' })
  })

  it('Löschen: ein gerufener Workflow bleibt, und eine unlesbare Datei hält es auf', async () => {
    const one = await world({
      wrap: (files) => ({
        ...files,
        list: async (...given) => {
          const names = await files.list(...given)
          return Array.isArray(names) ? [...names, { ...names[0]!, name: 'Kaputt.bpmn' }] : names
        }
      })
    })
    expect(await one.cli('remove', DRAFT)).toEqual({ reason: 'library-unreadable' })
    expect(await one.window(workflows.remove, DRAFT)).toEqual({ reason: 'conflict', entry: draft })
    expect(one.contents()).toHaveProperty([`${LIBRARY}/${draft}`])
  })
})
