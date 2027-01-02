/**
 * Der Ort eines Werts der Einstellungsschicht: welche Ablage, welcher Ordner und, im Projekt, für wen. Rein: Den Port der
 * Werte kennt nur die Schicht, hier stehen nur die Formen, die sie ihm gibt.
 */
import type { AbsolutePath } from '../../shared/brands'
import { storageOf, type SettingDefinition } from '../../shared/setting-definitions/definition'
import { settingKeyParts } from '../../shared/setting-definitions/key'
import type { PathCaller } from '../ports/data-folder'

type Profile = { readonly storage: 'app' } | { readonly storage: 'local'; readonly folder: AbsolutePath }
interface Project {
  readonly folder: AbsolutePath
  readonly owner: string
  readonly viewer?: PathCaller
}
export type Place = { readonly profile: Profile } | { readonly project: Project }

/**
 * Rechte und Geheimnisse setzt nur der Besitzer. Beides kommt auch immer frisch aus der Datei: Eine strengere Wahl gilt
 * sofort, und ein alter Verweis führte ins Leere.
 */
export const isOwned = ({ rights, kind }: SettingDefinition): boolean => rights === true || kind === 'secret'

/** Wo der Wert liegt; `undefined`, wenn die Einstellung je Ordner gilt und keiner genannt ist. */
export function placeOf(
  key: string,
  definition: SettingDefinition,
  folder: AbsolutePath | undefined,
  viewer?: PathCaller
): Place | undefined {
  const storage = storageOf(definition)
  if (storage === 'app') return { profile: { storage } }
  if (folder === undefined) return undefined
  if (storage === 'local') return { profile: { storage, folder } }
  return { project: { folder, owner: settingKeyParts(key)?.owner ?? '', ...(viewer && { viewer }) } }
}

export function folderOf(place: Place): AbsolutePath | undefined {
  if ('project' in place) return place.project.folder
  return place.profile.storage === 'local' ? place.profile.folder : undefined
}

/** Der Ort als Schlüssel, für jeden Aufrufer derselbe. */
export const placeId = (place: Place): string =>
  JSON.stringify('project' in place ? ['project', place.project.folder, place.project.owner] : place.profile)
