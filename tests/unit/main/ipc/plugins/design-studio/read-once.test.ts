/** Einmaliges Lesen im Studio hält auch beim Ende vor der Momentaufnahme keine Wächter (design-studio/30). */
import { expect, it, vi } from 'vitest'
import { callerScope } from '@src/main/agent-api'
import { studioHandlers } from '@src/main/ipc/plugins/design-studio/read-once'
import { codex, U } from '@tests/support/agent-api-example'
import { deferred } from '@tests/support/deferred'

const unavailable = async () => ({ reason: 'extension-off' }) as const
const unused = { scope: callerScope, run: unavailable, open: unavailable }

it.each(['snapshot', 'abort', 'failure', 'end'])('löst beim ersten Stand beide Anmeldungen (%s)', async (event) => {
  const snapshot = deferred<{ seq: number; value: null }>()
  const started = deferred<void>()
  const dispose = vi.fn()
  const disown = vi.fn()
  const stop = new AbortController()
  let end: (() => void) | undefined
  let fail: (() => void) | undefined
  const handlers = studioHandlers(
    {
      'design-studio.prototypes': unused,
      'design-studio.notes': unused,
      'design-studio.handoffs': unused
    },
    {
      'design-studio.resolve-source': unused,
      'design-studio.dev-target': unused,
      'design-studio.check': {
        scope: callerScope,
        async open() {
          return {
            onEnd(listener) {
              end = listener
              return { dispose: disown }
            },
            subscribe(_listener, failed) {
              fail = failed
              return { dispose }
            },
            snapshot() {
              started.resolve()
              return snapshot.promise
            }
          }
        }
      }
    }
  )
  const reading = handlers['design-studio.read-check'].run({
    caller: codex,
    input: {},
    scope: { environment: U, pageIncluded: true },
    signal: stop.signal
  })
  await started.promise
  if (event === 'abort') stop.abort()
  if (event === 'failure') fail?.()
  if (event === 'end') end?.()
  if (event === 'snapshot') snapshot.resolve({ seq: 0, value: null })
  expect(await reading).toEqual(event === 'snapshot' ? { ok: true, value: null } : { reason: 'operation-failed' })
  expect(dispose).toHaveBeenCalledOnce()
  expect(disown).toHaveBeenCalledOnce()
})
