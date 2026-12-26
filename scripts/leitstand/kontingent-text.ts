/**
 * Die Sätze zu Kontingent, Prognose und Kosten. Zahlen und Zeiten schreibt dieses Modul selbst, deutsch und in UTC, damit
 * sie auf jedem Rechner gleich sind. Sätze, die den Nutzer ansprechen, gibt es auch ohne Anrede, für das PDF.
 */
import type { Notice, NoticeReason } from './kontingent-lesen.ts'
import { type Cost, isoOf } from './kontingent.ts'
import {
  down,
  FEWEST_TICKETS,
  type Forecast,
  type NoForecast,
  type QuotaState,
  type Reach,
  type Span,
  up,
  type WeekLimit
} from './prognose.ts'
import { number } from './zahlen.ts'

/** `du` für die Seite, `neutral` für das PDF. */
type Voice = 'du' | 'neutral'

/** Was zu einem Fenster dasteht; `reach` fehlt, wo schon die Prognose den Grund nennt. */
interface QuotaTexts {
  title: string
  figures: string
  forecast: string
  /** Ob es reicht, in einem Satz. */
  verdict: string
  /** Die Grenze der Woche, vereinbart oder Vorgabe, und was daraus folgt. */
  limit?: string
  basis?: string
  reach?: string
  /** Wie viele ganze Kontingente die offenen Tickets brauchen. */
  need?: string
}

const NB = '\u00A0'

const percent = (value: number): string => `${number(value)}${NB}%`
/** Nach außen gerundet, damit der Satz nicht genauer klingt als die Rechnung. */
const spanned = ({ from, to }: Span, places = 0): string => {
  const [low, high] = [number(down(from, 10 ** places), places), number(up(to, 10 ** places), places)]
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
  return `${percent(used)} verbraucht, ${percent(left)} übrig, Stand ${stamp(basis.to, now)}.${reset}`
}

const droppedNote = ({ dropped, basis }: QuotaState, now: number): string =>
  dropped ? ` Der Wert ist zwischendurch gefallen; gerechnet wird ab ${stamp(basis.from, now)}.` : ''

function noForecast(reason: NoForecast, state: QuotaState, now: number): string {
  const { basis, resets } = state
  const when = moment(basis.to, now)
  const sentences: Record<NoForecast, string> = {
    'one-measurement': `Noch keine Prognose, eine Messung ${when}.`,
    'too-short': `Noch keine Prognose, die ${number(basis.count)} Messungen liegen weniger als 30${NB}Minuten auseinander.`,
    stale: `Keine Prognose, die letzte Messung ${when} ist älter als zwei Stunden.`,
    expired: `Keine Prognose, seit dem Zurücksetzen ${resets ? moment(resets, now) : ''} gibt es keine Messung.`,
    mixed:
      'Keine Prognose, die Messungen nennen abwechselnd verschiedene Zurücksetzen. Vermutlich stehen zwei Abos unter einem Namen.',
    'no-reset': 'Keine Prognose, die Quelle nennt kein Zurücksetzen.'
  }
  return sentences[reason]
}

function emptySentence({ used, resets, overage }: QuotaState, now: number): string {
  const until = resets ? ` bis zum Zurücksetzen ${moment(resets, now)}` : ''
  const extra = overage ? ' Es läuft über zusätzlich gekauftes Kontingent weiter.' : ''
  return `${used < 100 ? 'Ausgeschöpft, der Anbieter lehnt ab' : 'Leer'}${until}.${extra}`
}

const isPast = (iso: string, now: number): boolean => Date.parse(iso) <= now

/** Wann es leer ist. Seit der letzten Messung kann das schon geschehen sein; dann steht es nicht als Zukunft da. */
function emptying(empty: { from: string; to?: string }, least: number, state: QuotaState, now: number): string {
  const { from, to } = empty
  const measured = ` Die letzte Messung ist von ${stamp(state.basis.to, now)}.`
  if (!to) {
    const early = isPast(from, now) ? 'beim schnelleren Tempo schon' : `frühestens ${moment(from, now)}`
    const late = `beim langsameren Tempo sind beim Zurücksetzen ${percent(least)} verbraucht`
    return `Es kann knapp werden: ${early} leer, ${late}.${isPast(from, now) ? measured : ''}`
  }
  if (isPast(to, now)) return `Voraussichtlich schon leer, seit spätestens ${stamp(to, now)}.${measured}`
  if (isPast(from, now)) return `Voraussichtlich schon jetzt oder spätestens ${moment(to, now)} leer.${measured}`
  const reset = state.resets ? `, also vor dem Zurücksetzen ${moment(state.resets, now)}` : ''
  return `Voraussichtlich leer ${between(from, to, now)}${reset}.`
}

