/** Die HTTPS-Antwort nimmt den ersten Stand des Stroms, die Ereignisadresse folgt seinen Änderungen. */
import * as v from 'valibot'
import { remoteRefused, remoteView, type RemoteAction, type RemoteReceipt } from '../../shared/remote'
import type { AgentApiGate } from './gate'

type Connection = ReturnType<AgentApiGate['forDevice']>

export function terminalClient(gate: Connection | undefined, id: string, authorized: () => boolean) {
  async function input(fields: object): Promise<RemoteReceipt> {
    if (!gate || !authorized()) return { reason: 'gone' }
    const result = await gate.call('remote.input', { session: id, ...fields }, { deviceCurrent: authorized })
    if (!('reason' in result)) return { value: true }
    if (result.reason === 'no-window') return { reason: 'closed' }
    if (result.reason === 'rate-limited') return { reason: 'busy' }
    const known = v.safeParse(remoteRefused, result)
    return known.success ? known.output : { reason: 'gone' }
  }
  async function read() {
    const controller = new AbortController()
    try {
      const stream = await gate?.subscribe('remote.screen', { session: id }, { signal: controller.signal })
      if (!stream || 'reason' in stream) return
      for await (const part of stream) {
        if (!('snapshot' in part)) return
        const result = v.safeParse(remoteView, part.snapshot)
        return result.success ? result.output : undefined
      }
    } finally {
      controller.abort()
    }
  }
  function watch(changed: () => void, ended?: () => void) {
    const controller = new AbortController()
    async function listen() {
      const stream = await gate?.subscribe('remote.screen', { session: id }, { signal: controller.signal })
      if (!stream || 'reason' in stream) return
      for await (const part of stream) {
        if (controller.signal.aborted) return
        if ('change' in part || 'snapshot' in part) changed()
      }
    }
    void listen()
      .finally(() => {
        if (!controller.signal.aborted) ended?.()
      })
      .catch(() => controller.abort())
    return { dispose: () => controller.abort() }
  }
  return {
    read,
    watch,
    send: (prompt: string, sequence: number) => input({ kind: 'prompt', prompt, sequence }),
    async act(action: RemoteAction): Promise<RemoteReceipt> {
      const { sequence } = action
      if (action.decision === 'key') return input({ kind: 'key', key: action.key, sequence })
      if (action.decision === 'type') return input({ kind: 'text', text: action.text, sequence })
      return { reason: 'unsuited' }
    }
  }
}
