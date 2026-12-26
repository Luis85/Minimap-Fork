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
  board: Pick<Board, 'state' | 'read'> & { watch: Pick<Board['watch'], 'refresh'> }
  registry: Pick<WindowRegistry, 'environmentPages'>
  /** Wie Ordner verglichen werden: Ein Aufrufer ohne Fenster kann die Umgebung anders schreiben als ihr Fenster. */
  pathPlatform: PathPlatform
}

/**
 * Der Ordner, wie ihn das offene Fenster nennt: Unter diesem Text kennt das Board seine Worktrees. Verglichen wird so
 * streng wie im Datei-Port (`containsPath`), sonst schriebe ein Aufrufer in ein anderes Projekt.
 */
export function knownFolder(
  { registry, pathPlatform }: Pick<BoardTicketsParts, 'registry' | 'pathPlatform'>,
  environment: AbsolutePath
): AbsolutePath {
  const open = registry.environmentPages().map((page) => page.environment.path)
  const same = open.filter((path) => samePath(path, environment, pathPlatform))
  return same.includes(environment) ? environment : (same[0] ?? environment)
}

/** Derselbe Ordner, sobald seine Worktrees gelesen sind: Ohne sie zählte nur der Hauptordner (workflow-board/71). */
export async function lookedFolder(
  parts: Pick<BoardTicketsParts, 'registry' | 'pathPlatform'> & { board: Pick<Board, 'state'> },
  environment: AbsolutePath
): Promise<AbsolutePath> {
  const folder = knownFolder(parts, environment)
  await parts.board.state.worktreesLooked?.(folder)
  return folder
}

export function createBoardTickets(parts: BoardTicketsParts): BoardTickets {
  const { board } = parts
  const looked = (environment: AbsolutePath) => lookedFolder(parts, environment)
  return {
    async read(environment) {
      const folder = await looked(environment)
      const config = await workflowConfigOf(parts, folder)
      const snapshot = await board.read(folder, config.root)
      return { config, snapshot, worktreesKnown: board.state.worktreesKnown?.(folder) ?? false }
    },
    config: (environment) => workflowConfigOf(parts, knownFolder(parts, environment)),
    async create(environment, input) {
      const folder = await looked(environment)
      const result = await createTicket(await boardWriteOf(parts, folder), input)
      board.watch.refresh(folder)
      return result
    },
    async update(environment, path, hash, change, allowed) {
      const folder = await looked(environment)
      const write = await boardWriteOf(parts, folder)
      const prepare = allowed && (async (ticket: Ticket) => allowed(ticket))
      const result = await updateTicket(write, path, hash, change, prepare)
      // Für den Prüfverlauf, gleich wer es tat; ein Ticket, das schon offen war, zählt nicht.
      if (change.kind === 'reopen' && result.kind === 'saved' && result.ticket.hash !== hash)
        board.state.reviewHistory?.record(folder, path, 'reopened')
      board.watch.refresh(folder)
      return result
    }
  }
}
