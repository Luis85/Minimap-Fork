import { hasPageFilter } from '../frame/pages'
import { useDialogsStore } from '../stores/dialogs'
import { useViewStore } from '../stores/view'
import { useKeys } from './use-keys'

/**
 * Strg+F öffnet die Suche mit „Sessions“ (suche/07, Q13), im Erfassen vor dem Terminal.
 * Auf Board, Feature Backlog und Inbox geht die Taste weiter an den Filter der Seite;
 * liegt ein Vollbild darüber, ist keine Seite vorn und die Suche öffnet sich.
 */
export function useSessionSearchKey(): void {
  const dialogs = useDialogsStore()
  const mainView = useViewStore()
  useKeys(
    { 'sessions-search': () => !hasPageFilter(mainView.page) && dialogs.openAppSearch('sessions') },
    { capture: true }
  )
}
