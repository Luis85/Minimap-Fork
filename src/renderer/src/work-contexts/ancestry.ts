/**
 * Woraus die Entwürfe eines Fensters hervorgingen und in welcher Folge (native-agent-sessions/105, 118), rein und ohne Store.
 * Weder die ID genügt (in ihrer Zeile kann die Fassung eines anderen Fensters stehen) noch, dass ein Entwurf jünger ist: Auch
 * eine ältere Zeile lässt sich weiter bearbeiten.
 */
import type { LocalDraft } from './draft'

/** Ein Entwurf in der Kette seiner Vorgänger; derselbe Inhalt, neu geöffnet, ist derselbe. */
interface Ancestry {
  from?: Ancestry | undefined
  /** Der Rest nach einer Bestätigung: Was ihm gegenüber `from` fehlt, ist bestätigt, nicht entfernt. */
  isRest?: boolean
  /** Ein beim selben Abgleich entstandener Rest einer früheren Klickfassung (120). */
  earlier?: Ancestry | undefined
}

export function createAncestry() {
  /** Die Folge der Entwürfe dieses Fensters: Eine Bestätigung nimmt nie eine Zeile mit, in der schon Späteres steht. */
  const order = new WeakMap<LocalDraft, number>()
  let changes = 0
  const lineage = new WeakMap<LocalDraft, Ancestry>()
  return {
    /** Merkt `draft` als jüngsten; mit `from` geht er aus diesem hervor, sonst steht er für sich. */
    inOrder(draft: LocalDraft, from?: LocalDraft): LocalDraft {
      order.set(draft, ++changes)
      lineage.set(draft, { from: from && lineage.get(from) })
      return draft
    },
    /** `draft` ist der Rest, der nach einer Bestätigung von `from` blieb. */
    asRest(draft: LocalDraft, from: LocalDraft, earlier?: LocalDraft) {
      // Eine noch wartende Klickfassung bleibt vor jeder erst danach gesicherten Eingabe.
      if (!order.has(draft)) order.set(draft, order.get(from) ?? 0)
      lineage.set(draft, { from: lineage.get(from), isRest: true, earlier: earlier && lineage.get(earlier) })
    },
    /** `draft` ist derselbe wie `own`, nur neu geöffnet. */
    asSame(draft: LocalDraft, own: LocalDraft) {
      order.set(draft, order.get(own) ?? 0)
      lineage.set(draft, lineage.get(own) ?? {})
    },
    /** Entstand `one` nicht später als `other`? */
    isUpTo: (one: LocalDraft, other: LocalDraft) => (order.get(one) ?? 0) <= (order.get(other) ?? 0),
    /**
     * Ist `now` der Entwurf `draft` selbst oder ging aus ihm hervor? `edited`: nur durch Bearbeiten, nicht als Rest nach
     * einer Bestätigung; allein dann hat der Nutzer entfernt, was ihm gegenüber `draft` fehlt.
     */
    isFrom(now: LocalDraft, draft: LocalDraft, edited = false): boolean {
      const wanted = lineage.get(draft)
      for (let one = lineage.get(now); one; one = edited && one.isRest ? undefined : one.from)
        for (let step: Ancestry | undefined = one; step; step = step.earlier) if (step === wanted) return true
      return false
    }
  }
}
