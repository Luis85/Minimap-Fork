import { createFileSearch, createTextSearch } from '../explorer'
import { createImports } from '../outside-file-sync'
import type { AppParts } from './app-parts'
import type { Disposable } from '../ports/disposable'

/** Eine Importsteuerung für alle Fenster, auch bei mehreren Ansichten desselben Ordners. */
export function fileParts(
  parts: Pick<AppParts, 'imports' | 'textSearch'>,
  profile: string,
  own: <T extends Disposable>(value: T) => T
) {
  return {
    searches: createFileSearch(),
    texts: createTextSearch(parts.textSearch),
    ...(parts.imports && { imports: own(createImports(parts.imports(profile))) })
  }
}
