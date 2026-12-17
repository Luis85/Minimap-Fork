/**
 * Suche und Ansicht der Whiteboard-Übersicht (whiteboards/03): Sie stehen hier und nicht in
 * der Seite, damit der gefilterte Ausschnitt nach dem Editor und nach einem Wechsel der
 * Seite wieder da ist. Die Ansicht wählt die Seitenleiste („Alle Whiteboards“, „Ohne
 * Gruppe“), die Suche die Übersicht; beide gelten, bis die App neu startet.
 */
import { defineStore } from 'pinia'
import { ref } from 'vue'
import type { OverviewView } from '../whiteboards/overview-filter'

export const useWhiteboardOverviewStore = defineStore('whiteboard-overview', () => {
  const query = ref('')
  const view = ref<OverviewView>('all')
  /** Das Board, aus dem die Übersicht zuletzt in den Editor ging; seine Kachel bekommt beim Zurückkehren den Fokus. */
  const lastOpened = ref<string>()

  function search(next: string): void {
    query.value = next
  }

  function show(next: OverviewView): void {
    view.value = next
  }

  function remember(id: string | undefined): void {
    lastOpened.value = id
  }

  return { query, view, lastOpened, search, show, remember }
})
