/**
 * Die Einstellungen der Nutzer-Erweiterungen über der Einstellungsschicht (erweiterungen/52): je Erweiterung eine Schicht
 * über den Definitionen ihres Manifests, im Namensraum `<id>.<name>`. Prüfen, Rechte, Geheimnisse, Worktrees und das
 * Ereignis `setting.changed` sind dieselben wie beim Kern.
 *
 * Eine Erweiterung aus einem Projektordner (`root`) kommt mit dem Projekt, und ihre `id` wählt, wer es schrieb. Was
 * Rechte trägt, und ein Geheimnis gelten darum für sie nur in diesem Ordner, auch mit `scope: 'app'`: So erreicht ein
 * fremdes Projekt nie, was der Nutzer für eine andere Erweiterung mit derselben `id` gesetzt hat.
 */
import type { AbsolutePath } from '../../shared/brands'
import { missingSetting, ownSettingKey } from '../../shared/extension-api/manifest-settings'
import type { SettingDefinition } from '../../shared/setting-definitions/definition'
import type { PathCaller } from '../ports/data-folder'
import type { SettingCaller } from '../ports/settings-store'
import { createSettingsLayer } from './layer'

type LayerParts = Parameters<typeof createSettingsLayer>[0]

/** Eine laufende Erweiterung, wie der Kern sie kennt, nie nach eigener Angabe. */
export interface ExtensionInstance {
  readonly id: string
  /** Die Einstellungen aus ihrem Manifest. */
  readonly settings: Readonly<Record<string, SettingDefinition>>
  /** Der Projektordner, aus dem sie stammt; ohne ihn ist sie in den Nutzerdaten installiert. */
  readonly root?: AbsolutePath | undefined
}

/** Die Ablagen einer Erweiterung; der Zusammenbau wählt sie. */
type ExtensionStores = (owner: {
  readonly id: string
  readonly isOwned: (key: string) => boolean
  readonly fromProject: boolean
}) => LayerParts['store']

const isOwned = (one: SettingDefinition | undefined): boolean => one?.rights === true || one?.kind === 'secret'

/** Die Definitionen unter ihrem vollen Schlüssel; aus einem Projekt liegt, was nur der Besitzer setzt, je Ordner. */
function definitionsOf({ id, settings, root }: ExtensionInstance) {
  const entries = Object.entries(settings).map(([name, one]) => {
    const isBound = root !== undefined && one.scope === 'app' && isOwned(one)
    return [ownSettingKey(id, name), isBound ? { ...one, scope: 'folder', local: true } : one] as const
  })
  return Object.fromEntries(entries) as Record<ReturnType<typeof ownSettingKey>, SettingDefinition>
}

export function createExtensionSettings({
  stores,
  ...parts
}: Omit<LayerParts, 'definitions' | 'store'> & { stores: ExtensionStores }) {
  /** Je `id` die Schicht zum zuletzt gefragten Manifest: Zwei Fassungen teilen sich so nie einen veralteten Stand. */
  const layers = new Map<string, { shape: string; layer: ReturnType<typeof createSettingsLayer> }>()

  function layerOf(instance: ExtensionInstance) {
    const definitions = definitionsOf(instance)
    const fromProject = instance.root !== undefined
    const shape = JSON.stringify([fromProject, definitions])
    const known = layers.get(instance.id)
    if (known?.shape === shape) return known.layer
    const store = stores({
      id: instance.id,
      isOwned: (key) => isOwned(definitions[key as keyof typeof definitions]),
      fromProject
    })
    const layer = createSettingsLayer({ ...parts, definitions, store })
    layers.set(instance.id, { shape, layer })
    return layer
  }

  return {
    /**
     * Die geltenden Werte nach Geltung; je Ordner nur mit `folder`. Was im Projektordner liegt und `viewer` nicht
     * offen steht, fehlt. Von einem Geheimnis kommt nur, ob es gesetzt ist.
     */
    async read(instance: ExtensionInstance, folder: AbsolutePath | undefined, viewer?: PathCaller) {
      const layer = layerOf(instance)
      const values = { app: {} as Record<string, unknown>, folder: {} as Record<string, unknown> }
      await Promise.all(
        Object.entries(instance.settings).map(async ([name, one]) => {
          if (one.scope === 'folder' && folder === undefined) return
          const found = await layer.get(ownSettingKey(instance.id, name), instance.root ?? folder, viewer)
          if (!('reason' in found)) values[one.scope][name] = 'secret' in found ? found : found.value
        })
      )
      return values
    },

    /** Setzt eine eigene Einstellung. Rechte und Geheimnisse nimmt die Schicht nur vom Besitzer. */
    async set(
      instance: ExtensionInstance,
      { name, value, folder }: { name: string; value: unknown; folder?: AbsolutePath | undefined },
      caller: SettingCaller,
      viewer?: PathCaller
    ) {
      const { id, settings, root } = instance
      const one = Object.hasOwn(settings, name) ? settings[name] : undefined
      if (!one) return { reason: missingSetting(id, name) }
      if ((one.scope === 'folder') !== (folder !== undefined)) return { reason: 'invalid' } as const
      const answer = await layerOf(instance).set(ownSettingKey(id, name), value, {
        caller,
        folder: root ?? folder,
        viewer
      })
      return 'reason' in answer ? answer : ({ saved: true } as const)
    }
  }
}

export type ExtensionSettings = ReturnType<typeof createExtensionSettings>