function forecastSentence(state: QuotaState, now: number): string {
  const { forecast } = state
  if ('reason' in forecast) return noForecast(forecast.reason, state, now) + droppedNote(state, now)
  if (forecast.outcome === 'empty') return emptySentence(state, now)
  const { atReset, empty } = forecast
  return empty
    ? emptying(empty, atReset.from, state, now)
    : `Beim Zurücksetzen sind voraussichtlich ${spanned(atReset)}${NB}% verbraucht.`
}

/** Eine Hochrechnung über mehr Zeit, als gemessen ist, trägt weniger als ihre Spanne: Die kennt nur das Runden. */
function thinNote(forecast: Forecast): string {
  if (!('hours' in forecast)) return ''
  const [measured, ahead] = [down(forecast.hours.measured, 10), down(forecast.hours.ahead, 10)]
  if (ahead <= measured) return ''
  const unit = measured === 1 ? 'Stunde' : 'Stunden'
  const verb = measured === 1 ? 'ist' : 'sind'
  return ` Unsicher: Gemessen ${verb} erst ${number(measured, 1)}${NB}${unit}, hochgerechnet wird über ${number(ahead, 1)}.`
}

function basisSentence(state: QuotaState, now: number): string | undefined {
  const { basis, forecast } = state
  if (!('overall' in forecast)) return undefined
  const { overall, recent } = forecast
  const [from, to] = ends(basis.from, basis.to, now)
  const lately =
    'from' in recent ? `, in den letzten zwei Stunden (ab ${stamp(recent.since, now)}) ${spanned(recent, 1)}` : ''
  const short =
    'reason' in recent && recent.reason === 'too-short'
      ? ' Für die letzten zwei Stunden allein reichen die Messungen nicht.'
      : ''
  return `Grundlage: ${number(basis.count)} Messungen von ${from} bis ${to}, ${spanned(overall, 1)} Prozentpunkte je Stunde${lately}.${short}${thinNote(forecast)}${droppedNote(state, now)}`
}

const leftText = ({ from, to }: { from: number; to?: number }): string => {
  const noun = (to ?? from) === 1 ? 'Ticket' : 'Tickets'
  return `${to === undefined ? `mindestens ${number(from)}` : spanned({ from, to })} ${noun}`
}

function needSentence(reach: Reach): string | undefined {
  if ('reason' in reach) return undefined
  const { windows, open } = reach
  if (!windows || !open) return undefined
  const whom = open === 1 ? 'das eine offene Ticket' : `die ${number(open)} offenen Tickets`
  const amount = windows.from > 0 ? spanned(windows, 1) : `höchstens ${number(windows.to, 1)}`
  const noun = !windows.from && windows.to === 1 ? 'volles Kontingent' : 'volle Kontingente'
  return `Für ${whom} braucht es grob ${amount} ${noun}.`
}

function reachSentence(reach: Reach): string | undefined {
  if ('reason' in reach) {
    if (reach.reason !== 'few-tickets') return undefined
    return `Wie viele Tickets der Rest trägt, lässt sich ab ${FEWEST_TICKETS} gebauten Tickets im gemessenen Zeitraum schätzen, bisher sind es ${reach.built}.`
  }
  return `Grobe Schätzung aus ${number(reach.built)} gebauten Tickets: ${spanned(reach.perTicket, 1)} Prozentpunkte je Ticket, samt allem, was sonst auf dem Konto lief. Bei gleichem Verbrauch trägt der Rest noch ${leftText(reach.left)}.`
}

const VERDICTS = {
  lasts: 'Reicht voraussichtlich bis zum Zurücksetzen.',
  'may-run-out': 'Kann vor dem Zurücksetzen knapp werden.',
  'runs-out': 'Reicht voraussichtlich nicht bis zum Zurücksetzen.',
  empty: 'Es ist nichts mehr übrig.'
}
function verdictOf(forecast: Forecast): string {
  if (!('reason' in forecast)) return VERDICTS[forecast.outcome]
  return forecast.before
    ? 'Reichte bei der letzten Messung voraussichtlich nicht bis zum Zurücksetzen.'
    : 'Ob es reicht, ist noch nicht zu sagen.'
}

/** „Vereinbart“ heißt nur, was in `lauf.json` steht; für alle anderen gilt eine Vorgabe, der niemand zugestimmt hat. */
const limitName = ({ share, isAgreed }: WeekLimit): string =>
  isAgreed
    ? `Die vereinbarte Grenze von ${percent(share)} der Woche`
    : `Die übliche Grenze von ${percent(share)} der Woche (Vorgabe, nicht vereinbart)`

