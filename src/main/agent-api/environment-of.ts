/**
 * Zu welcher Umgebung ein Ordner gehört, für jede Session, die Minimap startet (agent-driven-interactions/02, Q75;
 * agenten-zugriff/25): der Ordner der Umgebung, einer ihrer Worktrees (auch neben ihr) oder ein Unterordner davon, in
 * jeder Schreibung, die das System als denselben Ordner liest (`cwdMatches`). Synchron, ohne das Dateisystem zu fragen.
 *
 * Liegt der Ordner in mehreren, gilt die Umgebung mit dem nächsten Ordner; ein Worktree, der selbst als Umgebung offen
 * ist, gehört zu sich, nicht zu der, deren Worktree er ist.
 */
import type { AbsolutePath } from '../../shared/brands'
import { cwdMatches, sameFolder, type PathPlatform } from '../../shared/path-containment'

export interface RunPlaces {
  /** Die Umgebungen, die die App kennt, mit dem Pfad, unter dem sie sie öffnet. */
  environments: readonly AbsolutePath[]
  /** Die Worktrees einer Umgebung. */
  rootsOf(environmentPath: AbsolutePath): readonly string[]
}

/** Wie weit ein Ordner unten liegt: Zahl seiner Namen, ohne leere. */
const depthOf = (path: string): number => path.split(/[\\/]/).filter(Boolean).length

/** Der Pfad der Umgebung, wie die App sie kennt; `undefined`, wenn der Ordner zu keiner gehört. */
export function environmentOfRun(cwd: string, places: RunPlaces, platform: PathPlatform): AbsolutePath | undefined {
  // Die Umgebungen selbst zuerst: Bei gleicher Tiefe gewinnt der frühere Eintrag.
  const known = places.environments.filter(
    (environment, index, all) => all.findIndex((other) => sameFolder(other, environment, platform)) === index
  )
  const roots = [
    ...known.map((environment) => ({ environment, root: environment as string })),
    ...known.flatMap((environment) => places.rootsOf(environment).map((root) => ({ environment, root })))
  ]
  let best: { environment: AbsolutePath; depth: number } | undefined
  for (const { environment, root } of roots) {
    const depth = depthOf(root)
    if (cwdMatches(root, cwd, platform) && (!best || depth > best.depth)) best = { environment, depth }
  }
  return best?.environment
}

/** Woher die Umgebungen kommen: offene Fenster, die Liste der letzten und ihre Worktrees. */
interface PlaceSources {
  registry: { environmentPages(): readonly { environment: { path: AbsolutePath } }[] }
  opener: { recentEnvironments(): readonly { path: AbsolutePath }[] }
  worktrees: { rootsOf(environmentPath: string): readonly string[] }
}

/**
 * Die Umgebungen für `environmentOfRun`. Auch die zuletzt geöffneten: Eine Session kann laufen oder geweckt werden,
 * während kein Fenster ihre Umgebung zeigt (Inbox im Hintergrund, Autopilot).
 */
export const placesOf = ({ registry, opener, worktrees }: PlaceSources): RunPlaces => ({
  environments: [
    ...registry.environmentPages().map(({ environment }) => environment.path),
    ...opener.recentEnvironments().map(({ path }) => path)
  ],
  rootsOf: (environmentPath) => worktrees.rootsOf(environmentPath)
})
