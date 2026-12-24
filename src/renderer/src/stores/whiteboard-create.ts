/**
 * Ein neues Whiteboard anlegen und öffnen (whiteboard-canvas/02, Spec Entscheidungen 2, 3 und 32),
 * leer oder als unabhängige Kopie einer Vorlage (whiteboard-vorlagen/02). Der Hauptprozess schreibt
 * die Datei nur, wo noch keine liegt, und nie im anderen Bereich. Danach lädt die Bibliothek neu,
 * damit die Kachel nach Zurück da ist und ihre Vorschau den gespeicherten Inhalt zeigt; Suche und
 * Ansicht der Übersicht bleiben, wie sie waren.
 *
 * Einen Indexeintrag schreibt das Anlegen nicht: Wie jedes Board ohne Metadaten trägt das neue
 * seinen Pfad als ID (whiteboards/06). Erst eine Gruppe im Dialog (whiteboards/04) schreibt den
 * Eintrag. Fehlt die gewählte Vorlage, heißt das Ergebnis `gone`, und nichts ist angelegt.
 */
import { defineStore } from 'pinia'
import type { WhiteboardFromTemplateResult, WhiteboardScope } from '../../../shared/contract/whiteboard-library'
import { fileProblem, type FileProblem } from '../../../shared/file-problem'
import { api } from '../app/api'
import { useWhiteboardLibraryStore } from './whiteboard-library'
import { useWhiteboardOverviewStore } from './whiteboard-overview'

/** Was der Dialog anlegt; spätere Felder (Import) kommen hier dazu. */
interface NewWhiteboard {
  scope: WhiteboardScope
  name: string
  /** Die Vorlage, aus der das Board als Kopie entsteht (whiteboard-vorlagen/02); ohne leer. */
  template?: string | undefined
  /** Die Gruppe, der das Board nach dem Anlegen angehört; ohne keine. */
  group?: string | undefined
}

/** Die gewählte Vorlage gibt es nicht mehr; nichts ist angelegt. */
type TemplateGone = 'gone'

export const useWhiteboardCreateStore = defineStore('whiteboard-create', () => {
  const library = useWhiteboardLibraryStore()
  const overview = useWhiteboardOverviewStore()

  /** Legt das Board an und öffnet es im Editor; sonst der Grund, und nichts ist geöffnet. */
  async function create(input: NewWhiteboard): Promise<FileProblem | TemplateGone | undefined> {
    let result: WhiteboardFromTemplateResult
    try {
      const { scope, name, template } = input
      result = template
        ? await api.whiteboardLibrary.createFromTemplate({ scope, name, id: template })
        : await api.whiteboardLibrary.create({ scope, name })
    } catch {
      // Ohne Umgebung weist der Hauptprozess das Projekt ab.
      result = fileProblem('failed', '')
    }
    if ('refused' in result) return 'gone'
    if ('reason' in result) return result
    const { board } = result
    // Die Gruppe schreibt den ersten Indexeintrag; scheitert sie, steht das Board ohne Gruppe da.
    if (input.group) await assignGroup(input.scope, board, input.group)
    await library.load(input.scope)
    overview.remember(board.id)
    library.open({ scope: input.scope, path: board.path, name: board.name })
    return undefined
  }

  async function assignGroup(scope: WhiteboardScope, board: { id: string; path: string }, group: string) {
    try {
      await api.whiteboardLibrary.setBoardGroup({ scope, id: board.id, path: board.path, group })
    } catch {
      // Das Board ist angelegt; ohne Gruppe öffnet es trotzdem.
    }
  }

  return { create }
})
