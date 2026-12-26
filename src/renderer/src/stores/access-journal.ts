import { defineStore } from 'pinia'
import { shallowRef } from 'vue'
import type { GrantEntry } from '../../../shared/agent-api/grant-journal'
import { api } from '../app/api'
import { followOnce } from '../composables/use-followers'
import { reportError } from '../errors/report-error'

/** So viele Einträge auf einmal, und so viele liest eine Anfrage höchstens (`access.journal`). */
const PAGE = 20
const MOST = 200

/** Was vom Journal gelesen ist; `state`: Es wird noch gelesen, steht da oder lässt sich nicht lesen. */
interface ReadJournal {
  state: 'loading' | 'read' | 'unreadable'
  entries: readonly GrantEntry[]
  more: boolean
  unreadable: number
  newer: boolean
}
const NOTHING: ReadJournal = { state: 'loading', entries: [], more: false, unreadable: 0, newer: false }

/**
 * Das Journal der Erteilungen im Ordner dieses Fensters (agenten-zugriff/45), neueste Einträge zuerst. Gelesen wird es nur,
 * solange der Abschnitt zu sehen ist, und nach jeder Änderung am Zugriff neu.
 */
export const useAccessJournalStore = defineStore('access-journal', () => {
  const journal = shallowRef(NOTHING)
  /** Zählt die Anfragen: Eine überholte Antwort ändert nichts mehr. */
  let asked = 0

  async function read(limit: number, before?: number): Promise<void> {
    const mine = ++asked
    const known = before === undefined ? [] : journal.value.entries
    const answer = await api.grantJournal
      .page({ limit, everyFolder: false, ...(before !== undefined && { before }) })
      .catch((error: unknown) => {
        reportError('Journal der Erteilungen lesen', error)
        return { reason: 'operation-failed' as const }
      })
    if (mine !== asked) return
    if ('reason' in answer) {
      journal.value = { ...NOTHING, state: 'unreadable' }
      return
    }
    const { entries, more, unreadable, newer } = answer.value
    journal.value = { state: 'read', entries: [...known, ...entries], more, unreadable, newer }
  }

  /** Liest neu, so weit zurück, wie schon zu sehen ist. */
  const refresh = (): Promise<void> => read(Math.min(MOST, Math.max(PAGE, journal.value.entries.length)))

  const older = (): Promise<void> => read(PAGE, journal.value.entries.at(-1)?.seq)

  const follow = followOnce(() => {
    void refresh()
    return [api.agentAccess.onChanged(() => void refresh())]
  })

  return { journal, older, follow }
})
