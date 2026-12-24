import { flushPromises } from '@vue/test-utils'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { canvasRenderer } from '@src/renderer/src/plugins/canvas'
import { useViewStore } from '@src/renderer/src/stores/view'
import { useWhiteboardEditorStore } from '@src/renderer/src/stores/whiteboard-editor'
import { useWhiteboardLibraryStore } from '@src/renderer/src/stores/whiteboard-library'
import { useWhiteboardScopeStore } from '@src/renderer/src/stores/whiteboard-scope'
import { fakeApi } from '@tests/unit/api-module'

const plan = { path: 'Whiteboards/Plan.canvas', name: 'Plan' }
const mine = { scope: 'personal', path: 'Meins.canvas', name: 'Meins' } as const

function setUp(navigated = true) {
  const navigate = vi.spyOn(useViewStore(), 'navigate').mockResolvedValue(navigated)
  const library = useWhiteboardLibraryStore()
  const scope = useWhiteboardScopeStore()
  scope.choose('personal')
  library.open(mine)
  return { navigate, library, scope, open: () => canvasRenderer.boardEditor!(plan) }
}

describe('Beitrag `boardEditor` der Canvas', () => {
  beforeEach(() => {
    fakeApi()
    setActivePinia(createPinia())
  })

  it('zeigt die Datei im Editor des Bereichs „Projekt“', async () => {
    const { open, library, scope, navigate } = setUp()
    expect(await open()).toBe(true)
    expect(library.opened).toEqual({ scope: 'project', ...plan })
    expect(scope.scope).toBe('project')
    expect(navigate).toHaveBeenCalledWith({ type: 'page', kind: 'whiteboards' })
  })

  it('sagt das offene Board nein, bleiben Board und Bereich', async () => {
    const { open, library, scope, navigate } = setUp()
    const leave = vi.fn(() => Promise.resolve(false))
    useWhiteboardEditorStore().register(leave)
    expect(await open()).toBe(false)
    expect(leave).toHaveBeenCalledOnce()
    expect([library.opened, scope.scope]).toEqual([mine, 'personal'])
    expect(navigate).not.toHaveBeenCalled()
  })

  it('ist das Board schon offen, fragt nichts', async () => {
    const { open, library } = setUp()
    library.open({ scope: 'project', ...plan })
    const leave = vi.fn(() => Promise.resolve(false))
    useWhiteboardEditorStore().register(leave)
    expect(await open()).toBe(true)
    expect(leave).not.toHaveBeenCalled()
  })

  it('bleibt die Seite davor stehen, gilt wieder, was vorher offen war', async () => {
    const { open, library, scope } = setUp(false)
    expect(await open()).toBe(false)
    await flushPromises()
    expect([library.opened, scope.scope]).toEqual([mine, 'personal'])
  })
})
