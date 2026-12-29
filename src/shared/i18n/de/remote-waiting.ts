/** Nachrichten vom Handy, die am Rechner auf das Ende des Laufs warten (remote-control/64, 244; Teil von `remote.ts`). */
export const remoteWaiting = {
  title: 'Wartende Nachrichten',
  queued: 'Wartet',
  folder: 'Wartet auf den Arbeitsordner',
  paused: 'Pausiert',
  withdraw: 'Zurücknehmen',
  count: (count: number): string => (count === 1 ? '1 Nachricht wartet' : `${count} Nachrichten warten`),
  /** Beim Unterbrechen: Was danach geschieht. */
  after: 'Danach geht deine wartende Nachricht ab.',
  /** Warum sie pausieren. */
  why: {
    failed: 'Angehalten, weil zwei Aufträge nacheinander scheiterten.',
    blocked: 'Angehalten, weil der Chat sie gerade nicht annimmt.',
    missing: 'Angehalten, weil ein Eintrag nicht mehr da ist.',
    right: 'Angehalten, weil dem Gerät das Recht für Freigaben fehlt.'
  },
  unclear: 'Offen, ob deine Nachricht ankam.',
  send: 'Jetzt senden',
  later: 'Nach dem Auftrag senden',
  again: 'Noch einmal senden'
}
