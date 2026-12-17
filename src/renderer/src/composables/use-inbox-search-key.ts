import { nextTick, type ShallowRef } from 'vue'
import { ariaKeys, keyLabel } from '../../../shared/command-keys'
import { commandKeys } from '../../../shared/commands'
import { api } from '../app/api'
import { useViewStore } from '../stores/view'
import { useKeys } from './use-keys'
import { usePageFilter } from './use-page-filter'

/** Die Taste der Inbox-Suche, für `aria-keyshortcuts` und für die Taste im leeren Feld. */
interface InboxSearchKey {
  shortcuts: string
  label: string
}

/**
 * Strg+F setzt den Fokus in das Suchfeld des sichtbaren Inbox-Reiters (Chats,
 * Aufträge, Agenten), solange die Inbox vorn liegt (suche/07, Q13), auch aus einem
 * Eingabefeld. Eingehängt ist nur der sichtbare Reiter; sein Feld meldet sich als
 * Filter der Seite an. `prepare` läuft vor dem Fokus (Chats: der Chat weicht schmal).
 */
export function useInboxSearchKey(
  field: Readonly<ShallowRef<HTMLInputElement | null>>,
  prepare?: () => void
): InboxSearchKey {
  const mainView = useViewStore()
  const keys = commandKeys(api.host.id, 'inbox-search')
  useKeys({
    'inbox-search': () => {
      if (mainView.page !== 'inbox' || !field.value) return false
      prepare?.()
      void nextTick(() => {
        field.value?.focus()
        field.value?.select()
      })
    }
  })
  usePageFilter('inbox')
  return { shortcuts: ariaKeys(keys), label: keyLabel(keys) }
}
