/**
 * Die Einzelheiten eines geöffneten Pull Requests (remote-control/214): erst sofort, was der Rechner hat, dann der volle
 * Stand. Was die Plattform zuletzt nannte, bleibt je Pull Request im Speicher und gilt nur für denselben Commit.
 */
import type { AbsolutePath } from '../../shared/brands'
import { shortMemory } from '../../shared/util/short-memory'
import type { PullViews } from './sources'

type Read = Awaited<ReturnType<PullViews['read']>>
type Opened = Extract<Read, { value: unknown }>['value']
/** Ein Pull Request nach seiner Kennung auf dem Rechner. */
interface Target {
  root: AbsolutePath
  pull: string
}
/** `at`: von wann der gemerkte Teil ist. `pending`: Der volle Stand kann mehr nennen. */
interface Shown {
  value: Opened
  at?: number
  pending?: true
}

const unavailable = { reason: 'unavailable' } as const
/** Einzelheiten kosten mehrere Aufrufe bei der Plattform. */
const FRESH_MS = 30_000
/** Kurz, damit ein neuer Versuch wirklich neu fragt, und lang genug, dass ein wartendes Handy die Antwort noch abholt. */
const PROBLEM_FRESH_MS = 3_000
/** So viele Pull Requests bleiben im Speicher. */
const MOST = 30

const isWhole = ({ view }: Opened): boolean => !view.problem && !!view.checks && !!view.comments

export function pullViews(now: () => number) {
  const full = shortMemory<Read>((read) => {
    const problem = 'value' in read ? read.value.view.problem : read.reason
    return !problem || problem === 'differs' ? FRESH_MS : PROBLEM_FRESH_MS
  }, now)
  const local = shortMemory<Read>(() => PROBLEM_FRESH_MS, now)
  const kept = new Map<string, { value: Opened; at: number }>()

  function keep(key: string, value: Opened): void {
    kept.delete(key)
    kept.set(key, { value, at: now() })
    const [oldest] = kept.keys()
    if (kept.size > MOST && oldest !== undefined) kept.delete(oldest)
  }

  /** Fehlt etwas von der Plattform, steht dort der letzte Stand desselben Commits. */
  function withKept(key: string, value: Opened): Shown {
    const last = kept.get(key)
    const { checks, comments, head } = value.view
    if (!last || !head || last.value.view.head !== head || (checks && comments)) return { value }
    const { checks: oldChecks, comments: oldComments } = last.value.view
    const view = {
      ...value.view,
      ...(!checks && oldChecks && { checks: oldChecks }),
      ...(!comments && oldComments && { comments: oldComments })
    }
    return { value: { ...value, view }, at: last.at }
  }

  const keyOf = ({ root, pull }: Target): string => JSON.stringify([root, pull])

  return {
    /** Der volle Stand; fragt die Plattform. */
    async full(offer: PullViews, target: Target): Promise<Shown | Extract<Read, { reason: unknown }>> {
      const key = keyOf(target)
      const { root, pull: id } = target
      const read = await full(key, async () => {
        const fresh = await offer.read({ root, id }).catch(() => unavailable)
        if ('value' in fresh && isWhole(fresh.value)) keep(key, fresh.value)
        return fresh
      })
      return 'value' in read ? withKept(key, read.value) : read
    },
    /** Ohne auf die Plattform zu warten: der letzte Stand, sonst der aus Git. */
    async atOnce(offer: PullViews, target: Target): Promise<Shown | Extract<Read, { reason: unknown }>> {
      const key = keyOf(target)
      const { root, pull: id } = target
      const last = kept.get(key)
      if (last) return now() - last.at < FRESH_MS ? { value: last.value } : { ...last, pending: true }
      const read = await local(key, () => offer.read({ root, id, local: true }).catch(() => unavailable))
      if (!('value' in read)) return read
      return { value: read.value, ...(read.value.glance.platform && { pending: true as const }) }
    }
  }
}
