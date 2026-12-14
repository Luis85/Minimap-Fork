/** Änderungen verwerfen in der Git-Leiste (git-integration/06, I4, I5, I17): Knöpfe, Rückfrage mit Dateiliste und Ergebnis als Wort. */
export const gitDiscard = {
  button: 'Verwerfen …',
  buttonAll: 'Alle verwerfen …',
  /** Titel der Rückfrage: bei einer Datei ihr Name, sonst die Anzahl. */
  titleOne: (name: string) => `${name} verwerfen?`,
  titleMany: (count: number) => `${count} Änderungen verwerfen?`,
  /** Angaben in der Rückfrage (I5, I4). */
  files: 'Dateien',
  untrackedLabel: 'Davon neu',
  untrackedBlocked:
    'Verwerfen gesperrt. Die Auswahl enthält neue Dateien, die Minimap nicht sicher löschen kann. Wähle nur verfolgte Dateien aus.',
  sessionsLabel: 'Sessions im Ordner',
  sessionsNamed: (sentence: string, names: string) => `${sentence}: ${names}`,
  unnamedSession: 'Unbenannte Session',
  /** Knöpfe im Dialog. */
  action: 'Verwerfen',
  running: 'Verwirft …',
  /** Grund einer fehlgeschlagenen Aktion als Wort (`gitActions.reasons`). */
  outcome: (word: string) => `Verwerfen: ${word}`
}

export type GitDiscardMessages = typeof gitDiscard
