/**
 * Der Speicher unter `createSettings`, seit Schlüssel in die Einstellungsschicht umziehen (app-rahmen/120): Umgezogene
 * liest und schreibt er dort unter ihrem neuen Namen, die übrigen in `settings.json`. Fenster, Menüs und Fachmodule sehen
 * weiter eine Liste mit den alten Namen. Eine Änderung, die durch eine andere Tür der Schicht kam, reicht er weiter.
 */
import type { SettingChange, SettingKey, SettingValues } from '../../shared/settings'
import type { SettingsStore } from '../ports/settings-store'
import { MOVES, type CoreSettings, type CoreSettingsLayer } from './moves'

type MovedKey = keyof CoreSettings

/** Alter und neuer Name jeder umgezogenen Einstellung, aus allen Schritten. */
const NAMES = MOVES.flatMap(({ keys }) => Object.entries(keys) as [SettingKey, MovedKey][])

export function layeredSettings(
  rest: SettingsStore,
  layer: Pick<CoreSettingsLayer, 'current' | 'assign' | 'watch'>
): SettingsStore {
  const newNames = new Map(NAMES)
  const oldNames = new Map<string, SettingKey>(NAMES.map(([old, key]) => [key, old]))
  /** Der Schlüssel, den `save` gerade setzt: Sein Ereignis erzählt dem Aufrufer nichts Neues. */
  let own: string | undefined

  /** Die Definition nimmt an, was das Schema in `SETTINGS` annimmt; das prüft `core.test.ts` je Schlüssel. */
  const moved = () => Object.fromEntries(NAMES.map(([old, key]) => [old, layer.current(key)])) as Partial<SettingValues>

  function assign(key: MovedKey, value: unknown) {
    own = key
    try {
      return 'reason' in layer.assign(key, value) ? ({ reason: 'refused' } as const) : undefined
    } finally {
      own = undefined
    }
  }

  return {
    load() {
      const read = rest.load()
      if ('reason' in read) return { ...read, kept: moved() }
      // Was hier umgezogen ist, meldet die Schicht selbst als ungültig.
      const invalid = read.invalid.filter((key) => !newNames.has(key))
      return { values: { ...read.values, ...moved() }, invalid }
    },
    save(change) {
      const key = newNames.get(change.key)
      return key ? assign(key, change.value) : rest.save(change)
    },
    follow(listener) {
      layer.watch(({ key }) => {
        const old = oldNames.get(key)
        if (old && key !== own) listener({ key: old, value: layer.current(key as MovedKey) } as SettingChange)
      })
    }
  }
}
