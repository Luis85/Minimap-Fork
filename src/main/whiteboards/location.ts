/** Wo die Whiteboards einer Umgebung liegen (app-whiteboards/07). */
import { childEntry, ROOT_ENTRY, type AbsolutePath, type EntryPath } from '../../shared/brands'
import { ENVIRONMENT_FILE } from '../../shared/environment-file/model'
import { readEnvironmentText } from '../../shared/environment-file/read'
import { relativePath } from '../../shared/workflow/paths'
import type { EnvironmentFiles } from '../ports/environment-files'

const DEFAULT_LOCATION = childEntry(ROOT_ENTRY, 'Whiteboards')

/**
 * Der Ordner der Whiteboards, relativ zur Umgebung: `whiteboards` in `ENVIRONMENT.md`, bei jedem Aufruf frisch gelesen.
 * Fehlt die Datei oder das Feld oder taugt es nicht, gilt die Vorgabe (ADR 0038).
 */
export async function whiteboardLocation(
  files: Pick<EnvironmentFiles, 'readText'>,
  environment: AbsolutePath
): Promise<EntryPath> {
  const file = await files.readText(environment, ENVIRONMENT_FILE)
  const read = 'reason' in file ? undefined : readEnvironmentText(file.text)
  const named = read?.kind === 'ok' ? read.fields.whiteboards : null
  return (named !== null && relativePath(named)) || DEFAULT_LOCATION
}
