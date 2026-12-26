/**
 * Was vom Notstopp noch kein Journal trägt (agent-inbox/67). Betroffen ist im Augenblick des Klicks jeder Ordner, den die
 * Zustellung kennt, und jeder, dessen Abo noch auf seinen Stamm wartet, etwa während eines Commits. Der Eintrag steht in
 * den Daten der App unter dem Stamm, bei einem Worktree also unter dem Hauptordner, und endet, sobald das Journal dort
 * die Pause trägt.
 *
 * - **Kein Ordner beginnt zu früh:** Bevor ein Journal zum ersten Mal arbeitet, wartet es auf `settle` und fragt `isHeld`.
 *   Das gilt auf jedem Weg zu einem Abo, auch ohne `follow`.
 * - **`ok` heißt gespeichert:** Steht ein Stamm nicht fest oder scheitert das Schreiben, ist das Ergebnis `false`. In diesem
 *   Lauf gilt der Notstopp trotzdem; der Ordner wird beim nächsten Öffnen noch einmal gesucht.
 */
import type { AbsolutePath } from '../../shared/brands'
import type { InboxResult } from '../ports/inbox-host'
import type { InboxProfile } from '../ports/inbox-profile'

export interface StopParts {
  /** Ohne Ablage gilt ein Eintrag nur in diesem Lauf. */
  stops?: Pick<InboxProfile, 'stopped' | 'setStopped'>
  /** Der Stamm zu einem Ordner, auch während eines Commits. */
  place?(context: AbsolutePath): Promise<InboxResult<AbsolutePath>>
}

/** `stopOpen` hält einen Ordner an, dessen Journal schon arbeitet, und sagt, ob es einer war. */
export function createDeliveryStops({ stops, place }: StopParts, stopOpen: (root: AbsolutePath) => boolean) {
  const held = new Set<AbsolutePath>()
  /** Ordner ohne bekannten Stamm, je mit den Stämmen, die derselbe Notstopp schon selbst anhielt. */
  const unplaced = new Map<AbsolutePath, ReadonlySet<AbsolutePath>>()
  let placing = Promise.resolve(true)

  /** Merkt den Notstopp für diesen Stamm; ob er auch einen Neustart übersteht. */
  function hold(root: AbsolutePath): boolean {
    held.add(root)
    return stops?.setStopped(root, true) ?? false
  }

  async function placeOne(context: AbsolutePath, known: ReadonlySet<AbsolutePath>): Promise<boolean> {
    const found = (await place?.(context).catch(() => undefined)) ?? { reason: 'unavailable' }
    if ('reason' in found && found.reason !== 'conflict') return false
    // Ein neuerer Notstopp sucht denselben Ordner selbst.
    if (unplaced.get(context) === known) unplaced.delete(context)
    // Bei `conflict` gibt es dort keine Inbox.
    if ('reason' in found || known.has(found.value)) return true
    return stopOpen(found.value) || hold(found.value)
  }

  /** Sucht die Stämme, die noch fehlen, eine Suche nach der anderen; ob jeder gefunden und gespeichert ist. */
  function settle(): Promise<boolean> {
    placing = placing.then(async () => {
      let all = true
      for (const [context, known] of [...unplaced]) all = (await placeOne(context, known)) && all
      return all
    })
    return placing
  }

  return {
    hold,
    settle,
    isHeld: (root: AbsolutePath): boolean => held.has(root) || (stops?.stopped(root) ?? false),
    /** Der Notstopp gilt auch dort, wo ein Abo noch wartet; `known` hält er selbst an. */
    holdWaiting(contexts: readonly AbsolutePath[], known: ReadonlySet<AbsolutePath>): Promise<boolean> {
      for (const context of contexts) unplaced.set(context, known)
      return settle()
    },
    /** Das Journal trägt die Pause, oder der Nutzer setzt fort. Scheitert es, käme der Eintrag beim nächsten Start wieder. */
    release(root: AbsolutePath): boolean {
      held.delete(root)
      return !stops?.stopped(root) || stops.setStopped(root, false)
    }
  }
}

export type DeliveryStops = ReturnType<typeof createDeliveryStops>
