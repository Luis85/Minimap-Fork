import { testNativeSessions as createNativeSessions } from '@tests/fakes/native-registry'
import { memoryHistory } from '@tests/fakes/native-history'
import { parse, record, string, unknown } from 'valibot'
import type { AppData } from '../../src/main/ports/app-data'

/** Die Dateien des Verlaufs bleiben über die Lebensdauer einer Registry hinaus erhalten. */
export function nativeAppData(): Pick<AppData, 'read' | 'update'> {
  const files = new Map<string, Record<string, unknown>>()
  return {
    read: (file) => ({ ok: true, value: structuredClone(files.get(file)) }),
    update: (file, change) => {
      const next = change(structuredClone(files.get(file)))
      if (next === undefined) return { ok: false, reason: 'unchanged' }
      files.set(file, parse(record(string(), unknown()), structuredClone(next)))
      return { ok: true }
    }
  }
}

type Remaining<T> = T extends [unknown, ...infer R] ? R : never
export function testSessions(
  data: ReturnType<typeof nativeAppData>,
  ...parts: Remaining<Parameters<typeof createNativeSessions>>
) {
  return createNativeSessions(memoryHistory(data), ...parts)
}
