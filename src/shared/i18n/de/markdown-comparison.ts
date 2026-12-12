export const comparison = {
  title: 'Dokument vergleichen',
  base: 'Vergleichsbasis',
  pick: 'Benannten Stand wählen',
  previous: 'Vorige Zeilen',
  next: 'Nächste Zeilen',
  lines: (begin: number, end: number, total: number) => `Zeilen ${begin}–${end} von ${total}`,
  choices: {
    opening: 'Beim Öffnen',
    review: 'Letzte Prüfung',
    handoff: 'Letzte Übergabe',
    head: 'Git HEAD',
    named: 'Benannter Stand'
  },
  missing: {
    opening: 'Der Stand beim Öffnen ist nicht verfügbar.',
    review: 'Für diese Datei gibt es noch keine bestätigte Prüfung.',
    handoff: 'Für diese Datei gibt es noch keine bestätigte Übergabe.',
    named: 'Für diese Datei gibt es noch keinen benannten Stand.',
    deleted: 'Der gewählte Stand wurde gelöscht oder gehört zu einer anderen Datei.',
    noRepository: 'Dieser Ordner gehört zu keinem Git-Repository.',
    noGit: 'Git ist nicht verfügbar.',
    untracked: 'Diese Datei ist in Git HEAD noch nicht vorhanden.',
    tooLarge: 'Der Git-Stand ist größer als 1 MiB.',
    notText: 'Der Git-Stand ist kein lesbarer UTF-8-Text.',
    unavailable: 'Die Vergleichsbasis konnte nicht gelesen werden.'
  }
}
