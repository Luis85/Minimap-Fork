import type { Owner } from '../../shared/agent-api/caller'
import type { SessionId } from '../../shared/brands'
/** Eine Fensteranfrage trägt die Übergabe der Shell nur im Kern. Die Eingabe des Katalogs kann sie nicht setzen. */
type WindowStart = () => Promise<{ ok: true; value: { session: SessionId } } | { reason: 'unavailable' }>
const windowStarts = new WeakMap<Owner, WindowStart>()
export async function withWindowStart<T>(owner: Owner, start: WindowStart, ask: () => Promise<T>) {
  windowStarts.set(owner, start)
  try {
    return await ask()
  } finally {
    windowStarts.delete(owner)
  }
}

export function windowStartOf(owner: Owner) {
  return windowStarts.get(owner)
}
