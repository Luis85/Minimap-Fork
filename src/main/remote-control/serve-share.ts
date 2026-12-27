/**
 * Die Freigabe von `minimap serve --remote` (remote-control/146, 147): dieselbe wie in der App, mit eigenem Server,
 * eigenem Gerätebestand und nur für die beim Start gewählten Projekte (`served.ts`).
 */
import type { ServedOrder, ServedProblem, ServedState } from '../../shared/agent-api/core-remote'
import type { RemoteControl } from '../ports/remote-control'
import type { ServeShare } from '../ports/served-share'
import type { NativeSessions } from '../sessions'
import type { ContextGate } from '../work-contexts'
import { servedSources } from './served'
import { remoteShares } from './shares'
import type { RemoteSources } from './sources'

/** `host`: der Server am eigenen Port und mit eigenem Bestand, nie der der App. */
export function serveShare(
  host: RemoteControl,
  sessions: NativeSessions,
  sources: RemoteSources,
  gate?: ContextGate
): ServeShare {
  return async ({ projects, pair }) => {
    // Ein gewähltes Projekt, das inzwischen zu ist, fällt aus der Freigabe, bis es wieder aufgeht.
    const open = () => projects.filter((path) => sources.ownerOf(path) !== undefined)
    const shares = remoteShares(host, sessions, servedSources(sources, open), gate)
    const begun = await shares.begin()
    if ('reason' in begun) {
      sources.log.warn('serve.remote', { reason: begun.reason })
      shares.dispose()
      return { reason: 'remote-failed' }
    }
    if (pair) await shares.change({ enabled: true, invite: true })

    function state(): ServedState | undefined {
      const now = shares.inspect()
      if ('reason' in now) return undefined
      const devices = now.details.devices.map(({ id, name, control, start }) => ({ id, name, answer: control, start }))
      const { fingerprint } = now.details
      return { url: now.url, fingerprint, ...(now.code && { code: now.code }), devices }
    }
    async function order(order: ServedOrder): Promise<ServedProblem | undefined> {
      const now = state()
      if (!now) return 'closed'
      if (order.do === 'show') return undefined
      if (order.do === 'pair') return problemOf(await shares.change({ enabled: true, invite: true }))
      if (!now.devices.some(({ id }) => id === order.device)) return 'gone'
      const on = order.do === 'allow'
      const rights = order.do === 'remove' ? {} : order.right === 'answer' ? { control: on } : { start: on }
      return problemOf(await shares.change({ enabled: true, device: order.device, ...rights }))
    }
    return {
      ...{ state, order, watch: shares.watch },
      /** Danach kann nur noch ein Fenster antworten: Alles Übrige lehnt Minimap ab, damit der Lauf und der Kern enden. */
      dispose() {
        shares.dispose()
        const shown = () => sources.registry.environmentPages().filter(({ page }) => !page.isClosed())
        sessions.leaveUnattended((root) => shown().some(({ environment }) => environment.path === root))
      }
    }
  }
}

function problemOf(reply: object): ServedProblem | undefined {
  if (!('reason' in reply)) return undefined
  if (reply.reason === 'off') return 'closed'
  return reply.reason === 'right-not-granted' ? 'not-granted' : 'not-saved'
}
