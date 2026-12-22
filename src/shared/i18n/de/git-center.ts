export const gitCenter = {
  title: 'Git-Kontrollzentrum',
  back: 'Zurück',
  refresh: 'Aktualisieren',
  local: 'Lokale Branches',
  remote: 'origin · lokal bekannt',
  trees: 'Worktrees',
  search: 'Geladene Commits durchsuchen',
  empty: (count: number) =>
    count === 1 ? 'Keine Treffer im geladenen Commit' : `Keine Treffer in ${count} geladenen Commits`,
  count: (count: number) => (count === 1 ? '1 Datei' : `${count} Dateien`),
  outside: 'Der gewählte Commit liegt außerhalb des Filters.',
  reveal: 'Im Verlauf zeigen',
  inspect: 'Zur Auswahl springen',
  readError: (area: string, reason: string) => `${area} konnte nicht geladen werden. ${reason}`,
  hint: 'Commit oder geänderte Datei auswählen',
  conflicts: 'Konflikte',
  emptyTree: 'Leerer Baum',
  index: 'Index',
  files: 'Arbeitskopie',
  limited: 'Ladegrenze erreicht',
  merge: 'Merge',
  unknown: 'Stand unbekannt'
}
