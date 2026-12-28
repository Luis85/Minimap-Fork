/**
 * „Fenster neu laden“ (erweiterungen/96, E273): fragt nach Zeichnungen auf Seiten, dann geht es an den Hauptprozess,
 * der nach dem übrigen Ungespeicherten fragt. Löst ein anderes Fenster das Neuladen aus (erweiterungen/97), fragt
 * dieses auf dieselbe Weise, wenn der Hauptprozess es ankündigt.
 */
import { createPinia, setActivePinia } from 'pinia'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { contract } from '@src/shared/contract'
import { useEditingStore } from '@src/renderer/src/stores/editing'
import { BLANK_PAGE, useWhiteboardStore } from '@src/renderer/src/stores/whiteboard'
import { useWhiteboardSavesStore } from '@src/renderer/src/stores/whiteboard-saves'
import { useWindowReloadStore } from '@src/renderer/src/stores/window-reload'
import { fakeApi } from '../../../api-module'

const drawn = { strokes: [], notes: [{ id: 'n1', x: 1, y: 1, text: 'Hier klemmt es' }] }
let api: ReturnType<typeof fakeApi>
beforeEach(() => {
  setActivePinia(createPinia())
  api = fakeApi()
  api.answer(contract.userExtensions.reloadWindow, () => ({ reloaded: true }))
  // Meldet die Frage nach Zeichnungen an, wie beim ersten Einschalten des Whiteboards.
  useWhiteboardSavesStore()
})

async function answer(id: 'discard' | 'cancel') {
  const done = useWindowReloadStore().reload()
  await vi.waitFor(() =>
    expect(useEditingStore().asking?.message).toBe('Zeichnungen auf der App sind nicht gespeichert.')
  )
  useEditingStore().asking?.resolve(id)
  await done
}

describe('Fenster neu laden (erweiterungen/96)', () => {
  it('ohne Zeichnung lädt es ohne Frage neu; der Rest einer geschlossenen leeren Fläche zählt nicht', async () => {
    useWhiteboardStore().draw(BLANK_PAGE, drawn)
    await useWindowReloadStore().reload()
    expect(useEditingStore().asking).toBeUndefined()
    expect(api.userExtensions.reloadWindow).toHaveBeenCalledOnce()
  })

  it('mit ungespeicherter Zeichnung fragt es, auch wenn das Whiteboard gerade aus ist; „Abbrechen“ lässt sie stehen', async () => {
    useWhiteboardStore().draw('grid', drawn)
    await answer('cancel')
    expect(api.userExtensions.reloadWindow).not.toHaveBeenCalled()
    expect(useWhiteboardStore().boardOf('grid')).toEqual(drawn)
  })

  it('fragt jeden angemeldeten Bereich, bis einer ablehnt, und einen abgemeldeten nicht mehr', async () => {
    const [refuses, never] = [vi.fn(async () => false), vi.fn(async () => true)]
    const off = useEditingStore().addReloadCheck(refuses)
    useEditingStore().addReloadCheck(never)
    await useWindowReloadStore().reload()
    expect(never).not.toHaveBeenCalled()
    expect(api.userExtensions.reloadWindow).not.toHaveBeenCalled()
    off()
    await useWindowReloadStore().reload()
    expect(refuses).toHaveBeenCalledOnce()
    expect(never).toHaveBeenCalledOnce()
    expect(api.userExtensions.reloadWindow).toHaveBeenCalledOnce()
  })

  it('„Verwerfen“ lädt neu', async () => {
    useWhiteboardStore().draw('grid', drawn)
    await answer('discard')
    expect(api.userExtensions.reloadWindow).toHaveBeenCalledOnce()
  })
})

