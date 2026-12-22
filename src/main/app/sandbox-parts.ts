/** Die Sandbox-Projekte im Zusammenbau (ADR 0045): Ort nach dem Profil, Inhalt aus der Einrichtung. */
import { pathPlatformFor } from '../../shared/path-containment'
import type { AppFiles } from '../host'
import type { Logger } from '../ports/logger'
import type { ProviderPolicy } from '../providers'
import { createSandboxChanges, createSandboxes, sandboxPlace } from '../sandbox'
import { setupContext } from '../setup'
import type { AppParts } from './app-parts'
import { sandboxDeletion, type RunningWork } from './sandbox-deletion-parts'

export function sandboxParts(
  { platform, files, sandbox }: Pick<AppParts, 'platform' | 'files' | 'sandbox'>,
  { appFiles, policy, log }: { appFiles: AppFiles; policy: Pick<ProviderPolicy, 'setup'>; log: Logger },
  running: () => RunningWork
) {
  const place = sandboxPlace(
    appFiles,
    platform.defaultProfileDirs(),
    pathPlatformFor(platform.id),
    files.hash.sha256OfText
  )
  const sandboxes = createSandboxes({
    ...sandbox,
    files,
    place,
    setup: () => setupContext(files, appFiles),
    setupAllowed: policy.setup,
    log
  })
  const { markerOf } = sandboxes
  const changesOf = createSandboxChanges({ git: sandbox.git, markerOf, log })
  const parts = { platform, files, sandbox }
  return {
    ...sandboxes,
    changesOf,
    /** Löschen, Nachsehen, eigene Daten und Reste: Tickets 05, 06, 08 und 09. */
    deletion: sandboxDeletion(parts, { appFiles, log, running }, { place, markerOf, changesOf })
  }
}
