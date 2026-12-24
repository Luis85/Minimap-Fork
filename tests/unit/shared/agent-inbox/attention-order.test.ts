import { describe, expect, it } from 'vitest'
import { defaultDeliverySettings, type Delivery } from '@src/shared/agent-inbox/delivery'
import { inboxAttention } from '@src/shared/agent-inbox/questions'
import { message, snapshot, uid } from '@tests/fakes/inbox-snapshot'

const asked = (number: number, minute: number, priority?: 'urgent' | 'low') =>
  message(number, {
    from: 'agent:tester',
    to: ['human:owner'],
    createdAt: new Date(Date.UTC(2026, 11, 24, 8, minute)).toISOString(),
    ...(priority ? { question: { reason: 'Grund', options: [], priority } } : {})
  })
const failed = (number: number, minute: number): Delivery => ({
  id: uid(100 + number),
  threadId: uid(900),
  messageId: uid(number),
  recipient: 'tester',
  status: 'failed',
  reason: 'crashed',
  attempt: 1,
  updatedAt: Date.UTC(2026, 11, 24, 8, minute)
})
const deliveries = (rows: Delivery[]) => ({ deliveries: rows, settings: defaultDeliverySettings, pausedThreads: [] })

describe('Folge in „Braucht dich“', () => {
  it('stellt bei gleicher Priorität den am längsten wartenden Eintrag nach oben, auch zwischen Frage und Fehler', () => {
    const input = snapshot([asked(1, 30), asked(2, 10), message(3), asked(4, 50, 'urgent'), asked(5, 0, 'low')])
    const items = inboxAttention(input, deliveries([failed(3, 20)]))
    expect(items.map((item) => item.messageId)).toEqual([4, 2, 3, 1, 5].map(uid))
  })
  it('blendet eine vertagte Zustellung aus, nicht die Frage derselben Nachricht', () => {
    const input = snapshot([asked(1, 30)])
    const rows = deliveries([failed(1, 40)])
    expect(inboxAttention(input, rows, { [uid(101)]: 1 }).map((item) => item.kind)).toEqual(['question'])
    expect(inboxAttention(input, rows, { [uid(1)]: 1 }).map((item) => item.deliveryId)).toEqual([uid(101)])
  })
})
