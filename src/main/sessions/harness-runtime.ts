/** Die Adapter behalten ihre Session mit dem gebundenen MCP-Zugang. Die Laufzeit überwacht genau einen Turn. */
import type { HarnessRuntime } from '../ports/harness-runtime'
import type { NativeAgentProvider, NativeToolCapture } from '../ports/native-agent-provider'
import type { NativeInterrupt } from '../../shared/sessions/native-provider'
import type { AbsolutePath } from '../../shared/brands'
import { runtimeFailure, type RuntimeFailure } from '../../shared/costs/runtime-spans'
import type { OpenRuntimeSpan, RuntimeSpans } from '../ports/runtime-spans'
import { providerOfInstance } from '../../shared/accounts/instance'

import type { NativeEntry } from './native-store'
import type { NativeExtras } from './native-extras'
import { liveToolCapture } from './native-tool-stats'

export function conversationHarness(
  entry: NativeEntry,
  provider: NativeAgentProvider,
  lost: () => void,
  { recordTool, runtimeSpans }: NativeExtras
): HarnessRuntime {
  return harnessRuntime(
    provider,
    lost,
    undefined,
    recordTool && liveToolCapture(entry, recordTool),
    runtimeSpans && { environment: entry.environment, runtimeSpans }
  )
}

const DAY_MS = 24 * 60 * 60 * 1000

export function harnessRuntime(
  backend: NativeAgentProvider,
  lost: () => void,
  limitMs = DAY_MS,
  capture?: NativeToolCapture,
  recording?: { environment: AbsolutePath; runtimeSpans: RuntimeSpans }
): HarnessRuntime {
  let active: NativeInterrupt | undefined
  let timer: ReturnType<typeof setTimeout> | undefined
  let session: OpenRuntimeSpan | undefined
  let modelWait: OpenRuntimeSpan | undefined
  let version: string | undefined
  function measure(kind: 'session' | 'adapter' | 'model-wait', run: NativeInterrupt, parentId?: string) {
    return recording?.runtimeSpans.start(recording.environment, {
      kind,
      ...run,
      parentId,
      provider: providerOfInstance(backend.id),
      providerVersion: version
    })
  }
  function stop(failure?: RuntimeFailure) {
    modelWait?.finish(failure)
    session?.finish(failure)
    modelWait = undefined
    session = undefined
    clearTimeout(timer)
    active = undefined
  }
  function expire(run: NativeInterrupt) {
    if (active !== run) return
    // Ein angenommenes Unterbrechen bestätigt noch kein Ende. Bleibt das Ereignis aus, sperrt der Kern den Lauf.
    timer = setTimeout(() => {
      if (active === run) lost()
    }, 2_000)
    timer.unref?.()
    void backend.interrupt(run).catch(() => {
      if (active === run) lost()
    })
  }
  function monitor(run: NativeInterrupt) {
    active = run
    timer = setTimeout(() => expire(run), limitMs)
    timer.unref?.()
  }
  return {
    resume(state) {
      monitor({ sessionId: state.sessionId, runId: state.runId })
    },
    connection: () => backend.connection(),
    async capabilities(id) {
      const result = await backend.capabilities(id)
      if ('value' in result) version = result.value.version
      return result
    },
    interrupt: (input) => backend.interrupt(input),
    async start(input) {
      if (active) return { reason: 'busy' }
      const run = { sessionId: input.sessionId, runId: input.runId }
      monitor(run)
      session = measure('session', run)
      const adapter = measure('adapter', run, session?.id)
      try {
        const reply = await (capture
          ? backend.start(input, (detail) => {
              if (active === run) capture(detail)
            })
          : backend.start(input))
        const failure = 'reason' in reply ? runtimeFailure(reply.reason) : undefined
        adapter?.finish(failure)
        if (failure && active === run) stop(failure)
        return reply
      } catch (error) {
        adapter?.finish('failed')
        if (active === run) {
          stop('failed')
          lost()
        }
        throw error
      }
    },
    changed(state, event) {
      if (!active || state.sessionId !== active.sessionId) return
      if (event?.kind === 'started' && session) modelWait = measure('model-wait', active, session.id)
      if (event && ['text-delta', 'reasoning', 'tool', 'block', 'requested'].includes(event.kind)) {
        modelWait?.finish()
        modelWait = undefined
      }
      if (state.phase !== 'active') {
        const failure = event?.kind === 'failed' ? runtimeFailure(event.reason) : undefined
        stop(failure ?? (event?.kind === 'completed' ? undefined : runtimeFailure(event?.kind ?? 'connection-lost')))
      }
    },
    dispose: () => stop('canceled')
  }
}
