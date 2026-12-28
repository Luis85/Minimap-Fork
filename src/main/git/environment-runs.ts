/**
 * Laufende Arbeit je Umgebung unter einer Kennung, die der Kern vergibt (git/10): Wer sie abbricht oder liest, nennt
 * Umgebung und Kennung, kein Fenster. Eine Kennung aus einem anderen Ordner findet nichts.
 */
import { randomUUID } from 'node:crypto'
import type { AbsolutePath } from '../../shared/brands'
import { folderKey, type PathPlatform } from '../../shared/path-containment'

export function createEnvironmentRuns<Run extends { cancel(): void }>(platform: PathPlatform) {
  const open = new Map<string, { environment: string; run: Run }>()
  const keyOf = (environment: AbsolutePath) => folderKey(environment, platform)

  return {
    /** Nimmt einen Lauf auf; `ended` nimmt ihn wieder heraus. */
    add(environment: AbsolutePath, run: Run): { id: string; ended(): void } {
      const id = randomUUID()
      open.set(id, { environment: keyOf(environment), run })
      return { id, ended: () => void open.delete(id) }
    },
    of(environment: AbsolutePath, id: string): Run | undefined {
      const found = open.get(id)
      return found?.environment === keyOf(environment) ? found.run : undefined
    },
    /** Bricht jeden Lauf dieser Umgebung ab, ohne Angabe jeden. */
    cancelAll(environment?: AbsolutePath): void {
      const only = environment === undefined ? undefined : keyOf(environment)
      for (const one of [...open.values()]) if (only === undefined || one.environment === only) one.run.cancel()
    }
  }
}
