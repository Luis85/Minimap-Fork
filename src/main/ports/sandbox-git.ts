/**
 * Das Repository einer neuen Sandbox (ADR 0045): eigener kleiner Port neben `GitCli`, denn nur Minimap selbst ruft
 * ihn, nur in einem Ordner, den es gerade angelegt hat. Befehle und Gründe stehen in ADR 0045.
 */
import type { AbsolutePath } from '../../shared/brands'

/** `missing`: Git fehlt oder ist zu alt. `detail` ist nur fürs Protokoll. */
export type SandboxGitRefusal = { reason: 'missing' | 'no-space' | 'failed'; detail?: string }

export interface SandboxGit {
  /** Ob Git da und neu genug ist; startet sonst nichts. */
  ready(): Promise<boolean>
  /**
   * Macht aus dem Ordner ein Repository auf `main` mit genau einem Commit aus allem, was darin liegt. `excluded`:
   * Einträge, die Git in diesem Repository nie zeigt (`.git/info/exclude`). Unabhängig von Identität, Hooks,
   * Vorlagen und Signatur des Nutzers; an dessen Konfiguration ändert es nichts.
   */
  firstCommit(
    folder: AbsolutePath,
    commit: { message: string; excluded: readonly string[] }
  ): Promise<{ hash: string } | SandboxGitRefusal>
}
