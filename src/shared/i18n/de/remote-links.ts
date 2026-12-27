/** Womit ein Chat verknüpft ist (remote-control/238; Teil von `remote.ts`). */
export const remoteLinks = {
  title: 'Verknüpft mit',
  kinds: { ticket: 'Ticket', feature: 'Feature', epic: 'Epic', 'pull-request': 'Pull Request' },
  states: { done: 'Erledigt', merged: 'Gemergt', closed: 'Geschlossen', gone: 'Nicht mehr da' },
  gone: 'Diese Verknüpfung führt nirgends mehr hin.',
  /** Wer sie setzte. */
  byAgent: 'Vom Agenten',
  was: (id: string): string => `früher ${id}`,
  remove: (target: string): string => `Verknüpfung mit ${target} lösen?`,
  release: (target: string): string => `Verknüpfung mit ${target} lösen`,
  replace: (old: string, target: string): string => `${target} statt ${old} verknüpfen?`
}
