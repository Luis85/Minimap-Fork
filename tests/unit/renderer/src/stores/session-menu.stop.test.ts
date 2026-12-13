import { createPinia, setActivePinia } from 'pinia'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { session } from '@tests/unit/builders'
import { useSessionMenuStore } from '@src/renderer/src/stores/session-menu'
import { useViewStore } from '@src/renderer/src/stores/view'
import { sid } from '@tests/fakes/session-id'
import { api } from '@src/renderer/src/app/api'

/** „Beenden“ schließt das Feld der Session; die anderen Felder bleiben. */

beforeEach(() => setActivePinia(createPinia()))

describe('Beenden schließt das Feld', () => {
  it('in einer Teilung bekommt der Nachbar den Platz', async () => {
    vi.mocked(api.sessions.stop).mockResolvedValue({ ok: true, stopped: true })
    const view = useViewStore()
    await view.navigate({ type: 'show', content: { kind: 'file', path: 'a.md' } })
    await view.navigate({ type: 'split', edge: 'right', content: { kind: 'session', id: sid('s1'), reading: true } })
    expect(view.panes).toHaveLength(2)
    await useSessionMenuStore().stop(session({ id: 's1', title: 'Weg', status: 'running', location: 'background' }))
    await vi.waitFor(() => expect(view.panes.map(({ content }) => content)).toEqual([{ kind: 'file', path: 'a.md' }]))
  })

  it('ohne Feld läuft sie nach „Fortsetzen“ im Hintergrund wieder an, ohne den Hauptbereich zu wechseln', async () => {
    vi.mocked(api.sessions.stop).mockResolvedValue({ ok: true, stopped: true })
    vi.mocked(api.sessions.resume).mockResolvedValue({ outcome: 'resumed' })
    const view = useViewStore()
    const menu = useSessionMenuStore()
    await menu.stop(session({ id: 's1', title: 'Weg', status: 'running', location: 'background' }))
    menu.undoStop()
    expect(api.sessions.resume).toHaveBeenCalledWith('s1')
    expect(view.view).toEqual({ kind: 'grid' })
  })
})
