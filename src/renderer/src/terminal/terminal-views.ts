/** VERSUCH (oberflaechen-architektur/12, wird verworfen): was der Bereich Terminal beim Rahmen anmeldet. */
import { watch } from 'vue'
import SessionTerminalView from '../components/terminal/SessionTerminalView.vue'
import ShellTerminalView from '../components/terminal/ShellTerminalView.vue'
import type { StagedView } from '../frame/staged-view'
import { useSessionsStore } from '../stores/sessions'
import { useShellsStore } from '../stores/shells'
import { useTerminalsStore } from '../stores/terminals'
import { useViewStore } from '../stores/view'

/** Ändern sich Sessions oder Felder, gleichen die Terminals sich ab; bisher in `use-terminal-slots.ts`. */
function syncWithSessions(): void {
  const sessions = useSessionsStore()
  const view = useViewStore()
  const terminals = useTerminalsStore()
  watch(
    [() => sessions.sessions, () => view.terminalIds],
    ([list]) => {
      if (list) terminals.syncWithSessions(list)
    },
    { immediate: true, flush: 'post' }
  )
}

export const terminalViews: readonly StagedView[] = [
  {
    type: 'terminal.session',
    component: SessionTerminalView,
    kept: () => {
      const terminals = useTerminalsStore()
      return terminals.openIds.map((id) => ({ id, build: terminals.attempts.get(id) ?? 0 }))
    },
    follow: syncWithSessions
  },
  { type: 'terminal.shell', component: ShellTerminalView, kept: () => useShellsStore().shells }
]
