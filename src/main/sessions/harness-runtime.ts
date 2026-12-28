/** Die Adapter behalten ihre Session mit dem gebundenen MCP-Zugang. Die Laufzeit überwacht genau einen Turn. */
import type { HarnessRuntime } from '../ports/harness-runtime'
import type { NativeAgentProvider } from '../ports/native-agent-provider'
import type { NativeInterrupt } from '../../shared/sessions/native-provider'

const DAY_MS = 24 * 60 * 60 * 1000

export function harnessRuntime(backend: NativeAgentProvider, lost: () => void, limitMs = DAY_MS): HarnessRuntime {
  let timedOut: string | undefined
  let active: NativeInterrupt | undefined
  let preparation: AbortController | undefined
  let timer: ReturnType<typeof setTimeout> | undefined
  function stop() {
    clearTimeout(timer)
    active = undefined
    preparation?.abort()
    preparation = undefined
  }
  function expire(run: NativeInterrupt) {
    if (active !== run) return
    timedOut = run.runId
    preparation?.abort()
    // Ein angenommenes Unterbrechen bestätigt noch kein Ende. Bleibt das Ereignis aus, sperrt der Kern den Lauf.
    timer = setTimeout(() => {
      if (active === run) lost()
    }, 2_000)
    timer.unref?.()
    void backend.interrupt(run).catch(() => {
      if (active === run) lost()
    })
  }
  function monitor(run: NativeInterrupt, timeMs = limitMs) {
    timedOut = undefined
    active = run
    timer = setTimeout(() => expire(run), Math.min(limitMs, timeMs))
    timer.unref?.()
  }
  return {
    timedOut: (id) => timedOut === id,
    resume(state, timeMs, submittedAt) {
      // Die Obergrenze gilt ab dem ersten Senden, auch über einen Neustart hinweg.
      const ceiling = Math.min(limitMs, timeMs ?? limitMs)
      const elapsed =
        submittedAt === undefined && timeMs === undefined ? 0 : Math.max(0, Date.now() - (submittedAt ?? 0))
      monitor({ sessionId: state.sessionId, runId: state.runId }, Math.max(0, ceiling - elapsed))
    },
    connection: () => backend.connection(),
    capabilities: (id) => backend.capabilities(id),
    interrupt: (input) => backend.interrupt(input),
    async start(input, timeMs) {
      if (active) return { reason: 'busy' }
      const run = { sessionId: input.sessionId, runId: input.runId }
      monitor(run, timeMs)
      preparation = new AbortController()
      try {
        const reply = await backend.start({ ...input, preparing: preparation.signal, timedByHarness: true })
        if ('reason' in reply && active === run) stop()
        return reply
      } catch (error) {
        if (active === run) {
          stop()
          lost()
        }
        throw error
      }
    },
    changed(state) {
      if (state.sessionId === active?.sessionId && state.phase !== 'active') stop()
    },
    dispose: stop
  }
}
