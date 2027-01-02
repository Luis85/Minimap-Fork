/** Die Adapter behalten ihre Session mit dem gebundenen MCP-Zugang. Die Laufzeit überwacht genau einen Turn. */
import type { HarnessRuntime } from '../ports/harness-runtime'
import type { NativeAgentProvider, NativeToolCapture } from '../ports/native-agent-provider'
import type { NativeInterrupt } from '../../shared/sessions/native-provider'

const DAY_MS = 24 * 60 * 60 * 1000

export function harnessRuntime(
  backend: NativeAgentProvider,
  lost: () => void,
  limitMs = DAY_MS,
  capture?: NativeToolCapture
): HarnessRuntime {
  let active: NativeInterrupt | undefined
  let timer: ReturnType<typeof setTimeout> | undefined
  function stop() {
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
    capabilities: (id) => backend.capabilities(id),
    interrupt: (input) => backend.interrupt(input),
    async start(input) {
      if (active) return { reason: 'busy' }
      const run = { sessionId: input.sessionId, runId: input.runId }
      monitor(run)
      try {
        const reply = await (capture
          ? backend.start(input, (detail) => {
              if (active === run) capture(detail)
            })
          : backend.start(input))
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
