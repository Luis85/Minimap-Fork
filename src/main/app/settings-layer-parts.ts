/** Die Einstellungsschicht im Zusammenbau (app-rahmen/120): die Definitionen des Kerns über den Ablagen eines Profils. */
import { coreSettings } from '../../shared/setting-definitions/core'
import type { PathPlatform } from '../../shared/path-containment'
import type { AppFiles } from '../host'
import type { Logger } from '../ports/logger'
import type { WorktreeLinks } from '../ports/project-places'
import {
  createExtensionSettings,
  createSecretBox,
  createSettingsLayer,
  noWorktrees,
  rememberingWorktrees,
  type ProfileSettingsBase,
  type SettingsEvents
} from '../settings'

type LayerParts = Parameters<typeof createSettingsLayer>[0]

/**
 * `storeOf` wählt die Speicher zum Ordner des Profils, den erst die Hülle kennt: die Werte, die der Erweiterungen und den Schlüsselbund.
 * `worktrees` sagt, welcher Ordner von welchem erbt (app-rahmen/133); ohne erbt keiner.
 */
export const settingsLayerOver =
  (
    storeOf: (
      file: AppFiles['file'],
      log: Logger,
      paths: PathPlatform
    ) => {
      store: LayerParts['store']
      extensions: Parameters<typeof createExtensionSettings>[0]['stores']
      secrets: NonNullable<LayerParts['secrets']>
    },
    worktrees: WorktreeLinks = noWorktrees
  ) =>
  (file: AppFiles['file'], log: Logger, paths: PathPlatform, events: SettingsEvents): ProfileSettingsBase => {
    const { store, extensions, secrets } = storeOf(file, log, paths)
    const links = rememberingWorktrees(worktrees)
    const shared = { events, log, secrets, worktrees: links, paths }
    return {
      layer: createSettingsLayer({ ...shared, definitions: coreSettings, store }),
      secrets: createSecretBox(secrets, log),
      worktrees: links,
      paths,
      extensions: createExtensionSettings({ ...shared, stores: extensions })
    }
  }
