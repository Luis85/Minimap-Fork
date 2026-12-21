import type { Observation } from '../../shared/diagnostics/observation'

type Outcome = Observation['outcome']

/** Nur die Diagnose darf ausfallen. Die fachliche Abfrage bleibt außerhalb dieser Grenze. */
function attempt<T>(read: () => T): T | undefined {
  try {
    return read()
  } catch {
    return undefined
  }
}

/** Ein Vorgang mit parallelen Schritten. Der Aufrufer wartet vor finish auf alle Schritte. */
export function startOperationTrace(
  source: Observation['source'],
  operation: Observation['operation'],
  now = () => performance.now(),
  wallTime = () => Date.now()
) {
  const origin = attempt(() => {
    const timestamp = wallTime()
    if (!Number.isSafeInteger(timestamp) || timestamp < 0) return undefined
    return { traceId: crypto.randomUUID(), timestamp, started: now() }
  })
  const children: (Observation | undefined)[] = []

  function record(
    name: Observation['operation'],
    spanId: number,
    start: number | undefined,
    outcome: () => Outcome
  ): Observation | undefined {
    if (!origin || start === undefined) return undefined
    return attempt<Observation | undefined>(() => {
      const durationMs = now() - start
      if (!Number.isFinite(durationMs) || durationMs < 0) return undefined
      const result = outcome()
      return {
        source,
        operation: name,
        traceId: origin.traceId,
        timestamp: origin.timestamp,
        spanId,
        ...(spanId !== 1 && { parentSpanId: 1 }),
        durationMs,
        outcome: result,
        level: result === 'ok' ? 'info' : 'warn'
      }
    })
  }

  async function child<T>(
    name: Observation['operation'],
    run: () => Promise<T>,
    classify?: (value: T) => Outcome
  ): Promise<T> {
    const index = children.push(undefined) - 1
    const start = attempt(now)
    const value = await run()
    children[index] = record(name, index + 2, start, () => classify?.(value) ?? 'ok')
    return value
  }

  function finish(outcome: Outcome): { observations?: Observation[] } {
    const root = record(operation, 1, origin?.started, () => outcome)
    return root && children.every((step) => step !== undefined) ? { observations: [root, ...children] } : {}
  }

  return { child, finish }
}
