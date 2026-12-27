/** Die Einstellungsschicht im Zusammenbau (app-rahmen/120): die Definitionen des Kerns über den Ablagen eines Profils. */
import { coreSettings } from '../../shared/setting-definitions/core'
import type { PathPlatform } from '../../shared/path-containment'
import type { AppFiles } from '../host'
import type { Logger } from '../ports/logger'
import type { WorktreeLinks } from '../ports/project-places'
import {
  createSecretBox,
  createSettingsLayer,
  noWorktrees,
  rememberingWorktrees,
  type SettingsBase,
  type SettingsEvents
} from '../settings'

type LayerParts = Parameters<typeof createSettingsLayer>[0]

/**
 * `storeOf` wählt die Speicher zum Ordner des Profils, den erst die Hülle kennt: die Werte und den Schlüsselbund.
 * `worktrees` sagt, welcher Ordner von welchem erbt (app-rahmen/133); ohne erbt keiner.
 */
export const settingsLayerOver =
  (
    storeOf: (
      file: AppFiles['file'],
      log: Logger,
      paths: PathPlatform
    ) => { store: LayerParts['store']; secrets: NonNullable<LayerParts['secrets']> },
    worktrees: WorktreeLinks = noWorktrees
  ) =>
  (file: AppFiles['file'], log: Logger, paths: PathPlatform, events: SettingsEvents): SettingsBase => {
    const { store, secrets } = storeOf(file, log, paths)
    const links = rememberingWorktrees(worktrees)
    const layer = createSettingsLayer({
      definitions: coreSettings,
      store,
      events,
      log,
      secrets,
      worktrees: links,
      paths
    })
    return { layer, secrets: createSecretBox(secrets, log), worktrees: links, paths }
  }
