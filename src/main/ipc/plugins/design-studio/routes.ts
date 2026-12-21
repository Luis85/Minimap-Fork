/**
 * Die Routen des Design-Studios an einer Stelle (design-studio, erweiterungen/36): Quellen, Notizen, Designsysteme,
 * Aufträge und die Prüftab-Freigaben, je Bereich des Vertrags ein `Disposable`. Der Bereich `browser.*` bleibt Kern
 * (`routeBrowser` in `routeAll`), weil die Chat-Vorschau ihn ohne Studio nutzt.
 */
import type { GuestTabs } from '../../../chat-preview'
import { createAssignmentChanges, type CheckApprovals, type HandoffsPending, type StudioTool } from '../../../studio'
import type { Disposable } from '../../../ports/disposable'
import type { AppRouter } from '../../sender'
import { routeStudio } from '../../routes/studio'
import { routeStudioNotes } from '../../routes/studio-notes'
import { routeStudioHandoffs } from '../../routes/studio-handoffs'
import { routeStudioCheck } from '../../routes/studio-check'
import { routeStudioDesignSystems } from '../../routes/studio-design-systems'

type HandoffParts = Parameters<typeof routeStudioHandoffs>[1]

/** Was die Studio-Routen brauchen. */
type Parts = Pick<
  HandoffParts,
  'files' | 'watcher' | 'studioProfile' | 'registry' | 'log' | 'sessions' | 'terminals' | 'platform'
> &
  Pick<Parameters<typeof routeStudio>[1], 'scopeOf'> & {
    browser: GuestTabs
    dialog: Parameters<typeof routeStudioDesignSystems>[1]['dialog']
    studioTool: StudioTool & { checks: Pick<CheckApprovals, 'state' | 'approve' | 'revoke'> }
    /** Was aussteht, geteilt mit dem Beitrag `running` des Haupt-Teils. */
    handoffs: HandoffsPending
  }

export function routeStudioAreas(router: AppRouter, parts: Parts) {
  const { files, watcher, studioProfile, registry, log, scopeOf, sessions, browser } = parts
  const studioFiles = { files, watcher, studioProfile, registry, log }
  const studioParts = {
    ...studioFiles,
    scopeOf,
    sessionsOf: (...args: Parameters<typeof sessions.environmentSessions>) => sessions.environmentSessions(...args),
    assignmentChanges: createAssignmentChanges(),
    handoffs: parts.handoffs
  }
  return {
    studio: routeStudio(router, studioParts),
    studioNotes: routeStudioNotes(router, { files, watcher, registry, scopeOf, log, captures: browser }),
    studioDesignSystems: routeStudioDesignSystems(router, {
      ...studioParts,
      sessions,
      terminals: parts.terminals,
      dialog: parts.dialog
    }),
    studioHandoffs: routeStudioHandoffs(router, {
      ...studioParts,
      sessions,
      terminals: parts.terminals,
      platform: parts.platform,
      tool: parts.studioTool
    }),
    studioCheck: routeStudioCheck(router, () => parts.studioTool.checks, registry)
  } satisfies Record<string, Disposable>
}
