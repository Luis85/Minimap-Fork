/** Nachrichten vom Handy, die am Rechner auf das Ende des Laufs warten (remote-control/64, 244; Teil von `remote.ts`). */
export const remoteWaiting = {
  title: 'Wartende Nachrichten',
  queued: 'Wartet',
  paused: 'Pausiert',
  withdraw: 'Zurücknehmen',
  count: (count: number): string => (count === 1 ? '1 Nachricht wartet' : `${count} Nachrichten warten`),
  /** Warum sie pausieren. */
  why: {
    denied: 'Angehalten, weil du eine Freigabe abgelehnt hast.',
    unanswered: 'Angehalten, weil eine Freigabe offen blieb.',
    interrupted: 'Angehalten, weil der Auftrag davor unterbrochen wurde.',
    failed: 'Angehalten, weil der Auftrag davor scheiterte.',
    blocked: 'Angehalten, weil der Chat sie nicht annahm.',
    missing: 'Angehalten, weil ein Eintrag nicht mehr da ist.'
  },
  unclear: 'Offen, ob deine Nachricht ankam.',
  send: 'Jetzt senden',
  later: 'Nach dem Auftrag senden',
  again: 'Noch einmal senden'
}
