import type { Owner } from '../../shared/agent-api/caller'
import type { SessionId } from '../../shared/brands'
/** Eine Fensteranfrage trägt die Übergabe der Shell nur im Kern. Die Eingabe des Katalogs kann sie nicht setzen. */
type WindowStart = () => Promise<{ ok: true; value: { session: SessionId } } | { reason: 'unavailable' }>
const key = Symbol('Fensterstart')
type Bound = Owner & { [key]?: WindowStart }
export async function withWindowStart<T>(owner: Bound, start: WindowStart, ask: () => Promise<T>) {
  owner[key] = start
  try {
    return await ask()
  } finally {
    delete owner[key]
  }
}

export function windowStartOf(owner: Bound) {
  return owner[key]
}
