import type { JobSummary } from '../../../shared/agent-inbox/jobs'
import type { InboxMessage } from '../../../shared/agent-inbox/model'
import type { Delivery } from '../../../shared/agent-inbox/delivery'

interface Entry {
  id: string
  state: Delivery['status'] | JobSummary['state']
  recipient: string
  updatedAt: number
  job?: JobSummary
}

/** Die Zustellung behält die Anzeige der Ausführungsfreigabe. Ein nachträglicher
 * Ausgang gehört zum selben Auftrag und erzeugt keine zweite Zeile. */
export function jobEntries(message: InboxMessage, summaries: JobSummary[], deliveries: Delivery[]): Entry[] {
  const seen = new Set<string>()
  const rows: Entry[] = []
  for (const job of summaries) {
    if (job.fingerprint !== message.fingerprint || job.threadId !== message.threadId) continue
    const delivery = deliveries.find((item) => item.id === job.deliveryId)
    const state = job.state === 'queued' && delivery?.status === 'awaiting_approval' ? delivery.status : job.state
    rows.push({
      id: job.deliveryId,
      state,
      recipient: job.recipient,
      updatedAt: job.decision?.at ?? delivery?.updatedAt ?? Date.parse(message.createdAt),
      job
    })
    seen.add(job.deliveryId)
  }
  for (const delivery of deliveries) {
    if (!seen.has(delivery.id))
      rows.push({
        id: delivery.id,
        state: delivery.status,
        recipient: 'agent:' + delivery.recipient,
        updatedAt: delivery.updatedAt
      })
  }
  return rows
}
