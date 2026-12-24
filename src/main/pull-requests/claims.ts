/**
 * Die Ansprüche dieses Rechners auf Pull Requests (workflows/85, ADR 0052). Vor dem Start eines Autopiloten setzt `take` die
 * Markierung auf GitHub; hält sie schon ein anderer Rechner, startet nichts. Der eigene Anspruch ist der mit derselben
 * Kennung, die Bezeichnung zählt nicht. Einen fremden nimmt Minimap nie von selbst, nur ein Mensch gibt ihn frei
 * (`release`).
 *
 * Gelesen werden alle Ansprüche einmal je Durchgang des regelmäßigen Lesens (`refresh`). Was dabei oder bei `take` gegen
 * einen Start spricht, gilt bis zum nächsten Durchgang: Ein wartendes Vorkommnis fragt GitHub nicht in jedem Takt.
 */
import type { AbsolutePath } from '../../shared/brands'
import type { MachineLabel } from '../../shared/costs/team-snapshot'
import type { ClaimReason, ClaimRelease, ClaimTarget, PullClaim } from '../../shared/pull-request-claim'
import type {
  ClaimRemote,
  ClaimReply,
  ClaimsReading,
  PullRequestClaims,
  RemoteClaim
} from '../ports/pull-request-claims'

const DAY = 24 * 60 * 60_000
/** So lange bleibt der Anspruch auf einen geschlossenen Pull Request, damit niemand dieselbe Retro noch einmal startet. */
export const CLAIM_KEPT = 30 * DAY

interface Parts {
  remote(root: AbsolutePath): Promise<ClaimReply<ClaimRemote>>
  /** Dieser Rechner; `undefined`, solange seine Kennung nicht gespeichert ist: Nach einem Neustart wäre er ein anderer. */
  machine(): MachineLabel | undefined
  now?(): number
}

interface Known extends ClaimsReading {
  claims: PullClaim[]
  problems: Map<number, ClaimReason>
}

