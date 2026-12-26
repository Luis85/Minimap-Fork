import { createEnvironmentServices } from '@src/main/environment'
import type { EnvironmentFiles } from '@src/main/ports/environment-files'
import type { EnvironmentServices } from '@src/main/ports/environment-services'
import { createRequirementsImports } from '@src/main/workflow'
import { pathPlatformFor } from '@src/shared/path-containment'
import type { AbsolutePath } from '@src/shared/brands'
import { boardParts, boardService } from './agent-board'
import { memoryImportPlanner } from './import-planner'
import { memoryMarkdownSource } from './markdown-source'

export type ImportParts = Parameters<typeof createRequirementsImports>[0]

/** Der Import über diesen Dateien, ohne Fenster: die Quelle leer und im Speicher, der Planer im selben Prozess. */
export function importParts(files: EnvironmentFiles, over: Partial<ImportParts> = {}): ImportParts {
  const { board, boardConfig, registry } = boardParts(files)
  return {
    ...{ files, board, boardConfig, registry },
    appFiles: { file: (...parts: string[]) => ['/profil', ...parts].join('/') as AbsolutePath },
    log: { error: () => {}, warn: () => {}, info: () => {}, debug: () => {} },
    markdownSource: memoryMarkdownSource({}),
    importPlanner: memoryImportPlanner(),
    pathPlatform: pathPlatformFor(process.platform),
    ...over
  }
}

/** Der echte Auflöser mit diesem Import; `open` nennt die offenen Umgebungen. */
export const servicesWithImport = (
  parts: ImportParts,
  open: () => readonly AbsolutePath[]
): EnvironmentServices & { environmentClosed(): void; dispose(): void } =>
  createEnvironmentServices({
    services: { board: boardService(parts.files), requirementsImport: { create: createRequirementsImports(parts) } },
    openEnvironments: open,
    extensionOn: () => true,
    pathPlatform: parts.pathPlatform,
    log: parts.log
  })
