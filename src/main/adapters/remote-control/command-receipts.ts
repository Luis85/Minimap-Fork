import { createHash } from 'node:crypto'
import type { RemoteReceipt } from '../../../shared/remote'
import type { CommandReceipt } from '../../ports/remote-control'

function digest(text: string) {
  return createHash('sha256').update(text).digest('hex')
}

async function deliver(entry: CommandReceipt, submit: (expired: () => void) => Promise<RemoteReceipt>) {
  try {
    const result = await submit(() => {
      entry.result = 'expired'
    })
    entry.result ??= result
  } catch {
    entry.result ??= { reason: 'failed' }
  }
  return entry.result
}

/** Je Profil, damit das Handy auch nach erneutem Einschalten vom Verfall erfährt.
 * Nur Fingerabdrücke bleiben. Offene Aufträge verdrängt auch ein volles Buch nicht. */
export function commandReceipts(entries = new Map<string, CommandReceipt>()) {
  return (
    token: string,
    commandId: string,
    body: unknown,
    submit?: (expired: () => void) => Promise<RemoteReceipt>
  ) => {
    const key = digest(token) + commandId
    const fingerprint = digest(JSON.stringify(body))
    const previous = entries.get(key)
    if (previous) {
      if (previous.fingerprint !== fingerprint) return { reason: 'changed' } as const
      return previous.result
    }
    // Nachfragen lösen auch nach einem Neustart oder einer verdrängten Quittung keinen Auftrag aus.
    if (!submit) return 'unknown' as const
    if (entries.size >= 512) {
      const oldest = Array.from(entries).find(([, entry]) => entry.result)
      if (!oldest) return { reason: 'busy' } as const
      entries.delete(oldest[0])
    }
    const entry: CommandReceipt = { fingerprint }
    entries.set(key, entry)
    return deliver(entry, submit)
  }
}
