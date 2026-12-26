import { createEnvironmentServices } from '@src/main/environment'
import type { AgentBoard } from '@src/main/ports/board-tickets'
import type { WindowConnection } from '@src/main/ports/connection'
import type { PathCaller } from '@src/main/ports/data-folder'
import type { EnvironmentFiles } from '@src/main/ports/environment-files'
import type { EnvironmentServices, SharedService } from '@src/main/ports/environment-services'
import type { QuickAcceptance } from '@src/main/ports/quick-acceptance'
import type { RequirementsImport } from '@src/main/ports/requirements-import'
import type { TicketImages } from '@src/main/ports/ticket-images'
import type { WorkflowRuns } from '@src/main/ports/workflow-runs'
import { createAgentBoard, createBoard, createTicketImages, workflowDefaults } from '@src/main/workflow'
import type { BoardState } from '@src/main/workflow/board'
import type { AbsolutePath } from '@src/shared/brands'
import type { ViewWithChanges } from '@src/shared/workflow/worktree-tickets'
import { fakeFileWatcher } from './file-watcher'
import { workflowStores } from './workflow-profile'

interface OpenWindow {
  page: WindowConnection
  environment: { path: AbsolutePath; name: string }
}

/**
 * Das echte Board über diesen Dateien (workflow-board/67). `windows`: die offenen Fenster; `worktrees`: was eines von
 * ihnen gemeldet hat, ohne hat keines gemeldet.
 */
export function boardParts(
  files: EnvironmentFiles,
  windows: readonly OpenWindow[] = [],
  worktrees?: readonly ViewWithChanges[]
) {
  const board = createBoard({
    files,
    watcher: fakeFileWatcher(),
    scopeOf: () => {
      throw new Error('Dieses Board hat keinen Fensterbereich.')
    },
    log: { error: () => {} },
    worktreesOf: () => worktrees ?? [],
    worktreesKnown: () => worktrees !== undefined
  })
  board.watch.refreshWorkflow = () => {}
  const registry = {
    environmentPages: () => [...windows],
    environmentOf: ({ id }: { id: string }) => windows.find(({ page }) => page.id === id)?.environment ?? null
  }
  return { ...workflowStores(), files, board, registry, pathPlatform: 'posix' as const }
}

/** Das Board für `board.*`, ohne ein Fenster; mit `place` liegt sein Ordner in dieser Umgebung unter `root`. */
export function boardOver(files: EnvironmentFiles, place?: { environment: AbsolutePath; root: string }): AgentBoard {
  const parts = boardParts(files)
  if (place) parts.boardConfig.save(place.environment, { ...workflowDefaults('de'), root: place.root })
  return createAgentBoard(parts)
}

const unasked = async (): Promise<never> => {
  throw new Error('Dieser Test fragt diesen Dienst nicht.')
}

/** Kein Test über diesem Auflöser importiert Anforderungen. */
const noImport: RequirementsImport = {
  open: unasked,
  survey: unasked,
  preview: unasked,
  run: unasked,
  release: () => {},
  watch: () => ({ dispose: () => {} })
}

/** Kein Test über diesem Auflöser nimmt schnell ab. */
const noQuick: QuickAcceptance = { accept: unasked, undo: unasked }

/** Kein Test über diesem Auflöser fragt die Läufe. */
export const noWorkflowRuns = (): SharedService<WorkflowRuns> => ({
  for: () => ({
    ...{ list: unasked, basis: unasked, preview: unasked, start: unasked, control: unasked, repeat: unasked },
    ...{ testService: unasked, revoke: unasked, saveSecret: unasked, triggers: unasked, activate: unasked },
    ...{ deactivate: unasked, catchUp: unasked, agents: () => [], watch: () => ({ dispose: () => {} }) }
  })
})

/** Der Dienst `board` über diesen Dateien, für einen Auflöser mit weiteren Diensten. */
export const boardService = (files: EnvironmentFiles) => ({ create: () => ({ for: boardOver(files) }) })

/** Der echte Auflöser über diesem Board; keine Umgebung ist offen, der Dienst lebt so lange wie der Aufruf. */
export const servicesWith = (
  board: AgentBoard,
  images: (environment: AbsolutePath) => (caller: PathCaller) => TicketImages = () => () => ({
    find: unasked,
    read: unasked
  })
): EnvironmentServices =>
  createEnvironmentServices({
    services: {
      board: { create: () => ({ for: board }) },
      images: { create: (environment) => ({ for: images(environment) }) },
      requirementsImport: { create: () => ({ for: () => noImport }) },
      quickAcceptance: { create: () => ({ for: () => noQuick }) },
      workflowRuns: { create: noWorkflowRuns }
    },
    openEnvironments: () => [],
    extensionOn: () => false,
    pathPlatform: 'posix',
    log: { error: () => {} }
  })

/** Die Dienste je Umgebung über diesen Dateien. */
export function servicesOver(files: EnvironmentFiles): EnvironmentServices {
  const parts = boardParts(files)
  return servicesWith(createAgentBoard(parts), (environment) => createTicketImages(parts, environment))
}

const noBoard: AgentBoard = () => ({ read: unasked, config: unasked, create: unasked, update: unasked })

/** Die Dienste, wo ein Test keinen fragt. */
export const noServices: EnvironmentServices = servicesWith(noBoard)

/** Nur die Bilder der Tickets, über dem Board eines Tests mit seinen Worktrees (workflow-board/74). */
export const ticketImagesOver = (
  files: EnvironmentFiles,
  state: Pick<BoardState, 'worktreesOf'>
): EnvironmentServices =>
  servicesWith(noBoard, (environment) => createTicketImages({ board: { state }, files }, environment))
