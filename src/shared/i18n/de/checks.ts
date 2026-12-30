/** Die Texte der Kern-Erweiterung `checks` (checks/04). */
export const checks = {
  title: 'Checks',
  durations: 'Laufzeiten der Checks',
  /** Warum `checks.save` einen Text nicht annimmt (checks/09). */
  reasons: {
    yaml: 'kein gültiges YAML',
    field: 'Feld unbekannt',
    choice: 'genau eines von run, command, checks, confirm und remote',
    value: 'Wert passt nicht',
    event: 'Ereignis unbekannt',
    script: 'Skript fehlt',
    check: 'genannter Check fehlt oder ist ungültig',
    'no-branch': 'kein Ordner mit seinem Branch',
    'pull-closed': 'Pull Request schon gemergt oder geschlossen',
    remote: 'läuft woanders, Minimap startet ihn nicht',
    required: 'Pflicht-Check: das darf nur der Mensch',
    project: 'so heißt schon ein Check des Projekts',
    cycle: 'enthält sich selbst'
  }
}
