/** Die Sandbox-Projekte im Zusammenbau (ADR 0045): Ort nach dem Profil, Inhalt aus der Einrichtung. */
import { pathPlatformFor } from '../../shared/path-containment'
import type { AppFiles } from '../host'
import type { Logger } from '../ports/logger'
import type { ProviderPolicy } from '../providers'
import { createSandboxChanges, createSandboxes, sandboxPlace } from '../sandbox'
import { setupContext } from '../setup'
import type { AppParts } from './app-parts'

export function sandboxParts(
  { platform, files, sandbox }: Pick<AppParts, 'platform' | 'files' | 'sandbox'>,
  { appFiles, policy, log }: { appFiles: AppFiles; policy: Pick<ProviderPolicy, 'setup'>; log: Pick<Logger, 'error'> }
) {
  const sandboxes = createSandboxes({
    ...sandbox,
    files,
    place: sandboxPlace(appFiles, platform.defaultProfileDirs(), pathPlatformFor(platform.id), files.hash.sha256OfText),
    setup: () => setupContext(files, appFiles),
    setupAllowed: policy.setup,
    log
  })
  return { ...sandboxes, changesOf: createSandboxChanges({ git: sandbox.git, markerOf: sandboxes.markerOf, log }) }
}
