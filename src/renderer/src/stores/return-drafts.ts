/**
 * Ungesendete Aufträge aus dem Dialog „Zurückgeben“, je Umgebung und Ticket (workflow-board/100). Sie überstehen, dass
 * der Dialog schließt oder ein neuer Stand ihn wegnimmt, und gehen mit der Entscheidung. Endete sie hier
 * unklar, entscheidet die nächste Meldung ihres Ordners, ob das Ticket die Prüfspalte verlassen hat.
 * Nur im Speicher des Fensters, nie auf der Platte.
 */
import { defineStore } from 'pinia'
import { reactive, watch } from 'vue'
import type { Ticket } from '../../../shared/workflow/model'
import { inReview } from '../../../shared/workflow/review-list'
import { useEnvironmentStore } from './environment'
import { useWorkflowStateStore } from './workflow-state'

export interface ReturnDraft {
  /** Der Auftrag, wie der Mensch ihn schrieb; ohne gilt der Vorschlag aus der Auswahl. */
  task?: string | undefined
  /** „Danach Session starten“. */
  start: boolean
  /**
   * Was der Mensch im Umfang selbst an- oder abwählte, in dieser Reihenfolge; alles andere folgt der Vorauswahl. Der
   * Schlüssel einer Notiz nennt ihre Fassung.
   */
  choices: Map<string, boolean>
  /** Eine Entscheidung endete unklar; `worktree` ist der Ordner, aus dem das Ticket dabei kam. */
  unclear?: { worktree: string | undefined } | undefined
}

export const useReturnDraftsStore = defineStore('return-drafts', () => {
  const environment = useEnvironmentStore()
  const board = useWorkflowStateStore()
  const drafts = new Map<string, ReturnDraft>()
  const keyOf = (path: string) => JSON.stringify([environment.environment?.path, path])
  function open(path: string) {
    const key = keyOf(path)
    const draft = drafts.get(key) ?? reactive<ReturnDraft>({ start: true, choices: new Map() })
    // Geleert heißt nicht geschrieben: Beim nächsten Öffnen steht wieder der Vorschlag da, beim Tippen nicht.
    if (!draft.task?.trim()) draft.task = undefined
    drafts.set(key, draft)
    return draft
  }
  /** Der Mensch schrieb weiter: Das bleibt, auch wenn die Entscheidung davor doch ankam. */
  function edited(path: string, draft: ReturnDraft) {
    draft.unclear = undefined
    drafts.set(keyOf(path), draft)
  }
  /** Was mit dem Entwurf geschieht, je nachdem, wie die Entscheidung endet; gilt auch nach einem Wechsel der Umgebung. */
  function deciding({ path, worktree }: Pick<Ticket, 'path' | 'worktree'>) {
    const key = keyOf(path)
    const mark = (unclear: ReturnDraft['unclear']) => {
      const draft = drafts.get(key)
      if (draft) draft.unclear = unclear
    }
    return {
      saved: () => drafts.delete(key),
      refused: () => mark(undefined),
      unclear() {
        mark({ worktree })
        // Das Board kann den neuen Stand schon vorher gemeldet haben.
        // Das noch unveränderte Ticket in der Prüfspalte ist dagegen keine neue Meldung.
        sweep()
      }
    }
  }
  const written = (path: string) => !!drafts.get(keyOf(path))?.task?.trim()
  function sweep(previous?: readonly Ticket[]) {
    const { config, snapshot } = board
    if (!snapshot || !config || !drafts.size) return
    // Lokale Schreibvorgänge am Feature oder an anderen Tickets ersetzen auch den Snapshot.
    // Nur ein neues Ticketobjekt bestätigt die Prüfspalte für diesen Entwurf.
    const unchanged = previous && new Set(previous)
    for (const ticket of snapshot.tickets) {
      const key = keyOf(ticket.path)
      const draft = drafts.get(key)
      // Aus einem anderen Ordner ist es eine andere Fassung, etwa wenn sich der Worktree gerade nicht lesen lässt.
      if (!draft?.unclear || draft.unclear.worktree !== ticket.worktree) continue
      if (!inReview(ticket, config)) drafts.delete(key)
      else if (unchanged && !unchanged.has(ticket)) draft.unclear = undefined
    }
  }
  watch(
    () => board.snapshot,
    (_, previous) => sweep(previous?.tickets ?? []),
    { flush: 'sync' }
  )
  return { open, edited, deciding, written }
})
export type DraftEnding = ReturnType<ReturnType<typeof useReturnDraftsStore>['deciding']>
