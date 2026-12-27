/**
 * Der Port `SettingValues` im Speicher (app-rahmen/118), geprüft mit denselben Fällen wie der Adapter
 * (`tests/unit/main/adapters/app-data/setting-values.conformance.test.ts`). `breakPlace` legt an die Stelle einer Ablage,
 * was sich nicht lesen lässt; `failWrites` lässt jedes Schreiben scheitern.
 */
import type { AbsolutePath } from '@src/shared/brands'
import type {
  MovedFolders,
  MovedValues,
  ProfilePlace,
  ProjectPlace,
  SettingValues,
  StoredFolders,
  StoredSettings
} from '@src/main/ports/setting-values'
import type { StoredFailure } from '@src/main/ports/stored-content'

type Place = ProfilePlace | ProjectPlace

const nameOf = (place: Place): string =>
  'owner' in place
    ? `project ${place.folder} ${place.owner}`
    : place.storage === 'app'
      ? 'app'
      : `local ${place.folder}`

export interface MemorySettingValues extends SettingValues {
  breakPlace(place: Place, reason: StoredFailure): void
  failWrites(reason: StoredFailure | undefined): void
}

/** `app`: was für alle Ordner schon gespeichert ist, auch Ungültiges. */
export function memorySettingValues(app: Readonly<Record<string, unknown>> = {}): MemorySettingValues {
  const places = new Map<string, StoredSettings>([['app', { values: app }]])
  let failure: StoredFailure | undefined

  /** Die Schritte, die in der Ablage der Ordner stehen. */
  let movedFolders: number[] = []

  function read(place: Place): StoredSettings {
    const stored = structuredClone(places.get(nameOf(place)) ?? { values: {} })
    const isLocal = 'storage' in place && place.storage === 'local'
    return 'reason' in stored || !isLocal || movedFolders.length === 0 ? stored : { ...stored, moved: movedFolders }
  }

  function write(place: Place, key: string, value: unknown) {
    const before = read(place)
    if (failure) return { reason: failure }
    const isKept = 'reason' in before && (before.reason !== 'corrupt' || 'owner' in place)
    if (isKept) return before
    const replaced = 'reason' in before || before.replaced === true
    const values = { ...('values' in before && before.values), [key]: structuredClone(value) }
    const moved = 'values' in before && before.moved && { moved: before.moved }
    places.set(nameOf(place), { values, ...(replaced && { replaced }), ...moved })
    return undefined
  }

  function readFolders(): StoredFolders {
    const folders = [...places.keys()].flatMap((name) => {
      const folder = /^local (.*)$/s.exec(name)?.[1]
      return folder === undefined ? [] : [folder as AbsolutePath]
    })
    return {
      folders: new Map(folders.map((folder) => [folder, read(localPlace(folder))])),
      ...(movedFolders.length > 0 && { moved: movedFolders })
    }
  }

  function moveFolders({ version, folders }: MovedFolders): ReturnType<SettingValues['move']> {
    if (movedFolders.includes(version)) return { reason: 'moved' }
    if (failure) return { reason: failure }
    for (const [folder, values] of folders) {
      const before = read(localPlace(folder))
      if ('reason' in before || before.replaced) continue
      places.set(nameOf(localPlace(folder)), { values: { ...structuredClone(values), ...before.values } })
    }
    movedFolders = [...movedFolders, version]
    return undefined
  }

  function move(step: MovedValues | MovedFolders): ReturnType<SettingValues['move']> {
    if ('folders' in step) return moveFolders(step)
    const { version, values } = step
    const before = read(appPlace)
    if ('reason' in before) return before
    if (before.replaced) return { reason: 'replaced' }
    if (before.moved?.includes(version)) return { reason: 'moved' }
    if (failure) return { reason: failure }
    const moved = [...(before.moved ?? []), version]
    places.set('app', { values: { ...structuredClone(values), ...before.values }, moved })
    return undefined
  }

  return {
    read,
    readFolders,
    write,
    move,
    readProject: async (place) => read(place),
    writeProject: async (place, key, value) => write(place, key, value),
    breakPlace: (place, reason) => void places.set(nameOf(place), { reason }),
    failWrites(reason) {
      failure = reason
    }
  }
}

export const appPlace = { storage: 'app' } as const
export const localPlace = (folder: AbsolutePath) => ({ storage: 'local', folder }) as const
