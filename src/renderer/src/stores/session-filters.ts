import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import type { SessionStatus } from '../../../shared/session'
import { matchesSession, matchesShell, type Selection, type Grouping } from '../sessions/session-identity'

/**
 * Gemeinsame Wahl in diesem Fenster: das Menü „Filtern“ der Seitenleiste (app-rahmen/72),
 * die Auswahlfelder der Seiten und der Baum lesen und schreiben sie hier. Die Session-Liste
 * und ihre PTYs bleiben vollständig; Ribbon und Titelzeile zählen ungefiltert.
 */
export const useSessionFilters = defineStore('session-filters', () => {
  const blank = (): Selection => ({ provider: '', kind: '', account: 0, status: [] })
  const selection = ref<Selection>(blank())
  const group = ref<Grouping>('default')
  /** Das Menü „Filtern“ ist offen; Knopf in der Kopfzeile und Chip öffnen es. */
  const menuOpen = ref(false)
  const active = computed(() => {
    const { provider, kind, account, status } = selection.value
    return !!(provider || kind || account || status?.length)
  })
  const accepts = (session: Parameters<typeof matchesSession>[0]) => matchesSession(session, selection.value)
  const acceptsShell = (shell: Parameters<typeof matchesShell>[0]) => matchesShell(shell, selection.value)
  /** Hakt einen Status an oder ab; die anderen bleiben. */
  function toggleStatus(status: SessionStatus): void {
    const chosen = selection.value.status ?? []
    selection.value.status = chosen.includes(status) ? chosen.filter((one) => one !== status) : [...chosen, status]
  }
  return {
    selection,
    group,
    menuOpen,
    active,
    accepts,
    acceptsShell,
    toggleStatus,
    clear: () => {
      selection.value = blank()
    }
  }
})
