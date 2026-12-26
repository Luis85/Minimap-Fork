/**
 * Der Dienst hinter dem Port „Bilder der Tickets“ (`ports/ticket-images.ts`, workflow-board/74), je Umgebung. Er hält
 * nichts: Welche Fassung gilt, sagen bei jedem Aufruf das Board und die Dateien, wie der Aufrufer sie sieht.
 */
import type { AbsolutePath } from '../../shared/brands'
import { agentView, type PathCaller } from '../ports/data-folder'
import type { EnvironmentFiles } from '../ports/environment-files'
import type { TicketImages } from '../ports/ticket-images'
import type { BoardState } from './board'
import { readTicketImage } from './images'
import { copyOfTicket } from './worktree-board'

interface TicketImageParts {
  board: { readonly state: Pick<BoardState, 'worktreesOf' | 'worktreesLooked'> }
  files: EnvironmentFiles
}

/**
 * Jeder liest durch die Tür des Datei-Ports, auch der Besitzer (`guarded`, M2-68): Sie hält das geprüfte Ziel fest,
 * sodass zwischen der Prüfung und dem Lesen niemand einen Verweis nach draußen unterschiebt.
 */
function seenBy(files: EnvironmentFiles, caller: PathCaller): EnvironmentFiles {
  const seen = agentView(files, caller)
  return seen.guarded?.(async () => false) ?? seen
}

export const createTicketImages =
  ({ board, files }: TicketImageParts, environment: AbsolutePath): ((caller: PathCaller) => TicketImages) =>
  (caller) => {
    const seen = seenBy(files, caller)
    async function folderOf(ticket: string): Promise<AbsolutePath> {
      await board.state.worktreesLooked?.(environment)
      return (await copyOfTicket(board.state, seen, environment, ticket)) ?? environment
    }
    async function readAt(folder: AbsolutePath, ticket: string, src: string) {
      const image = await readTicketImage(seen, folder, ticket, src, 'whole')
      return image.kind === 'image' ? { kind: image.kind, folder, mimeType: image.mimeType, data: image.data } : image
    }
    return {
      async find(ticket, src) {
        const folder = await folderOf(ticket)
        const image = await readTicketImage(seen, folder, ticket, src)
        return image.kind === 'image' ? { kind: image.kind, folder, mimeType: image.mimeType } : image
      },
      async read(ticket, src) {
        const folder = await folderOf(ticket)
        const image = await readAt(folder, ticket, src)
        // Gilt nach dem Lesen eine andere Fassung als davor, zählt deren Bild.
        const now = await folderOf(ticket)
        return now === folder ? image : readAt(now, ticket, src)
      }
    }
  }
