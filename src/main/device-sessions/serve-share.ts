/**
 * Die Freigabe von `minimap serve --remote` (remote-control/146, 147): dieselbe wie in der App, mit eigenem Server,
 * eigenem Gerätebestand und nur für die beim Start gewählten Projekte (`served.ts`).
 */
import type { ServedOrder, ServedProblem, ServedState } from '../../shared/agent-api/core-remote'
import type { ServeShare } from '../ports/served-share'
import type { NativeSessions } from '../sessions'
import type { ContextGate } from '../work-contexts'
import { remoteShares } from '../remote-control'
import { shareSources } from './share-sources'
import { servedSources } from './served'
import type { RemoteSources } from './sources'

/** `serving`: der Server am eigenen Port, mit eigenem Bestand und eigenem Zertifikat, nie die der App. */
export function serveShare(
  serving: NonNullable<RemoteSources['serving']>,
  sessions: NativeSessions,
  sources: RemoteSources,
  gate?: ContextGate
): ServeShare {
  const { devices, admin } = serving
  return async ({ projects, pair }) => {
    if (!devices || !admin) return { reason: 'remote-failed' }
    // Ein gewähltes Projekt, das inzwischen zu ist, fällt aus der Freigabe, bis es wieder aufgeht.
    const open = () => projects.filter((path) => sources.ownerOf(path) !== undefined)
    const parts = shareSources(sessions, servedSources(sources, serving, open), gate)
    const shares = remoteShares(parts)
    const end = () => {
      shares.dispose()
      parts.dispose()
    }
    // „Alles erlauben“ gilt am Server nie (E329): Es ruht, solange er läuft.
    sessions.withholdAllowances()
    const begun = await shares.begin()
    if ('reason' in begun) {
      sources.log.warn('serve.remote', { reason: begun.reason })
      end()
      return { reason: 'remote-failed' }
    }
    if (pair) await shares.change({ enabled: true, invite: true }, admin)

    const state = (): ServedState | undefined => {
      const now = shares.inspect()
      if ('reason' in now) return undefined
      const listed = devices.list().map(({ id, name, control, start }) => ({ id, name, answer: control, start }))
      const { fingerprint } = now.details
      return { url: now.url, fingerprint, ...(now.code && { code: now.code }), devices: listed }
    }
    const order = async (order: ServedOrder): Promise<ServedProblem | undefined> => {
      const now = state()
      if (!now) return 'closed'
      if (order.do === 'show') return undefined
      if (order.do === 'pair') return problemOf(await shares.change({ enabled: true, invite: true }, admin))
      if (!now.devices.some(({ id }) => id === order.device)) return 'gone'
      const on = order.do === 'allow'
      const rights = order.do === 'remove' ? {} : order.right === 'answer' ? { control: on } : { start: on }
      return problemOf(await shares.change({ enabled: true, device: order.device, ...rights }, admin))
    }
    return {
      ...{ state, order },
      watch: (changed) => ({ dispose: devices.onChange(changed) }),
      /** Danach kann nur noch ein Fenster antworten: Alles Übrige lehnt Minimap ab, damit der Lauf und der Kern enden. */
      dispose() {
        end()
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
