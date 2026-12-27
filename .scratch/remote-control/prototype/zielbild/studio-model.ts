/** Lokale Fassungen und Aufträge. Keine zweite Liste von Ansichten oder Abläufen.
 * Maßgeblich bleiben map.ts und flows.ts. Die Fassung enthält nur die bewussten Änderungen. */
import type { ViewId } from './map'

export type Page = ViewId | 'R0'
export interface Presentation {
  heading: string
  hint: string
  next: ViewId | ''
  /** Bestehender Filter von C1. Ohne Vorgabe startet die Liste mit allen Chats. */
  questions?: boolean | undefined
}
export type Pages = Partial<Record<Page, Presentation>>
export type Adjustments = Record<string, { [K in keyof Presentation]?: Presentation[K] | undefined }>
export const blankPage = (): Presentation => ({ heading: '', hint: '', next: '' })

export interface Anchor {
  page: Page
  flow?: string
  step?: number
}

export interface TrialNote extends Anchor {
  id: string
  width: number
  observed: string
  proposal: string
}

export interface TicketSource {
  pull: string
  version: number
  chat: string
  notes: TrialNote[]
  draft?: TrialNote
}

export interface Feedback extends Anchor {
  justStep?: boolean
  fromApp?: { id: string; version: number; width: number }
  observed: string
  proposal: string
  change: Presentation
}
export interface Edition {
  number: number
  pages: Pages
  adjustments?: Adjustments | undefined
  feedback?: Feedback
  /** Ein Blick in den neuen Stand reicht erst für die Prüfung, nie für die Abnahme. */
  seen?: Page
  decision?: 'accepted' | 'revise'
  comment?: string
  /** Lokaler Entwurf. Die Prüfnotiz wird nur mit der Entscheidung veröffentlicht. */
  review?: string
}
export interface StudioPlan {
  title: string
  test: string
}
export interface Assignment {
  kind: 'design' | 'plan' | 'implementation'
  version: number
  agent: string
  order: string
  feedback?: Feedback
  plan?: StudioPlan
  ticket?: string
}
export interface StudioJob extends Assignment {
  chat: string
  state: 'running' | 'interrupted' | 'ready'
}
export interface Delivery {
  purpose: string
  editions: Edition[]
  jobs: StudioJob[]
  /** Unfertige Rückmeldungen bleiben an ihrer Seite und ihrer Grundlage. */
  drafts: Record<string, Feedback>
  last: Page
  lastFlow?: string | undefined
  author?: string
  agent?: string
  plans: Record<number, StudioPlan>
  /** Eine Abnahme bleibt auch bei einer neuen Arbeitsfassung erhalten (Studio M14, M21). */
  accepted?: number
}
export function design(
  purpose = 'Jede Seite am PR öffnen, prüfen und mit einem Agenten verbessern.',
  first: Edition = { number: 1, pages: {} }
): Delivery {
  return { purpose, editions: [first], last: 'C1', jobs: [], drafts: {}, plans: {} }
}
export const latest = (book: Delivery) => book.editions.at(-1)!
export const edition = (book: Delivery, number?: number) =>
  number === undefined ? latest(book) : book.editions.find((one) => one.number === number)
export const working = (book: Delivery) => book.jobs.findLast((one) => one.state === 'running')
export const jobName: Record<StudioJob['kind'], string> = { design: 'Entwurf', plan: 'Planung', implementation: 'Umsetzung' }
export function studioState(book: Delivery) {
  const running = working(book)
  if (running) return jobName[running.kind] + ' läuft'
  if (book.jobs.at(-1)?.state === 'interrupted') return 'Unterbrochen'
  const head = latest(book)
  if (head.decision === 'accepted') return 'Abgenommen'
  if (head.decision === 'revise') return 'Änderung gewünscht'
  return book.accepted ? 'Neuere Fassung' : 'Zur Prüfung'
}

/** Die Reihenfolge steht in dieser Vorlage fest. Eine Abweichung gehört zur Stelle und zur Seite.
 * Nur geänderte Felder überschreiben den gemeinsamen Seitenstand. */
export const anchorKey = (point: Anchor) => [point.flow, point.step, point.page].join('/')
export const replay = (version: Edition) => (version.feedback?.justStep ? version.feedback.flow : undefined)
export function matches(version: Edition, point: Anchor) {
  const change = version.feedback
  return !change || (change.page === point.page && (!change.justStep || anchorKey(point) === anchorKey(change)))
}
export function displayed(source: Pick<Edition, 'pages' | 'adjustments'>, point: Anchor, step = true): Presentation {
  const base = source.pages[point.page] ?? blankPage()
  const at = step && point.flow && point.step ? source.adjustments?.[anchorKey(point)] : undefined
  if (!at) return base
  return {
    heading: at.heading ?? base.heading,
    hint: at.hint ?? base.hint,
    next: at.next ?? base.next,
    questions: at.questions ?? base.questions
  }
}

export function changedFields(base: Presentation, change: Presentation) {
  return {
    ...(change.heading !== base.heading ? { heading: change.heading } : {}),
    ...(change.hint !== base.hint ? { hint: change.hint } : {}),
    ...(change.next !== base.next ? { next: change.next } : {}),
    ...(!!change.questions !== !!base.questions ? { questions: !!change.questions } : {})
  }
}

export function amend(source: Edition, feedback: Feedback): Edition {
  const result: Edition = { number: source.number + 1, pages: source.pages, adjustments: source.adjustments, feedback }
  const { change, page } = feedback
  if (!feedback.justStep) {
    result.pages = { ...source.pages, [page]: { ...change } }
    return result
  }
  const base = source.pages[page] ?? blankPage()
  const delta = changedFields(base, change)
  const key = anchorKey(feedback)
  result.adjustments = { ...source.adjustments, [key]: delta }
  if (!Object.keys(delta).length) delete result.adjustments[key]
  return result
}
