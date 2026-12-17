/**
 * Ein neues, leeres Whiteboard anlegen und öffnen (whiteboard-canvas/02, Spec Entscheidungen 2,
 * 3 und 32). Der Hauptprozess schreibt die Datei nur, wo noch keine liegt, und nie im anderen
 * Bereich. Danach lädt die Bibliothek neu, damit die Kachel nach Zurück da ist und ihre Vorschau
 * den gespeicherten Inhalt zeigt; Suche und Ansicht der Übersicht bleiben, wie sie waren.
 *
 * Einen Indexeintrag schreibt das Anlegen nicht: Wie jedes Board ohne Metadaten trägt das neue
 * seinen Pfad als ID (whiteboards/06). Gruppe oder Vorlage im Dialog (whiteboards/04,
 * whiteboard-vorlagen/02) schreiben den Eintrag mit der ersten Angabe.
 */
import { defineStore } from 'pinia'
import type { WhiteboardCreateResult, WhiteboardScope } from '../../../shared/contract/whiteboards'
import { fileProblem, type FileProblem } from '../../../shared/file-problem'
import { api } from '../app/api'
import { useWhiteboardLibraryStore } from './whiteboard-library'
import { useWhiteboardOverviewStore } from './whiteboard-overview'

/** Was der Dialog anlegt; spätere Felder (Vorlage, Import) kommen hier dazu. */
export interface NewWhiteboard {
  scope: WhiteboardScope
  name: string
}

export const useWhiteboardCreateStore = defineStore('whiteboard-create', () => {
  const library = useWhiteboardLibraryStore()
  const overview = useWhiteboardOverviewStore()

  /** Legt das Board an und öffnet es im Editor; sonst der Grund, und nichts ist geöffnet. */
  async function create(input: NewWhiteboard): Promise<FileProblem | undefined> {
    let result: WhiteboardCreateResult
    try {
      result = await api.whiteboards.create({ scope: input.scope, name: input.name })
    } catch {
      // Ohne Umgebung weist der Hauptprozess das Projekt ab.
      result = fileProblem('failed', '')
    }
    if ('reason' in result) return result
    const { board } = result
    await library.load(input.scope)
    overview.remember(board.id)
    library.open({ scope: input.scope, path: board.path, name: board.name })
    return undefined
  }

  return { create }
})
