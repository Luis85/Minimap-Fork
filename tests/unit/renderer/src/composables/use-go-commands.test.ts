import { createPinia, setActivePinia } from 'pinia'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { session } from '../../../builders'
import { planGo } from '@src/renderer/src/frame/go-commands'
import { useGoCommands } from '@src/renderer/src/composables/use-go-commands'
import { useDragStore } from '@src/renderer/src/stores/drag'
import { useNoticesStore } from '@src/renderer/src/stores/notices'
import { useTerminalsStore } from '@src/renderer/src/stores/terminals'
import { useViewStore } from '@src/renderer/src/stores/view'
import { useWorkflowNavigationStore } from '@src/renderer/src/stores/workflow-navigation'
import { useWorkspaceLibraryStore } from '@src/renderer/src/stores/workspace-library'
import { useMessages } from '@src/renderer/src/composables/use-i18n'

vi.mock('@src/renderer/src/frame/go-commands', async (original) => {
  const actual = await original<typeof import('@src/renderer/src/frame/go-commands')>()
  return { ...actual, planGo: vi.fn() }
})

type Plan = ReturnType<typeof planGo>

describe('useGoCommands: führt den Schritt aus planGo aus', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    vi.mocked(planGo).mockReset()
  })

  function setup(plan: Plan) {
    vi.mocked(planGo).mockReturnValue(plan)
    const context = {
      backToGrid: vi.fn().mockResolvedValue(undefined),
      showSidebarTab: vi.fn().mockResolvedValue(undefined),
      reveal: vi.fn(),
      sessions: () => [],
      currentId: () => undefined
    }
    const drag = useDragStore()
    const closePicker = vi.spyOn(drag, 'closePicker')
    return { context, closePicker, handlers: useGoCommands(context) }
  }

  it('tut nichts, wenn der Plan nichts nennt', () => {
    const { context, closePicker, handlers } = setup({ do: 'nothing' })
    handlers['go-backToGrid']()
    expect(context.backToGrid).not.toHaveBeenCalled()
    expect(closePicker).not.toHaveBeenCalled()
  })

  it('schließt die Auswahl und geht zurück ins Raster', () => {
    const { context, closePicker, handlers } = setup({ do: 'backToGrid' })
    handlers['go-backToGrid']()
    expect(closePicker).toHaveBeenCalled()
    expect(context.backToGrid).toHaveBeenCalled()
  })

  it('zeigt die Features und schließt die Auswahl', () => {
    const { closePicker, handlers } = setup({ do: 'area', area: 'features', page: 'features' })
    const showFeatures = vi.spyOn(useWorkflowNavigationStore(), 'showFeatures').mockImplementation(() => {})
    handlers['go-backToGrid']()
    expect(closePicker).toHaveBeenCalled()
    expect(showFeatures).toHaveBeenCalled()
  })

  it('zeigt den Reiter der Seitenleiste', () => {
    const { context, handlers } = setup({ do: 'area', area: 'explorer', tab: 'explorer' })
    handlers['go-backToGrid']()
    expect(context.showSidebarTab).toHaveBeenCalledWith('explorer')
  })

  it.each([
    ['inbox', { type: 'page', kind: 'inbox' }],
    ['workflows', { type: 'workflows' }]
  ] as const)('öffnet die Seite des Bereichs „%s“ (app-rahmen/64)', async (page, target) => {
    const { context, handlers } = setup({ do: 'area', area: page, page })
    const navigate = vi.spyOn(useViewStore(), 'navigate').mockResolvedValue(true)
    handlers['go-backToGrid']()
    await vi.waitFor(() => expect(navigate).toHaveBeenCalledWith([{ type: 'park' }, target]))
    expect(context.showSidebarTab).not.toHaveBeenCalled()
  })

  it('Studio: erst die Seite, dann der Reiter mit dem Fokus darin', async () => {
    const { context, handlers } = setup({ do: 'area', area: 'studio', page: 'studio', tab: 'studio' })
    const navigate = vi.spyOn(useViewStore(), 'navigate').mockResolvedValue(true)
    handlers['go-backToGrid']()
    await vi.waitFor(() => expect(context.showSidebarTab).toHaveBeenCalledWith('studio'))
    expect(navigate).toHaveBeenCalledWith([{ type: 'park' }, { type: 'page', kind: 'studio' }])
  })

  it('Workspace: öffnet die gemerkte Anordnung', async () => {
    const { handlers } = setup({ do: 'area', area: 'workspace', page: 'workspace' })
    const openActive = vi
      .spyOn(useWorkspaceLibraryStore(), 'openActive')
      .mockResolvedValue({ ok: false, reason: 'cancelled' })
    handlers['go-backToGrid']()
    await vi.waitFor(() => expect(openActive).toHaveBeenCalled())
  })

  it('öffnet die Session und deckt sie im Baum auf', () => {
    const next = session({ id: 's7' })
    const { context, handlers } = setup({ do: 'openSession', session: next })
    const openSession = vi.spyOn(useTerminalsStore(), 'openSession').mockResolvedValue()
    handlers['go-backToGrid']()
    expect(openSession).toHaveBeenCalledWith(next)
    expect(context.reveal).toHaveBeenCalledWith('s7')
  })

  it('zeigt den Hinweis statt einer Aktion', () => {
    const { handlers } = setup({ do: 'notice', notice: 'noneNeedsYou' })
    const showNotice = vi.spyOn(useNoticesStore(), 'showNotice')
    handlers['go-backToGrid']()
    expect(showNotice).toHaveBeenCalledWith(useMessages().value.environment.view.noneNeedsYou)
  })

  it('schließt das aktive Feld wie sein ✕', () => {
    const { handlers } = setup({ do: 'pane', action: 'close' })
    const closePane = vi.spyOn(useTerminalsStore(), 'closePane').mockResolvedValue()
    handlers['go-closePane']()
    expect(closePane).toHaveBeenCalledWith(useViewStore().activePane)
  })

  it('führt die Aktion am aktiven Feld aus', () => {
    const { handlers } = setup({ do: 'pane', action: 'maximize' })
    const toggleMaximized = vi.spyOn(useViewStore(), 'toggleMaximized').mockImplementation(() => {})
    handlers['go-maximize']()
    expect(toggleMaximized).toHaveBeenCalled()
  })
})
