/**
 * Bedient die eine Freigabe des Kerns vom Terminal aus (`minimap serve --remote`, remote-control/146, 369): Sie läuft aus
 * dem Grund `terminal`, bis die CLI endet. Endet sie, bleibt sie an, wenn sie auch in der App eingeschaltet ist.
 */
import type { ServedOrder, ServedProblem, ServedState } from '../../shared/agent-api/core-remote'
import type { ServeShare } from '../ports/served-share'
import type { DeviceAdmin, remoteShares } from '../remote-control'
import type { NativeSessions } from '../sessions'
import type { leftAllowances } from './left-allowances'
import type { RemoteSources } from './sources'

interface ServeShareParts {
  /** Dieselbe, die auch die Fenster bedienen. */
  shares: Pick<ReturnType<typeof remoteShares>, 'join' | 'leave' | 'change' | 'inspect' | 'onChange'>
  sessions: Pick<NativeSessions, 'leaveUnattended'>
  /** Erlaubnisse ohne Gerät, das sie noch geben dürfte (368). */
  allowances?: Pick<ReturnType<typeof leftAllowances>, 'list' | 'takeBack'> | undefined
  sources: Pick<RemoteSources, 'devices' | 'registry' | 'log'>
  /** Der Mensch am Terminal; er ändert Geräte wie der am Fenster. */
  admin: DeviceAdmin | undefined
}

export function serveShare({ shares, sessions, sources, admin, allowances }: ServeShareParts): ServeShare {
  const { devices, registry, log } = sources
  return async ({ pair }) => {
    if (!devices || !admin) return { reason: 'remote-failed' }
    const begun = await shares.join('terminal')
    if ('reason' in begun) {
      log.warn('serve.remote', { reason: begun.reason })
      shares.leave('terminal')
      // Ohne Server im Programm gibt es nichts zu beginnen.
      return { reason: begun.reason === 'unavailable' ? 'remote-unavailable' : 'remote-failed' }
    }
    if (pair) await shares.change({ enabled: true, invite: true }, admin)

    function state(): ServedState {
      const now = shares.inspect()
      const listed = devices!.list().map(({ id, name, control, start }) => ({ id, name, answer: control, start }))
      const left = allowances?.list() ?? []
      const known = { devices: listed, ...(left.length > 0 && { left }) }
      if ('reason' in now) return known
      const { url, by, code, details } = now
      return { open: { url, by, fingerprint: details.fingerprint, ...(code && { code }) }, ...known }
    }
    async function order(order: ServedOrder): Promise<ServedProblem | undefined> {
      switch (order.do) {
        case 'show':
          return undefined
        case 'on':
          return 'reason' in (await shares.join('terminal')) ? 'failed' : undefined
        case 'off':
          await shares.change({ enabled: false }, admin!)
          return undefined
        case 'pair':
          return 'reason' in (await shares.change({ enabled: true, invite: true }, admin!)) ? 'closed' : undefined
        case 'take-back':
          return !allowances || allowances.takeBack(order.session) ? undefined : 'not-saved'
        case 'remove':
          return manage(order.device, {})
        case 'allow':
        case 'forbid': {
          const on = order.do === 'allow'
          return manage(order.device, order.right === 'answer' ? { control: on } : { start: on })
        }
      }
    }
    /** Auch bei ausgeschalteter Freigabe: Die Geräte gehören dem Kern. */
    async function manage(device: string, rights: { control?: boolean; start?: boolean }) {
      if (!devices!.list().some(({ id }) => id === device)) return 'gone'
      return problemOf(await shares.change({ enabled: true, device, ...rights }, admin!))
    }
    return {
      ...{ state, order },
      watch(changed) {
        const stops = [devices.onChange(changed), shares.onChange(changed)]
        return { dispose: () => stops.forEach((stop) => stop()) }
      },
      dispose() {
        shares.leave('terminal')
        // Ab jetzt antwortet ein Fenster oder, solange die App freigibt, ein Handy mit dem Recht dazu. Wo beides fehlt,
        // lehnt Minimap ab, damit der Lauf und der Kern enden.
        const shown = () => registry.environmentPages().filter(({ page }) => !page.isClosed())
        const byPhone = () => !('reason' in shares.inspect()) && devices.list().some(({ control }) => control)
        const attended = (root: string) => byPhone() || shown().some(({ environment }) => environment.path === root)
        const leave = () => sessions.leaveUnattended(attended)
        leave()
        shares.onChange(leave)
        devices.onChange(leave)
      }
    }
  }
}

function problemOf(reply: object): ServedProblem | undefined {
  // `off` sagt nur, dass die Freigabe aus ist; die Änderung am Gerät gilt trotzdem.
  if (!('reason' in reply) || reply.reason === 'off') return undefined
  return reply.reason === 'right-not-granted' ? 'not-granted' : 'not-saved'
}
