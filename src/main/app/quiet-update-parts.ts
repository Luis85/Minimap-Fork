/** Das stille Update im Zusammenbau: Woran die App erkennt, dass Ruhe ist (`quit/calm.ts`), steht hier an einer Stelle. */
import { busyWith } from '../quit'
import type { WindowConnection } from '../ports/connection'
import type { AppParts } from './app-parts'
import type { Base } from './phases/base'
import type { ProviderPhase } from './phases/providers'
import type { WindowPhase } from './phases/windows'
import type { WorkPhase } from './phases/work'
import { followQuietUpdate } from './quiet-update'

interface Built {
  request: NonNullable<AppParts['updateRequest']>
  base: Base
  core: ProviderPhase
  window: WindowPhase
  work: WorkPhase
  quitting: Parameters<typeof followQuietUpdate>[0]['quitting']
  /** Die laufende Freigabe: ob Nachrichten vom Handy warten (remote-control/64). */
  share(): { messageWaits(): boolean } | undefined
  opened(): void
}

export function quietUpdateOf({ request, base, core, window, work, quitting, share, opened }: Built) {
  const { registry, opener, sandboxes } = window
  const { terminals, leave, scopeOf, contributions } = core
  const { sessions, nativeSessions, autopilot } = work
  const { runs } = base.profile.autopilot
  const calm = {
    ...{ windows: registry, terminals, messageWaits: () => share()?.messageWaits() ?? false },
    openSessions: sessions.openWindowSessions,
    native: nativeSessions,
    extensions: contributions,
    sandboxes: sandboxes.atQuit,
    autopilot: {
      runs: runs.runs,
      starting: (root: Parameters<typeof autopilot.stateOf>[0]) => autopilot.stateOf(root).starting.length
    },
    workflows: base.profile.workflows.runs,
    hasProtectedPage: leave.hasProtectedPage,
    // Ein Fenster, das nicht antwortet, zählt als ungespeichert.
    unsaved: async (page: WindowConnection) => (await leave.hasUnsaved([page], scopeOf)) !== false
  }
  return () =>
    followQuietUpdate({
      ...{ request, registry, quitting, opened },
      log: base.log,
      projects: base.profile.openProjects,
      busy: () => busyWith(calm),
      sharing: () => !!share() && base.settings.get('remoteControlAutoStart'),
      open: opener.openRecentEnvironment
    })
}
