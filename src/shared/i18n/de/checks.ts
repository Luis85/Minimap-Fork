/** Die Texte der Kern-Erweiterung `checks` (checks/04). */
export const checks = {
  title: 'Checks',
  durations: 'Laufzeiten der Checks',
  /** Die Nachricht des Commits, wenn der Mensch am Handy einen Check eines Pull Requests ändert (checks/21). */
  commits: {
    add: (name: string): string => `Check ${name} hinzugefügt`,
    edit: (name: string): string => `Check ${name} geändert`,
    remove: (name: string): string => `Check ${name} gelöscht`
  },
  /** Warum `checks.save` einen Text nicht annimmt (checks/09). */
  reasons: {
    yaml: 'kein gültiges YAML',
    field: 'Feld unbekannt',
    choice: 'genau eines von run, command, checks, confirm und remote',
    value: 'Wert passt nicht',
    event: 'Ereignis unbekannt',
    script: 'Skript fehlt',
    document: 'Dokument: das liest und akzeptiert ein Mensch, oder es fehlt',
    check: 'genannter Check fehlt oder ist ungültig',
    group: 'offene Gruppe fehlt; es gibt sie nur im Projekt, mit checks: []',
    open: 'offene Gruppe: Sie läuft nicht selbst, nur ihre Checks am Pull Request',
    'no-branch': 'kein Ordner mit seinem Branch',
    'no-diff': 'kein Vergleich mit dem Ziel-Branch möglich',
    'pull-closed': 'Pull Request schon gemergt oder geschlossen',
    remote: 'läuft woanders, Minimap startet ihn nicht',
    required: 'Pflicht-Check: das darf nur der Mensch',
    project: 'so heißt schon ein Check des Projekts',
    cycle: 'enthält sich selbst'
  }
}
