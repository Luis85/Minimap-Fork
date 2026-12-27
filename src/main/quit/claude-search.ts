/**
 * Fehlt `claude` sicher auf dem Rechner (E292, agenten-zugriff/68)? Gefragt erst, wenn der Kern enden soll und nur der
 * Status der Sessions von Claude offen ist. Jede Antwort kommt aus einer neuen Suche, nie aus einem früheren Ergebnis.
 */
import type { HostPlatform } from '../ports/host-platform'

/**
 * So lange wartet das Beenden auf die Suche: Unter macOS und Linux fragt sie die Login-Shell, die hängen kann, und
 * `minimap stop` bekommt seine Antwort binnen 30 s (`door-connection.ts`).
 */
const SEARCH_WITHIN_MS = 10_000
/** So oft sucht ein Kern, dessen Terminal zu ist. */
const SEARCH_AGAIN_MS = 30_000

export interface ClaudeOnHost {
  /** Hat der Nutzer ein eigenes Programm gewählt? Es kann überall liegen; dann sagt die Suche nichts. */
  chosen(): boolean
  missing: HostPlatform['claudeMissing']
}

export function claudeSearch({ chosen, missing }: ClaudeOnHost) {
  let running: Promise<boolean> | undefined
  let lastAt = -Infinity

  function search(): Promise<boolean> {
    running ??= missing()
      .catch(() => false)
      .finally(() => {
        running = undefined
        lastAt = performance.now()
      })
    return running
  }

  return {
    /** Ist beim Warten wieder eine Suche an der Reihe? */
    due: (): boolean => !chosen() && !running && performance.now() - lastAt >= SEARCH_AGAIN_MS,
    /** `false` auch bei jedem Zweifel, und wenn die Suche zu lange braucht. */
    async isMissing(): Promise<boolean> {
      if (chosen()) return false
      let timer: ReturnType<typeof setTimeout> | undefined
      const late = new Promise<false>((resolve) => {
        timer = setTimeout(() => resolve(false), SEARCH_WITHIN_MS)
      })
      const found = await Promise.race([search(), late]).finally(() => clearTimeout(timer))
      return found && !chosen()
    }
  }
}
