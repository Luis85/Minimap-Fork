/**
 * Der Port `AppData` als Fakes für Unit-Tests ohne Platte (always-on-agents/16).
 * `fakeAppData`: leer, `setKey` und `update` merken sich nichts; ein Test
 * überschreibt, was er braucht. `memoryAppData`: die Dateien im Speicher, mit
 * dem Verhalten des Adapters (`adapters/app-data/`), das die Aufrufer sehen:
 * `read` und `update` geben Kopien, `setKey` mit `undefined` entfernt den
 * Schlüssel; mit denselben Fällen wie der Adapter geprüft in
 * `tests/unit/main/adapters/app-data/memory.fake.test.ts`. `failingAppData`:
 * Lesen oder Schreiben wirft, wie eine nicht lesbare Datei oder eine volle Platte.
 */
import { vi } from 'vitest'
import type { AppData, AppFile } from '@src/main/ports/app-data'
import { asObject } from '@src/shared/util/as-object'

/** Die App-Daten ohne Inhalt; `parts` ersetzt einzelne Methoden. */
export function fakeAppData(parts: Partial<AppData> = {}): AppData {
  return {
    read: () => undefined,
    inspect: () => ({ kind: 'missing' }),
    readChecked: () => ({ ok: true, value: undefined }),
    setKey: vi.fn(),
    update: vi.fn(),
    ...parts
  }
}

/** Die App-Daten im Speicher, je Datei ihr Inhalt ohne `version`. `setKey` und `update` zählen ihre Aufrufe. */
export function memoryAppData(initial: Partial<Record<AppFile, unknown>> = {}): {
  appData: AppData
  files: Map<AppFile, unknown>
} {
  const files = new Map<AppFile, unknown>(Object.entries(initial) as [AppFile, unknown][])
  const appData: AppData = {
    read: (file) => structuredClone(files.get(file)),
    inspect: (file) => {
      const value = files.get(file)
      return value === undefined ? { kind: 'missing' } : { kind: 'read', value: structuredClone(asObject(value)) }
    },
    readChecked: (file) => ({ ok: true, value: structuredClone(files.get(file)) }),
    setKey: vi.fn((file: AppFile, key: string, value: unknown) => {
      const next = { ...asObject(files.get(file)) }
      if (value === undefined) delete next[key]
      else next[key] = structuredClone(value)
      files.set(file, next)
    }),
    update: vi.fn((file: AppFile, change: (current: unknown) => unknown) => {
      files.set(file, structuredClone(change(structuredClone(files.get(file)))))
    })
  }
  return { appData, files }
}

/** App-Daten, deren Lesen (`read`) oder Schreiben (`write`: `setKey`, `update`) mit dem Fehler wirft. */
export function failingAppData({ read, write }: { read?: Error; write?: Error }): AppData {
  const fail = (error: Error): never => {
    throw error
  }
  return fakeAppData({
    ...(read && {
      read: () => fail(read),
      inspect: () => ({ kind: 'unavailable' }),
      readChecked: () => fail(read)
    }),
    ...(write && { setKey: () => fail(write), update: () => fail(write) })
  })
}
