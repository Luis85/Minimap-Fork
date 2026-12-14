/**
 * Die beiden Bereiche der Git-Leiste (ADR 0022): die schreibenden Aktionen und
 * das Lesen. Neue Dateien liest die Leiste nur innerhalb des Checkouts ohne Verknüpfung.
 */
import type { Disposable } from '../../ports/disposable'
import type { AppRouter } from '../sender'
import { routeGitActions, type GitActionsRouteParts } from './git-actions'
import { routeGitBar } from './git-bar'

export function routeGitBarAreas(router: AppRouter, parts: GitActionsRouteParts): Disposable[] {
  const { gitCli, gitFiles, registry, pathPlatform } = parts
  return [
    routeGitActions(router, parts),
    routeGitBar(router, registry, {
      cli: gitCli,
      files: gitFiles,
      platform: pathPlatform,
      readText: (target, maxBytes) => gitFiles.readTextLimited?.(target, maxBytes) ?? Promise.resolve(undefined),
      readInside: (root, relative, maxBytes) =>
        gitFiles.readTextInside?.(root, relative, maxBytes) ?? Promise.resolve(undefined)
    })
  ]
}
