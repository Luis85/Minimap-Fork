/**
 * Folgt der Installation von Git (`git.watch-requirement`, git/08) für alles, was danach neu zu lesen ist, ohne sie selbst
 * zu zeigen: der Checkout in der Statusleiste und die Git-Leiste.
 */
import type { GitRequirement } from '../../../shared/git/git-requirement'
import type { gitWatchRequirement } from '../../../shared/plugins/git/operations'
import { followStream } from './follow-stream'

/**
 * Meldet jede Änderung nach dem ersten Stand; das Ergebnis bestellt ab. Beginnt der Strom nach einem Abbruch neu, zählt
 * auch, was sich dazwischen änderte.
 */
export function onInstallationChanged(changed: () => void): () => void {
  let known: string | undefined
  const seen = ({ installation }: GitRequirement): void => {
    const now = JSON.stringify(installation)
    const before = known
    known = now
    if (before !== undefined && before !== now) changed()
  }
  return followStream<typeof gitWatchRequirement>(
    'git.watch-requirement',
    {},
    { snapshot: seen, change: seen, failed: () => undefined }
  )
}
