/** Holt das gespeicherte Whiteboard einer Seite (app-whiteboards/06), ohne Gezeichnetes zu verlieren. */
import { isEmpty, united, type Board } from '../../../shared/whiteboard/board'
import type { ListedWhiteboard, WhiteboardReason } from '../../../shared/whiteboard/saved'
import { api } from '../app/api'
import { useEnvironmentStore } from '../stores/environment'
import { useWhiteboardStore } from '../stores/whiteboard'
import type { WhiteboardPageAccess } from './use-whiteboard-page'

export interface OpenedWhiteboard {
  file: ListedWhiteboard
  board: Board
}

const failed = (): { reason: WhiteboardReason } => ({ reason: 'failed' })

/** `report`: warum es nicht ging. */
export function useWhiteboardRefresh(page: WhiteboardPageAccess, report: (reason: WhiteboardReason) => void) {
  const store = useWhiteboardStore()
  const environments = useEnvironmentStore()

  /** Zuerst die Datei, aus der die Zeichnung kam, sonst eine, die diese Seite nennt. */
  function fileOf(at: string, files: readonly ListedWhiteboard[]): ListedWhiteboard | undefined {
    const path = store.savedOf(at)?.file.path
    return (
      files.find((file) => file.path === path) ??
      files.find((file) => file.page?.view && page.keyOfStored(file.page.view) === at)
    )
  }

  /** Ob die Zeichnung zu diesem Stand der Datei gehört, oder Ungespeichertes trägt, über das erst das Speichern fragt. */
  function upToDate(at: string, file: ListedWhiteboard): boolean {
    const saved = store.savedOf(at)
    if (saved?.file.path !== file.path) return false
    return saved.file.version === file.version || store.boardOf(at) !== saved.board
  }

  async function load(at: string, file: ListedWhiteboard): Promise<boolean> {
    const stillHere = environments.staysHere()
    const opened = await api.whiteboards.open({ path: file.path }).catch(failed)
    if (!stillHere()) return false
    if ('reason' in opened) {
      report(opened.reason)
      return false
    }
    adopt(at, opened)
    return true
  }

  /** Zeigt die gelesene Datei auf der Seite. Was dort schon ungespeichert steht, bleibt. */
  function adopt(at: string, { file, board }: OpenedWhiteboard): void {
    const drawn = store.boardOf(at)
    const saved = store.savedOf(at)
    // Ungespeichertes gehört zu seiner Datei; erst deren Speichern fragt.
    if (saved && drawn !== saved.board) return
    store.draw(at, !saved && drawn && !isEmpty(drawn) ? united(board, drawn) : board)
    store.setSaved(at, { file, board })
  }

  /** `false`: Ob die Seite eine Datei hat, ist nicht bekannt. */
  async function refresh(at: string): Promise<boolean> {
    const stillHere = environments.staysHere()
    const listed = await api.whiteboards.list().catch(failed)
    if (!stillHere()) return false
    if ('reason' in listed) {
      report(listed.reason)
      return false
    }
    const file = fileOf(at, listed.files)
    if (file) return upToDate(at, file) || load(at, file)
    // Gelöscht, umbenannt oder an einem früheren Speicherort: Speichern legt sie neu an.
    store.unlink(at)
    return true
  }

  return { refresh, adopt }
}
