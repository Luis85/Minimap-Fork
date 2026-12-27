/** Das Menü „⋯“ eines Chats (remote-control/260; Teil von `remote.ts`). */
export const remoteMenu = {
  title: 'Aktionen',
  chat: 'Chat',
  wake: 'Wecken',
  file: 'Bei Änderung',
  daily: 'Täglich',
  events: 'Durch den Agenten',
  halted: 'Angehalten',
  off: 'Aus',
  subscriptions: (count: number): string => (count === 1 ? '1 Abo' : `${count} Abos`),
  /** Warum etwas gerade nicht geht. */
  offline: 'Keine Verbindung',
  busy: 'Gerade belegt',
  running: 'Der Agent arbeitet noch',
  asks: 'Eine Frage ist offen'
}
