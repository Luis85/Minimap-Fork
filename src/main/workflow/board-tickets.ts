/**
 * Der Dienst hinter dem Port „Tickets des Boards“ (`ports/board-tickets.ts`, workflow-board/67). Er hält selbst nichts:
 * Gedächtnis und Warteschlange der Nummern gehören dem `Board`. Mehrere Dienste über demselben Board dürfen darum
 * nebeneinander bestehen (Fensterroute, API v1, Agenten-API).
 */
import type { AbsolutePath } from '../../shared/brands'
import { processLanguage } from '../../shared/i18n/current'
import type { Ticket } from '../../shared/workflow/model'
import { samePath, type PathPlatform } from '../../shared/path-containment'
import type { BoardConfig } from '../ports/board-config'
import type { BoardTickets } from '../ports/board-tickets'
import type { EnvironmentFiles } from '../ports/environment-files'
import type { WindowRegistry } from '../ports/window-registry'
import type { Board, BoardWrite } from './board'
import { workflowConfigOf } from './follow'
import { createTicket, updateTicket } from './write-ticket'

export interface BoardWriteParts {
  board: Pick<Board, 'state'>
  files: EnvironmentFiles
  boardConfig: BoardConfig
}

/** Was ein Schreiber des Boards braucht, einmal je Anfrage gebaut (architecture/98). */
export const boardWriteOf = async (parts: BoardWriteParts, environmentPath: AbsolutePath): Promise<BoardWrite> => ({
  state: parts.board.state,
  files: parts.files,
  environmentPath,
  config: await workflowConfigOf(parts, environmentPath),
  language: processLanguage()
})

export interface BoardTicketsParts extends BoardWriteParts {
  board: Pick<Board, 'state' | 'read'> & { watch: Pick<Board['watch'], 'refreshWorkflow'> }
  registry: Pick<WindowRegistry, 'environmentPages'>
  /** Wie Ordner verglichen werden: Ein Aufrufer ohne Fenster kann die Umgebung anders schreiben als ihr Fenster. */
  pathPlatform: PathPlatform
}

export function createBoardTickets(parts: BoardTicketsParts): BoardTickets {
  const { board, registry, pathPlatform } = parts
  const pagesOf = (environment: AbsolutePath) =>
    registry.environmentPages().filter((open) => samePath(open.environment.path, environment, pathPlatform))
  /**
   * Der Ordner, wie ihn das offene Fenster nennt: Unter diesem Text kennt das Board seine Worktrees. Verglichen wird so
   * streng wie im Datei-Port (`containsPath`), sonst schriebe ein Aufrufer in ein anderes Projekt.
   */
  function known(environment: AbsolutePath): AbsolutePath {
    const open = pagesOf(environment).map((page) => page.environment.path)
    return open.includes(environment) ? environment : (open[0] ?? environment)
  }
  function refresh(environment: AbsolutePath): void {
    for (const { page } of pagesOf(environment)) board.watch.refreshWorkflow(page)
  }
  return {
    async read(environment) {
      const folder = known(environment)
      const config = await workflowConfigOf(parts, folder)
      const snapshot = await board.read(folder, config.root)
      return { config, snapshot, worktreesKnown: board.state.worktreesKnown?.(folder) ?? false }
    },
    config: (environment) => workflowConfigOf(parts, known(environment)),
    async create(environment, input) {
      const result = await createTicket(await boardWriteOf(parts, known(environment)), input)
      refresh(environment)
      return result
    },
    async update(environment, path, hash, change, allowed) {
      const write = await boardWriteOf(parts, known(environment))
      const prepare = allowed && (async (ticket: Ticket) => allowed(ticket))
      const result = await updateTicket(write, path, hash, change, prepare)
      refresh(environment)
      return result
    }
  }
}
