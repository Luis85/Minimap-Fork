/** Die Sandbox-Projekte im Zusammenbau (ADR 0045): Ort nach dem Profil, Inhalt aus der Einrichtung. */
import { pathPlatformFor } from '../../shared/path-containment'
import type { AppFiles } from '../host'
import type { DialogHost } from '../ports/host-dialog'
import type { Logger } from '../ports/logger'
import type { RecentEnvironments } from '../ports/recents'
import type { ProviderPolicy } from '../providers'
import { createSandboxChanges, createSandboxes, sandboxPlace } from '../sandbox'
import { setupContext } from '../setup'
import type { AppParts } from './app-parts'
import { sandboxEndings, type RunningWork } from './sandbox-deletion-parts'

interface Host {
  appFiles: AppFiles
  policy: Pick<ProviderPolicy, 'setup'>
  log: Logger
  dialog: Pick<DialogHost, 'chooseFolder'>
  recents: Pick<RecentEnvironments, 'remember'>
}

export function sandboxParts(
  { platform, files, sandbox }: Pick<AppParts, 'platform' | 'files' | 'sandbox'>,
  { appFiles, policy, log, dialog, recents }: Host,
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
  let createdNow = false
  const changesOf = createSandboxChanges({ git: sandbox.git, markerOf, log })
  const parts = { platform, files, sandbox }
  return {
    ...sandboxes,
    async create() {
      const created = await sandboxes.create()
      if ('path' in created) createdNow = true
      return created
    },
    /** Ob in diesem Lauf eine entstand. */
    createdNow: () => createdNow,
    changesOf,
    /** `all`: jede Sandbox des Profils; `deletion`: Löschen, Nachsehen und Reste; `keeping`: „Behalten …“; `workOf` und `closeIdle` für das Beenden. */
    ...sandboxEndings(parts, { appFiles, log, dialog, recents, running }, { place, markerOf, changesOf })
  }
}
