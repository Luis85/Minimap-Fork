/** Ob der Diff einer Datei Zugangsdaten zeigte, auch die einer anderen Datei darin (agenten-zugriff/73). */
import { CREDENTIAL_FILE } from '../../shared/credential-files'
import { coveredBy } from '../../shared/git/covered-rows'
import type { CredentialRows, NamedFile } from '../ports/repository-view'

export const credentialFile = { ok: false, reason: CREDENTIAL_FILE } as const

/** Der Grund, wenn der Diff von `file` Zugangsdaten zeigte, auch unter seinem alten Namen; ohne `credentials` nie. */
export async function credentialRefusal(
  file: NamedFile,
  changes: readonly NamedFile[],
  credentials: CredentialRows | undefined
): Promise<typeof credentialFile | undefined> {
  const found = await credentials?.([file, ...coveredBy(changes, file)])
  return found?.length ? credentialFile : undefined
}
