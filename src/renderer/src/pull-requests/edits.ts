/**
 * Eingaben an einer Akte, bis sie gespeichert sind (REL-154): je Feld der Text und der Wert, auf dem er beruht. So
 * überschreibt Speichern nie etwas, das der Nutzer nicht gesehen hat, auch wenn die Akte dazwischen neu gelesen wurde.
 */
import type { PullRequest } from '../../../shared/pull-requests'

export type PrField = 'title' | 'description' | 'tickets' | 'base' | 'blockers'

interface FieldEdit {
  /** Der Wert der Akte, den der Nutzer vor sich hatte. */
  readonly from: string
  readonly to: string
  /** Seit dem Öffnen des Formulars gemerkt: Eine fremde Änderung fragt auch ohne eigene Eingabe. */
  readonly held?: true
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

/** Eine Zeile, die nur ein Ticket nennt; mit Erläuterung ist sie Text der Beschreibung. */
const TICKET_LINE = /^- `[\w.\-/]+\/issues\/[^\s`/]+\.md`$/

/** Die Beschreibung ohne die bloße Liste unter `## Tickets`: Diese gehört zum Feld „Tickets“ und fragt nur dort. */
function withoutTicketList(text: string): string {
  const lines = text.split('\n')
  const start = lines.findIndex((line) => /^## Tickets\s*$/.test(line))
  if (start < 0) return text
  const next = lines.findIndex((line, at) => at > start && line.startsWith('## '))
  const end = next < 0 ? lines.length : next
  const words = lines.slice(start + 1, end).filter((line) => line.trim() && !TICKET_LINE.test(line))
  return [...lines.slice(0, start), ...words, ...lines.slice(end)].join('\n')
}

/** Was das Feld speichert: Leerraum am Rand und leere Zeilen einer Liste zählen nicht. */
function storedValue(field: PrField, text: string): string {
  if (field === 'tickets' || field === 'blockers') return entriesOf(text).join('\n')
  const plain = text.replaceAll('\r\n', '\n')
  return (field === 'description' ? withoutTicketList(plain) : plain).trim()
}

/** Ob beide Texte dasselbe speichern. */
export const sameValue = (field: PrField, one: string, other: string): boolean =>
  storedValue(field, one) === storedValue(field, other)

/** Die Werte beim Öffnen des Formulars; bis zum Speichern oder Verwerfen beruht jede Eingabe auf ihnen. */
export const openedEdits = (pr: PullRequest, fields: readonly PrField[]): PrEdits =>
  Object.fromEntries(fields.map((field) => [field, heldAt(recordValue(pr, field))]))

/** Ein gemerktes Feld ohne eigene Änderung an diesem Wert. */
export const heldAt = (value: string): FieldEdit => ({ from: value, to: value, held: true })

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

export function conflictOf(edits: PrEdits, field: PrField, pr: PullRequest): FieldConflict | undefined {
  const other = recordValue(pr, field)
  const edit = liveEdit(edits, field, other)
  if (!edit || sameValue(field, edit.from, other) || sameValue(field, edit.to, other)) return undefined
  return { base: edit.from, own: edit.to, other }
}

/** Nach dem Speichern von `sent`: Was seitdem getippt wurde, bleibt und beruht auf dem Gespeicherten. */
export function withoutSent(edits: PrEdits, sent: PrEdits): PrEdits {
  const kept = Object.entries(edits).flatMap(([field, edit]) => {
    const saved = sent[field as PrField]
    if (!saved) return [[field, edit]]
    if (edit.held) return [[field, { ...edit, from: saved.to }]]
    return saved === edit ? [] : [[field, { from: saved.to, to: edit.to }]]
  })
  return Object.fromEntries(kept) as PrEdits
}
