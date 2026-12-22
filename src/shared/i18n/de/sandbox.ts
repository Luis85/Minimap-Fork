/** Sandbox-Projekte (ADR 0045). */
const notCreated = 'Das Sandbox-Projekt ließ sich nicht anlegen'

export const sandbox = {
  create: 'Sandbox-Projekt',
  creating: 'Sandbox-Projekt wird angelegt …',
  chip: 'Sandbox',
  unchanged: 'Unverändert',
  changes: (n: number) => (n === 1 ? '1 Änderung' : `${n} Änderungen`),
  /** Git antwortete nicht oder die Markierung fehlt: weder „Unverändert“ noch eine Zahl. */
  changesUnknown: 'Änderungen unbekannt',
  /** Der angezeigte Name: Titel des Fensters, Umschalter und Liste der zuletzt geöffneten Ordner. */
  name: (date: string, time: string) => `Sandbox · ${date} ${time}`,
  /** Die Nachricht des ersten Commits. */
  firstCommit: 'Sandbox-Projekt angelegt',
  failed: {
    'no-git': `${notCreated}: Git fehlt oder ist zu alt.`,
    'no-space': `${notCreated}: Auf dem Laufwerk ist kein Platz mehr.`,
    denied: `${notCreated}: Die Schreibrechte fehlen.`,
    failed: `${notCreated}.`
  },
  /** Die Rückfrage beim Beenden (sandbox-projekt/09). */
  quit: {
    button: 'Beenden',
    remove: 'Löschen',
    stopAndRemove: 'Stoppen und löschen',
    keep: 'Behalten …',
    stays: 'Bleibt',
    outside: 'Session außerhalb läuft',
    sessions: (n: number) => (n === 1 ? '1 Session läuft' : `${n} Sessions laufen`),
    terminals: (n: number) => (n === 1 ? '1 Terminal läuft' : `${n} Terminals laufen`),
    worktrees: (n: number) => (n === 1 ? '1 Worktree' : `${n} Worktrees`),
    choiceOf: (name: string) => `Was mit „${name}“ geschieht`,
    closing: 'Minimap wird beendet',
    moving: 'Wird verschoben',
    notKept: (name: string) => `„${name}“ ließ sich nicht behalten.`,
    /** Warum eine Sandbox nicht umzog; `aborted` zeigt niemand. */
    keepReasons: {
      'not-sandbox': 'Der Ordner ist kein Sandbox-Projekt mehr.',
      'outside-root': 'Der Ordner liegt nicht mehr im Sandbox-Ordner.',
      'foreign-writer': 'Dort läuft eine Session außerhalb von Minimap.',
      running: 'Dort läuft noch eine Session oder ein Fenster ist offen.',
      busy: 'Ein Programm hält den Ordner.',
      exists: 'Am gewählten Ort liegt schon ein Ordner mit diesem Namen.',
      'invalid-place': 'Dieser Ort geht nicht.',
      'no-space': 'Auf dem Laufwerk ist kein Platz mehr.',
      denied: 'Die Schreibrechte fehlen.',
      failed: 'Das Verschieben ist fehlgeschlagen.'
    }
  }
}

export type SandboxMessages = typeof sandbox
