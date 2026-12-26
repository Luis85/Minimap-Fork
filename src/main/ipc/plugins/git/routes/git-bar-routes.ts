/**
 * Die beiden Bereiche der Git-Leiste (ADR 0022): die schreibenden Aktionen und das Lesen.
 * Je Bereich ein `Disposable` für den Haupt-Teil der Erweiterung Git (architecture/130).
 */
import type { Disposable } from '../../../../ports/disposable'
import type { AppRouter } from '../../../sender'
import { routeGitActions, type GitActionsRouteParts } from './git-actions'
import { routeGitBar } from './git-bar'

export const routeGitBarAreas = (
  router: AppRouter,
  parts: GitActionsRouteParts
): { readonly gitActions: Disposable; readonly gitBar: Disposable } => ({
  gitActions: routeGitActions(router, parts),
  gitBar: routeGitBar(router, parts.operations)
})
