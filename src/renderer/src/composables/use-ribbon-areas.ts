import type { RibbonArea } from '../../../shared/ribbon-areas'
import { chooseArea } from '../frame/ribbon'
import { useSidebarStore } from '../stores/sidebar'
import { useSidebarActions } from './use-sidebar-actions'

/** Was das Wählen eines Bereichs von der Umgebung braucht (`EnvironmentView.vue`). */
interface AreaContext {
  /** Der Ordner der Umgebung: Der Bereich ist je Ordner gemerkt. */
  folder(): string
  /** Zeigt die Seitenleiste oder die Schublade (`use-sidebar-drawer.ts`); `ribbon`: aus dem Ribbon geöffnet. */
  reveal(from?: 'ribbon'): Promise<void>
  /** Der gewählte Bereich im Ribbon: Seitenleiste ein- und ausklappen, schmal die Schublade. */
  toggle(): Promise<void> | void
  /** Der Fokus in den Baum oder die Liste des gewählten Bereichs (`SidePanel.vue`). */
  focusPanel(): Promise<void> | undefined
}

/** Was beim Zeigen eines Bereichs mitkommt. */
interface AreaStep {
  /** Seine Übersichtsseite im Hauptbereich, wo es eine gibt. */
  overview: boolean
  /** Der Fokus in seinen Baum. */
  focus: boolean
  /** Die Seitenleiste ausklappen; ohne Angabe nur, wenn der Fokus hinein soll. */
  reveal?: boolean
}

type OverviewArea = Exclude<RibbonArea, 'explorer' | 'worktrees'>

/**
 * Bereiche wählen (app-rahmen/65): über das Ribbon (`choose`) und „Gehe zu“ (`show`,
 * Plan aus `go-commands.ts`). Gemerkt je Ordner in `sidebarTabs` (Store `sidebar.ts`).
 */
export function useRibbonAreas(context: AreaContext) {
  const sidebar = useSidebarStore()
  const actions = useSidebarActions()

  /** Je Bereich mit Übersicht, wie sie sich im Hauptbereich öffnet. */
  const overviews: Record<OverviewArea, () => Promise<void> | void> = {
    workspace: () => actions.workspace(),
    sessions: () => actions.allSessions(),
    // Auch aus dem Vollbild; die Anordnung bleibt dahinter behalten und fragt nichts.
    features: () => actions.features(),
    inbox: () => actions.inbox(),
    workflows: () => actions.workflows(),
    studio: () => actions.studio()
  }

  async function show(area: RibbonArea, { overview, focus, reveal = focus }: AreaStep): Promise<void> {
    sidebar.setArea(context.folder(), area)
    if (overview && area !== 'explorer' && area !== 'worktrees') await overviews[area]()
    if (reveal) await context.reveal()
    if (focus) await context.focusPanel()
  }

  /**
   * Klick im Ribbon: Der gewählte Bereich klappt die Seitenleiste ein und aus (Entscheidung 4,
   * im schmalen Fenster die Schublade, app-rahmen/68), ein anderer zeigt sich mit
   * ausgeklappter Seitenleiste oder offener Schublade und seiner Übersicht darunter.
   */
  async function choose(area: RibbonArea): Promise<void> {
    const choice = chooseArea(area, sidebar.areaOf(context.folder()))
    if (choice.do === 'toggle') return context.toggle()
    await show(choice.area, { overview: choice.overview, focus: false })
    await context.reveal('ribbon')
  }

  return { show, choose }
}
