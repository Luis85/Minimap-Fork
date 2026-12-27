import { onScopeDispose, shallowReactive } from 'vue'
import { sendPrompt, type Delivery } from '../api/sessions'
import { useConnection } from './use-connection'

interface Order {
  prompt: string
  sequence: number
  commandId: string
  pending: boolean
}

/** Wie die Entwürfe überstehen auch offene Quittungen einen Wechsel zur Liste. */
export function useOrders() {
  const { send } = useConnection()
  const orders = shallowReactive(new Map<string, Order>())
  function reset() {
    orders.clear()
  }
  onScopeDispose(reset)
  async function submit({ id, sequence }: { id: string; sequence: number }, prompt: string): Promise<Delivery> {
    const last = orders.get(id)
    if (last?.pending) return 'busy'
    const order = last?.prompt === prompt ? last : { prompt, sequence, commandId: crypto.randomUUID(), pending: false }
    orders.set(id, { ...order, pending: true })
    const current = () => orders.get(id)?.commandId === order.commandId
    while (current()) {
      const result = await sendPrompt(send, { id, sequence: order.sequence }, prompt, order.commandId)
      if (!current()) break
      if (result === 'waiting') {
        await new Promise((resolve) => setTimeout(resolve, 1500))
        continue
      }
      if (result === 'offline' || result === 'unconfirmed') orders.set(id, order)
      else orders.delete(id)
      return result
    }
    return 'offline'
  }
  return { submit, reset, pending: (id: string) => !!orders.get(id)?.pending }
}
