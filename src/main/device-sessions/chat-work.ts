/**
 * Der Arbeitsstand, in den ein Chat schreibt (remote-control/237): der Pull Request seines Branches, auch ein gemergter oder
 * geschlossener. Gelesen wird nur, was auf dem Rechner steht; auf die Plattform wartet niemand.
 */
import type { RemoteAbout } from '../../shared/remote/about'
import type { remotePulls } from './pulls'
import type { PullSessions } from './sources'
import type { RemoteTarget } from './visible-sessions'

interface WorkParts {
  source: () => PullSessions | undefined
  pulls: Pick<ReturnType<typeof remotePulls>, 'rowsIn' | 'pastIn'>
}
type Known = Extract<Awaited<ReturnType<PullSessions['known']>>, { value: unknown }>['value'][number]

/**
 * Liegt der Chat in einem Worktree, zählt nur dessen Branch: Eine Verknüpfung kann noch zum vorigen gehören. Ein Gespräch
 * im Hauptordner gehört nicht zu dem, dessen Branch dort gerade ausgecheckt ist, sondern nur zu einem verknüpften.
 */
function belongs({ session }: RemoteTarget, branch: string | undefined): (one: Known) => boolean {
  const ids: string[] = [session.id, ...(session.replaces ?? [])]
  const loose = session.kind === 'native' && !session.worktree
  if (loose || branch === undefined) return ({ sessions }) => sessions.some((id) => ids.includes(id))
  // Der Branch eines Forks heißt hier nur zufällig gleich.
  return (one) => one.branch === branch && !one.fork
}

/** Ein offener geht vor, sonst gilt der jüngste. */
const later = (one: Known, other: Known): number =>
  Number(other.state === 'open') - Number(one.state === 'open') ||
  (other.number ?? Infinity) - (one.number ?? Infinity) ||
  0

export function chatWork({ source, pulls }: WorkParts) {
  /** Leer: Es gibt keinen. `undefined`: Das ist gerade nicht bekannt. */
  return async (target: RemoteTarget, branch: string | undefined): Promise<RemoteAbout['work']> => {
    const { environment, open } = target
    const known = open ? await source()?.known({ root: environment.path }) : undefined
    if (!known || 'reason' in known) return undefined
    const [found] = known.value.filter(belongs(target, branch)).sort(later)
    if (!found) return {}
    const row = found.state === 'open' ? (await pulls.rowsIn(environment)).get(found.id) : undefined
    const pull = row ?? (await pulls.pastIn(environment, found))
    if (!pull) return undefined
    return { pull, ...(found.state !== 'open' && { state: found.state }) }
  }
}
