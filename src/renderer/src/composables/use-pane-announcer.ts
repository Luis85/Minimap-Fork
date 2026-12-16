import { watch } from 'vue'
import type { SessionId } from '../../../shared/brands'
import { worktreeName } from '../../../shared/git/worktrees'
import type { PaneId } from '../../../shared/pane'
import type { Session } from '../../../shared/session'
import type { Pane } from '../frame/layout'
import { paneAnnouncement, paneFacts, type PaneFacts } from '../frame/pane-announcement'
import { startTitle } from '../sessions/session-facts'
import type { Build } from '../sessions/start-steps'
import { sessionStatusWord } from '../sessions/status'
import { shellStateWord } from '../terminal/shell-facts'
import { useMessages } from './use-i18n'

/** Was die Ansage über die Felder wissen muss; die Anordnung reicht Stores und Ansager herein. */
interface PaneAnnouncerSources {
  /** Die Felder in Lesereihenfolge, das aktive und der Zähler der Verschiebungen (View-Store). */
  view: { readonly panes: readonly Pane[]; readonly activePane: PaneId | undefined; readonly paneMoves: number }
  sessions: () => readonly Session[]
  build: (id: SessionId) => Build | undefined
  /** Der Shell-Store: Zustand und Name eines Terminals. */
  shells: {
    byId: (id: string) => Parameters<typeof shellStateWord>[0] | undefined
    titleOf: (id: string) => string
  }
  announce: (text: string | undefined) => void
}

/**
 * Sagt ein anderes oder verschobenes Feld mit seiner Position an (app-rahmen/41, 45; aus
 * LayoutArea.vue gezogen, technik/249), mit Titel und Status, wie seine Kopfzeile sie zeigt.
 */
export function usePaneAnnouncer(sources: PaneAnnouncerSources): void {
  const t = useMessages()

  const factsOf = ({ content }: Pane): PaneFacts =>
    paneFacts(
      content,
      {
        session: (id) => {
          const session = sources.sessions().find((candidate) => candidate.id === id)
          return { title: startTitle(session, sources.build(id), false), status: sessionStatusWord(session?.status) }
        },
        shell: (id) => {
          const shell = sources.shells.byId(id) ?? { state: 'ended' as const }
          return { title: sources.shells.titleOf(id), status: shellStateWord(shell, t.value.environment.shell) }
        },
        worktree: (path) => t.value.workflow.board.inWorktreeLabel(worktreeName(path))
      },
      t.value.environment.pane.empty
    )

  watch(
    () => [sources.view.activePane, sources.view.paneMoves] as const,
    ([active, moves], [previous, previousMoves]) => {
      const moved = moves !== previousMoves
      const panes = sources.view.panes
      sources.announce(paneAnnouncement({ panes, active, previous, moved }, factsOf, t.value.environment.pane.active))
    }
  )
}
