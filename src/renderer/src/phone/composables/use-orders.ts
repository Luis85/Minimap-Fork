import { onScopeDispose, shallowReactive, watch } from 'vue'
import { sendPrompt, type Delivery } from '../api/sessions'
import { useConnection } from './use-connection'

type Notice = 'expired' | 'unconfirmed'
type Result = Delivery | 'expired'
const POLL_MS = 1500
const MAX_RETRIES = 3

/** Wie die Entwürfe überstehen auch offene Quittungen einen Wechsel zur Liste. */
export function useOrders(delivered: (id: string, text: string) => void, report: (notice?: Notice) => void) {
  const { send, online } = useConnection()
  const orders = shallowReactive(new Map<string, string>())
  function reset() {
    orders.clear()
    report()
  }
  onScopeDispose(reset)

  async function submit(target: { id: string; sequence: number }, prompt: string): Promise<Result> {
    const { id, sequence } = target
    if (!online.value) return 'offline'
    if (orders.has(id)) return 'busy'
    const commandId = crypto.randomUUID()
    orders.set(id, commandId)
    report()
    const current = () => orders.get(id) === commandId
    const ask = (lookup: boolean) => sendPrompt(send, { id, sequence }, prompt, commandId, lookup)
    const result = await receipt(ask, current, () => online.value)
    if (!current()) return 'offline'
    if (result === 'done') delivered(id, prompt)
    if (result === 'expired' || result === 'unconfirmed') report(result)
    orders.delete(id)
    return result
  }
  return { submit, reset, pending: (id: string) => orders.has(id) }
}

/** Nur die erste Anfrage darf zustellen. Selbst nach einem Netzfehler fragt das Handy nur die Quittung ab. */
async function receipt(
  ask: (lookup: boolean) => ReturnType<typeof sendPrompt>,
  current: () => boolean,
  online: () => boolean
): Promise<Result> {
  let result = await ask(false)
  let retries = 0
  while (current()) {
    if (result === 'unavailable' && retries++ >= MAX_RETRIES) return 'unconfirmed'
    if (result === 'waiting' || result === 'unavailable') {
      await new Promise((resolve) => setTimeout(resolve, POLL_MS))
    } else if (result !== 'offline') return result
    if (!current()) break
    if (!online()) await waitUntil(() => online() || !current())
    if (!current()) break
    result = await ask(true)
  }
  return 'offline'
}

function waitUntil(ready: () => boolean): Promise<void> {
  return new Promise((resolve) => {
    watch(ready, () => resolve(), { once: true })
  })
}
