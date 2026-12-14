import { pageFilterTakesKey } from '../frame/pages'
import { useDialogsStore } from '../stores/dialogs'
import { usePageFiltersStore } from '../stores/page-filters'
import { useViewStore } from '../stores/view'
import { useKeys } from './use-keys'

/** Die Seitenleiste; liegt der Fokus in ihr, gilt Strg+F immer der Suche mit „Sessions“. */
const SIDEBAR = '#environment-explorer'

/**
 * Strg+F öffnet die Suche mit „Sessions“ (suche/07, Q13), im Erfassen vor dem Terminal.
 * Auf Board, Feature Backlog und Inbox geht die Taste weiter an den Filter der Seite,
 * solange er zu sehen ist und der Fokus nicht in der Seitenleiste liegt; liegt ein
 * Vollbild darüber, ist keine Seite vorn und die Suche öffnet sich.
 */
export function useSessionSearchKey(): void {
  const dialogs = useDialogsStore()
  const mainView = useViewStore()
  const filters = usePageFiltersStore()
  useKeys(
    {
      'sessions-search': ({ target }) => {
        if (target instanceof Element && target.closest('.native-chat:not(.inspecting)')) return false
        if (target instanceof Element && target.closest('.cm-editor,.document-find')) return false
        if (target instanceof Element && target.closest('.file-preview')?.querySelector('article[data-profile="file"]'))
          return false
        const inSidebar = target instanceof Element && target.closest(SIDEBAR) !== null
        const page = mainView.page
        if (pageFilterTakesKey({ page, filterShown: filters.has(page), inSidebar })) return false
        return dialogs.openAppSearch('sessions')
      }
    },
    { capture: true }
  )
}
