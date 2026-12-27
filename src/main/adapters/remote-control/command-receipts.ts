import { createHash } from 'node:crypto'
import type { RemoteReceipt } from '../../../shared/remote'

interface Receipt {
  fingerprint: string
  result?: RemoteReceipt
}
function digest(text: string) {
  return createHash('sha256').update(text).digest('hex')
}

/** Je Freigabe. Nur Fingerabdrücke bleiben; offene Aufträge verdrängt auch ein volles Buch nicht. */
export function commandReceipts() {
  const entries = new Map<string, Receipt>()
  return (token: string, commandId: string, body: unknown, submit: () => Promise<RemoteReceipt>) => {
    const key = digest(token) + commandId
    const fingerprint = digest(JSON.stringify(body))
    const previous = entries.get(key)
    if (previous) {
      if (previous.fingerprint !== fingerprint) return { reason: 'changed' } as const
      return previous.result
    }
    if (entries.size >= 512) {
      const oldest = Array.from(entries).find(([, entry]) => entry.result)
      if (!oldest) return { reason: 'busy' } as const
      entries.delete(oldest[0])
    }
    const entry: Receipt = { fingerprint }
    entries.set(key, entry)
    return submit()
      .catch((): RemoteReceipt => ({ reason: 'failed' }))
      .then((result) => {
        entry.result = result
        return result
      })
  }
}
