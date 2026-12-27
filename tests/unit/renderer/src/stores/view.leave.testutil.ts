/** Ein Fenster mit Ansichten aus dem Register, die `leave` haben, für die Tests in `view.leave*.node.test.ts`. */
import { createPinia, setActivePinia } from 'pinia'
import { expect, onTestFinished, vi } from 'vitest'
import { draftView, fileView } from '../frame/leave-probe.testutil'
import type { Content } from '@src/renderer/src/frame/layout'
import { tabStep } from '@src/renderer/src/frame/tab-history'
import { useEditingStore } from '@src/renderer/src/stores/editing'
import { useLeaveGuardsStore } from '@src/renderer/src/stores/leave-guards'
import { usePluginRegisterStore } from '@src/renderer/src/stores/plugin-register'
import { useViewHistoryStore } from '@src/renderer/src/stores/view-history'
import { useViewStore } from '@src/renderer/src/stores/view'
import { useViewTabsStore } from '@src/renderer/src/stores/view-tabs'

export const file = (path: string): Content => ({ kind: 'file', path })
export const page = (kind: string) => ({ type: 'page' as const, kind: kind as never })

/** Im `beforeEach` zu rufen, nach `fakeApi()`. */
export function leaveWindow() {
  setActivePinia(createPinia())
  const view = useViewStore()
  const viewTabs = useViewTabsStore()
  const history = useViewHistoryStore()
  const editing = useEditingStore()
  const log: string[] = []
  const a = draftView('probe.a', {}, log)
  const b = draftView('probe.b', {}, log)
  const probe = fileView('probe.files', '.probe', log)
  const offer = (...views: (typeof a.view)[]): void =>
    usePluginRegisterStore().connectViews(() => [{ id: 'probe', slots: {} as never, capabilities: {}, views }])
  offer(a.view, b.view, probe.view)

  return {
    view,
    viewTabs,
    history,
    editing,
    guards: useLeaveGuardsStore(),
    log,
    a,
    b,
    probe,
    offer,
    /** Verbindet den Verlauf mit dem Hauptbereich, wie `use-view-history.ts` in der Umgebung. */
    followHistory(): void {
      const unattach = history.attach({
        resolves: () => true,
        current: () => view.view,
        show: (entry) => view.navigate({ type: 'restore', view: entry })
      })
      onTestFinished(unattach)
      onTestFinished(
        view.onNavigated(({ tabs, workspace: switched }) => {
          const step = tabStep(tabs.before, tabs.after, switched === true)
          if (step) history.follow(step)
        })
      )
    },
    async answer(choice: 'save' | 'discard' | 'cancel'): Promise<void> {
      await vi.waitFor(() => expect(editing.asking).toBeDefined())
      editing.asking!.resolve(choice)
    },
    /** Ein Tab dahinter mit der Seite `probe.a` und Entwurf, vorn das Archiv. */
    async draftBehind(): Promise<number> {
      await view.navigate(page('probe.a'))
      const id = viewTabs.frontTab!.id
      await viewTabs.keepTab(id)
      a.write()
      await view.navigate(page('archive'))
      return id
    }
  }
}
