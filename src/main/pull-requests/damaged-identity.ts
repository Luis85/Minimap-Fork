/**
 * Was eine beschädigte Akte noch über ihren Pull Request verrät, aus der Datei gelesen (native-pull-requests/29, 33).
 * Die Regel steht in `shared/damaged-record.ts`; hier bekommt sie die Leser der App.
 */
import type { AbsolutePath, EntryPath } from '../../shared/brands'
import { recordIdentity, wholeHead, type RecordIdentity } from '../../shared/damaged-record'
import { isSafeRefName } from '../../shared/git/ref-name'
import { readYamlHead } from '../../shared/yaml-head'
import type { EnvironmentFiles } from '../ports/environment-files'

/** So viel vom Anfang der Datei zählt; der Kopf steht vorn. */
const MAX_BYTES = 1024 * 1024

const READERS = { read: readYamlHead, isBranch: isSafeRefName }

/** Was der Text einer beschädigten Akte noch über ihren Pull Request verrät, wie `identityIn` im Skript. */
export const identityIn = (text: string): RecordIdentity => recordIdentity(text, READERS, wholeHead(text, READERS))

/** Dasselbe für eine Datei; `undefined`, wenn sie sich nicht öffnen lässt. */
export async function identityAt(
  files: Pick<EnvironmentFiles, 'readBytes'>,
  root: AbsolutePath,
  path: EntryPath
): Promise<RecordIdentity | undefined> {
  // Als Bytes: Auch eine Datei, die kein UTF-8 oder zu groß ist, kann ihren Branch noch nennen.
  const read = await files.readBytes(root, path, MAX_BYTES, { mode: 'start' })
  return 'reason' in read ? undefined : identityIn(new TextDecoder().decode(read.data))
}
