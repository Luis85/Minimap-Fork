/**
 * Die Sätze zu Kontingent, Prognose und Kosten. Zahlen und Zeiten schreibt dieses Modul selbst, deutsch und in UTC, damit
 * sie auf jedem Rechner gleich sind. Sätze, die den Nutzer ansprechen, gibt es auch ohne Anrede, für das PDF.
 */
import type { Notice, NoticeReason } from './kontingent-lesen.ts'
import type { Cost } from './kontingent.ts'
import { FEWEST_TICKETS, type Forecast, type NoForecast, type QuotaState, type Reach, type Span } from './prognose.ts'

/** `du` für die Seite, `neutral` für das PDF. */
export type Voice = 'du' | 'neutral'

/** Was zu einem Fenster dasteht; `reach` fehlt, wo schon die Prognose den Grund nennt. */
export interface QuotaTexts {
  title: string
  figures: string
  forecast: string
  basis?: string
  reach?: string
}

const NB = '\u00A0'

/** `1.500`, `4,8`, `57`: mit `places` Stellen, `fixed` auch dann, wenn dort Nullen stehen. */
function number(value: number, places = 0, fixed = false): string {
  const [whole = '', rest = ''] = value.toFixed(places).split('.')
  const digits = fixed ? rest : rest.replace(/0+$/u, '')
  return whole.replace(/\B(?=(?:\d{3})+$)/gu, '.') + (digits && `,${digits}`)
}

const percent = (value: number): string => `${number(value)}${NB}%`
const spanned = ({ from, to }: Span, places = 0): string => {
  const [low, high] = [number(from, places), number(to, places)]
  return low === high ? low : `${low} bis ${high}`
}

const clock = (iso: string): string => new Date(iso).toISOString().slice(11, 16)
const day = (iso: string, now: number): string => {
  const [date, today] = [new Date(iso), new Date(now)]
  const year = date.getUTCFullYear()
  return `${date.getUTCDate()}.${date.getUTCMonth() + 1}.${year === today.getUTCFullYear() ? '' : year}`
}
const isToday = (iso: string, now: number): boolean =>
  new Date(iso).toISOString().slice(0, 10) === new Date(now).toISOString().slice(0, 10)

/** `um 18:00 UTC`, an anderen Tagen `am 6.1. um 18:00 UTC`. */
const moment = (iso: string, now: number): string =>
  `${isToday(iso, now) ? '' : `am ${day(iso, now)} `}um ${clock(iso)}${NB}UTC`

/** Anfang und Ende eines Zeitraums, mit Tag, sobald eines davon nicht heute ist. */
function ends(from: string, to: string, now: number): [string, string] {
  const same = isToday(from, now) && isToday(to, now)
  const one = (iso: string): string => `${same ? '' : `${day(iso, now)}, `}${clock(iso)}`
  return [one(from), `${one(to)}${NB}UTC`]
}
/** `12:00 UTC`, an anderen Tagen `6.1., 12:00 UTC`. */
const stamp = (iso: string, now: number): string => ends(iso, iso, now)[1]
const between = (from: string, to: string, now: number): string => {
  const [start, end] = ends(from, to, now)
  return `zwischen ${start} und ${end}`
}
const capital = (text: string): string => text.charAt(0).toUpperCase() + text.slice(1)

function lengthOf(minutes: number): string {
  const unit = (size: number, one: string, many: string): string | undefined =>
    minutes % size === 0 ? `${number(minutes / size)}${NB}${minutes === size ? one : many}` : undefined
  return unit(1440, 'Tag', 'Tage') ?? unit(60, 'Stunde', 'Stunden') ?? `${number(minutes)}${NB}Minuten`
}

const titleOf = ({ account, minutes, group }: QuotaState): string =>
  [account, group, lengthOf(minutes)].filter(Boolean).join(', ')

const isOutdated = (forecast: Forecast): boolean =>
  'reason' in forecast && (forecast.reason === 'stale' || forecast.reason === 'expired')

