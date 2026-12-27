/** Die alte Workflow-Rückfrage beim Seitenwechsel und vor dem Fensterschluss. */
import { effectScope } from 'vue'
import { beforeEach, expect, it, vi } from 'vitest'
import { fakeApi, type FakeApi } from '@tests/unit/api-module'
import { deferred } from '@tests/support/deferred'
import { settle } from '@tests/unit/renderer/src/frame/leave-probe.testutil'
import { leaveWindow, page } from '@tests/unit/renderer/src/stores/view.leave.testutil'
import { useWorkflowLibrary } from '@src/renderer/src/composables/use-workflow-library'
import { useDialogsStore } from '@src/renderer/src/stores/dialogs'
import { useWorkflowsStore } from '@src/renderer/src/stores/workflows'
import { contract } from '@src/shared/contract'
import type { WorkflowDocument } from '@src/shared/contract/workflows'

const opened: WorkflowDocument = {
  file: 'w.bpmn',
  revision: 'r1',
  definition: { id: 'w', name: 'Gespeichert', nodes: [], lanes: [], flows: [] },
  metadata: { targetNamespace: 'urn:minimap:test' }
}

let api: FakeApi
let w: ReturnType<typeof leaveWindow>
let scope: ReturnType<typeof effectScope>
let store: ReturnType<typeof useWorkflowsStore>
let dialogs: ReturnType<typeof useDialogsStore>

beforeEach(async () => {
  vi.stubGlobal('window', new EventTarget())
  api = fakeApi()
  api.app.checkingLeave.mockImplementation(() => undefined as never)
  api.app.answerLeave.mockImplementation(() => undefined as never)
  api.answer(contract.workflows.open, () => opened)
  api.answer(contract.workflows.list, () => ({ items: [], problems: [] }))
  w = leaveWindow()
  w.offer()
  await w.view.navigate({ type: 'workflows', definition: opened.file })
  scope = effectScope()
  scope.run(() => {
    w.editing.follow()
    useWorkflowLibrary(() => '/projekt')
  })
  await settle()
  store = useWorkflowsStore()
  dialogs = useDialogsStore()
  expect(store.base?.file).toBe(opened.file)
  return () => {
    scope.stop()
    vi.unstubAllGlobals()
  }
})

const answers = () => api.app.answerLeave.mock.calls.map(([answer]) => answer)
function write(name: string) {
  store.edit({ ...opened.definition, name })
}

async function startWindowQuestion() {
  write('Vor der Frage')
  api.emit('app.leaveRequested', 7)
  await settle()
  expect(dialogs.question?.body).toBe('Vor der Frage')
}

async function startSave() {
  const started = deferred<void>()
  const release = deferred<void>()
  api.answer(contract.workflows.save, async ({ definition }) => {
    started.resolve()
    await release.promise
    return { ...opened, revision: 'r2', definition }
  })
  write('Wird geschrieben')
  const saving = store.save()
  await started.promise
  expect(store.busy).toBe(true)
  expect(store.dirty).toBe(true)
  return async () => {
    release.resolve()
    expect(await saving).toMatchObject({ revision: 'r2', definition: { name: 'Wird geschrieben' } })
  }
}

it('meldet eine stehende Workflow-Frage an den Hauptprozess', async () => {
  await startWindowQuestion()
  const signals = [...api.app.checkingLeave.mock.calls]
  dialogs.answer(false)
  await settle()
  expect(signals).toEqual([[{ requestId: 7 }]])
  expect(answers()).toEqual([{ requestId: 7, allowed: false }])
})

it('erlaubt beim Fensterschluss nicht das Verwerfen einer erst während der Frage angelegten Fassung', async () => {
  await startWindowQuestion()
  write('Während der Frage')
  dialogs.answer(true)
  await settle()
  expect(answers()).toEqual([{ requestId: 7, allowed: false }])
  expect(store.draft?.name).toBe('Während der Frage')
})

it('erlaubt beim Seitenwechsel nicht das Verwerfen einer erst während der Frage angelegten Fassung', async () => {
  write('Vor der Frage')
  const switching = w.view.navigate(page('archive'))
  await settle()
  expect(dialogs.question?.body).toBe('Vor der Frage')
  write('Während der Frage')
  dialogs.answer(true)

  expect(await switching).toBe(false)
  expect(w.view.view).toMatchObject({ kind: 'workflows', definition: opened.file })
  expect(store.draft?.name).toBe('Während der Frage')
})