export function createPullRequestClaims({ remote, machine, now = Date.now }: Parts) {
  const known = new Map<AbsolutePath, Known>()

  function stateOf(root: AbsolutePath): Known {
    const state = known.get(root) ?? { claims: [], problems: new Map() }
    known.set(root, state)
    return state
  }

  function viewsOf(claims: readonly RemoteClaim[]): PullClaim[] {
    const me = machine()?.machineId
    return claims.map(({ number, tag, content }) => {
      const own = !!content && content.machineId === me
      return { number, tag, machine: content?.machine ?? null, since: content?.at ?? null, own }
    })
  }

  /** Merkt sich, was für diesen Pull Request jetzt gilt. */
  function remember(root: AbsolutePath, number: number, found: RemoteClaim | undefined): PullClaim | undefined {
    const state = stateOf(root)
    const [claim] = viewsOf(found ? [found] : [])
    state.claims = [...state.claims.filter((entry) => entry.number !== number), ...(claim ? [claim] : [])]
    state.problems.delete(number)
    return claim
  }

  async function using<T>(
    root: AbsolutePath,
    work: (store: ClaimRemote) => Promise<ClaimReply<T>>
  ): Promise<ClaimReply<T>> {
    try {
      const store = await remote(root)
      return 'reason' in store ? store : await work(store.value)
    } catch {
      return { reason: 'unavailable' }
    }
  }

  /** Wie `using`, aber nur im gezeigten Repository: Dieselbe Nummer meint in einem anderen einen anderen Pull Request. */
  const at = <T>(root: AbsolutePath, repository: string, work: (store: ClaimRemote) => Promise<ClaimReply<T>>) =>
    using(root, async (store) =>
      store.repository.toLowerCase() === repository.toLowerCase() ? work(store) : { reason: 'no-repository' as const }
    )

  /** Der Anspruch, der nach diesem Versuch auf GitHub steht: der eigene oder ein fremder. */
  async function acquire(store: ClaimRemote, number: number): Promise<ClaimReply<RemoteClaim>> {
    const me = machine()
    if (!me) return { reason: 'unavailable' }
    const before = await store.read(number)
    if ('reason' in before) return before
    if (before.value) return { value: before.value }
    const made = await store.create(number, { machineId: me.machineId, machine: me.label, at: now() })
    if ('value' in made) return made
    const { reason } = made
    // Ein anderer war schneller, oder die Antwort blieb aus: Dann sagt nur ein neues Lesen, wer ihn hat.
    if (reason !== 'exists' && reason !== 'offline' && reason !== 'unavailable') return { reason }
    const after = await store.read(number)
    if ('reason' in after) return after
    if (after.value) return { value: after.value }
    return { reason: reason === 'exists' ? 'unavailable' : reason }
  }

  async function take(root: AbsolutePath, number: number): Promise<boolean> {
    const reply = await using(root, (store) => acquire(store, number))
    if ('value' in reply) return !!remember(root, number, reply.value)?.own
    const state = stateOf(root)
    // `unavailable` kann an diesem einen liegen, jeder andere Grund gilt für alle.
    if (reply.reason === 'unavailable') state.problems.set(number, reply.reason)
    else state.problem = reply.reason
    return false
  }

  /** Liest alle Ansprüche neu; scheitert es, bleiben die bekannten, und bis zum nächsten Durchgang startet nichts. */
  async function refresh(root: AbsolutePath): Promise<void> {
    const reply = await using(root, (store) => store.list())
    const claims = 'value' in reply ? viewsOf(reply.value) : stateOf(root).claims
    known.set(root, { claims, problems: new Map(), ...('reason' in reply && { problem: reply.reason }) })
  }

  /** Der Anspruch eines Pull Requests, frisch gelesen für seine Ansicht. */
  async function read(root: AbsolutePath, { repository, number }: ClaimTarget): Promise<ClaimReply<PullClaim | null>> {
    const reply = await at(root, repository, (store) => store.read(number))
    if ('reason' in reply) return reply
    return { value: remember(root, number, reply.value) ?? null }
  }

  /**
   * Löscht die Markierung, die der Mensch vor sich hatte, auch eine fremde; `stale`, wenn dort inzwischen eine andere oder
   * keine steht. GitHub kennt kein Löschen mit Bedingung: Zwischen Lesen und Löschen bleibt ein Augenblick.
   */
  async function release(
    root: AbsolutePath,
    { repository, number, tag }: ClaimRelease
  ): Promise<{ value: null } | { reason: ClaimReason | 'stale' }> {
    const reply = await at(root, repository, async (store) => {
      const found = await store.read(number)
      if ('reason' in found) return found
      if (found.value?.tag !== tag) return { value: { stale: true, claim: found.value } }
      const removed = await store.remove(number)
      return 'reason' in removed ? removed : { value: { stale: false, claim: undefined } }
    })
    if ('reason' in reply) return reply
    const { stale, claim } = reply.value
    remember(root, number, claim)
    return stale ? { reason: 'stale' } : { value: null }
  }

  /** Ob dieser eigene Anspruch weg kann: Der Pull Request ist seit `CLAIM_KEPT` geschlossen. */
  async function expired(root: AbsolutePath, { number, since }: PullClaim): Promise<boolean> {
    // Ein jüngerer Anspruch zählt noch nicht; so kostet das Aufräumen meist keine Anfrage.
    if (since === null || now() - since < CLAIM_KEPT) return false
    const closed = await using(root, (store) => store.closedAt(number))
    return 'value' in closed && closed.value !== null && now() - closed.value > CLAIM_KEPT
  }

  /** Gibt eigene Ansprüche auf längst geschlossene Pull Requests frei, solange `wanted` gilt; nie einen fremden. */
  async function tidy(root: AbsolutePath, wanted: () => boolean): Promise<void> {
    const store = await using(root, async (value) => ({ value }))
    if ('reason' in store) return
    const { repository } = store.value
    for (const claim of stateOf(root).claims.filter(({ own }) => own)) {
      if (!wanted()) return
      if (await expired(root, claim)) await release(root, { repository, number: claim.number, tag: claim.tag })
    }
  }

  const port: PullRequestClaims = { latest: (root) => known.get(root), take }
  return { port, refresh, read, release, tidy }
}
