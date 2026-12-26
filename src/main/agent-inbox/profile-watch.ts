/**
 * Welche Kennungen ein Profil des Projekts belegt, für alle, die nicht selbst scannen (G2, AG1). Zum bekannten Stand
 * gehört neben dem letzten Scan auch, was jemand beim Nachsehen auf der Platte fand und weitergab (`seen`): Sonst
 * meldet niemand, dass ein Profil wieder verschwand, das nur ein Weckruf sah und kein Scan.
 */
import type { InboxSnapshot } from '../../shared/agent-inbox/model'
import { ownsProfile } from './scan'

type Scanned = Pick<InboxSnapshot, 'profiles' | 'diagnostics'>

/** Ein unlesbares Profil nennt nur seine Diagnose. */
const takenBy = ({ profiles, diagnostics }: Scanned): string =>
  JSON.stringify([
    profiles.map(({ id }) => id),
    diagnostics.flatMap((one) => (one.kind === 'profile' ? one.entry : []))
  ])

/** `told`: Der Stand ist jetzt bekannt oder anders als das, was zuletzt jemand wusste. */
export function createProfileWatch(told: () => void) {
  let last: Scanned | undefined
  /** Je Kennung, ob es beim letzten Nachsehen ein Profil gab. */
  const seen = new Map<string, boolean>()
  const deviates = (scan: Scanned) => [...seen].some(([id, there]) => ownsProfile(scan, id) !== there)

  return {
    scanned(scan: Scanned): void {
      const news = !last || takenBy(last) !== takenBy(scan) || deviates(scan)
      last = scan
      if (news) told()
    },
    /** `true`: Das ist neu und weicht vom letzten Scan ab. Dann sagt erst ein neuer, ob es noch gilt. */
    seen(id: string, there: boolean): boolean {
      if (seen.get(id) === there) return false
      seen.set(id, there)
      return !!last && ownsProfile(last, id) !== there
    }
  }
}
