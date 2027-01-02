/** Inhaltsfreie, abgeschlossene Messspannen der eigenen Umgebung. */
import * as v from 'valibot'

const timestamp = v.pipe(v.number(), v.safeInteger(), v.minValue(0), v.maxValue(8_640_000_000_000_000))
const id = v.pipe(v.string(), v.uuid())
const contextId = v.pipe(v.string(), v.regex(/^(?:[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}|[0-9a-f]{64})$/i))
const operation = v.pipe(v.string(), v.regex(/^[a-zA-Z0-9_.-]{1,120}$/))
const version = v.pipe(v.string(), v.regex(/^\d[0-9A-Za-z.+-]{0,63}$/))
export const runtimeProviderSchema = v.picklist(['claude', 'codex', 'gemini', 'ollama'])
const failure = v.picklist([
  'input',
  'access',
  'absent',
  'app',
  'conflict',
  'other',
  'failed',
  'canceled',
  'connection-lost',
  'timeout',
  'busy',
  'storage'
])

/**
 * `model-wait` misst den Abschnitt nach dem Startsignal bis zur ersten sichtbaren
 * Aktivität oder dem Abschluss. Die Quelle kann darin auch Transportzeit enthalten.
 */
export const runtimeSpanSchema = v.strictObject({
  id,
  kind: v.picklist(['agent-api', 'operation', 'session', 'adapter', 'model-wait']),
  startedAt: timestamp,
  durationMs: timestamp,
  appVersion: v.exactOptional(version),
  apiVersion: v.exactOptional(version),
  operation: v.exactOptional(operation),
  provider: v.exactOptional(runtimeProviderSchema),
  providerVersion: v.exactOptional(version),
  sessionId: v.exactOptional(contextId),
  runId: v.exactOptional(contextId),
  parentId: v.exactOptional(id),
  failure: v.exactOptional(failure)
})

export type RuntimeSpan = v.InferOutput<typeof runtimeSpanSchema>
export type RuntimeFailure = v.InferOutput<typeof failure>
export const MAX_RUNTIME_SPANS = 2048

/** Geschlossene Klassen für die Rückmeldungen der Session- und Anbieteradapter. */
export function runtimeFailure(reason: string): RuntimeFailure {
  switch (reason) {
    case 'canceled':
    case 'cancelled':
    case 'interrupted':
    case 'stopped':
      return 'canceled'
    case 'connection-lost':
    case 'offline':
      return 'connection-lost'
    case 'permission-required':
    case 'signed-out':
      return 'access'
    case 'timeout':
    case 'storage':
    case 'busy':
      return reason
    case 'session-busy':
      return 'busy'
    default:
      return 'failed'
  }
}

export const storedRuntimeSpansSchema = v.pipe(
  v.array(
    v.strictObject({
      environment: v.pipe(v.string(), v.regex(/^[0-9a-f]{64}$/)),
      retention: v.union([v.pipe(v.number(), v.safeInteger(), v.minValue(1)), v.literal('all')]),
      span: runtimeSpanSchema
    })
  ),
  v.maxLength(MAX_RUNTIME_SPANS)
)
export type StoredRuntimeSpan = v.InferOutput<typeof storedRuntimeSpansSchema>[number]
