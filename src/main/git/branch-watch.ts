/**
 * Beobachtet den Branch einer Umgebung für den Strom `git.watch-branch`. Die App sieht regelmäßig nach
 * den paar Dateien, aus denen sich der Branch ergibt (`.git` und `HEAD`). So
 * merkt sie auch, wenn ein Repo entsteht oder verschwindet, und beobachtet nicht
 * das ganze Repo. Eine kurze Folge von Änderungen, etwa bei einem Rebase,
 * ergibt nur den Stand, den die Anzeige beim nächsten Nachsehen vorfindet.
 *
 * Bewusst nicht über den Port `FileWatcher` (performance/01): `.git` kann in jedem
 * Ordner über der Umgebung entstehen und als Datei auf einen Ordner anderswo
 * zeigen (Worktree, Submodul). Ein Wächter müsste jeden Ordner darüber und das
 * Ziel beobachten und bei jeder Änderung neu anhängen. Ein Zeitgeber je
 * Umgebung, der jemand folgt, je Durchgang einige `stat` und das Lesen von `HEAD`; solange sich
 * nichts ändert, seltener (`poll`, architecture/91).
 */
import type { AbsolutePath } from '../../shared/brands'
import type { GitFiles } from '../ports/git-files'
import { readGitBranch } from './branch'
import type { GitCheckoutWatch } from './checkout-watch'
import { createEnvironmentWatch } from './environment-watch'
import { poll } from '../../shared/util/follow'

/** So oft sieht die App nach dem Branch, solange sich etwas ändert. */
const CHECK_MS = 500

/** Meldet den Branch und danach jede Änderung. Gibt eine Funktion zum Beenden zurück. */
export function watchGitBranch(
  environmentPath: AbsolutePath,
  show: (branch: string | undefined) => void,
  files: GitFiles,
  checkMs = CHECK_MS
): () => void {
  const poller = poll<string | null>({
    // Ohne Repo `null`: Auch das meldet die Anzeige, das erste Mal immer.
    look: async () => (await readGitBranch(environmentPath, files)) ?? null,
    async apply(branch, live) {
      if (live()) show(branch ?? undefined)
      return true
    },
    ms: checkMs,
    // `readGitBranch` wirft nicht; was doch fliegt, kommt beim nächsten Mal wieder.
    failed: () => undefined
  })
  return () => poller.close()
}

/** Der Branch je Umgebung: Der Zusammenbau baut das einmal, so teilen zwei Zusammenbauten keinen Teil (architecture/99). */
export function createBranchWatch(files: GitFiles, checkouts: Pick<GitCheckoutWatch, 'refreshGitCheckout'>) {
  const { follow, dispose } = createEnvironmentWatch<string | null>((environment, seen) => ({
    // Er sieht ohnehin nach höchstens zwei Sekunden wieder nach.
    now: () => undefined,
    close: watchGitBranch(
      environment,
      (branch) => {
        seen(branch ?? null)
        // Neuer Branch, neuer Zustand: nicht auf den nächsten Abstand warten.
        checkouts.refreshGitCheckout(environment)
      },
      files
    )
  }))
  return {
    /** Folgt dem Branch der Umgebung: erst der Stand, danach jede Änderung; `null` ohne Repository. */
    follow,
    /** Beendet die Wächter aller Umgebungen: mit dem Haupt-Teil der Erweiterung Git (architecture/130). */
    dispose
  }
}
