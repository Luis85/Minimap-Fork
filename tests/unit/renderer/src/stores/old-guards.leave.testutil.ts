/** Ein Fenster mit den alten Wächtern für Rückfragen beim Verlassen (oberflaechen-architektur/23). */
import { vi } from 'vitest'
import { effectScope } from 'vue'
import { fakeApi, type FakeApi } from '@tests/unit/api-module'
import { single } from '@src/renderer/src/frame/layout'
import type { PaneId } from '@src/shared/pane'
import { settle, slowSave, typedFile } from '../frame/leave-probe.testutil'
import { file, leaveWindow } from './view.leave.testutil'

export let api: FakeApi
export let w: ReturnType<typeof leaveWindow>
export let scope: ReturnType<typeof effectScope>

/** Beginnt vor jedem Test mit den Probeansichten oder einem leeren Register. */
export function followWindow(withViews: boolean): () => void {
  vi.stubGlobal('window', new EventTarget())
  api = fakeApi()
  api.app.checkingLeave.mockImplementation(() => undefined as never)
  api.app.answerLeave.mockImplementation(() => undefined as never)
  w = leaveWindow()
  if (!withViews) w.offer()
  scope = effectScope()
  scope.run(() => w.editing.follow())
  return () => {
    scope.stop()
    vi.unstubAllGlobals()
  }
}

export const answers = () => api.app.answerLeave.mock.calls.map(([answer]) => answer)
export async function choose(choice: 'save' | 'discard' | 'cancel'): Promise<void> {
  await w.answer(choice)
  await settle()
}
export const closeFront = () => w.viewTabs.closeTab(w.viewTabs.frontTab!.id)

/** Zwei Felder in einem Tab; im zweiten die geänderte `a.md`, deren Sichern auf den Test wartet. */
export async function besideFile(first: string): Promise<{ pane: PaneId; done: () => Promise<void> }> {
  await w.view.navigate({ type: 'workspace-tab', layout: single('p1', file(first)) })
  await w.view.navigate({ type: 'split', edge: 'right', content: file('a.md') })
  const typed = typedFile('a.md', 'eins')
  const slow = slowSave(() => (typed.disk = typed.text))
  Object.assign(typed.guard, { save: slow.decision.save, autoSave: slow.decision.save })
  w.editing.register(w.viewTabs.paneOfFile('a.md')!, typed.guard)
  return { pane: w.viewTabs.paneOfFile(first)!, done: async () => (slow.done(), settle()) }
}