function figuresOf({ used, left, resets, basis, forecast }: QuotaState, now: number): string {
  if (isOutdated(forecast))
    return `${capital(moment(basis.to, now))} waren ${percent(used)} verbraucht und ${percent(left)} übrig.`
  const reset = resets ? ` Zurückgesetzt wird ${moment(resets, now)}.` : ''
  return `${percent(used)} verbraucht, ${percent(left)} übrig.${reset}`
}

const droppedNote = ({ dropped, basis }: QuotaState, now: number): string =>
  dropped ? ` Der Wert ist zwischendurch gefallen; gerechnet wird ab ${stamp(basis.from, now)}.` : ''

function noForecast(reason: NoForecast, state: QuotaState, now: number): string {
  const { basis, resets } = state
  const when = moment(basis.to, now)
  const sentences: Record<NoForecast, string> = {
    'one-measurement': `Noch keine Prognose, eine Messung ${when}.`,
    'too-short': `Noch keine Prognose, die ${basis.count} Messungen liegen weniger als 30${NB}Minuten auseinander.`,
    stale: `Keine Prognose, die letzte Messung ${when} ist älter als zwei Stunden.`,
    expired: `Keine Prognose, seit dem Zurücksetzen ${resets ? moment(resets, now) : ''} gibt es keine Messung.`,
    'no-reset': 'Keine Prognose, die Quelle nennt kein Zurücksetzen.'
  }
  return sentences[reason]
}

function forecastSentence(state: QuotaState, now: number): string {
  const { forecast, resets, overage } = state
  const until = resets ? moment(resets, now) : ''
  if ('reason' in forecast) return noForecast(forecast.reason, state, now) + droppedNote(state, now)
  if (forecast.outcome === 'empty') {
    const extra = overage ? ' Es läuft über zusätzlich gekauftes Kontingent weiter.' : ''
    return `Leer${until && ` bis zum Zurücksetzen ${until}`}.${extra}`
  }
  const { atReset, empty } = forecast
  if (!empty) return `Beim Zurücksetzen sind voraussichtlich ${spanned(atReset)}${NB}% verbraucht.`
  if (empty.to) return `Voraussichtlich leer ${between(empty.from, empty.to, now)}, also vor dem Zurücksetzen ${until}.`
  return `Es kann knapp werden: frühestens ${moment(empty.from, now)} leer, beim langsameren Tempo sind beim Zurücksetzen ${percent(atReset.from)} verbraucht.`
}

function basisSentence(state: QuotaState, now: number): string | undefined {
  const { basis, forecast } = state
  if (!('overall' in forecast)) return undefined
  const { overall, recent } = forecast
  const [from, to] = ends(basis.from, basis.to, now)
  const lately = 'from' in recent ? `, in den letzten zwei Stunden davon ${spanned(recent, 1)}` : ''
  const short =
    'reason' in recent && recent.reason === 'too-short'
      ? ' Für die letzten zwei Stunden allein reichen die Messungen nicht.'
      : ''
  return `Grundlage: ${basis.count} Messungen von ${from} bis ${to}, ${spanned(overall, 1)} Prozentpunkte je Stunde${lately}.${short}${droppedNote(state, now)}`
}

const leftText = ({ from, to }: { from: number; to?: number }): string => {
  const noun = (to ?? from) === 1 ? 'Ticket' : 'Tickets'
  return `${to === undefined ? `mindestens ${number(from)}` : spanned({ from, to })} ${noun}`
}

function windowsText(windows: Span | undefined, open: number): string {
  if (!windows || !open) return ''
  const whom = open === 1 ? 'das eine offene Ticket' : `die ${number(open)} offenen Tickets`
  const amount = windows.from > 0 ? spanned(windows, 1) : `höchstens ${number(windows.to, 1)}`
  return ` Für ${whom} braucht es ${amount} volle Fenster.`
}

function reachSentence(reach: Reach): string | undefined {
  if ('reason' in reach) {
    if (reach.reason !== 'few-tickets') return undefined
    return `Wie viele Tickets der Rest trägt, lässt sich ab ${FEWEST_TICKETS} gebauten Tickets im gemessenen Zeitraum schätzen, bisher sind es ${reach.built}.`
  }
  return `Grobe Schätzung aus ${number(reach.built)} gebauten Tickets: ${spanned(reach.perTicket, 1)} Prozentpunkte je Ticket. Der Rest trägt noch ${leftText(reach.left)}.${windowsText(reach.windows, reach.open ?? 0)}`
}

