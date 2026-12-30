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
    cycle: 'enthält sich selbst'
  }
}
