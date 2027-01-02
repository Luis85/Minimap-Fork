/** Nachrichten vom Handy, die nicht mehr von selbst hinausgehen (remote-control/157; Teil von `remote.ts`). */
export const remoteLapsed = {
  title: 'Nicht zugestellte Nachrichten',
  state: 'Nicht zugestellt.',
  why: {
    off: 'Remote Control wurde am Rechner ausgeschaltet.',
    restart: 'Minimap wurde neu gestartet.'
  },
  unclear: 'Offen, ob deine Nachricht ankam.',
  /** Nur ihr Text ist noch da. */
  bare: 'Bilder und Dateien fehlen.',
  resend: 'Erneut senden',
  count: (count: number): string =>
    count === 1 ? '1 Nachricht nicht zugestellt' : `${count} Nachrichten nicht zugestellt`
}
