/** Eine Momentaufnahme über denselben Handler wie beim Beobachten, auch für Zugänge ohne Ströme (design-studio/30). */
import type { AgentStream } from '../../../../shared/agent-api/define-operation'
import type {
  studioOperations,
  studioStreamOperations,
  studioCallOperations
} from '../../../../shared/plugins/design-studio/operations'
import type { HandlersOf } from '../core-operations'
import { untilAborted } from '../../../../shared/util/until-aborted'
import type { StreamHandler } from '../../../agent-api'
import type { Disposable } from '../../../ports/disposable'

const failed = { reason: 'operation-failed' } as const

function readOnce<S extends AgentStream>(stream: StreamHandler<S>) {
  return {
    scope: stream.scope,
    async run(request: Parameters<StreamHandler<S>['open']>[0]) {
      const stop = new AbortController()
      const signal = AbortSignal.any([request.signal, stop.signal])
      let end: Disposable | undefined
      let watching: Disposable | undefined
      try {
        const source = await stream.open({ ...request, signal })
        if ('reason' in source) return source
        if (signal.aborted) return failed
        // Die Beobachtung beginnt mit der Anmeldung. Auch wenn die Quelle vor dem ersten Stand endet, räumen wir auf.
        end = source.onEnd?.(() => stop.abort())
        watching = source.subscribe(
          () => {},
          () => stop.abort()
        )
        const item = await untilAborted(Promise.resolve(source.snapshot()), signal, undefined)
        return item && !signal.aborted ? ({ ok: true, value: item.value } as const) : failed
      } finally {
        stop.abort()
        watching?.dispose()
        end?.dispose()
      }
    }
  }
}

export function studioHandlers(
  streams: HandlersOf<typeof studioStreamOperations>,
  calls: HandlersOf<typeof studioCallOperations>
): HandlersOf<typeof studioOperations> {
  return {
    ...streams,
    ...calls,
    'design-studio.read-prototypes': readOnce(streams['design-studio.prototypes']),
    'design-studio.read-notes': readOnce(streams['design-studio.notes']),
    'design-studio.read-handoffs': readOnce(streams['design-studio.handoffs']),
    'design-studio.read-check': readOnce(calls['design-studio.check'])
  }
}
