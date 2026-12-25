/**
 * Die Namen der Kernbereiche als feste Kern-Erweiterungen in Einstellungen › Erweiterungen, Gruppe „Immer an“
 * (oberflaechen-architektur/26), je Erweiterung ein Eintrag. Zieht ein Bereich mit seinem eigenen Katalog um,
 * kommt sein Name von dort und fällt hier weg.
 */
export const coreAreas = {
  sessions: 'Sessions',
  terminal: 'Terminal',
  board: 'Feature Backlog',
  workflows: 'Workflows',
  explorer: 'Dateien',
  preview: 'Vorschau',
  workContexts: 'Arbeitsstände',
  settings: 'Einstellungen',
  costs: 'Kosten',
  autopilot: 'Autopilot',
  agentAccess: 'Agentenzugriff',
  projectMap: 'Projektkarte',
  outsideImport: 'Import',
  whiteboard: 'Whiteboard',
  accounts: 'Konten'
}

export type CoreAreaMessages = typeof coreAreas