describe('Neuladen, das ein anderes Fenster auslöste (erweiterungen/97)', () => {
  const answered = () => api.app.answerLeave.mock.calls.map(([answer]) => answer)
  const asksDrawings = () => useEditingStore().asking?.message === 'Zeichnungen auf der App sind nicht gespeichert.'
  /** Wie der Hauptprozess: erst die Ankündigung, dann die Frage mit derselben Nummer. */
  function leaveAsked(requestId: number, reloads: boolean) {
    if (reloads) api.emit('app.leaveForReload', requestId)
    api.emit('app.leaveRequested', requestId)
  }
  beforeEach(() => {
    useEditingStore().follow()
    useWindowReloadStore().follow()
    useWhiteboardStore().draw('grid', drawn)
  })

  it('fragt nach Zeichnungen auf Seiten; „Abbrechen“ sagt nein', async () => {
    leaveAsked(1, true)
    await vi.waitFor(() => expect(asksDrawings()).toBe(true))
    expect(api.app.checkingLeave).toHaveBeenCalledWith({ requestId: 1 })
    useEditingStore().asking?.resolve('cancel')
    await vi.waitFor(() => expect(answered()).toEqual([{ requestId: 1, allowed: false }]))
  })

  it('beim Schließen gehen sie wie bisher ohne Frage, auch nach einem angekündigten Neuladen', async () => {
    leaveAsked(1, true)
    await vi.waitFor(() => expect(asksDrawings()).toBe(true))
    useEditingStore().asking?.resolve('cancel')
    await vi.waitFor(() => expect(answered()).toHaveLength(1))
    leaveAsked(2, false)
    await vi.waitFor(() => expect(answered()).toHaveLength(2))
    expect(answered()[1]).toEqual({ requestId: 2, allowed: true })
    expect(useEditingStore().asking).toBeUndefined()
  })

  it('bewahrt nach einer abgebrochenen eigenen Frage keine frühere Zustimmung zu einem fremden Neuladen', async () => {
    leaveAsked(31, true)
    await vi.waitFor(() => expect(asksDrawings()).toBe(true))
    useEditingStore().asking!.resolve('discard')
    await vi.waitFor(() => expect(answered()).toEqual([{ requestId: 31, allowed: true }]))
    await answer('cancel')
    useWhiteboardStore().draw('grid', { strokes: [], notes: [{ id: 'n2', x: 2, y: 1, text: 'Später' }] })
    expect(answered()).toEqual([
      { requestId: 31, allowed: true },
      { requestId: 31, allowed: false }
    ])
    expect(api.userExtensions.reloadWindow).not.toHaveBeenCalled()
  })

  it('das auslösende Fenster fragt nur einmal, obwohl der Hauptprozess auch es fragt', async () => {
    api.answer(contract.userExtensions.reloadWindow, async () => {
      leaveAsked(3, true)
      await vi.waitFor(() => expect(answered()).toEqual([{ requestId: 3, allowed: true }]))
      return { reloaded: true }
    })
    await answer('discard')
    expect(useEditingStore().asking).toBeUndefined()
    expect(api.userExtensions.reloadWindow).toHaveBeenCalledOnce()
  })

  it('eine neue Zeichnung nach der eigenen Frage hält den Auftrag des Hauptprozesses auf', async () => {
    const store = useWhiteboardStore()
    api.answer(contract.userExtensions.reloadWindow, async () => {
      store.draw('grid', { strokes: [], notes: [{ id: 'n2', text: 'Später', x: 1, y: 1 }] })
      leaveAsked(4, true)
      await vi.waitFor(() => expect(answered()).toHaveLength(1))
      return { reloaded: true }
    })
    await answer('discard')
    await vi.waitFor(() => expect(answered()).toHaveLength(1))
    expect(answered()).toEqual([{ requestId: 4, allowed: false }])
    expect(store.boardOf('grid')?.notes[0]?.text).toBe('Später')
  })

  it('nach einer Zustimmung gilt eine neue Eingabe als Widerruf, auch bei geschlossenem Whiteboard', async () => {
    leaveAsked(5, true)
    await vi.waitFor(() => expect(asksDrawings()).toBe(true))
    useEditingStore().asking?.resolve('discard')
    await vi.waitFor(() => expect(answered()).toEqual([{ requestId: 5, allowed: true }]))
    useWhiteboardStore().draw('start', drawn)
    expect(answered().at(-1)).toEqual({ requestId: 5, allowed: false })
  })

  it('verwendet die Antwort auf eine Frage zum Schließen nicht zugleich für das Neuladen', async () => {
    let finish!: (allowed: boolean) => void
    const asked = vi.fn(() => new Promise<boolean>((resolve) => (finish = resolve)))
    useEditingStore().addLeaveCheck(asked, () => false)
    leaveAsked(6, false)
    await vi.waitFor(() => expect(asked).toHaveBeenCalledOnce())
    leaveAsked(7, true)
    finish(true)
    await vi.waitFor(() => expect(answered()).toHaveLength(2))
    expect(answered()).toContainEqual({ requestId: 7, allowed: false })
    expect(answered()).toContainEqual({ requestId: 6, allowed: true })
  })
})
