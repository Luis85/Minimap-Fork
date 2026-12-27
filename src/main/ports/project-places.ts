/**
 * Port „Platz eines Ordners in seinem Projekt“ (mehrere-konten/21, D23): Ein Worktree gehört zu seinem Hauptprojekt, wo
 * immer er liegt. Synchron, weil Start, Fortsetzen und Anhängen die Kontoauswahl ohne Warten prüfen. Umgesetzt in
 * `adapters/node-files/project-places.ts`.
 */
export interface ProjectPlaces {
  /**
   * Derselbe Ordner im Hauptprojekt, wenn `path` in einem Worktree liegt, sonst `path` selbst. `undefined`: Der Ordner
   * gehört zu einem Worktree, dessen Projekt sich nicht feststellen lässt.
   */
  counterpart(path: string): string | undefined
}

/**
 * Was Git über einen Ordner sagt, von beiden Seiten geprüft (app-rahmen/133, E324). `worktree` heißt er nur, wenn seine
 * `.git`-Datei auf einen Eintrag im Git-Ordner des Hauptordners zeigt und dieser Eintrag zurück auf ihn. `counterpart` ist
 * derselbe Ordner im Hauptordner. `own`: kein Worktree, oder einer ohne Hauptordner (bloßes Repository). `unknown`: Er
 * gibt sich als Worktree aus, aber die Zugehörigkeit lässt sich nicht feststellen.
 */
export type WorktreeLink =
  | { readonly kind: 'own' }
  | { readonly kind: 'unknown' }
  | { readonly kind: 'worktree'; readonly folder: string; readonly counterpart: string }

/**
 * Port „Zugehörigkeit eines Worktrees“: Wer einen Wert mit Rechten erbt, braucht mehr als `ProjectPlaces`, das nur der
 * `.git`-Datei glaubt. Derselbe Adapter.
 */
export interface WorktreeLinks {
  linkOf(path: string): WorktreeLink
  /** Die Worktrees, die der Git-Ordner von `main` verzeichnet und die sich zu ihm bekennen; `[]`, wenn es keine gibt. */
  worktreesOf(main: string): readonly string[]
  /** Der Ordner ohne Verknüpfungen; gibt es ihn nicht, wie er ist. */
  realPath(path: string): string
}
