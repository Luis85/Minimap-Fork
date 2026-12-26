/**
 * Was sich zwischen zwei Fassungen einer Liste geändert hat, für Ströme mit großen Listen (Board, workflow-board/71;
 * Workflow-Läufe, workflow-board/88): neue und geänderte Einträge und nur bei anderer Auswahl oder Folge die Folge aller.
 */
export interface ListChange<T> {
  changed: T[]
  /** Die Schlüssel aller Einträge, die es jetzt gibt. */
  order?: string[] | undefined
}

const same = (one: unknown, other: unknown): boolean => one === other || JSON.stringify(one) === JSON.stringify(other)

/** Die Änderung von `before` zu `after`; `keyOf` gibt jedem Eintrag seinen Schlüssel. */
export function listChange<T>(before: readonly T[], after: readonly T[], keyOf: (item: T) => string): ListChange<T> {
  const known = new Map(before.map((item) => [keyOf(item), item]))
  const changed = after.filter((item) => !same(known.get(keyOf(item)), item))
  const keys = after.map(keyOf)
  const moved = before.length !== after.length || before.some((item, at) => keyOf(item) !== keys[at])
  return { changed, ...(moved && { order: keys }) }
}
