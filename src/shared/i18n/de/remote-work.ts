/** „PR erstellen“ in einem Chat (remote-control/212; Teil von `remote.ts`). */
export const remoteWork = {
  create: 'PR erstellen',
  open: (number: number): string => `PR #${number} öffnen`,
  files: (count: number): string => (count === 1 ? '1 geänderte Datei' : `${count} geänderte Dateien`),
  more: (count: number): string => (count === 1 ? '1 weitere' : `${count} weitere`),
  /** Was hier anders heißt als bei einer Idee (`idea.problem`). */
  problem: {
    main: 'Der Chat arbeitet im Hauptordner.',
    shared: 'In diesem Worktree hat auch ein anderer Chat gearbeitet.',
    gone: 'Chat gerade nicht erreichbar.',
    empty: 'Keine Änderungen.',
    branch: 'Kein eigener Branch zum Hauptbranch gefunden. Am Rechner prüfen.',
    foreign: 'Der Branch enthält Commits von vor diesem Chat. Am Rechner prüfen.',
    changed: 'Änderungen oder Ziel sind nicht mehr dieselben.'
  }
}
