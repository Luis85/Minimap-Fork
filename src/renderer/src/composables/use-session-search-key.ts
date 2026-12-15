import { pageFilterTakesKey } from '../frame/pages'
import { useDialogsStore } from '../stores/dialogs'
import { usePageFiltersStore } from '../stores/page-filters'
import { useViewStore } from '../stores/view'
import { useKeys } from './use-keys'

/**
 * Seitenleiste und Ribbon (app-rahmen/65); liegt der Fokus in einem von beiden, gilt Strg+F
 * immer der Suche mit „Sessions“. Das Ribbon zählt mit: Wer dort einen Bereich wählt, behält
 * den Fokus im Ribbon, wie früher an den Reitern in der Seitenleiste.
 */
const LEFT_FRAME = '#environment-ribbon, #environment-explorer'

/** Liegt das Ziel des Tastendrucks in Ribbon oder Seitenleiste? */
export const inLeftFrame = (target: EventTarget | null): boolean =>
  target instanceof Element && target.closest(LEFT_FRAME) !== null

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
        const inSidebar = inLeftFrame(target)
        const page = mainView.page
        if (pageFilterTakesKey({ page, filterShown: filters.has(page), inSidebar })) return false
        return dialogs.openAppSearch('sessions')
      }
    },
    { capture: true }
  )
}
