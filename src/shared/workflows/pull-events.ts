/**
 * Bei welchen Ereignissen ein Workflow den Commit eines Pull Requests prüft, nach Wahl eines Menschen (checks/05): Sie steht
 * an der Aktivierung, die Datei bleibt, wie sie ist. Es geht, wo ein Workflow genau den Commit des Ereignisses prüft
 * (`pullCommit`) oder keinen eigenen Auslöser hat. Rein.
 */
import * as v from 'valibot'
import { coreEventEntry, type CoreEventName } from '../contract/events'
import { sameJson } from '../interactions/canonical-json'
import { carriesPull } from './trigger-events'
import { triggerSchema, type Trigger } from './triggers'

/** Die Ereignisse, bei denen er so startet; ohne Wert hört der Auslöser auf etwas anderes. */
export function pullEventsOf(trigger: Trigger): string[] | undefined {
  return trigger.kind === 'event' && trigger.pullCommit ? [trigger.event, ...(trigger.also ?? [])] : undefined
}

/** Derselbe Auslöser für diese Ereignisse; ohne Wert geht das bei ihm nicht. */
export function onPullEvents(trigger: Trigger, events: readonly CoreEventName[]): Trigger | undefined {
  if (trigger.kind !== 'manual' && !pullEventsOf(trigger)) return undefined
  if (events.some((name) => !carriesPull(name) || coreEventEntry(name).merged)) return undefined
  const [event, ...also] = new Set(events)
  const { also: _, ...kept } = { also: undefined, ...trigger }
  const parsed = v.safeParse(triggerSchema, {
    ...kept,
    ...{ kind: 'event', event, pullCommit: true },
    ...(also.length && { also })
  })
  return parsed.success ? parsed.output : undefined
}

/** Ob `next` derselbe Auslöser ist und mindestens auf alles hört, worauf `before` hörte: Was wartet, gilt dann weiter. */
export function keepsPullEvents(before: Trigger, next: Trigger): boolean {
  if (sameJson(before, next)) return true
  const [known, now] = [pullEventsOf(before), pullEventsOf(next)]
  if (!known || !now || known.some((name) => !now.includes(name))) return false
  return sameJson({ ...before, event: '', also: [] }, { ...next, event: '', also: [] })
}
