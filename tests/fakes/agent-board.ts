import type { AgentApiHandlerParts } from '@src/main/agent-api'
import type { WindowConnection } from '@src/main/ports/connection'
import type { EnvironmentFiles } from '@src/main/ports/environment-files'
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
export function boardOver(
  files: EnvironmentFiles,
  place?: { environment: AbsolutePath; root: string }
): AgentApiHandlerParts['board'] {
  const parts = boardParts(files)
  if (place) parts.boardConfig.save(place.environment, { ...workflowDefaults('de'), root: place.root })
  return createAgentBoard(parts)
}

const unasked = async (): Promise<never> => {
  throw new Error('Dieser Test fragt kein Board.')
}

/** Kein Board, wo ein Test `board.*` nicht fragt. */
export const noBoard: AgentApiHandlerParts['board'] = () => ({
  read: unasked,
  config: unasked,
  create: unasked,
  update: unasked
})