/** Ab der Grenze beginnt nichts Neues; davor steht da, ob und wann sie vor dem Zurücksetzen erreicht ist. */
function limitSentence({ limit, basis, forecast }: QuotaState, now: number): string | undefined {
  if (!limit) return undefined
  const { state, from } = limit
  const name = limitName(limit)
  if (state === 'reached') return `${name} ist erreicht: Es beginnt nichts Neues, Begonnenes wird fertig.`
  if (!from) return `Ab ${percent(limit.share)} der Woche beginnt nichts Neues.`
  const measured = `die letzte Messung ist von ${stamp(basis.to, now)}`
  const first = isPast(from, now) ? 'vielleicht schon jetzt' : `frühestens ${moment(from, now)}`
  const when = isPast(from, now) || isOutdated(forecast) ? `${first}, ${measured}` : first
  const what = state === 'ahead' ? 'ist voraussichtlich vor' : 'kann schon vor'
  return `${name} ${what} dem Zurücksetzen erreicht${state === 'ahead' ? '' : ' sein'}, ${when}. Ab dann beginnt nichts Neues.`
}

/** Die Sätze eines Fensters, alle ohne Anrede. */
export function quotaTexts(state: QuotaState, now: number): QuotaTexts {
  const basis = basisSentence(state, now)
  const reach = reachSentence(state.reach)
  const need = needSentence(state.reach)
  const limit = limitSentence(state, now)
  return {
    title: titleOf(state),
    figures: figuresOf(state, now),
    forecast: forecastSentence(state, now),
    verdict: verdictOf(state.forecast),
    ...(limit && { limit }),
    ...(basis && { basis }),
    ...(reach && { reach }),
    ...(need && { need })
  }
}

/** Wie es hakt; `undefined`, solange das Kontingent wenigstens beim langsameren Tempo reicht. */
function shortage({ forecast, used, basis }: QuotaState, now: number): string | undefined {
  if ('reason' in forecast)
    return forecast.before && `reichte bei der letzten Messung ${moment(basis.to, now)} nicht, eine neuere fehlt`
  if (forecast.outcome === 'empty') return used < 100 ? 'ist ausgeschöpft' : 'ist leer'
  const { from, to } = forecast.empty ?? {}
  return from && to ? emptyBetween(from, to, now) : undefined
}

function emptyBetween(from: string, to: string, now: number): string {
  if (isPast(to, now)) return 'ist beim gemessenen Tempo schon leer'
  const when = isPast(from, now) ? `spätestens ${moment(to, now)}` : between(from, to, now)
  return `ist beim gemessenen Tempo ${when} leer`
}

/**
 * Für „Wo es hakt“: jedes Fenster, das leer ist, auch beim langsameren Tempo nicht bis zum Zurücksetzen reicht oder die
 * Grenze der Woche erreicht hat.
 */
export function stuckSentences(states: readonly QuotaState[], now: number, voice: Voice): string[] {
  const whose = voice === 'du' ? 'Dein' : 'Das'
  return states.flatMap((state) => {
    const isReached = state.limit?.state === 'reached'
    const reached = isReached ? `ist zu ${percent(state.used)} verbraucht` : undefined
    const what = shortage(state, now) ?? reached
    if (!what) return []
    const reset = state.resets ? `, zurückgesetzt wird es erst ${moment(state.resets, now)}` : ''
    const limit = isReached ? ` ${limitSentence(state, now)}` : ''
    return [`${whose} Kontingent „${titleOf(state)}“ ${what}${reset}.${thinNote(state.forecast)}${limit}`]
  })
}

/** Warnt, wo die Prognose die Grenze vor dem Zurücksetzen erreicht. */
export const limitWarnings = (states: readonly QuotaState[], now: number): string[] =>
  states.flatMap((state) => (state.limit?.from ? [`Kontingent „${titleOf(state)}“: ${limitSentence(state, now)}`] : []))

/** Nennt jedes Fenster der Woche, das seit seinem Zurücksetzen niemand gemessen hat: Ob die Grenze dort hält, weiß niemand. */
export const unmeasuredLimits = (states: readonly QuotaState[]): string[] =>
  states.flatMap((state) =>
    state.limit?.state === 'unmeasured'
      ? [`Die Grenze des Kontingents „${titleOf(state)}“ ist nicht geprüft: Seit dem Zurücksetzen fehlt eine Messung`]
      : []
  )

/** Ab diesem Teil der vereinbarten Kosten beginnt nichts Neues; bei der ganzen Summe hält alles an. */
const COST_SHARE = 0.75

