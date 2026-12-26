/** Die Client-Tokens einer Umgebung, wie die Oberfläche sie zeigt (agenten-zugriff/15): ohne Hash, Token und Ordner. */
import type { ClientTokenRow } from '../../shared/agent-api/operations/decide-who-has-access'
import { sameFolder, type PathPlatform } from '../../shared/path-containment'
import type { ClientTokenEntry } from './callers-client-tokens'

export const clientTokenRowOf = ({ clientId, name, hint, createdAt }: ClientTokenEntry): ClientTokenRow => ({
  clientId,
  name,
  hint,
  createdAt
})

/** Die Zeilen einer Umgebung, verglichen wie im Register der Zugriffe, älteste zuerst. */
export function clientTokenRowsIn(
  entries: readonly ClientTokenEntry[],
  environment: string,
  platform: PathPlatform
): ClientTokenRow[] {
  return entries
    .filter((entry) => sameFolder(entry.environment, environment, platform))
    .sort((a, b) => a.createdAt - b.createdAt)
    .map(clientTokenRowOf)
}
