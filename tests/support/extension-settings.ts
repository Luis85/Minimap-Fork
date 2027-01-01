/**
 * Die Einstellungen von Nutzer-Erweiterungen für die Routen der API v1 (erweiterungen/52), mit echter Schicht und echtem
 * Adapter; der Schlüsselbund ist der Fake. `instances` nennt, was für jeden Absender läuft.
 */
import { extensionSettingValues, jsonSettingValues } from '@src/main/adapters/app-data/setting-values'
import type { FindInstance, ExtensionSettingsParts } from '@src/main/ipc/routes/extension-api-settings'
import type { AppData } from '@src/main/ports/app-data'
import type { EnvironmentFiles } from '@src/main/ports/environment-files'
import type { WorktreeLinks } from '@src/main/ports/project-places'
import { createExtensionSettings, type ExtensionInstance } from '@src/main/settings'
import type { SettingsEvents } from '@src/main/settings'
import { readManifest } from '@src/shared/extension-api/manifest'
import { memoryAppData } from '../fakes/app-data'
import { memoryFiles } from '../fakes/memory-files'
import { memorySecretStore, type MemorySecretStore } from '../fakes/secret-store'

/** Eine Einstellung im Projektordner, mit einer Vorgabe, die nichts verrät, und eine für alle Ordner im Profil. */
export const PROBE_SETTINGS = {
  wert: { kind: 'text', scope: 'folder', default: '', title: 'wert' },
  zahl: { kind: 'number', scope: 'app', default: 0, title: 'zahl' }
} as const

const silent: SettingsEvents = { publish: () => {}, on: () => () => {} }

export const extensionSettingsOver = ({
  data = memoryAppData().appData,
  files = memoryFiles({}),
  secrets = memorySecretStore(),
  events = silent,
  log = { error: () => {}, info: () => {} },
  worktrees
}: {
  data?: Pick<AppData, 'read' | 'update'>
  files?: Pick<EnvironmentFiles, 'readText' | 'update' | 'makeFolder' | 'dataFolder' | 'guarded'>
  secrets?: MemorySecretStore
  events?: SettingsEvents
  log?: Parameters<typeof createExtensionSettings>[0]['log']
  worktrees?: WorktreeLinks
} = {}) =>
  createExtensionSettings({
    stores: extensionSettingValues(data, jsonSettingValues(data, files, 'posix')),
    events,
    log,
    secrets,
    ...(worktrees && { worktrees })
  })

/** Die Einstellungen eines Manifests, gelesen wie vom Lader. */
export function settingsIn(manifest: unknown): ExtensionInstance['settings'] {
  const read = readManifest(manifest)
  if ('reason' in read) throw new Error(read.issues.join(', '))
  return read.manifest.settings
}

/** Für Tests der übrigen Einträge: Es läuft keine Erweiterung mit Einstellungen, oder nur `instances`. */
export function extensionSettingsParts(
  instances: readonly ExtensionInstance[] = [],
  over?: Parameters<typeof extensionSettingsOver>[0]
): ExtensionSettingsParts {
  const instanceOf: FindInstance = async (_sender, id) => instances.find((one) => one.id === id)
  return { instanceOf, extensionSettings: extensionSettingsOver(over) }
}
