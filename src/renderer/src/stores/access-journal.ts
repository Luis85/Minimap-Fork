import { defineStore } from 'pinia'
import { shallowRef } from 'vue'
import type { GrantEntry } from '../../../shared/agent-api/grant-journal'
import { api } from '../app/api'
import { followOnce } from '../composables/use-followers'
import { reportError } from '../errors/report-error'

/** So viele Einträge auf einmal, und so viele liest eine Anfrage höchstens (`access.journal`). */
const PAGE = 20
const MOST = 200

/**
 * Was vom Journal gelesen ist; `state`: Es wird noch gelesen, steht da oder ließ sich zuletzt nicht lesen. Was schon da
 * war, bleibt auch dann stehen.
 */
interface ReadJournal {
  state: 'loading' | 'read' | 'unreadable'
  entries: readonly GrantEntry[]
  more: boolean
  unreadable: number
  newer: boolean
  /** So viele Einträge gelten schon, stehen aber noch nicht im Journal. */
  pending: number
}
const NOTHING: ReadJournal = { state: 'loading', entries: [], more: false, unreadable: 0, newer: false, pending: 0 }

/**
 * Was hinter den neu gelesenen Einträgen schon bekannt ist und bleibt: Alte Einträge ändern sich nicht. Nur, wenn beide
 * aneinander anschließen, sonst fehlte dazwischen etwas, und nicht in einem neu begonnenen Journal.
 */
function olderKnown(known: readonly GrantEntry[], read: readonly GrantEntry[]): readonly GrantEntry[] {
  const [first, last, newest] = [read[0]?.seq, read.at(-1)?.seq, known[0]?.seq]
  if (first === undefined || last === undefined || newest === undefined) return []
  return last <= newest && newest <= first ? known.filter(({ seq }) => seq < last) : []
}

/**
 * Das Journal der Erteilungen im Ordner dieses Fensters (agenten-zugriff/45), neueste Einträge zuerst. Gelesen wird es nur,
 * solange der Abschnitt zu sehen ist, und nach jeder Änderung am Zugriff neu. Neulesen und Blättern laufen nacheinander:
 * Überholte eines das andere, fehlte der neueste Eintrag oder die Seite, die der Nutzer gerade verlangte.
 */
export const useAccessJournalStore = defineStore('access-journal', () => {
  const journal = shallowRef(NOTHING)
  let last: Promise<void> = Promise.resolve()
  /** Was noch nicht begonnen hat; es liest ohnehin den neuesten Stand, einmal genügt. */
  const waiting = new Set<() => Promise<void>>()

  function inTurn(job: () => Promise<void>): Promise<void> {
    if (waiting.has(job)) return last
    waiting.add(job)
    last = last.then(() => {
      waiting.delete(job)
      return job()
    })
    return last
  }

  /** Eine Seite; scheitert das Lesen, steht `unreadable` da, und alles Bekannte bleibt. */
  async function page(limit: number, before?: number) {
    const answer = await api.grantJournal
      .page({ limit, everyFolder: false, ...(before !== undefined && { before }) })
      .catch((error: unknown) => {
        reportError('Journal der Erteilungen lesen', error)
        return { reason: 'operation-failed' as const }
      })
    if ('ok' in answer) return answer.value
    journal.value = { ...journal.value, state: 'unreadable' }
    return undefined
  }

  /** Liest neu, so weit zurück, wie schon zu sehen ist. */
  async function newest(): Promise<void> {
    const limit = Math.min(MOST, Math.max(PAGE, journal.value.entries.length))
    const read = await page(limit)
    if (!read) return
    const { entries, more } = journal.value
    // Nur was über eine Anfrage hinausgeht, kommt aus dem Bekannten.
    const kept = entries.length > limit ? olderKnown(entries, read.entries) : []
    journal.value = {
      ...{ ...read, state: 'read' },
      ...(kept.length > 0 && { entries: [...read.entries, ...kept], more })
    }
  }

  async function next(): Promise<void> {
    const read = await page(PAGE, journal.value.entries.at(-1)?.seq)
    if (read) journal.value = { ...read, state: 'read', entries: [...journal.value.entries, ...read.entries] }
  }

  const refresh = (): Promise<void> => inTurn(newest)
  const older = (): Promise<void> => inTurn(next)

  const follow = followOnce(() => {
    void refresh()
    return [api.agentAccess.onChanged(() => void refresh())]
  })

  return { journal, older, follow }
})
