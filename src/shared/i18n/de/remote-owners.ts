/** Sessions an einen Agenten hängen, auf der Handyseite (Teil von `remote.ts`, remote-control/535). */
export const remoteOwners = {
  attach: 'An einen Agenten hängen',
  release: 'Vom Agenten lösen',
  releaseOne: (title: string): string => `Vom Agenten lösen: ${title}`,
  attached: (title: string, agent: string): string => `„${title}“ gehört jetzt zu ${agent}.`,
  attachedMany: (count: number, agent: string): string => `${count} Sessions gehören jetzt zu ${agent}.`,
  released: (title: string): string => `„${title}“ gehört zu keinem Agenten mehr.`,
  /** Auf der Seite des Agenten. */
  choose: 'Bestehende Sessions anhängen',
  confirm: (count: number): string => (count ? `${count} anhängen` : 'Anhängen'),
  search: 'Session suchen',
  none: 'Keine Session ohne Agenten',
  noHit: 'Keine Treffer',
  /** Warum es im Menü nicht geht. */
  closed: 'Projekt geschlossen',
  noAgents: 'Keine Agenten in diesem Projekt',
  unread: 'Agenten nicht geladen',
  reason: {
    gone: 'Das gibt es nicht mehr.',
    closed: 'Das Projekt ist geschlossen.',
    'no-agent': 'Diesen Agenten gibt es nicht mehr.',
    taken: 'Gehört inzwischen zu einem anderen Agenten.',
    failed: 'Nicht gespeichert.',
    offline: 'Keine Verbindung. Nicht bestätigt.'
  }
}