/** Was die vereinbarten Kosten verlangen; `undefined`, solange weniger als drei Viertel verbraucht sind. */
export function costStop(used: number, limit: number, voice: Voice): string | undefined {
  const sums = `${number(used, 2, true)}${NB}$ von ${number(limit, 2, true)}${NB}$`
  const who = voice === 'du' ? 'du im Chat entscheidest' : 'der Auftraggeber entscheidet'
  if (used >= limit) return `Die vereinbarten Kosten sind erreicht, ${sums}: Alles hält an, bis ${who}.`
  if (used < limit * COST_SHARE) return undefined
  return `Drei Viertel der vereinbarten Kosten sind erreicht, ${sums}: Es beginnt nichts Neues, Begonnenes wird fertig.`
}

/** Steht immer neben dem Kontingent: Es misst nicht nur das Vorhaben. */
export const accountNote = (voice: Voice): string =>
  voice === 'du'
    ? 'Dein Kontingent gilt für das ganze Konto: Auch was du außerhalb dieses Vorhabens tust, zählt mit.'
    : 'Das Kontingent gilt für das ganze Konto: Auch Arbeit außerhalb dieses Vorhabens zählt mit.'

/** Wie nah ein Fenster am Ende ist: voraussichtlich beim Zurücksetzen, sonst jetzt. */
const nearness = ({ used, forecast }: QuotaState): number => {
  if ('atReset' in forecast) return forecast.atReset.to
  if ('reason' in forecast && forecast.before) return 100
  return 'outcome' in forecast ? 100 : used
}

function briefly(state: QuotaState, now: number): string {
  const { used, resets, basis, forecast } = state
  const so = `sind ${percent(used)} verbraucht`
  if (isOutdated(forecast))
    return `waren ${moment(basis.to, now)} ${percent(used)} verbraucht, eine neuere Messung fehlt`
  const reset = resets ? moment(resets, now) : ''
  if ('reason' in forecast) return `${so}, Stand ${stamp(basis.to, now)}`
  if (forecast.outcome === 'empty') return `ist nichts mehr übrig${reset && `, zurückgesetzt wird ${reset}`}`
  if (forecast.outcome === 'runs-out') return `${so}; bis zum Zurücksetzen ${reset} reicht es voraussichtlich nicht`
  if (forecast.outcome === 'may-run-out') return `${so}; bis zum Zurücksetzen ${reset} kann es knapp werden`
  return `${so}; bis zum Zurücksetzen ${reset} reicht es voraussichtlich`
}

/** Ein Satz für die Kurzfassung, über das Fenster, das am ehesten leer ist. */
export function quotaBrief(states: readonly QuotaState[], now: number): string | undefined {
  const [first, ...others] = states
  if (!first) return undefined
  const nearest = others.reduce((held, one) => (nearness(one) > nearness(held) ? one : held), first)
  return `Vom Kontingent „${titleOf(nearest)}“ ${briefly(nearest, now)}.`
}

/** Die Summe aller Sitzungen in Cent gerechnet, damit die Reihenfolge nichts ändert; `undefined` ohne Kosten bis `now`. */
export function costsUntil(all: readonly Cost[], now: number): { usd: number; count: number; at: string } | undefined {
  const costs = all.filter(({ at }) => Date.parse(at) <= now)
  if (!costs.length) return undefined
  const cents = costs.reduce((sum, { usd }) => sum + Math.round(usd * 100), 0)
  const latest = isoOf(costs.reduce((last, { at }) => Math.max(last, Date.parse(at)), 0))
  return { usd: cents / 100, count: costs.length, at: latest }
}

export function costSentence(all: readonly Cost[], now: number): string | undefined {
  const costs = costsUntil(all, now)
  if (!costs) return undefined
  const sessions = costs.count === 1 ? 'einer Sitzung' : `${number(costs.count)} Sitzungen`
  return `${number(costs.usd, 2, true)}${NB}$ in ${sessions}, Stand ${stamp(costs.at, now)}. Das ist der Wert nach Preisliste, keine Rechnung.`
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
  'empty-page': 'auf dieser Seite steht kein passendes Ereignis',
  'nothing-found': 'enthält weder Messungen noch Kosten'
}

/** Ein Hinweis des Lesers für das Terminal; er nennt nie den fremden Inhalt. */
export const noticeSentence = ({ source, reason, detail, count }: Notice): string =>
  `${source}: ${NOTICES[reason]}${detail ? ` (${detail})` : ''}${count > 1 ? `, ${number(count)}-mal` : ''}`
