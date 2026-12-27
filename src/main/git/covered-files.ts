/**
 * Welche Dateien der Diff einer Datei zeigen kann (git/08, agenten-zugriff/73). Einen Pfad, der im anderen Stand ein
 * Ordner war, zeigt Git mit allem, was darin liegt.
 */
import { CREDENTIAL_FILE } from '../../shared/credential-files'
import type { CredentialRows, NamedFile } from '../ports/repository-view'

/** Die Zeilen von `changes`, die der Diff von `file` mit zeigt, `file` selbst eingeschlossen. */
export function coveredBy<T extends NamedFile>(changes: readonly T[], file: NamedFile): T[] {
  const asked = [file.path, file.from].filter((path) => typeof path === 'string')
  const covers = (path: string | null | undefined) =>
    typeof path === 'string' && asked.some((one) => `${path}/`.startsWith(`${one}/`))
  return changes.filter(({ path, from }) => covers(path) || covers(from))
}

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
