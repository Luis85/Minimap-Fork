/** Je Fenster ein eigener Entwurf. Das erste behält den bisherigen Schlüssel, weitere
 * bekommen beim Öffnen des Formulars den nächsten freien Platz in dieser Umgebung. */
import { jsonFingerprint } from '../../../shared/interactions/canonical-json'
import type { AbsolutePath, ConnectionId } from '../../../shared/brands'
import { WindowPart, type ScopeOf } from '../../page/connection-scope'
import type { Connection } from '../../ports/connection'

export function composerSlots(scopeOf: ScopeOf) {
  const keys = new Map<ConnectionId, Map<string, number>>()
  const windows = new WindowPart<{ dispose(): void }>()
  return (page: Connection, root: AbsolutePath, composer: string) => {
    const scope = scopeOf(page)
    const own = keys.get(page.id) ?? new Map<string, number>()
    keys.set(page.id, own)
    windows.of(scope, () => ({
      dispose: () => {
        if (!scope.reloading) keys.delete(page.id)
      }
    }))
    const id = JSON.stringify([root, composer])
    let slot = own.get(id)
    if (slot === undefined) {
      const used = new Set([...keys.values()].map((window) => window.get(id)))
      slot = 0
      while (used.has(slot)) slot++
      own.set(id, slot)
    }
    return slot ? 'window:' + slot + ':' + jsonFingerprint(composer) : composer
  }
}
