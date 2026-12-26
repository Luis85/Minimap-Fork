/**
 * Eingaben an einer Akte, bis sie gespeichert sind (REL-154): je Feld der Text und der Wert, auf dem er beruht. So
 * überschreibt Speichern nie etwas, das der Nutzer nicht gesehen hat, auch wenn die Akte dazwischen neu gelesen wurde.
 */
import type { PullRequest } from '../../../shared/pull-requests'

export type PrField = 'title' | 'description' | 'tickets' | 'base' | 'blockers'

export interface FieldEdit {
  /** Der Wert der Akte, den der Nutzer vor sich hatte. */
  readonly from: string
  readonly to: string
}
export type PrEdits = { readonly [F in PrField]?: FieldEdit }

/** Ein Feld, das außen und vom Nutzer verschieden geändert ist. */
export interface FieldConflict {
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

/** Ob beide Texte dasselbe speichern: Leerraum am Rand und leere Zeilen einer Liste zählen nicht. */
export function sameValue(field: PrField, one: string, other: string): boolean {
  const stored = (text: string) =>
    field === 'tickets' || field === 'blockers' ? entriesOf(text).join('\n') : text.replaceAll('\r\n', '\n').trim()
  return stored(one) === stored(other)
}

/** Eine Eingabe, die nichts ändert, weicht einem neuen Stand der Akte. */
function liveEdit(edits: PrEdits, field: PrField, today: string): FieldEdit | undefined {
  const edit = edits[field]
  if (!edit) return undefined
  return sameValue(field, edit.to, edit.from) && !sameValue(field, edit.from, today) ? undefined : edit
}

/** Was das Feld zeigt und Speichern schickt: die Eingabe, sonst der heutige Wert. */
export const editedValue = (edits: PrEdits, field: PrField, pr: PullRequest): string =>
  liveEdit(edits, field, recordValue(pr, field))?.to ?? recordValue(pr, field)

/** Die Eingaben samt dem getippten Text; einer, der wieder wie die Akte dasteht, fällt weg. */
export function withInput(edits: PrEdits, field: PrField, to: string, pr: PullRequest): PrEdits {
  const { [field]: _before, ...others } = edits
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
    return saved === edit ? [] : [[field, { from: saved.to, to: edit.to }]]
  })
  return Object.fromEntries(kept) as PrEdits
}
