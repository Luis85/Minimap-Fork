import { createEnvironmentServices } from '@src/main/environment'
import type { AgentBoard } from '@src/main/ports/board-tickets'
import type { WindowConnection } from '@src/main/ports/connection'
import type { EnvironmentFiles } from '@src/main/ports/environment-files'
import type { EnvironmentServices } from '@src/main/ports/environment-services'
import type { RequirementsImport } from '@src/main/ports/requirements-import'
import { createAgentBoard, createBoard, workflowDefaults } from '@src/main/workflow'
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

/** Der Dienst `board` über diesen Dateien, für einen Auflöser mit weiteren Diensten. */
export const boardService = (files: EnvironmentFiles) => ({ create: () => ({ for: boardOver(files) }) })

/** Der echte Auflöser über diesem Board; keine Umgebung ist offen, der Dienst lebt so lange wie der Aufruf. */
export const servicesWith = (board: AgentBoard): EnvironmentServices =>
  createEnvironmentServices({
    services: {
      board: { create: () => ({ for: board }) },
      requirementsImport: { create: () => ({ for: () => noImport }) }
    },
    openEnvironments: () => [],
    extensionOn: () => false,
    pathPlatform: 'posix',
    log: { error: () => {} }
  })

/** Die Dienste je Umgebung über diesen Dateien. */
export const servicesOver = (files: EnvironmentFiles): EnvironmentServices => servicesWith(boardOver(files))

/** Die Dienste, wo ein Test keinen fragt. */
export const noServices: EnvironmentServices = servicesWith(() => ({
  read: unasked,
  config: unasked,
  create: unasked,
  update: unasked
}))
