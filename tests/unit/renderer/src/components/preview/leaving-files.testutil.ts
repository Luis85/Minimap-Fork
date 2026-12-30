/**
 * Der Hauptbereich mit echten Stores, echter Vorschau und echten Tabs; ersetzt ist nur die Platte
 * (`preview-disk.testutil.ts`).
 */
import { flushPromises } from '@vue/test-utils'
import { afterEach } from 'vitest'
import { mountWithApp } from '@tests/unit/mount'
import LayoutArea from '@src/renderer/src/components/frame/LayoutArea.vue'
import { useEditingStore } from '@src/renderer/src/stores/editing'
import { useSettingsStore } from '@src/renderer/src/stores/settings'
import { useViewStore } from '@src/renderer/src/stores/view'
import { useViewOpenStore } from '@src/renderer/src/stores/view-open'
import { useViewTabsStore } from '@src/renderer/src/stores/view-tabs'
import { createDisk } from './preview-disk.testutil'

export type Exit = 'Tab' | 'Andere Tabs' | 'Feld' | 'Fenster' | 'Workspace'

// Eine Welt von vorher sicherte sonst ihren offenen Text nach einer Sekunde auf die Platte des nächsten Tests.
const worlds: { unmount(): void }[] = []
afterEach(() => {
  for (const world of worlds.splice(0)) world.unmount()
})

/** Je Datei ein eigener Tab, der letzte vorn; `workspace` stellt die einzige Datei in den Workspace-Tab. */
export async function openFiles(files: Record<string, string>, { autoSave = false, workspace = false } = {}) {
  const { wrapper, api } = mountWithApp(LayoutArea, { props: { sessions: [] }, stubs: { EdgeDropZones: true } })
  worlds.push(wrapper)
  const editing = useEditingStore()
  const view = useViewStore()
  const tabs = useViewTabsStore()
  const disk = createDisk(files, api)
  useSettingsStore().set('autoSave', autoSave)
  editing.follow()
  if (workspace) await tabs.showWorkspace()
  for (const path of Object.keys(files)) {
    const content = { kind: 'file', path } as const
    await (workspace ? useViewOpenStore().open(content) : tabs.openInNewTab({ content }))
    await flushPromises()
  }

  let requestId = 0
  /** Fenster schließen und App beenden, wie der Hauptprozess fragt; `true`: Das Fenster darf gehen. */
  async function leaveWindow(): Promise<boolean> {
    const id = ++requestId
    const answer = new Promise<boolean>((resolve) => {
      const before = api.app.answerLeave.getMockImplementation()
      api.app.answerLeave.mockImplementation((reply) => {
        if (reply.requestId === id) resolve(reply.allowed)
        else before?.(reply)
      })
    })
    api.emit('app.leaveRequested', id)
    return answer
  }
  const tabOf = (path: string) => {
    const pane = tabs.paneOfFile(path)
    return tabs.tabs.list.find(
      ({ view: one }) => one.kind === 'open' && JSON.stringify(one.layout).includes(`"${pane}"`)
    )
  }
  const isOpen = (path: string) => tabs.paneOfFile(path) !== undefined
  const field = () => wrapper.get('textarea')

  return {
    wrapper,
    api,
    editing,
    tabs,
    view,
    disk,
    isOpen,
    /** Holt den Tab der Datei nach vorn. */
    async front(path: string) {
      const tab = tabOf(path)
      if (tab) await tabs.showTab(tab.id)
      await flushPromises()
    },
    /** Schreibt in das Feld vorn. */
    type: (text: string) => field().setValue(text),
    /** Was in dem Feld vorn steht. */
    shownText: () => field().element.value,
    /** Cmd+S oder Strg+S. */
    async pressSave() {
      api.emit('app.commandRequested', 'save')
      await flushPromises()
    },
    /** Verlässt `path` auf dem Weg; bei „Andere Tabs“ bleibt der Tab von `keep`. */
    async leave(exit: Exit, path: string, keep?: string): Promise<{ done: Promise<boolean> }> {
      const ways: Record<Exit, () => Promise<boolean>> = {
        Tab: () => tabs.closeTab(tabOf(path)!.id),
        'Andere Tabs': () => tabs.closeOtherTabs(tabOf(keep!)!.id),
        Feld: () => view.navigate({ type: 'close-pane', pane: tabs.paneOfFile(path)! }),
        Fenster: leaveWindow,
        Workspace: () => view.switchWorkspace(undefined)
      }
      const done = ways[exit]()
      await flushPromises()
      return { done }
    },
    /** Die Knöpfe der offenen Rückfrage, sonst `undefined`. */
    question: () => editing.asking?.choices.map(({ id }) => id),
    async answer(id: string) {
      editing.asking!.resolve(id)
      await flushPromises()
    }
  }
}

export type World = Awaited<ReturnType<typeof openFiles>>

/** Die Rückfrage vor dem Überschreiben einer fremden Änderung. */
export const OVERWRITE = ['overwrite', 'cancel']
/** Die Rückfrage „Speichern, Verwerfen, Abbrechen“. */
export const UNSAVED = ['save', 'discard', 'cancel']
