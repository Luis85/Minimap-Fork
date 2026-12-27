/** Eine Antwort mit einem Tipper annehmen oder ablehnen (remote-control/206; Teil von `remote.ts`). */
export const remoteVerdict = {
  title: 'Antwort bewerten',
  /** Geht als Nachricht an den Agenten (remote-control/220). */
  help: 'Bring mich kurz auf Stand: Was ist fertig, was ist offen, und was brauchst du von mir? Erklär es einfach.',
  sends: (text: string) => `„${text}“ senden`
}
