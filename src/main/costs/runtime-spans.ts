/** Lokale Aufzeichnung je Profil. Zeiten stammen aus einer monotonen Uhr, Zeitpunkte aus der Wanduhr. */
import { createHash, randomUUID } from 'node:crypto'
import * as v from 'valibot'
import type { AbsolutePath } from '../../shared/brands'
import {
  MAX_RUNTIME_SPANS,
  runtimeSpanSchema,
  type RuntimeSpan,
  type StoredRuntimeSpan
} from '../../shared/costs/runtime-spans'
import type { RuntimeSpans } from '../ports/runtime-spans'

const DAY_MS = 86_400_000
const WRITE_DELAY_MS = 5_000
const uuid = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i
const fingerprint = (value: string) => createHash('sha256').update(value).digest('hex')
const context = (value?: string) => value && (uuid.test(value) ? value : fingerprint(value))
const safe = <T>(schema: v.GenericSchema<unknown, T>, value: unknown): T | undefined => {
  const found = v.safeParse(schema, value)
  return found.success ? found.output : undefined
}

interface Parts {
  appVersion: string
  retention?(root: AbsolutePath): number | 'all'
  load?(): StoredRuntimeSpan[]
  save?(rows: StoredRuntimeSpan[]): void
  now?(): number
  clock?(): number
}

export function createRuntimeSpans({
  appVersion,
  retention,
  load,
  save,
  now = Date.now,
  clock = () => performance.now()
}: Parts) {
  let rows = [...(load?.() ?? [])]
  let timer: ReturnType<typeof setTimeout> | undefined
  let dirty = false
  let closed = false
  const expires = (row: StoredRuntimeSpan, at: number) =>
    row.retention !== 'all' && row.span.startedAt < at - row.retention * DAY_MS

  function flush() {
    clearTimeout(timer)
    timer = undefined
    const at = now()
    const kept = rows.filter((row) => !expires(row, at))
    if (dirty || kept.length < rows.length) save?.(kept)
    rows = kept
    dirty = false
  }

  function changed() {
    dirty = true
    if (!closed && !timer && save) {
      timer = setTimeout(flush, WRITE_DELAY_MS)
      timer.unref?.()
    }
  }

  function prune(environment: string, days: StoredRuntimeSpan['retention']) {
    const at = now()
    const kept = rows
      .map((row) => {
        if (row.environment !== environment || row.retention === days) return row
        changed()
        return { ...row, retention: days }
      })
      .filter((row) => !expires(row, at))
    if (kept.length < rows.length) changed()
    rows = kept
  }

  // Beim Öffnen verschwinden abgelaufene Einträge auch dann, wenn niemand die Ansicht liest.
  flush()

  const source: RuntimeSpans = {
    start(root, metadata) {
      const environment = fingerprint(root)
      const { kind, operation, apiVersion, provider, providerVersion, parentId, sessionId, runId } = metadata
      const startedAt = now()
      const start = clock()
      const id = randomUUID()
      let done = false
      return {
        id,
        finish(failure) {
          if (done || closed) return
          done = true
          const entries = runtimeSpanSchema.entries
          const span = {
            kind,
            id,
            startedAt,
            durationMs: Math.max(0, Math.round(clock() - start)),
            ...present('appVersion', safe(entries.appVersion, appVersion)),
            ...present('apiVersion', safe(entries.apiVersion, apiVersion)),
            ...present('operation', safe(entries.operation, operation)),
            ...present('provider', safe(entries.provider, provider)),
            ...present('providerVersion', safe(entries.providerVersion, providerVersion)),
            ...present('sessionId', context(sessionId)),
            ...present('runId', context(runId)),
            ...present('parentId', safe(entries.parentId, parentId)),
            ...present('failure', safe(entries.failure, failure))
          }
          const days = retention?.(root) ?? 30
          const row = { environment, retention: days, span }
          if (expires(row, now())) return
          if (rows.length >= MAX_RUNTIME_SPANS) rows.shift()
          rows.push(row)
          changed()
        }
      }
    }
  }
  return {
    ...source,
    read(root: AbsolutePath): RuntimeSpan[] {
      const environment = fingerprint(root)
      prune(environment, retention?.(root) ?? 30)
      return rows
        .filter((row) => row.environment === environment)
        .reverse()
        .map(({ span }) => ({ ...span }))
    },
    dispose() {
      closed = true
      flush()
    }
  }
}

function present<K extends string, T>(key: K, value: T | undefined): Partial<Record<K, T>> {
  const field: Partial<Record<K, T>> = {}
  if (value !== undefined) field[key] = value
  return field
}
