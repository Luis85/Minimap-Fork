/**
 * Welche Dateien der Diff einer Datei zeigen kann (git/08, agenten-zugriff/73). Einen Pfad, der im anderen Stand ein
 * Ordner war, zeigt Git mit allem, was darin liegt.
 */

/** Eine Zeile einer Liste aus Git, bei einer Umbenennung mit dem alten Namen. */
interface Row {
  path: string
  from?: string | null
}

/** Die Zeilen von `changes`, die der Diff von `file` mit zeigt, `file` selbst eingeschlossen. */
export function coveredBy<T extends Row>(changes: readonly T[], file: Row): T[] {
  const asked = [file.path, file.from].filter((path) => typeof path === 'string')
  const covers = (path: string | null | undefined) =>
    typeof path === 'string' && asked.some((one) => `${path}/`.startsWith(`${one}/`))
  return changes.filter(({ path, from }) => covers(path) || covers(from))
}
