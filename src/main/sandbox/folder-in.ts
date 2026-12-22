/** Ein Ordner unter einem geprüften, für den Port `SandboxFolders`. */
import { join } from 'node:path'
import * as v from 'valibot'
import type { AbsolutePath } from '../../shared/brands'

const folderSchema = v.pipe(v.string(), v.nonEmpty(), v.brand('AbsolutePath'))

/** Ohne weitere Teile der Ordner selbst. */
export const folderIn = (folder: string, ...parts: readonly string[]): AbsolutePath =>
  v.parse(folderSchema, join(folder, ...parts))
