import { createPinia, setActivePinia } from 'pinia'
import { beforeEach, describe, expect, it } from 'vitest'
import { paneById, type Content } from '@src/renderer/src/frame/layout'
import { layoutOf } from '@src/renderer/src/frame/view-reducer'
import { useViewStore } from '@src/renderer/src/stores/view'
import { sid } from '@tests/fakes/session-id'

/**
 * Eine automatisch verschwundene Ressource (beendete Session, Shell) in einem Tab dahinter (app-rahmen/94): Ob ihr
 * Platz leer stehen bleibt, entscheidet der Tab, der das Feld hält, nicht der vordere.
 */

const file = (path: string): Content => ({ kind: 'file', path })
const terminal = (id: string): Content => ({ kind: 'session', id: sid(id), reading: false })

let view: ReturnType<typeof useViewStore>
beforeEach(() => {
  setActivePinia(createPinia())
  view = useViewStore()
})

/** Ein Workspace-Tab mit Datei und Terminal, davor ein zweiter Workspace-Tab. */
async function behind(durable: 'hidden' | 'front') {
  await view.showWorkspace()
  await view.open(file('a.md'))
  await view.open(terminal('s'))
  const hidden = view.frontTab!.id
  if (durable === 'hidden') view.retainWorkspaceSlots()
  expect(await view.newWorkspaceTab()).toBe(true)
  await view.open(file('b.md'))
  if (durable === 'front') view.retainWorkspaceSlots()
  const pane = view.paneOfTerminal(sid('s'))!
  const slot = () => {
    const tab = view.tabs.list.find(({ id }) => id === hidden)!
    return paneById(layoutOf(tab.view)!, pane)
  }
  return { pane, slot }
}

describe('keepMissing je Tab des Feldes', () => {
  it('ein dauerhafter Tab dahinter behält den Platz leer, der vordere bleibt unberührt', async () => {
    const { pane, slot } = await behind('hidden')
    const front = view.layout
    expect(view.keepMissing([pane])).toBe(true)
    expect(slot()).toMatchObject({ id: pane, unresolved: terminal('s') })
    expect(slot()?.content).toBeUndefined()
    expect(view.layout).toBe(front)
  })

  it('ist nur der vordere dauerhaft, behält ein Tab dahinter den Platz nicht', async () => {
    const { pane, slot } = await behind('front')
    const front = view.layout
    expect(view.keepMissing([pane])).toBe(false)
    expect(slot()?.content).toEqual(terminal('s'))
    expect(view.layout).toBe(front)
  })
})
