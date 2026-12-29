/**
 * Ungesendete Aufträge aus dem Dialog „Zurückgeben“, je Umgebung und Ticket (workflow-board/100). Sie überstehen, dass
 * der Dialog schließt oder ein neuer Stand ihn wegnimmt, und gehen erst nach dem Zurückgeben. Nur im Speicher des
 * Fensters, nie auf der Platte.
 */
import { defineStore } from 'pinia'
import { reactive } from 'vue'
import { useEnvironmentStore } from './environment'

export interface ReturnDraft {
  /** Der Auftrag, wie der Mensch ihn schrieb; ohne gilt der Vorschlag aus der Auswahl. */
  task?: string | undefined
  /** „Danach Session starten“. */
  start: boolean
  /** Was der Mensch im Umfang selbst an- oder abwählte, in dieser Reihenfolge; alles andere folgt der Vorauswahl. */
  choices: Map<string, boolean>
}

export const useReturnDraftsStore = defineStore('return-drafts', () => {
  const environment = useEnvironmentStore()
  const drafts = new Map<string, ReturnDraft>()
  /** Der Entwurf des Tickets in der offenen Umgebung; `discard` löscht genau ihn, auch nach einem Wechsel. */
  function open(path: string) {
    const key = JSON.stringify([environment.environment?.path, path])
    const draft = drafts.get(key) ?? reactive<ReturnDraft>({ start: true, choices: new Map() })
    drafts.set(key, draft)
    return { draft, discard: () => drafts.delete(key) }
  }
  return { open }
})
