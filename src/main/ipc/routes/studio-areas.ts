/**
 * Die Routen des Design-Studios an einer Stelle (design-studio): Browser, Quellen, Notizen, Aufträge und die
 * Prüftab-Freigaben. So wächst `routeAll` mit einem neuen Studio-Bereich nicht weiter.
 */
import type { BrowserStudio } from '../../browser'
import type { CheckApprovals, StudioTool } from '../../studio'
import type { Disposable } from '../../ports/disposable'
import type { AppRouter } from '../sender'
import { routeBrowser } from './browser'
import { routeStudio } from './studio'
import { routeStudioNotes } from './studio-notes'
import { routeStudioHandoffs } from './studio-handoffs'
import { routeStudioCheck } from './studio-check'

type HandoffParts = Parameters<typeof routeStudioHandoffs>[1]

/** Was die Studio-Routen brauchen; ohne Import aus `./all`, das diese Datei aufruft. */
type Parts = Pick<
  HandoffParts,
  'files' | 'watcher' | 'appData' | 'registry' | 'log' | 'sessions' | 'terminals' | 'platform'
> &
  Pick<Parameters<typeof routeStudio>[1], 'scopeOf'> & {
    browser: BrowserStudio
    studioTool: StudioTool & { checks: Pick<CheckApprovals, 'state' | 'approve' | 'revoke'> }
  }

export function routeStudioAreas(router: AppRouter, parts: Parts): Disposable[] {
  const { files, watcher, appData, registry, log, scopeOf, sessions, browser } = parts
  const studioFiles = { files, watcher, appData, registry, log }
  return [
    routeBrowser(router, browser, registry),
    routeStudio(router, {
      ...studioFiles,
      scopeOf,
      sessionsOf: (environment, options) => sessions.environmentSessions(environment, options)
    }),
    routeStudioNotes(router, { files, watcher, registry, scopeOf, log, captures: browser }),
    routeStudioHandoffs(router, {
      ...studioFiles,
      sessions,
      terminals: parts.terminals,
      platform: parts.platform,
      tool: parts.studioTool
    }),
    routeStudioCheck(router, () => parts.studioTool.checks, registry)
  ]
}
