/**
 * Ungesendete Aufträge aus dem Dialog „Zurückgeben“, je Umgebung und Ticket (workflow-board/100). Sie überstehen, dass
 * der Dialog schließt oder ein neuer Stand ihn wegnimmt, und gehen mit der Entscheidung oder sobald das Ticket die
 * Prüfspalte verlässt. Nur im Speicher des Fensters, nie auf der Platte.
 */
import { defineStore } from 'pinia'
import { reactive, watch } from 'vue'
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
  /** Löscht den Entwurf dieser Umgebung, auch wenn beim Aufruf schon eine andere offen ist. */
  function discarding(path: string) {
    const key = keyOf(path)
    return () => drafts.delete(key)
  }
  const written = (path: string) => !!drafts.get(keyOf(path))?.task?.trim()
  // Auch wer woanders oder mit unklarem Ende entscheidet: In einer späteren Runde taucht der alte Auftrag nicht auf.
  watch(
    () => board.snapshot,
    (snapshot) => {
      const { config } = board
      if (!snapshot || !config || !drafts.size) return
      for (const ticket of snapshot.tickets) if (!inReview(ticket, config)) drafts.delete(keyOf(ticket.path))
    },
    { flush: 'sync' }
  )
  return { open, discarding, written }
})
