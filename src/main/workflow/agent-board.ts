/**
 * Das Board für Agenten (agenten-zugriff/65): derselbe Dienst und dasselbe Gedächtnis wie im Fenster, gelesen und
 * geschrieben aber über den Datei-Port, wie der Aufrufer ihn sieht (`agentView`). Was in Minimaps Datenordner liegt,
 * gibt es darum weder auf dem Board noch in seinen Zählern, Blockern und Grenzen; das gilt auch für jeden Worktree und
 * für `.minimap/workflow.json`.
 */
import { join } from 'node:path'
import { isOwner } from '../../shared/agent-api/caller'
import type { AgentBoard } from '../ports/board-tickets'
import { agentView, type PathCaller } from '../ports/data-folder'
import type { EnvironmentFiles } from '../ports/environment-files'
import { createBoardTickets, type BoardTicketsParts } from './board-tickets'

/**
 * `files` ohne die Verweise in den Datenordner. Der Datei-Port nennt einen solchen Verweis wie einen nach außen; auf dem
 * Board stünde er dann unter „nicht lesbar“. Nur zum Lesen: Beim Anlegen zählt sein Name, sonst wäre die Nummer doppelt.
 * Für den Besitzer ist nichts zu: Er liest den Port selbst und teilt sich so die Lesungen des Boards.
 */
export const withoutClosedLinks = (files: EnvironmentFiles, caller: PathCaller): EnvironmentFiles =>
  isOwner(caller) ? files : withoutLinksClosedTo(files, caller)

const withoutLinksClosedTo = (files: EnvironmentFiles, caller: PathCaller): EnvironmentFiles => ({
  ...files,
  async list(environment, folder, options) {
    const listed = await files.list(environment, folder, options)
    const rule = files.dataFolder
    if ('reason' in listed || !rule) return listed
    const closed = await Promise.all(
      listed.map(({ name, kind }) => kind === 'link' && rule.closed(join(environment, folder, name), caller))
    )
    return listed.filter((_entry, index) => !closed[index])
  }
})

export const createAgentBoard =
  (parts: BoardTicketsParts): AgentBoard =>
  (caller) => {
    const files = agentView(parts.files, caller)
    const shown = withoutClosedLinks(files, caller)
    const read: BoardTicketsParts['board']['read'] = (environment, root) => parts.board.read(environment, root, shown)
    const readWhole = isOwner(caller) ? undefined : createBoardTickets(parts).read
    return createBoardTickets({ ...parts, files, board: { ...parts.board, read }, readWhole })
  }
