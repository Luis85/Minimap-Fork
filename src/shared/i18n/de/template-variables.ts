/** Die Beschreibungen der Vorlagenvariablen im Katalog der Einstellungen, je ID (`src/shared/template-variables/`). */
export const templateVariables = {
  file: 'Pfad des Tickets; in einer Session ohne Feature die Erwähnung der Datei',
  ticket: 'Pfad des Tickets; im neuen Feature das erste Ticket oder die Spezifikation',
  references: 'Dateireferenzen des Tickets als Liste mit Überschrift',
  task: 'Auftrag nach Phase und Typ des Tickets',
  spec: 'Spezifikation des Features',
  name: 'Titel des Features oder des Epics',
  folder: 'Ordner des Features',
  description: 'Beschreibung des Features oder des Epics',
  epic: 'ID des Epics',
  features: 'Features des Epics, je eine Zeile',
  worktree: 'Name des Worktrees',
  branch: 'Branch des Worktrees',
  base: 'Basis des Worktrees',
  project: 'Name des Projektordners',
  tickets: 'Ordner der Tickets',
  section: 'Minimap-Abschnitt der Agenten-Datei'
}

export type TemplateVariableMessages = typeof templateVariables
