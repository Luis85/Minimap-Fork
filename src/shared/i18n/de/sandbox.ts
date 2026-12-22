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
  }
}

export type SandboxMessages = typeof sandbox
