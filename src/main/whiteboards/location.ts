/** Wo die Whiteboards einer Umgebung liegen (app-whiteboards/07). */
import { childEntry, ROOT_ENTRY, type AbsolutePath, type EntryPath } from '../../shared/brands'
import { DEFAULT_WHITEBOARDS, ENVIRONMENT_FILE } from '../../shared/environment-file/model'
import { readEnvironmentText } from '../../shared/environment-file/read'
import type { FileReason, Refused } from '../../shared/file-problem'
import { relativePath } from '../../shared/workflow/paths'
import type { EnvironmentFiles } from '../ports/environment-files'

const DEFAULT_LOCATION = childEntry(ROOT_ENTRY, DEFAULT_WHITEBOARDS)

/**
 * Der Ordner der Whiteboards, relativ zur Umgebung: `whiteboards` in `ENVIRONMENT.md`, bei jedem Auflisten und jeder
 * neuen Datei frisch gelesen. Fehlt die Datei oder das Feld oder taugt der Inhalt nicht, gilt die Vorgabe (ADR 0038);
 * lässt sie sich gerade nicht lesen, der Grund, sonst landete ein Whiteboard am falschen Ort.
 */
export async function whiteboardLocation(
  files: Pick<EnvironmentFiles, 'readText'>,
  environment: AbsolutePath
): Promise<EntryPath | Refused<FileReason>> {
  const file = await files.readText(environment, ENVIRONMENT_FILE)
  if ('reason' in file) return file.reason === 'missing' || file.reason === 'not-text' ? DEFAULT_LOCATION : file
  const read = readEnvironmentText(file.text)
  const named = read.kind === 'ok' ? read.fields.whiteboards : null
  return (named && relativePath(named)) || DEFAULT_LOCATION
}
