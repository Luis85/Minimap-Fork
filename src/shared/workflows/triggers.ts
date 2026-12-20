import * as v from 'valibot'
import { relativePath } from '../workflow/paths'
import { ticketLocation } from '../workflow/markdown'
import type { WorkflowDefinition } from './model'

const owner = v.optional(v.pipe(v.string(), v.regex(/^human:[a-z0-9-]+$/)))
const path = v.pipe(
  v.string(),
  v.maxLength(4096),
  v.check((value) => !!value && relativePath(value) === value)
)
const minutes = v.pipe(v.number(), v.safeInteger(), v.minValue(1), v.maxValue(525600))
const limit = v.pipe(v.number(), v.safeInteger(), v.minValue(1), v.maxValue(100))
const schedule = v.strictObject({
  kind: v.literal('schedule'),
  owner,
  minutes,
  limit,
  missed: v.picklist(['skip', 'latest', 'bounded', 'ask'])
})
const events = [
  v.strictObject({ kind: v.literal('file'), owner, path }),
  v.strictObject({
    kind: v.literal('ticket'),
    owner,
    path: v.pipe(
      path,
      v.check((value) => !!ticketLocation(value))
    )
  }),
  v.strictObject({
    kind: v.literal('feature'),
    owner,
    path: v.pipe(
      path,
      v.check((value) => value.endsWith('/spec.md'))
    )
  }),
  v.strictObject({ kind: v.literal('git'), owner })
]
export type WatchedEvent = v.InferOutput<(typeof events)[number]>
export const triggerSchema = v.variant('kind', [
  ...events,
  v.strictObject({ kind: v.literal('manual'), owner }),
  schedule,
  v.strictObject({ kind: v.literal('completion'), owner, workflowId: v.pipe(v.string(), v.regex(/^\S+$/)) })
])
/**
 * Warten auf eine benannte Entscheidung der Interaktionsseiten (agent-driven-interactions/22, Q47): `interactionId`
 * fest oder als `{{knoten.feld}}` aus einem früheren Schritt; frei gibt nur eine Antwort mit einer der Optionen
 * `approve` im Feld `field` (Vorgabe `optionId`), mit `version` nur auf dieser Fassung.
 */
const decisionWait = v.strictObject({
  kind: v.literal('decision'),
  interactionId: v.pipe(v.string(), v.trim(), v.nonEmpty(), v.maxLength(200)),
  field: v.optional(v.pipe(v.string(), v.regex(/^[a-zA-Z0-9][a-zA-Z0-9_.-]{0,63}$/))),
  approve: v.pipe(v.array(v.pipe(v.string(), v.nonEmpty(), v.maxLength(200))), v.minLength(1), v.maxLength(20)),
  version: v.optional(v.pipe(v.number(), v.safeInteger(), v.minValue(1)))
})
export type DecisionWait = v.InferOutput<typeof decisionWait>
const timerWait = v.strictObject({ kind: v.literal('timer'), minutes })
/** Was der Monitor selbst beobachtet: Ereignisse im Projekt und die Uhr (`triggers/wait.ts`). */
export const observedWaitSchema = v.variant('kind', [...events, timerWait])
export type ObservedWait = v.InferOutput<typeof observedWaitSchema>
export const waitSchema = v.variant('kind', [...events, timerWait, decisionWait])
export type Trigger = v.InferOutput<typeof triggerSchema>

export function triggerOf(definition: WorkflowDefinition) {
  const start = definition.nodes.find((n) => n.kind === 'start' && !n.parentId)
  const parsed = v.safeParse(triggerSchema, start?.settings?.['trigger'] ?? { kind: 'manual' })
  return parsed.success ? parsed.output : undefined
}

/** Ein regulärer Poll darf bis zu 30 Sekunden später kommen. Die Rechnung ist
 * konstant, auch wenn die App monatelang geschlossen war. */
export function scheduleDue(trigger: Extract<Trigger, { kind: 'schedule' }>, next: number, now: number) {
  const interval = trigger.minutes * 60000
  const count = Math.max(0, Math.floor((now - next) / interval) + 1)
  const late = now - next > 30000
  if (!count || (late && trigger.missed === 'ask')) return { times: [], next, missed: count }
  const take = late ? { skip: 0, latest: 1, bounded: trigger.limit, ask: 0 }[trigger.missed] : 1
  const after = next + interval * count
  const length = Math.min(take, count)
  return { times: Array.from({ length }, (_, i) => after - (length - i) * interval), next: after, missed: 0 }
}

export function detects(kind: WatchedEvent['kind'], previous: string, current: string) {
  if (previous === current) return false
  if (kind === 'ticket') return previous !== 'ready' && current === 'ready'
  if (kind === 'feature') return previous === 'missing' && current === 'exists'
  return current !== 'missing'
}