/** Die Sätze eines Fensters, alle ohne Anrede. */
export function quotaTexts(state: QuotaState, now: number): QuotaTexts {
  const basis = basisSentence(state, now)
  const reach = reachSentence(state.reach)
  return {
    title: titleOf(state),
    figures: figuresOf(state, now),
    forecast: forecastSentence(state, now),
    ...(basis && { basis }),
    ...(reach && { reach })
  }
}

/** Wie es hakt; `undefined`, solange das Kontingent wenigstens beim langsameren Tempo reicht. */
function shortage(forecast: Forecast, now: number): string | undefined {
  if ('reason' in forecast) return undefined
  if (forecast.outcome === 'empty') return 'ist leer'
  const { from, to } = forecast.empty ?? {}
  return from && to ? `ist voraussichtlich ${between(from, to, now)} leer` : undefined
}

/** Für „Wo es hakt“: jedes Fenster, das leer ist oder auch beim langsameren Tempo nicht bis zum Zurücksetzen reicht. */
export function stuckSentences(states: readonly QuotaState[], now: number, voice: Voice): string[] {
  const whose = voice === 'du' ? 'Dein' : 'Das'
  return states.flatMap((state) => {
    const what = shortage(state.forecast, now)
    if (!what) return []
    const reset = state.resets ? `, zurückgesetzt wird es erst ${moment(state.resets, now)}` : ''
    return [`${whose} Kontingent „${titleOf(state)}“ ${what}${reset}.`]
  })
}

/** Steht immer neben dem Kontingent: Es misst nicht nur das Vorhaben. */
export const accountNote = (voice: Voice): string =>
  voice === 'du'
    ? 'Dein Kontingent gilt für das ganze Konto: Auch was du außerhalb dieses Vorhabens tust, zählt mit.'
    : 'Das Kontingent gilt für das ganze Konto: Auch Arbeit außerhalb dieses Vorhabens zählt mit.'

/** Die Summe aller Sitzungen in Cent gerechnet, damit die Reihenfolge nichts ändert; `undefined` ohne Kosten. */
export function costSentence(costs: readonly Cost[], now: number, voice: Voice): string | undefined {
  if (!costs.length) return undefined
  const cents = costs.reduce((sum, { usd }) => sum + Math.round(usd * 100), 0)
  const latest = new Date(Math.max(...costs.map(({ at }) => Date.parse(at)))).toISOString()
  const sessions = costs.length === 1 ? 'einer Sitzung' : `${number(costs.length)} Sitzungen`
  const bill = voice === 'du' ? 'bekommst du dafür keine eigene Rechnung' : 'entsteht dafür keine eigene Rechnung'
  return `${number(cents / 100, 2, true)}${NB}$ zu Listenpreisen in ${sessions}, Stand ${stamp(latest, now)}. Im Abo ${bill}.`
}

const NOTICES: Record<NoticeReason, string> = {
  'no-json': 'Zeile ist kein gültiges JSON',
  'unknown-shape': 'Form unbekannt',
  'other-kind': 'Ereignis anderer Art übergangen',
  'no-time': 'Zeitpunkt fehlt oder nennt keine Zone',
  'no-windows': 'nennt kein Fenster',
  'unknown-window': 'Fenster unbekannt',
  'bad-value': 'Wert unlesbar',
  'unknown-status': 'Status unbekannt, der Wert zählt trotzdem',
  'not-available': 'In der Cloud nennt get_usage kein Kontingent; nimm list_events mit kinds ["rate_limit_event"]',
  'no-cost': 'Sitzung ohne Kosten',
  'nothing-found': 'enthält weder Messungen noch Kosten'
}

/** Ein Hinweis des Lesers für das Terminal; er nennt nie den fremden Inhalt. */
export const noticeSentence = ({ source, reason, detail, count }: Notice): string =>
  `${source}: ${NOTICES[reason]}${detail ? ` (${detail})` : ''}${count > 1 ? `, ${number(count)}-mal` : ''}`
