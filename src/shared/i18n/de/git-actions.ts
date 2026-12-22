/** Die schreibenden Aktionen der Git-Leiste (ADR 0022, git-integration/04): Gründe als Wort und die Rückfrage bei Sessions (I4). */
import type { GitActionReason } from '../../git/git-actions'

export const gitActions = {
  admin: {
    addRemote: 'Remote hinzufügen',
    renameRemote: 'Remote umbenennen',
    setRemote: 'Remote-URL ändern',
    removeRemote: 'Remote entfernen',
    deleteTag: 'Lokales Tag löschen',
    publishTag: 'Tag veröffentlichen',
    warning:
      'Ändert die lokale Konfiguration oder Referenzen. Beim Entfernen eines Remotes entfallen auch seine Tracking-Branches.'
  },
  rewrite: {
    title: 'Lokalen Verlauf neu schreiben?',
    start: 'Rebase starten',
    warning:
      'Commit-IDs ändern sich. Weggelassene Commits verschwinden aus dem Branch. Andere Arbeitskopien bleiben unverändert.',
    split: 'Commit aufteilen',
    splitHint: 'Setzt den Index auf den Elterncommit zurück. Die Änderungen bleiben in der Arbeitskopie.',
    part: 'Vorgemerkten Teil committen'
  },
  revision: {
    branch: 'Branch anlegen',
    tag: 'Tag anlegen',
    rename: 'Branch umbenennen',
    'stash-files': 'Auswahl in Stash legen',
    'cherry-pick': 'Cherry-pick',
    revert: 'Commit rückgängig machen',
    merge: 'Zusammenführen',
    rebase: 'Rebase',
    soft: 'Reset · Soft',
    mixed: 'Reset · Mixed',
    continue: 'Fortsetzen',
    abort: 'Abbrechen',
    skip: 'Überspringen',
    done: 'Ausgeführt',
    command: 'Lokale Git-Aktion',
    name: 'Neuer Name',
    clean: 'Dieser Schritt erfordert einen ausgecheckten Branch und eine saubere Arbeitskopie.',
    hints: {
      branch: 'Legt den Branch ohne Wechsel an.',
      tag: 'Legt einen lokalen Tag ohne Signatur an.',
      rename: 'Benennt den ausgecheckten Branch um.',
      'stash-files': 'Entfernt die ausgewählten Änderungen aus der Arbeitskopie und speichert sie im Stash.',
      'cherry-pick': 'Übernimmt die Änderung als neuen Commit. Bei Konflikten hält Git an.',
      revert: 'Erstellt einen neuen Commit mit der umgekehrten Änderung.',
      merge: 'Führt den gewählten Commit in den ausgecheckten Branch ein. Konflikte sind möglich.',
      rebase:
        'Spielt lokale Commits auf der gewählten Basis neu ab. Die Commit-IDs ändern sich. Nicht für gemeinsam genutzte Historie verwenden.',
      soft: 'Verschiebt den Branch. Index und Arbeitsdateien bleiben erhalten. Prüfe veröffentlichte Commits vorab.',
      mixed:
        'Verschiebt den Branch und ersetzt den Index. Die Arbeitsdateien bleiben erhalten. Prüfe veröffentlichte Commits vorab.',
      resume:
        'Abbruch oder Überspringen kann Konfliktlösungen und Änderungen verwerfen. Fortsetzen übernimmt die vorgemerkte Lösung.'
    }
  },
  operations: {
    switch: (branch: string) => `Zu „${branch}“ wechseln?`,
    pull: (mode: string) => `Pull (${mode}) ausführen?`,
    apply: (index: number) => `Stash ${index} anwenden?`,
    stash: 'Änderungen in einen Stash legen?',
    discard: (count: number) =>
      count === 1 ? 'Änderung an einer Datei verwerfen?' : `Änderungen an ${count} Dateien verwerfen?`,
    abort: (operation: string) => `${operation} abbrechen?`,
    continue: (operation: string) => `${operation} fortsetzen?`
  },
  previewUnavailable: {
    title: 'Sitzungsliste nicht verfügbar',
    body: 'Minimap kann die Sessions hier nicht vorab anzeigen. Vor der Aktion wird die Belegung verbindlich geprüft.',
    action: 'Einmal fortfahren'
  },
  installation: {
    ready: 'Git bereit',
    missing: 'Git nicht gefunden',
    'too-old': 'Git zu alt',
    unusable: 'Git nicht ausführbar',
    failed: 'Git-Prüfung fehlgeschlagen',
    check: 'Erneut prüfen',
    checking: 'Git wird geprüft …',
    required: (minimum: string) =>
      `Git ab ${minimum} ist für die Entwicklung erforderlich. Bestehende Arbeit bleibt zugänglich.`,
    install:
      'Installiere oder aktualisiere Git über git-scm.com und stelle sicher, dass git im Suchpfad liegt. Nach einer Änderung des Suchpfads Minimap neu starten.',
    'no-repo': 'Ordner ohne Git-Repository',
    'no-commits': 'Repository ohne ersten Commit',
    untrusted: 'Git vertraut diesem Repository nicht. Prüfe Eigentümer und Berechtigungen.',
    unavailable: 'Repository nicht lesbar'
  },
  /** Warum eine Aktion nicht gelang, als Wort für die Leiste. */
  unknownOccupancy:
    'Git-Aktion angehalten. Die Belegung des Arbeitsordners konnte nicht geprüft werden. Bitte erneut versuchen.',
  reasons: {
    'changed-commit': 'Der Commit enthält unerwartete Änderungen. Prüfe den Verlauf vor dem Push.',
    'applied-kept': 'Angewendet, Stash behalten. Nicht erneut anwenden.',
    'applied-uncertain': 'Angewendet. Stash-Liste prüfen. Nicht erneut anwenden.',
    partial: 'Verwerfen unvollständig. Dateiliste prüfen.',
    'no-destination': 'Kein Push-Ziel verfügbar. Eingerichtete Remotes prüfen.',
    'index-recovery':
      'Commit unterbrochen. HEAD und die gesicherte index.lock vor dem Fortfahren prüfen. Nicht ungeprüft wiederholen.',
    'remote-recovery': 'Löschung ungewiss. Nach Ende des Git-Prozesses Remote-Branch und HEAD.lock prüfen.',
    'deleted-locked': 'Branch gelöscht. Verbliebene HEAD.lock am Remote prüfen.',
    'remote-unsupported': 'Standardbranch lässt sich nicht sperren. Remote prüfen.',
    tracking: 'Push gelungen. Upstream konnte nicht gesetzt werden.',
    refused: 'Abgelehnt',
    busy: 'Läuft schon',
    missing: 'Kein Git',
    worktree: 'Nur im Hauptordner',
    failed: 'Fehlgeschlagen',
    rejected: 'Push abgewiesen',
    conflict: 'Konflikte',
    diverged: 'Auseinandergelaufen',
    'no-upstream': 'Kein Upstream',
    'not-merged': 'Nicht zusammengeführt',
    'local-changes': 'Änderungen im Weg',
    uncertain: 'Ergebnis ungewiss. Vor dem Wiederholen den Stand prüfen.',
    cancelled: 'Abgebrochen'
  } satisfies Record<GitActionReason, string>,
  /** Die Rückfrage vor Wechseln, Pull, Verwerfen und Stash (I4). */
  sessionsWorking: (count: number) =>
    count === 1 ? '1 Session arbeitet in diesem Ordner' : `${count} Sessions arbeiten in diesem Ordner`
}
