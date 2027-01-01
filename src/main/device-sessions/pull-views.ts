/**
 * Die Einzelheiten eines geöffneten Pull Requests (remote-control/214): erst sofort, was der Rechner hat, dann der volle
 * Stand. Was die Plattform zuletzt nannte, bleibt je Pull Request im Speicher und gilt nur für denselben Commit.
 */
import type { AbsolutePath } from '../../shared/brands'
import { shortMemory } from '../../shared/util/short-memory'
import { untilAborted } from '../../shared/util/until-aborted'
import type { PullViews } from './sources'

type Read = Awaited<ReturnType<PullViews['read']>>
type Opened = Extract<Read, { value: unknown }>['value']
type Content = Awaited<ReturnType<PullViews['content']>>
type Current = Extract<Content, { value: unknown }>['value']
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

/** Tickets, Titel und Beschreibung vom Rechner, der Rest aus `before`: Ein älterer Stand ersetzt nie den neueren (531). */
function withContent({ view: before }: Opened, { glance, view, recorded }: Current): Opened {
  if (!recorded) return { glance, view: { ...before, tickets: view.tickets } }
  const { descriptionCut: _cut, ...rest } = before
  return { glance, view: { ...rest, ...view } }
}

const isWhole = ({ view }: Opened): boolean => !view.problem && !!view.checks && !!view.comments

/** Endet die letzte Geräteanfrage vor der Antwort, bricht auch der Netzabruf ab. Ein späterer Versuch fragt dann neu. */
function sharedReads(now: () => number) {
  interface Demand {
    work: Promise<Read>
    controller: AbortController
    readers: number
    until: number
  }
  const reads = new Map<string, Demand>()
  function begin(key: string, load: (signal: AbortSignal) => Promise<Read>): Demand {
    const controller = new AbortController()
    const work = load(controller.signal).catch(() => unavailable)
    const demand: Demand = { work, controller, readers: 0, until: Infinity }
    reads.set(key, demand)
    void work.then((read) => {
      const problem = 'value' in read ? read.value.view.problem : read.reason
      demand.until = now() + (problem ? PROBLEM_FRESH_MS : FRESH_MS)
    })
    return demand
  }
  return async (key: string, signal: AbortSignal, load: (signal: AbortSignal) => Promise<Read>) => {
    if (signal.aborted) return
    for (const [id, { until }] of reads) if (now() >= until) reads.delete(id)
    const demand = reads.get(key) ?? begin(key, load)
    demand.readers++
    try {
      return await untilAborted<Read | undefined>(demand.work, signal, undefined)
    } finally {
      if (--demand.readers === 0 && demand.until === Infinity) {
        reads.delete(key)
        demand.controller.abort()
      }
    }
  }
}

export function pullViews(now: () => number) {
  const full = sharedReads(now)
  /** Mit dem Vergleich in Git; die Tickets darin erneuert `content`. */
  const local = shortMemory<Read>((read) => ('value' in read ? FRESH_MS : PROBLEM_FRESH_MS), now)
  const freshContents = () => shortMemory<Content>(() => PROBLEM_FRESH_MS, now)
  let contents = freshContents()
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

  /** Was gerade auf dem Rechner steht. */
  const contentOf = (offer: PullViews, { root, pull: id }: Target): Promise<Content> =>
    contents(keyOf({ root, pull: id }), () => offer.content({ root, id }).catch(() => unavailable))
  /** `shown` mit diesem Inhalt; ließ er sich nicht lesen, bleibt der alte. `missing`: Es gibt ihn nicht mehr. */
  function joined(shown: Shown, content: Content): Shown | { reason: 'missing' } {
    if ('value' in content) return { ...shown, value: withContent(shown.value, content.value) }
    return content.reason === 'missing' ? { reason: 'missing' } : shown
  }

  const keyOf = ({ root, pull }: Target): string => JSON.stringify([root, pull])

  return {
    /** Tickets, Titel und Beschreibung liest die nächste Frage neu; was die Plattform nannte, bleibt gemerkt. */
    renew: () => void (contents = freshContents()),
    /** Der volle Stand; fragt die Plattform. */
    async full(
      offer: PullViews,
      target: Target,
      signal: AbortSignal
    ): Promise<Shown | Extract<Read, { reason: unknown }> | undefined> {
      const key = keyOf(target)
      const { root, pull: id } = target
      const read = await full(key, signal, async (shared) => {
        const fresh = await offer.read({ root, id, signal: shared }).catch(() => unavailable)
        if ('value' in fresh && isWhole(fresh.value)) keep(key, fresh.value)
        return fresh
      })
      if (!read || 'reason' in read) return read
      return joined(withKept(key, read.value), await contentOf(offer, target))
    },
    /** Ohne auf die Plattform zu warten: ihr letzter Stand, sonst der aus Git, immer mit den Tickets von jetzt. */
    async atOnce(offer: PullViews, target: Target): Promise<Shown | Extract<Read, { reason: unknown }>> {
      const key = keyOf(target)
      const { root, pull: id } = target
      const content = contentOf(offer, target)
      const last = kept.get(key)
      if (last)
        return joined(now() - last.at < FRESH_MS ? { value: last.value } : { ...last, pending: true }, await content)
      const read = await local(key, () =>
        offer.read({ root, id, local: true, signal: new AbortController().signal }).catch(() => unavailable)
      )
      if (!('value' in read)) return read
      const { platform } = read.value.glance
      return joined({ value: read.value, ...(platform && { pending: true as const }) }, await content)
    }
  }
}
