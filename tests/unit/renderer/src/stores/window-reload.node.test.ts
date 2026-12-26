/**
 * „Fenster neu laden“ (erweiterungen/96, E273): fragt nach Zeichnungen auf Seiten, dann geht es an den Hauptprozess,
 * der nach dem übrigen Ungespeicherten fragt.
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
