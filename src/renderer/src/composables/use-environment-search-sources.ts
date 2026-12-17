import type { Session } from '../../../shared/session'
import type { SearchSource } from '../search/app-search'
import { sessionSource } from '../search/sources/sessions'
import { shellSource } from '../search/sources/shells'
import { ticketSource } from '../search/sources/tickets'
import { worktreeSource } from '../search/sources/worktrees'
import { canOpen } from '../sessions/session-facts'
import { useDrawerStore } from '../stores/drawer'
import { useGitBranchStore } from '../stores/git-branch'
import { usePluginSlotsStore } from '../stores/plugin-slots'
import { useSessionsStore } from '../stores/sessions'
import { useShellsStore } from '../stores/shells'
import { useTerminalsStore } from '../stores/terminals'
import { useViewStore } from '../stores/view'
import { useWorkflowNavigationStore } from '../stores/workflow-navigation'
import { useWorkflowStateStore } from '../stores/workflow-state'
import { useWorktreesStore } from '../stores/worktrees'
import { shellStateWord } from '../terminal/shell-facts'
import { useMessages } from './use-i18n'
import { useSidebarActions } from './use-sidebar-actions'

/**
 * Die Quellen aus den Stores des offenen Ordners (suche/03): Sessions, Tickets,
 * Worktrees und Terminals.
 * Jede liest den Stand erst beim Suchen, damit eine Änderung in einem Store
 * (etwa der Status einer Session) die offene Suche und ihre Markierung nicht
 * neu beginnt. Öffnen tut, was ein Klick tut (Q19). Die Quellen der Erweiterungen (erweiterungen/05) stehen
 * nach den Tickets, vor Worktrees und Terminals (die Inbox: Chats, `use-inbox-search-sources.ts`).
 */
export function useEnvironmentSearchSources(): readonly SearchSource[] {
  const t = useMessages()
  const sessions = useSessionsStore()
  const terminals = useTerminalsStore()
  const workflow = useWorkflowStateStore()
  const navigation = useWorkflowNavigationStore()
  const worktrees = useWorktreesStore()
  const gitBranch = useGitBranchStore()
  const shells = useShellsStore()
  const view = useViewStore()
  const drawer = useDrawerStore()
  const sidebar = useSidebarActions()
  const pluginSources = usePluginSlotsStore().searchSources.flatMap((make) => make())

  const openable = (session: Session): boolean => canOpen(session) || terminals.openIds.includes(session.id)

  const toWorkspace = (shown: boolean): void => {
    if (shown) drawer.close({ focusWorkspace: true })
  }

  return [
    sessionSource({
      read: () => ({
        messages: t.value,
        sessions: sessions.sessions ?? [],
        tickets: workflow.tickets,
        features: workflow.features,
        now: Date.now(),
        openable
      }),
      open: (session, mode) => {
        if (mode === 'beside') sidebar.openBeside(session)
        else if (openable(session)) void sidebar.open(session)
      }
    }),
    ticketSource({
      read: () => ({
        messages: t.value,
        epics: workflow.config?.epics ?? [],
        features: workflow.features,
        tickets: workflow.tickets
      }),
      open: {
        ticket: sidebar.openTicket,
        feature: (id) => {
          drawer.close()
          navigation.showBoard(id)
        },
        epic: (id) => {
          drawer.close()
          navigation.showEpic(id)
        }
      }
    }),
    ...pluginSources,
    worktreeSource({
      read: () => ({
        messages: t.value,
        git: worktrees.support === 'git',
        mainBranch: gitBranch.branch,
        worktrees: worktrees.worktrees
      }),
      open: (path) => void sidebar.openWorktree(path)
    }),
    shellSource({
      read: () =>
        shells.shells.map((shell) => ({
          id: shell.id,
          title: shells.titleOf(shell.id),
          folder: shells.folderOf(shell.id),
          ended: shell.state === 'open' ? undefined : shellStateWord(shell, t.value.environment.shell)
        })),
      // Daneben: ein neues Feld neben dem aktiven; steht die Shell schon in einem, wird es aktiv.
      open: (id, mode) =>
        void (mode === 'beside' ? view.open({ kind: 'shell', shell: id }) : shells.show(id)).then(toWorkspace)
    })
  ]
}
