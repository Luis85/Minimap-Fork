/**
 * Der Port `SettingValues` im Speicher (app-rahmen/118), geprüft mit denselben Fällen wie der Adapter
 * (`tests/unit/main/adapters/app-data/setting-values.conformance.test.ts`). `breakPlace` legt an die Stelle einer Ablage,
 * was sich nicht lesen lässt; `failWrites` lässt jedes Schreiben scheitern.
 */
import type { AbsolutePath } from '@src/shared/brands'
import type { ProfilePlace, ProjectPlace, SettingValues, StoredSettings } from '@src/main/ports/setting-values'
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

  const read = (place: Place): StoredSettings => structuredClone(places.get(nameOf(place)) ?? { values: {} })

  function write(place: Place, key: string, value: unknown) {
    const before = read(place)
    if (failure) return { reason: failure }
    const isKept = 'reason' in before && (before.reason !== 'corrupt' || 'owner' in place)
    if (isKept) return before
    const replaced = 'reason' in before || before.replaced === true
    const values = { ...('values' in before && before.values), [key]: structuredClone(value) }
    places.set(nameOf(place), { values, ...(replaced && { replaced }) })
    return undefined
  }

  return {
    read,
    write,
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
