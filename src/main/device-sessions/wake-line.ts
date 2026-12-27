/**
 * Was der Chat über ein Ereignis erfährt (remote-control/138): Name, Kennungen, Nummern und feste Wörter, keine Objekte. Text, den irgendwer
 * schrieb, also Branches und Labels, ist als Angabe von außen gekennzeichnet und steht in einer Zeile in Anführungszeichen.
 */
import type { CoreEvent } from '../../shared/contract/events'
import type { PromptTextOf } from '../../shared/prompts/text-of'
import type { WokenBy } from '../../shared/sessions/woken-by'
import { asObject } from '../../shared/util/as-object'
import { BRANCH_PUSHED } from '../../shared/workflows/required-filter'
import { filterFields, foreignText } from '../../shared/workflows/trigger-events'

/** So viele Zeilen nennt eine Weckung; die übrigen zählt sie. */
const MOST_LINES = 50

export const quoted = (value: unknown): string => JSON.stringify(value).replace(/[\u0085\u2028\u2029]/g, ' ')

export function eventLine({ name, payload }: Pick<CoreEvent, 'name' | 'payload'>, text: PromptTextOf): string {
  const values = asObject(payload)
  const fields = filterFields(name).flatMap(({ name: field }) => {
    const value = values[field]
    if (value === undefined) return []
    return [`${field}${foreignText(name, field) ? ` (${text('wake.foreign')})` : ''} ${quoted(value)}`]
  })
  const gone = name === BRANCH_PUSHED && values['change'] === 'deleted' ? `. ${text('wake.branch-gone')}` : ''
  return [name, fields.join(', ')].filter(Boolean).join(': ') + gone
}

export const fileLine = (file: string, text: PromptTextOf): string => `${text('wake.file')}: ${quoted(file)}`

/** Was das Handy statt der Nachricht nennt (remote-control/233): das Ereignis und die Nummer seines Pull Requests. */
export function byEvent({ name, payload }: Pick<CoreEvent, 'name' | 'payload'>): WokenBy {
  const { number } = asObject(payload)
  return { by: 'event', event: name, ...(typeof number === 'string' && { number }) }
}

/** Alles Neue in einer Nachricht; dieselbe Zeile steht einmal. */
export function newsText(lines: readonly string[], text: PromptTextOf): string {
  const all = [...new Set(lines)]
  const more = all.length - MOST_LINES
  return [
    text('wake.events'),
    ...all.slice(0, MOST_LINES).map((line) => '- ' + line),
    ...(more > 0 ? [`- + ${more}`] : [])
  ].join('\n')
}