it('widerruft im ersten Fenster die bestätigte Workflow-Frage bei neuer Eingabe', async () => {
  await startWindowQuestion()
  dialogs.answer(true)
  await settle()
  expect(answers()).toEqual([{ requestId: 7, allowed: true }])

  write('Nach der Antwort')

  expect(answers()).toEqual([
    { requestId: 7, allowed: true },
    { requestId: 7, allowed: false }
  ])
})

it('lässt das Fenster während eines laufenden Schreibens und einer weiteren Eingabe offen', async () => {
  const finish = await startSave()
  write('Noch nicht geschrieben')
  api.emit('app.leaveRequested', 7)
  await settle()
  if (dialogs.question) dialogs.answer(true)
  await settle()
  const whileWriting = answers()
  await finish()

  expect(whileWriting).toEqual([{ requestId: 7, allowed: false }])
  expect(store.draft?.name).toBe('Noch nicht geschrieben')
})

it('blockiert den Seitenwechsel während eines laufenden Schreibens mit offenem Entwurf', async () => {
  const finish = await startSave()
  write('Noch nicht geschrieben')
  const switching = w.view.navigate(page('archive'))
  await settle()
  if (dialogs.question) dialogs.answer(true)
  const moved = await switching
  await finish()

  expect(moved).toBe(false)
  expect(w.view.view).toMatchObject({ kind: 'workflows', definition: opened.file })
  expect(store.draft?.name).toBe('Noch nicht geschrieben')
})

it('nimmt denselben Workflow als Ziel ohne Frage und lässt den Entwurf beim Abbruch eines anderen Ziels stehen', async () => {
  write('Vor dem Wechsel')
  const same = w.guards.confirmPage({ kind: 'workflows', definition: opened.file })
  expect(same).toBeUndefined()
  expect(dialogs.question).toBeUndefined()
  expect(store.draft?.name).toBe('Vor dem Wechsel')

  const switching = w.view.navigate(page('archive'))
  await settle()
  expect(dialogs.question?.body).toBe('Vor dem Wechsel')
  dialogs.answer(false)

  expect(await switching).toBe(false)
  expect(w.view.view).toMatchObject({ kind: 'workflows', definition: opened.file })
  expect(store.draft?.name).toBe('Vor dem Wechsel')
})

it('fragt beim Wechsel auf einen anderen Tab weiter und behält bei Abbruch den Workflow-Tab', async () => {
  const workflowTab = w.viewTabs.frontTab!.id
  await w.viewTabs.keepTab(workflowTab)
  await w.viewTabs.openInNewTab({ view: { kind: 'archive' } })
  const archiveTab = w.viewTabs.frontTab!.id
  await w.viewTabs.showTab(workflowTab)
  await settle()
  write('Im Workflow-Tab')

  const switching = w.viewTabs.showTab(archiveTab)
  await settle()
  expect(dialogs.question?.body).toBe('Im Workflow-Tab')
  dialogs.answer(false)

  expect(await switching).toBe(false)
  expect(w.viewTabs.frontTab?.id).toBe(workflowTab)
  expect(store.draft?.name).toBe('Im Workflow-Tab')
})

it('behält eine neue Workflow-Fassung zwischen der Dialogantwort und dem Seitenwechsel', async () => {
  write('Alter Entwurf')
  const moving = w.view.navigate(page('archive'))
  await settle()
  expect(dialogs.question?.body).toBe('Alter Entwurf')
  dialogs.answer(true)
  // Nach der Prüfung im Workflow, noch vor der Übernahme der Antwort im Rahmen.
  for (let turn = 0; turn < 3; turn++) await Promise.resolve()
  expect(w.view.view.kind).toBe('workflows')
  write('Nach Zustimmung')
  expect(store.draft?.name).toBe('Nach Zustimmung')
  await settle()
  expect(dialogs.question).toBeUndefined()
  expect(await moving).toBe(false)
  expect(w.view.view.kind).toBe('workflows')
  expect(store.draft?.name).toBe('Nach Zustimmung')
})
