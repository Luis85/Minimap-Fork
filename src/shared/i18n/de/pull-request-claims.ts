import type { ClaimReason } from '../../pull-request-claim'

/** Die Texte zum Anspruch eines Rechners auf einen Pull Request (workflows/85), in seiner Ansicht und bei den Autopiloten. */
export interface PullRequestClaimTexts {
  readonly title: string
  readonly own: string
  readonly unknown: string
  /** Mitten in der Zeile eines Autopiloten. */
  readonly claimedBy: (machine: string) => string
  readonly claimedByUnknown: string
  /** Der Rechner beansprucht schon so viele, wie die Einstellung erlaubt. */
  readonly limit: string
  readonly release: string
  /** Die Rückfrage vor dem Freigeben. */
  readonly question: (pull: number) => string
  readonly stale: string
  readonly reasons: Readonly<Record<ClaimReason, string>>
}

export const pullRequestClaims: PullRequestClaimTexts = {
  title: 'Beansprucht von',
  own: 'dieser Rechner',
  unknown: 'unbekannter Rechner',
  claimedBy: (machine) => `beansprucht von ${machine}`,
  limit: 'kein Platz frei',
  claimedByUnknown: 'beansprucht von unbekanntem Rechner',
  release: 'Freigeben',
  question: (pull) => `Anspruch auf PR ${pull} freigeben?`,
  stale: 'Der Anspruch hat sich geändert',
  reasons: {
    offline: 'offline',
    'signed-out': 'nicht angemeldet',
    'rate-limit': 'Anfragegrenze erreicht',
    'no-repository': 'kein Repository',
    unavailable: 'nicht erreichbar',
    forbidden: 'kein Schreibrecht'
  }
}
