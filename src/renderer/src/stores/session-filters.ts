import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import { matchesSession, matchesShell, type Selection, type Grouping } from '../sessions/session-identity'

/** Gemeinsame Wahl in diesem Fenster. Die Session-Liste und ihre PTYs bleiben vollständig. */
export const useSessionFilters = defineStore('session-filters', () => {
  const blank = (): Selection => ({ provider: '', kind: '', account: 0, status: '' })
  const selection = ref<Selection>(blank())
  const group = ref<Grouping>('default')
  const active = computed(() => Object.values(selection.value).some(Boolean))
  const accepts = (session: Parameters<typeof matchesSession>[0]) => matchesSession(session, selection.value)
  const acceptsShell = (shell: Parameters<typeof matchesShell>[0]) => matchesShell(shell, selection.value)
  return {
    selection,
    group,
    active,
    accepts,
    acceptsShell,
    clear: () => {
      selection.value = blank()
    }
  }
})
