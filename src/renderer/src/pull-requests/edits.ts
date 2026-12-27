/**
 * Eingaben an einer Akte, bis sie gespeichert sind (REL-154): je Feld der Text und der Wert, auf dem er beruht. So
 * überschreibt Speichern nie etwas, das der Nutzer nicht gesehen hat, auch wenn die Akte dazwischen neu gelesen wurde.
 */
import type { PrAction, PullRequest } from '../../../shared/pull-requests'
import { withDescription } from '../../../shared/record-body'
import { ticketList } from '../../../shared/record-ticket-list'
import { withTickets } from '../../../shared/record-tickets'

export type PrField = 'title' | 'description' | 'tickets' | 'base' | 'blockers'

interface FieldEdit {
  /** Der Wert der Akte, den der Nutzer vor sich hatte. */
  readonly from: string
  readonly to: string
  /** Kennung der gemerkten Fassung. Bis zum Schließen fragt eine fremde Änderung auch ohne eigene Eingabe. */
  readonly held?: symbol
}
export type PrEdits = { readonly [F in PrField]?: FieldEdit }

/** Ein Feld, dessen fremde Änderung auf eine Wahl des Nutzers wartet. */
interface FieldConflict {
  readonly base: string
  readonly own: string
  readonly other: string
}

/** Die Einträge einer Liste, einer pro Zeile, jeder einmal. */
export const entriesOf = (text: string): string[] => [
  ...new Set(
    text
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean)
  )
]

/** Der heutige Wert der Akte, wie ihn das Formular zeigt. */
export function recordValue(pr: PullRequest, field: PrField): string {
  if (field === 'tickets' || field === 'blockers') return pr[field].join('\n')
  return pr[field] ?? ''
}

/** Wie beim Schreiben fallen äußere Leerzeilen weg, der Einzug der ersten Zeile bleibt. */
const descriptionOf = (text: string) => withDescription({ description: '', rest: '' }, text).description

/** Lässt ausschließlich die schlichten, vom Schreiber erzeugten Ticketzeilen aus. */
function prose(text: string, list: ReturnType<typeof ticketList>): string {
  return text
    .split('\n')
    .filter((line, at) => {
      const row = list.rows.get(at)
      return !row || line !== '- `' + row[0]!.path + '`'
    })
    .join('\n')
    .trimEnd()
}

/**
 * Nur wenn die neue Auswahl genau diesen Text erzeugt, genügt eine Karte für die Tickets. Selbst dann
 * bleibt eine geänderte Erläuterung eine eigene Entscheidung, etwa nach dem Entfernen ihres Ticketpfads.
 */
function onlyTickets(before: string, after: string): boolean {
  const next = ticketList(after)
  if (withTickets({ description: before, tickets: next.paths }).trimEnd() !== after) return false
  const previous = ticketList(before)
  return previous.start === undefined || prose(before, previous) === prose(after, next)
}

/** Ob beide Texte im Formular denselben Wert speichern. */
export function sameValue(field: PrField, one: string, other: string): boolean {
  if (one === other) return true
  if (field === 'tickets' || field === 'blockers') return entriesOf(one).join('\n') === entriesOf(other).join('\n')
  if (field !== 'description') return one.replaceAll('\r\n', '\n').trim() === other.replaceAll('\r\n', '\n').trim()
  if (!one.includes('\n') && !other.includes('\n')) return one.trimEnd() === other.trimEnd()
  const before = descriptionOf(one)
  const after = descriptionOf(other)
  return before === after || onlyTickets(before, after)
}

/** Die Werte beim Öffnen des Formulars; bis zum Speichern oder Verwerfen beruht jede Eingabe auf ihnen. */
export const openedEdits = (pr: PullRequest, fields: readonly PrField[]): PrEdits =>
  Object.fromEntries(fields.map((field) => [field, heldAt(recordValue(pr, field))]))

/** Ein gemerktes Feld ohne eigene Änderung an diesem Wert. */
export const heldAt = (value: string): FieldEdit => ({ from: value, to: value, held: Symbol() })

/** Eine Eingabe, die nichts ändert, weicht einem neuen Stand der Akte, eine gemerkte nur, wenn er dasselbe speichert. */
function liveEdit(edits: PrEdits, field: PrField, today: string): FieldEdit | undefined {
  const edit = edits[field]
  if (!edit) return undefined
  if (edit.held) return edit.to === edit.from && sameValue(field, edit.from, today) ? undefined : edit
  return sameValue(field, edit.to, edit.from) && !sameValue(field, edit.from, today) ? undefined : edit
}

/** Was das Feld zeigt und Speichern schickt: die Eingabe, sonst der heutige Wert. */
export const editedValue = (edits: PrEdits, field: PrField, pr: PullRequest): string =>
  liveEdit(edits, field, recordValue(pr, field))?.to ?? recordValue(pr, field)

/** Die Eingaben samt dem getippten Text; einer, der wieder wie die Akte dasteht, fällt weg. */
export function withInput(edits: PrEdits, field: PrField, to: string, pr: PullRequest): PrEdits {
  const { [field]: before, ...others } = edits
  if (before?.held) return { ...others, [field]: { ...before, to } }
  const today = recordValue(pr, field)
  const edit = liveEdit(edits, field, today)
  // Steht die Akte schon so da wie die Eingabe, beruht das Weitere auf ihr.
  const from = edit && !sameValue(field, edit.to, today) ? edit.from : today
  return to === today || to === from ? others : { ...others, [field]: { from, to } }
}

/** Nur die angezeigte Kopie wartet auf den Vergleich. Die nächste gelesene Akte darf wieder zur Wahl stehen. */
export const pendingComparison = (pr: PullRequest) => ({ ...pr, awaitingList: true })
export const awaitsList = (pr: PullRequest & { awaitingList?: boolean }) => pr.awaitingList === true

export function conflictOf(edits: PrEdits, field: PrField, pr: PullRequest): FieldConflict | undefined {
  if (awaitsList(pr)) return undefined
  const other = recordValue(pr, field)
  const edit = liveEdit(edits, field, other)
  if (!edit || sameValue(field, edit.from, other) || sameValue(field, edit.to, other)) return undefined
  return { base: edit.from, own: edit.to, other }
}

/**
 * Was während des Speicherns getippt wurde, beruht auf dem gesendeten Stand samt eigener Ticketänderung.
 * Die Antwort kann bereits wieder fremde Änderungen enthalten. Sie ist nie eine Zustimmung zu diesem Stand.
 */
export function withoutSent(edits: PrEdits, sent: PrEdits, action?: PrAction): PrEdits {
  const written: Partial<Record<PrField, string>> =
    action?.kind === 'edit'
      ? { title: action.title, description: descriptionOf(withTickets(action)), tickets: action.tickets.join('\n') }
      : {}
  const kept = Object.entries(edits).flatMap(([field, edit]) => {
    const saved = sent[field as PrField]
    if (!saved) return [[field, edit]]
    if (edit.held) {
      const from = written[field as PrField] ?? saved.to
      return [[field, { ...edit, from, to: saved === edit ? from : edit.to }]]
    }
    return saved === edit ? [] : [[field, { from: saved.to, to: edit.to }]]
  })
  return Object.fromEntries(kept) as PrEdits
}
