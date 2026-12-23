/** Wo die Whiteboards einer Umgebung liegen (app-whiteboards/05). */
import { childEntry, ROOT_ENTRY, type AbsolutePath, type EntryPath } from '../../shared/brands'
import type { EnvironmentFiles } from '../ports/environment-files'

const DEFAULT_LOCATION = childEntry(ROOT_ENTRY, 'Whiteboards')

/** Der Ordner der Whiteboards, relativ zur Umgebung. */
export function whiteboardLocation(
  _files: Pick<EnvironmentFiles, 'readText'>,
  _environment: AbsolutePath
): Promise<EntryPath> {
  return Promise.resolve(DEFAULT_LOCATION)
}
