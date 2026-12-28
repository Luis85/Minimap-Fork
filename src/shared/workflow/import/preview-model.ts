/**
 * Die Formen der Vorschau eines Imports, ohne den Plan und das Lesen der Quelle: Der Vertrag und die Operationen brauchen nur
 * sie, und was von dort erreichbar ist, kommt ohne YAML aus. Gerechnet wird in `preview.ts`.
 */

/**
 * Was mit einer Datei geschieht, in dieser Reihenfolge geprüft:
 * `already-imported` (Pfad steht schon in `imported_from`, oder die `source_id`
 * steht schon an einem Ticket bzw. Feature derselben Stufe),
 * `invalid-frontmatter` (Frontmatter nicht lesbar: nicht importiert), `skipped` (ohne Typ
 * oder Typ „Nicht importieren“), `duplicate-name` (ein zweiter Eintrag trägt
 * denselben Namen), `parent-not-found` (Elternfeld ohne eindeutiges Ziel),
 * sonst die Stufe; ein Ticket ohne Feature ist `without-feature`. Die Ausgänge
 * `duplicate-name` und `parent-not-found` werden trotzdem importiert (ein
 * Ticket dann ins Feature „Ohne Feature“), sie zählen nur in ihrer eigenen Zeile.
 */
export const importOutcomes = [
  'epic',
  'feature',
  'ticket',
  'without-feature',
  'parent-not-found',
  'duplicate-name',
  'skipped',
  'invalid-frontmatter',
  'already-imported'
] as const
export type ImportOutcome = (typeof importOutcomes)[number]

/** Ausgänge mit eigener Liste in der Vorschau: Was hier steht, entsteht nicht oder nicht dort, wo es hingehört. */
export const listedOutcomes = [
  'without-feature',
  'parent-not-found',
  'duplicate-name',
  'skipped',
  'invalid-frontmatter',
  'already-imported'
] as const satisfies readonly ImportOutcome[]
export type ListedOutcome = (typeof listedOutcomes)[number]

export interface ImportPreview {
  epics: { fresh: number; reused: number }
  /** Neue Features (ohne vorhandene Ordner früherer Importe). */
  features: number
  tickets: number
  counts: Record<ImportOutcome, number>
  lists: Record<ListedOutcome, string[]>
}
