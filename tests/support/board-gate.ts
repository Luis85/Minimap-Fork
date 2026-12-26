/**
 * Tor, Handler `board.*` und Fensterroute über einem echten Board (workflow-board/67), für die Tests der drei
 * Operationen. Den Datei-Port wählt der Test.
 */
import { pathPlatformFor } from '@src/shared/path-containment'
import { vi } from 'vitest'
import { createAccessRegister, createAgentApiGate } from '@src/main/agent-api'
import { boardHandlers } from '@src/main/agent-api/board/handlers'
import { routeWorkflow, type WorkflowParts } from '@src/main/ipc/routes/workflow'
import type { WindowConnection } from '@src/main/ports/connection'
import type { EnvironmentFiles } from '@src/main/ports/environment-files'
import { createAgentBoard } from '@src/main/workflow'
import type { GrantLevel } from '@src/shared/agent-api/access'
import { boardCreateTicket, boardMoveTicket, boardShow } from '@src/shared/agent-api/operations/work-with-the-board'
import type { AbsolutePath } from '@src/shared/brands'
import type { ViewWithChanges } from '@src/shared/workflow/worktree-tickets'
import { boardParts, boardServicesOver, servicesOf, servicesWith } from '../fakes/agent-board'
import { fakePage } from '../fakes/connection'
import { recordingEvents } from '../fakes/event-sink'
import { codex } from './agent-api-example'
import { routeHarness } from './route-harness'
import { windowOperations } from './window-operations'

export interface GateOptions {
  files: EnvironmentFiles
  level?: GrantLevel
  /** Die Worktrees, die ein Fenster gemeldet hat; ohne hat keines gemeldet. */
  worktrees?: readonly ViewWithChanges[]
}

export interface Shown {
  columns: { id: string; title: string }[]
  features: { id: string }[]
  tickets: { ticket: string; revision: string; column: string; openBlockers: string[] }[]
  unreadable: string[]
  truncated: { features: boolean; ticketsOf: string[] }
}

/** Tor und Fensterroute über einem Board; `ask` ruft als fremder Client mit `level` in `environment`. */
export function boardGate(environment: AbsolutePath, { files, level = 'control', worktrees }: GateOptions) {
  const page: WindowConnection = fakePage(1)
  // Speicherwelten benutzen POSIX-Pfade, echte Ordner die Schreibweise des Rechners.
  const platform = environment.startsWith('/') ? 'posix' : pathPlatformFor(process.platform)
  const parts = {
    ...boardParts(files, [{ page, environment: { path: environment, name: '' } }], worktrees),
    pathPlatform: platform
  }
  const agentBoard = createAgentBoard(parts)
  const read = vi.fn()
  const board: typeof agentBoard = (caller) => {
    const tickets = agentBoard(caller)
    read.mockImplementation(tickets.read)
    return { ...tickets, read }
  }
  const access = createAccessRegister({
    now: () => 1_000,
    timer: () => ({ dispose: () => {} }),
    events: recordingEvents(),
    platform,
    preGranted: () => ({ [environment]: { 'client:codex-1': level } })
  })
  const operations = [boardShow, boardCreateTicket, boardMoveTicket] as const
  const gate = createAgentApiGate({
    operations,
    handlers: boardHandlers({ services: servicesWith(board, platform) }),
    access
  })
  const ask = (operation: string, input: object = {}) =>
    gate.answer({ operation, caller: { ...codex, environment }, input })
  const show = async (input: object = {}) => {
    const answer = await ask('board.show', input)
    if (!('ok' in answer)) throw new Error(answer.reason)
    return answer.value as Shown
  }
  const revisionOf = async (path: string) =>
    (await show()).tickets.find(({ ticket }) => ticket === path)?.revision ?? 'unbekannt'
  const move = async (ticket: string, to: object) =>
    ask('board.move-ticket', { ticket, revision: await revisionOf(ticket), ...to })
  // Anlegen und Ändern fragt auch die Route am Tor, über demselben Board (workflow-board/72).
  const asked = windowOperations(servicesOf(boardServicesOver(parts)), parts.registry as never)
  const route = routeHarness((router) =>
    routeWorkflow(router, { ...parts, operations: asked } as unknown as WorkflowParts)
  )
  return { ask, show, move, revisionOf, route, page, read }
}
