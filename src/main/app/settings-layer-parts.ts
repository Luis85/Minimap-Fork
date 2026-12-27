/** Die Einstellungsschicht im Zusammenbau (app-rahmen/120): die Definitionen des Kerns über den Ablagen eines Profils. */
import { coreSettings } from '../../shared/setting-definitions/core'
import type { PathPlatform } from '../../shared/path-containment'
import type { AppFiles } from '../host'
import type { Logger } from '../ports/logger'
import { createSettingsLayer, type CoreSettingsLayer, type SettingsEvents } from '../settings'

type Store = Parameters<typeof createSettingsLayer>[0]['store']

/** `storeOf` wählt den Speicher zum Ordner des Profils, den erst die Hülle kennt. */
export const settingsLayerOver =
  (storeOf: (file: AppFiles['file'], log: Logger, paths: PathPlatform) => Store) =>
  (file: AppFiles['file'], log: Logger, paths: PathPlatform, events: SettingsEvents): CoreSettingsLayer =>
    createSettingsLayer({ definitions: coreSettings, store: storeOf(file, log, paths), events, log })
