export const nativeQueue = {
  title: 'Warteschlange',
  add: 'Einreihen',
  active: 'Weiter nach erfolgreichem Abschluss',
  paused: 'Pausiert',
  pending: 'Wird gesendet …',
  pause: 'Pausieren',
  remove: 'Entfernen',
  edit: 'Nachricht bearbeiten',
  apply: 'Übernehmen',
  different: 'Im Verlauf steht ein anderer Text. Du kannst diese Fassung in die pausierte Warteschlange übernehmen.',
  discard: 'Verwerfen',
  next: 'Nächste senden',
  retry: 'Als neuen Auftrag senden',
  failed: 'Start nicht bestätigt. Prüfe vor dem erneuten Senden den Verlauf.',
  restricted: 'Wähle „Nur lesen“ oder Einzelfreigaben, um Nachrichten einzureihen.',
  hint: 'Schließen pausiert die Warteschlange. Nachrichten mit Einzelfreigaben warten immer auf „Nächste senden“.',
  steer: 'Jetzt umlenken',
  steerStatus: 'Diesen Text mit unveränderten Rechten an den laufenden Auftrag senden.',
  rejected: 'Korrektur nicht bestätigt. Prüfe vor dem erneuten Senden den Verlauf.',
  earlier: 'Nach oben',
  later: 'Nach unten',
  missing: 'Fehlende Dateien erneut anhängen oder die Bezüge vor dem Senden entfernen.',
  recover: 'In den Entwurf übernehmen',
  choose: 'Wähle die passenden Rechte oder übernimm die Nachricht als Entwurf mit Leserechten.',
  clear: 'Leere zuerst den aktuellen Entwurf.',
  conflict: 'Es gibt zwei Entwürfe. Welchen möchtest du behalten?',
  changed: (name: string, other: string) =>
    `„${name}“ und die gespeicherte Fassung „${other}“ unterscheiden sich. Gleiche den Auftrag an oder entferne die lokale Fassung und wähle erneut.`,
  removed: (name: string) =>
    `„${name}“ wurde anderswo entfernt. Kopiere den geänderten Text, entferne den Auftrag hier und wähle erneut.`,
  edited: (name: string) =>
    `Die frühere Fassung von „${name}“ steht im Verlauf. Die Änderung bleibt als neuer Auftrag pausiert.`,
  kept: (name: string) =>
    `Der hier entfernte Auftrag „${name}“ wurde anderswo geändert. Er bleibt bei beiden Wahlen erhalten. Du kannst ihn danach entfernen.`,
  excess: (name: string, count: number) =>
    `Zusammen sind es ${count === 1 ? '1 Auftrag' : count + ' Aufträge'} zu viel. Entferne hier überzählige Aufträge wie „${name}“ und wähle erneut.`,
  stored: 'Gespeicherten Entwurf',
  local: 'Aktuellen Entwurf',
  unsaved: 'Entwurf nicht lokal gespeichert. Prüfe Änderungen in einem anderen Fenster.',
  saveAgain: 'Erneut speichern',
  leaveUnsaved: 'Chatentwurf nicht gespeichert',
  leaveDetail:
    'Beim Schließen gehen ungesicherte Änderungen verloren. Die letzte gespeicherte Fassung bleibt erhalten.',
  returnToDraft: 'Zurück zum Entwurf',
  discardChanges: 'Änderungen verwerfen',
  full: 'Warteschlange voll.'
}
