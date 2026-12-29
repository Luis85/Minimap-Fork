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
import { readSetting } from '../../shared/setting-definitions/read'
import type { PathCaller } from '../ports/data-folder'
import type { SettingCaller } from '../ports/settings-store'
import { createSettingsLayer } from './layer'
import { noWorktrees } from './worktree-values'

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
  worktrees = noWorktrees,
  ...parts
}: Omit<LayerParts, 'definitions' | 'store'> & { stores: ExtensionStores }) {
  /** Je `id` die Schicht zum zuletzt gefragten Manifest: Zwei Fassungen teilen sich so nie einen veralteten Stand. */
  const layers = new Map<
    string,
    { shape: string; layer: ReturnType<typeof createSettingsLayer>; store: LayerParts['store'] }
  >()

  function layerOf(instance: ExtensionInstance) {
    const definitions = definitionsOf(instance)
    const fromProject = instance.root !== undefined
    const shape = JSON.stringify([fromProject, definitions])
    const known = layers.get(instance.id)
    if (known?.shape === shape) return known
    const store = stores({
      id: instance.id,
      isOwned: (key) => isOwned(definitions[key as keyof typeof definitions]),
      fromProject
    })
    const layer = createSettingsLayer({ ...parts, worktrees, definitions, store })
    const made = { shape, layer, store }
    layers.set(instance.id, made)
    return made
  }

  /**
   * Steht zu `key` im Projektordner noch etwas von vor den Rechten? Der Wert selbst gilt nie (E88). Aber vielleicht
   * hatte der Nutzer dort abgeschaltet; darum gilt dann der strengste statt der Vorgabe (E133), wie bei einer Datei, die
   * sich nicht lesen lässt.
   */
  async function isLeftInProject(store: LayerParts['store'], id: string, folder: AbsolutePath, key: string) {
    // Ein Worktree erbt, also zählt auch, was im Hauptordner steht (E324).
    const link = worktrees.linkOf(folder)
    const folders = link.kind === 'worktree' ? [folder, link.counterpart as AbsolutePath] : [folder]
    const all = await Promise.all(folders.map((one) => store.readProject({ folder: one, owner: id })))
    return all.some((stored) => 'reason' in stored || Object.hasOwn(stored.values, key))
  }

  /** Was für eine Einstellung gilt; `undefined`, wenn ihr Ort `viewer` nicht offen steht. */
  async function valueOf(
    instance: ExtensionInstance,
    name: string,
    one: SettingDefinition,
    folder: AbsolutePath | undefined,
    viewer: PathCaller | undefined
  ): Promise<{ value: unknown } | undefined> {
    const { layer, store } = layerOf(instance)
    const key = ownSettingKey(instance.id, name)
    const at = instance.root ?? folder
    const found = await layer.get(key, at, viewer)
    if ('reason' in found) return undefined
    if ('secret' in found || one.kind === 'secret') return { value: found }
    const isUnchosen = found.source === 'default' && one.scope === 'folder' && one.rights === true && at !== undefined
    if (isUnchosen && (await isLeftInProject(store, instance.id, at, key))) return readSetting(one, 'unreadable')
    return found
  }

  return {
    /**
     * Die geltenden Werte nach Geltung; je Ordner nur mit `folder`. Was im Projektordner liegt und `viewer` nicht
     * offen steht, fehlt. Von einem Geheimnis kommt nur, ob es gesetzt ist.
     */
    async read(instance: ExtensionInstance, folder: AbsolutePath | undefined, viewer?: PathCaller) {
      const values = { app: {} as Record<string, unknown>, folder: {} as Record<string, unknown> }
      await Promise.all(
        Object.entries(instance.settings).map(async ([name, one]) => {
          if (one.scope === 'folder' && folder === undefined) return
          const found = await valueOf(instance, name, one, folder, viewer)
          if (found) values[one.scope][name] = found.value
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
      const answer = await layerOf(instance).layer.set(ownSettingKey(id, name), value, {
        caller,
        folder: root ?? folder,
        viewer
      })
      return 'reason' in answer ? answer : ({ saved: true } as const)
    }
  }
}

export type ExtensionSettings = ReturnType<typeof createExtensionSettings>
