/**
 * „Vorhandene aufnehmen“ (workflows/86): Was ein Pull Request jetzt ist, so gesagt, wie das Ereignis dazu es gesagt hätte. Das
 * geht nur, wo der Stand das Ereignis noch erkennen lässt; ein Merge oder eine abgegebene Review ist vorbei.
 */
import type { CHECK_RESULTS } from '../../pull-request-watch'
import type { CoreEventName } from '../../contract/events'
import type { Trigger } from '../triggers'

/** Ein offener Pull Request, soweit sein Stand zählt. */
interface PullState {
  readonly draft: boolean
  readonly labels: readonly string[]
  readonly checks: 'running' | (typeof CHECK_RESULTS)[number] | null
}

type Details = Readonly<Record<string, string>>

/** Je Ereignis, was seine Nutzlast über die Kennungen des Pull Requests hinaus trüge; leer: Er passt nicht. */
const STATES: Partial<Record<CoreEventName, (pull: PullState) => readonly Details[]>> = {
  'pull-requests.opened': () => [{}],
  'pull-requests.ready-for-review': ({ draft }) => (draft ? [] : [{}]),
  'pull-requests.label-added': ({ labels }) => labels.map((label) => ({ label })),
  'pull-requests.checks-finished': ({ checks }) => (checks && checks !== 'running' ? [{ result: checks }] : [])
}

const stateOf = (trigger: Trigger) => (trigger.kind === 'event' ? STATES[trigger.event as CoreEventName] : undefined)

/** Ob sich am Stand eines Pull Requests erkennen lässt, dass er zum Auslöser passt. */
export const takesExisting = (trigger: Trigger): boolean => !!stateOf(trigger)

export const existingDetails = (trigger: Trigger, pull: PullState): readonly Details[] => stateOf(trigger)?.(pull) ?? []
