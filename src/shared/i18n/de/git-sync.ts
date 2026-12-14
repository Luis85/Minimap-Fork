/** Fetch, Pull und Push in der Git-Leiste (git-integration/08, I4–I8, I14, I17, I22). */
export const gitSync = {
  fetch: 'Fetch',
  pull: 'Pull',
  push: 'Push',
  pullCount: (count: number) => (count > 0 ? `Pull (${count})` : 'Pull'),
  pushCount: (count: number) => (count > 0 ? `Push (${count})` : 'Push'),
  pushUpstream: 'Push (Upstream setzen)',
  cancel: 'Abbrechen',
  dismiss: 'Hinweis schließen',
  /** Wann zuletzt geholt wurde (I7), etwa „Stand: vor 2 Std.“. */
  fetchedStand: (when: string) => `Stand: ${when}`,
  neverFetched: 'nie geholt',
  justNow: 'gerade eben',
  terminalLabel: 'Git-Terminal',
  /** Scheitert der Push nach „Commit & Push“, bleibt der Commit. */
  commitKept: 'Commit blieb bestehen',
  /** Rückfrage vor Pull, wenn Sessions im Hauptordner arbeiten (I4). */
  pullSessions: {
    title: 'Pull?',
    action: 'Pull'
  },
  /** Rückfrage nach abgewiesenem Push (I5, I22): Knopf heißt nur „Force Push“. */
  forcePush: {
    title: 'Push abgewiesen',
    body: (upstream: string | undefined, behind: number) => {
      const target = upstream ?? 'Der Remote'
      const missing =
        behind > 0
          ? `${target} ist ${behind === 1 ? '1 Commit' : `${behind} Commits`} voraus. `
          : `${target} hat Commits, die lokal fehlen. `
      return `${missing}Ein Force Push ersetzt den Stand auf dem Remote mit dem lokalen Branch (push --force-with-lease).`
    },
    action: 'Force Push'
  },
  /** Wahl des Remotes beim ersten Push ohne Upstream, wenn mehrere Remotes da sind (I14). */
  remotePicker: {
    title: 'Remote für Push wählen',
    body: (branch: string) => `Für „${branch}“ ist noch kein Upstream gesetzt. Auf welches Remote soll gepusht werden?`,
    label: 'Remote',
    action: 'Push'
  }
}

export type GitSyncMessages = typeof gitSync
