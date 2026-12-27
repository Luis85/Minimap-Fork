/**
 * Folgt im Fenster einem Strom des Katalogs (`operationStreams`, workflow-board/71): meldet sich an, übernimmt den Stand
 * und jede Änderung in Folge und bestellt das nächste Element erst danach. Bricht der Strom ab, meldet es den Grund und
 * versucht es wieder, immer seltener; ein Bereich der Oberfläche bleibt so nach einem Fehler nicht auf altem Stand.
 */
import type * as v from 'valibot'
import { api } from './api'

/** Was das Folgen von einem Strom des Katalogs braucht (`AgentStream`); kein Bereich, denn auch der Rahmen folgt Strömen. */
interface FollowedStream {
  readonly id: string
  readonly input: v.GenericSchema
  readonly snapshot: v.GenericSchema
  readonly change: v.GenericSchema
}

interface StreamHandlers<Op extends FollowedStream> {
  /** Der ganze Stand: am Anfang, nach einem Abbruch und wenn das Fenster zu weit zurücklag. */
  snapshot(value: v.InferOutput<Op['snapshot']>): void
  change(value: v.InferOutput<Op['change']>): void
  /** Der Strom begann nicht oder brach ab; `reason` ist sein Grund oder der Fehler der Anfrage. */
  failed(reason: unknown): void
}

/** Der erste neue Versuch nach so vielen Millisekunden, danach je doppelt so spät bis zur Grenze. */
const RETRY_MS = 1_000
const LONGEST_RETRY_MS = 30_000

/** Abonniert `operation` mit `input`; das Ergebnis bestellt ab. */
export function followStream<Op extends FollowedStream>(
  operation: Op['id'],
  input: v.InferInput<Op['input']> & Record<string, unknown>,
  handlers: StreamHandlers<Op>
): () => void {
  let stopped = false
  let wait = RETRY_MS
  let retry: ReturnType<typeof setTimeout> | undefined
  let leave = (): void => undefined

  function broken(reason: unknown): void {
    leave()
    if (stopped) return
    handlers.failed(reason)
    retry = setTimeout(start, wait)
    wait = Math.min(2 * wait, LONGEST_RETRY_MS)
  }

  function start(): void {
    const subscription = crypto.randomUUID()
    let over = false
    const unlisten = api.operationStreams.onElement(subscription, ({ element }) => {
      if (over) return
      if ('ended' in element) return leave()
      if ('reason' in element) return broken(element.reason)
      // Form und Grenzen prüft das Tor nach dem Schema der Operation; der Vertrag kennt nur die Hülle.
      if ('snapshot' in element) handlers.snapshot(element.snapshot as v.InferOutput<Op['snapshot']>)
      else handlers.change(element.change as v.InferOutput<Op['change']>)
      wait = RETRY_MS
      if (!over) api.operationStreams.taken({ subscription })
    })
    leave = () => {
      if (over) return
      over = true
      unlisten()
    }
    api.operationStreams.subscribe({ subscription, operation, input }).then(
      (answer) => {
        if (!over && answer && 'reason' in answer) broken(answer.reason)
      },
      (error: unknown) => {
        if (!over) broken(error)
      }
    )
    unsubscribe = () => {
      if (!over) api.operationStreams.unsubscribe({ subscription })
    }
  }
  let unsubscribe = (): void => undefined
  start()
  return () => {
    stopped = true
    clearTimeout(retry)
    unsubscribe()
    leave()
  }
}
