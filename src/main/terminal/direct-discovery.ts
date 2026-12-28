/** Verknüpft die vorläufige Kennung einer direkten PTY mit dem ersten bestätigten Gespräch. */
import type { SessionId } from '../../shared/brands'
import type { PtyHandle } from '../ports/pty'

const DISCOVERY_INTERVAL_MS = 1500

export function watchDirectDiscovery(
  pty: PtyHandle,
  placeholderId: SessionId,
  discover: (output?: string) => Promise<SessionId | undefined>,
  onDiscovered: (sessionId: SessionId) => void
): void {
  let done = false
  let probing = false
  let lastProbe = 0
  let output = ''
  const canProbe = (force: boolean, now: number): boolean =>
    !done && !probing && (force || now - lastProbe >= DISCOVERY_INTERVAL_MS)
  const accept = (found: SessionId | undefined): void => {
    if (done || !found || found === placeholderId) return
    done = true
    dataListener.dispose()
    output = ''
    onDiscovered(found)
  }
  const probe = (force: boolean): void => {
    const now = Date.now()
    if (!canProbe(force, now)) return
    lastProbe = now
    probing = true
    void discover(output)
      .then(accept)
      .catch(() => {})
      .finally(() => {
        probing = false
      })
  }
  const dataListener = pty.onData((data) => {
    // Nur zur Zuordnung bis zum ersten bestätigten Gespräch, nie ins Protokoll schreiben.
    output = (output + data).slice(-8192)
    probe(false)
  })
  pty.onExit(() => {
    dataListener.dispose()
    probe(true)
  })
}
