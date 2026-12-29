import type { NativeDraft } from '../../../shared/contract/native'
import { api } from '../app/api'

/** Eine Session kann in einem anderen Arbeitsordner liegen. Eingefügte Bilder und gespeicherte
 * Anhänge haben teils nur noch einen Namen; dann bleibt die Fläche trotzdem gemeldet. */
export function shownReferences(cwd: string | undefined, references: NativeDraft['references'], files: File[] = []) {
  const paths = files.map((file) => api.pathOfFile(file)).filter(Boolean)
  for (const reference of references) {
    if ('entry' in reference) paths.push(cwd ? cwd + '/' + reference.entry : reference.entry)
  }
  return paths.length || references.some((entry) => entry.kind === 'attachment') ? { paths } : undefined
}
