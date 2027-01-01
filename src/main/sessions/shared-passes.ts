/**
 * Teilt laufende Durchgänge (remote-control/350): Wer dasselbe will, während schon einer läuft, wartet mit, statt noch
 * einmal zu lesen. Hat sich seit dessen Beginn etwas geändert, beginnt ein eigener, sonst fehlte ihm die Änderung.
 */
export function sharedPasses<Key, Value>() {
  const running = new Map<Key, { since: number; value: Promise<Value> }>()
  let changes = 0
  return {
    /** Ab hier gilt ein laufender Durchgang für niemanden mehr als neu genug. */
    changed: () => void changes++,
    async of(key: Key, read: () => Promise<Value>): Promise<Value> {
      const same = running.get(key)
      if (same?.since === changes) return same.value
      const own = { since: changes, value: read() }
      running.set(key, own)
      try {
        return await own.value
      } finally {
        if (running.get(key) === own) running.delete(key)
      }
    }
  }
}
