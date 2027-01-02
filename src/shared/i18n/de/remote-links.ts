/** Womit ein Chat verknüpft ist (remote-control/238; Teil von `remote.ts`). */
export const remoteLinks = {
  title: 'Verknüpft mit',
  kinds: {
    ticket: 'Ticket',
    feature: 'Feature',
    epic: 'Epic',
    'pull-request': 'Pull Request',
    branch: 'Branch',
    worktree: 'Worktree',
    'work-context': 'Arbeitsstand'
  },
  /** Die Überschriften, unter denen sie stehen (536). */
  groups: {
    ticket: 'Tickets',
    feature: 'Features',
    epic: 'Epics',
    'pull-request': 'Pull Requests',
    branch: 'Branches',
    worktree: 'Worktrees',
    'work-context': 'Arbeitsstände'
  },
  /** Auf der Seite eines Agenten: womit seine Sessions verknüpft sind. */
  ofAgent: 'Verknüpft',
  states: { done: 'Erledigt', merged: 'Gemergt', closed: 'Geschlossen', gone: 'Nicht mehr da' },
  gone: 'Diese Verknüpfung führt nirgends mehr hin.',
  /** Wer sie setzte. */
  byAgent: 'Vom Agenten',
  /** Der Chat arbeitet an diesem Ticket; mit den anderen ist er bloß verknüpft. */
  working: 'Arbeitet daran',
  was: (id: string): string => `früher ${id}`,
  remove: (target: string): string => `Verknüpfung mit ${target} lösen?`,
  /** Die Überschrift einer Frage nach mehreren; je Ziel folgt eine Zeile. */
  releaseMany: (count: number): string => `${count} Verknüpfungen lösen?`,
  changeMany: (count: number): string => `${count} Verknüpfungen ändern?`,
  /** Je Zeile einer gemischten Frage: was mit diesem Ziel geschieht. */
  lines: {
    release: (target: string): string => `Lösen: ${target}`,
    replace: (old: string, target: string): string => `Ersetzen: ${old} durch ${target}`,
    source: (target: string): string => `Verknüpfen, statt nur zu lesen: ${target}`
  },
  release: (target: string): string => `Verknüpfung mit ${target} lösen`,
  source: (target: string): string => `${target} verknüpfen, statt nur daraus zu lesen?`,
  replace: (old: string, target: string): string => `${target} statt ${old} verknüpfen?`
}
