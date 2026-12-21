import type { Observation } from '../../shared/diagnostics/observation'

type Outcome = Observation['outcome']

/** Ein Vorgang mit parallelen Schritten. Der Aufrufer wartet vor finish auf alle Schritte. */
export function startOperationTrace(
  source: Observation['source'],
  operation: Observation['operation'],
  now = () => performance.now()
) {
  const traceId = crypto.randomUUID()
  const started = now()
  const children: Observation[] = []
  let nextId = 2

  function record(name: Observation['operation'], spanId: number, start: number, outcome: Outcome): Observation {
    return {
      source,
      operation: name,
      traceId,
      spanId,
      ...(spanId !== 1 && { parentSpanId: 1 }),
      durationMs: now() - start,
      outcome,
      level: outcome === 'ok' ? 'info' : 'warn'
    }
  }

  async function child<T>(
    name: Observation['operation'],
    run: () => Promise<T>,
    classify?: (value: T) => Outcome
  ): Promise<T> {
    const spanId = nextId++
    const start = now()
    const value = await run()
    children[spanId - 2] = record(name, spanId, start, classify?.(value) ?? 'ok')
    return value
  }

  return { child, finish: (outcome: Outcome) => [record(operation, 1, started, outcome), ...children] }
}
