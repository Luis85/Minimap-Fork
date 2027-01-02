/** Freigaben auf der Handyseite (Teil von `remote.ts`): der Satz, mit dem eine beginnt, und ihre Antworten. */
export const remoteAsks = {
  command: 'Diesen Befehl ausführen?',
  write: (name: string): string => `„${name}“ schreiben?`,
  edit: (name: string): string => `„${name}“ ändern?`,
  files: 'Diese Dateien ändern?',
  tool: (name: string): string => `Werkzeug „${name}“ benutzen?`,
  /** Mit dem Server, von dem es kommt. */
  toolFrom: (name: string, server: string): string => `Werkzeug „${name}“ von „${server}“ benutzen?`,
  branch: 'Einen neuen Chat daraus beginnen?',
  /** Vor einem Text, den der Agent schrieb. */
  byAgent: 'Text des Agenten',
  begin: 'Chat beginnen',
  forChat: 'Für diesen Chat erlauben',
  forProject: 'Für dieses Projekt erlauben',
  halt: 'Lauf anhalten',
  /** Weitere Anfragen, die nach dieser kommen. */
  more: (count: number): string => `noch ${count} weitere`,
  /** Nach der Zusage des Rechners, vor dem, was es betraf. */
  allowed: 'Erlaubt',
  denied: 'Abgelehnt',
  allAllowed: 'Alles erlaubt',
  replied: 'Antwort gesendet',
  /** Unter einem Ausschnitt, der noch weitergeht; ein Tipp blättert. */
  rest: (lines: number): string => (lines === 1 ? 'noch 1 Zeile' : `noch ${lines} Zeilen`)
}
