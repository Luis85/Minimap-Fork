/**
 * Welche Kennungen ein Profil des Projekts belegt, für alle, die nicht selbst scannen (G2, AG1). Zum bekannten Stand
 * gehört neben dem letzten Scan auch, was jemand beim Nachsehen auf der Platte fand und weitergab (`seen`): Sonst
 * meldet niemand, dass ein Profil wieder verschwand, das nur ein Weckruf sah und kein Scan.
 *
 * Wer eines sah, ruht seinetwegen. Darum meldet es sein Verschwinden, sobald irgendwer keins mehr findet, etwa die
 * Übersicht, und solange das Gesehene vom letzten Scan abweicht, folgen weitere Scans, in wachsenden Abständen.
 */
import type { InboxSnapshot } from '../../shared/agent-inbox/model'
import { createEndlessRetry } from '../../shared/util/retry'
import { ownsProfile } from './scan'

type Scanned = Pick<InboxSnapshot, 'profiles' | 'diagnostics'>

/** Ein unlesbares Profil nennt nur seine Diagnose. */
const takenBy = ({ profiles, diagnostics }: Scanned): string =>
  JSON.stringify([
    profiles.map(({ id }) => id),
    diagnostics.flatMap((one) => (one.kind === 'profile' ? one.entry : []))
  ])

/** `told`: Der Stand ist jetzt bekannt oder anders als das, was zuletzt jemand wusste. `scan` bestellt einen neuen Scan. */
export function createProfileWatch(told: () => void, scan: () => void) {
  let last: Scanned | undefined
  /** Je Kennung, ob es beim letzten Nachsehen ein Profil gab. */
  const seen = new Map<string, boolean>()
  const retry = createEndlessRetry(scan)
  const deviates = (from: Scanned) => [...seen].some(([id, there]) => ownsProfile(from, id) !== there)

  return {
    scanned(next: Scanned): void {
      const other = deviates(next)
      const news = !last || takenBy(last) !== takenBy(next) || other
      last = next
      if (!other) retry.stop()
      if (news) told()
    },
    /** Jemand sah auf der Platte nach; weicht das vom letzten Scan ab, sagt erst ein neuer, ob es noch gilt. */
    seen(id: string, there: boolean): void {
      const before = seen.get(id)
      seen.set(id, there)
      if (!last || !deviates(last)) retry.stop()
      else if (before === there) retry.later()
      else scan()
      if (before && !there) told()
    },
    stop: retry.stop
  }
}
