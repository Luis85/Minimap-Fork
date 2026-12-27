/**
 * Die Einstellungen in der API v1 (Q18, erweiterungen/52): wer fragt, und welche Schlüssel er damit erreicht. Die Anfrage
 * nennt ihre Erweiterung selbst; was gilt, sagt der Kern. Im Fenster ist es die Instanz seines Ordners, aus dem
 * Erweiterungs-Host der Haupt-Teil, den der Kern ihm gab, mit dem Manifest von dort. Alles andere ist `not-allowed`.
 *
 * Das Fenster ist der Besitzer (E86): Nur von dort nimmt die Schicht Rechte und Geheimnisse an. Der Host ist `plugin`.
 */
import { childEntry, ROOT_ENTRY, type AbsolutePath } from '../../../shared/brands'
import { idOfInstance } from '../../../shared/extension-api/discover'
import type { ExtensionManifest } from '../../../shared/extension-api/manifest'
import type { Connection } from '../../ports/connection'
import type { WindowRegistry } from '../../ports/window-registry'
import type { ExtensionInstance, ExtensionSettings } from '../../settings'
import type { ExtensionHost } from '../plugins/extension-host'
import type { UserExtensions } from '../plugins/user-extensions'
import { isTrusted } from '../sender'

interface InstanceParts {
  registry: Pick<WindowRegistry, 'environmentOf'>
  userExtensions: Pick<UserExtensions, 'keyOf' | 'manifestOf' | 'environmentOf'>
  extensionHost: Pick<ExtensionHost, 'parts'>
}

/** Die Erweiterung, für die `sender` spricht, wie der Kern sie kennt. `key` ist die Instanz im Host, ohne ihn `id`. */
export type FindInstance = (sender: Connection, id: string, key?: string) => Promise<ExtensionInstance | undefined>

export function extensionInstances({ registry, userExtensions, extensionHost }: InstanceParts): FindInstance {
  function instance(id: string, key: string, manifest: ExtensionManifest | undefined): ExtensionInstance | undefined {
    if (!manifest || manifest.id !== id) return undefined
    if (key === id) return { id, settings: manifest.settings }
    const root = userExtensions.environmentOf(key)
    return root && { id, settings: manifest.settings, root }
  }
  return async (sender, id, asked = id) => {
    if (sender.kind === 'window') {
      const environment = registry.environmentOf(sender as Parameters<typeof registry.environmentOf>[0])?.path
      const key = userExtensions.keyOf(id, environment)
      return key === undefined ? undefined : instance(id, key, userExtensions.manifestOf(id, environment))
    }
    if (sender.kind !== 'extension-host' || sender.core || idOfInstance(asked) !== id) return undefined
    const part = (await extensionHost.parts()).find(({ key }) => key === asked)
    return part && instance(id, part.key, part.manifest)
  }
}

export interface ExtensionSettingsParts {
  instanceOf: FindInstance
  extensionSettings: ExtensionSettings
}

interface Access extends ExtensionSettingsParts {
  isOpen(environment: AbsolutePath): boolean
  /** Liegt der Eintrag für den Absender in Minimaps Datenordner? */
  isClosed(sender: Connection, environment: AbsolutePath, entry: string): Promise<boolean>
}

interface Asked {
  readonly extension: string
  readonly instance?: string | undefined
}

const notAllowed = { reason: 'not-allowed' } as const

export function extensionSettingRoutes({ instanceOf, extensionSettings, isOpen, isClosed }: Access) {
  /** Aus einem Projektordner erreicht eine Erweiterung nur diesen Ordner. */
  const reaches = ({ root }: ExtensionInstance, environment: AbsolutePath) => root === undefined || root === environment
  const isFileClosed = (sender: Connection, environment: AbsolutePath, id: string) =>
    isClosed(sender, environment, childEntry(ROOT_ENTRY, '.minimap', 'extension-settings', `${id}.json`) ?? '')

  return {
    async read(
      { extension, instance: key, environment }: Asked & { environment?: AbsolutePath | undefined },
      sender: Connection
    ) {
      const found = await instanceOf(sender, extension, key)
      if (!found) return notAllowed
      const folder = environment && isOpen(environment) && reaches(found, environment) ? environment : undefined
      const isShut = folder !== undefined && (await isFileClosed(sender, folder, extension))
      return extensionSettings.read(found, folder, isShut)
    },
    async set(input: Asked & { key: string; value?: unknown; environment?: AbsolutePath }, sender: Connection) {
      const { extension, key: name, value, environment: folder } = input
      const found = await instanceOf(sender, extension, input.instance)
      if (!found) return notAllowed
      if (folder !== undefined) {
        if (!isOpen(folder)) return { reason: 'not-open' } as const
        if (!reaches(found, folder)) return notAllowed
        if (await isFileClosed(sender, folder, extension)) return { reason: 'outside' } as const
      }
      const caller = isTrusted(sender) ? sender : ({ kind: 'plugin' } as const)
      return extensionSettings.set(found, { name, value, folder }, caller as Parameters<ExtensionSettings['set']>[2])
    }
  }
}
