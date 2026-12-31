/** Die Checks eines Projekts auf der Handyseite (Teil von `remote.ts`, checks/14). */
export const remoteChecks = {
  title: 'Checks',
  empty: 'Noch keine Checks',
  emptyText: 'Ein Check prüft deine Pull Requests auf deinem Rechner.',
  unread: 'Checks nicht verfügbar. Ist die Erweiterung „Checks“ am Rechner an?',
  broken: 'Datei ungültig',
  waits: 'Wartet auf dich',
  pulls: 'Laufen bei Pull Requests',
  manual: 'Nur von Hand',
  missing: 'Freigabe fehlt',
  changed: 'Geändert, Freigabe fehlt',
  paused: 'Automatik pausiert',
  never: 'Noch nicht gelaufen',
  develop: 'Check mit Agent entwickeln',
  /** Der Vorschlag für die erste Nachricht. */
  developText:
    'Lass uns einen Check für unsere Pull Requests entwickeln. Frag mich zuerst, was er prüfen soll. Zugriff und Freigabe erteile ich am Handy unter „Einstellungen“, „Checks“.',
  change: 'Mit Agent ändern',
  changeText: (title: string, name: string): string =>
    `Ändere mit mir den Check „${title}“ (${name}). Frag mich zuerst, was anders werden soll.`,
  run: 'Jetzt starten',
  review: 'Inhalt prüfen',
  typical: (duration: string): string => `Meist ${duration} in den letzten 30 Tagen`,
  atPulls: 'Bei Pull Requests',
  automatic: 'Von selbst starten',
  required: 'Pflicht. Das steht in der Datei des Checks; ändern kann es dein Agent.',
  optional: 'Nicht Pflicht. Das steht in der Datei des Checks; ändern kann es dein Agent.',
  startsOn: 'Startet bei',
  starts: {
    'pull-requests.opened': 'Neuer Pull Request',
    'pull-requests.commit-pushed': 'Neuer Commit',
    'pull-requests.ready-for-review': 'Bereit zum Review'
  },
  newCommit: 'Ein neuer Commit beendet den Lauf zum alten.',
  pickFirst: 'Wähle, wann er startet.',
  approveFirst: 'Gib zuerst seinen Inhalt frei.',
  switchAgain: 'Er startet gerade nicht von selbst. Schalte ihn neu ein.',
  switchOn: (starts: readonly string[]): string =>
    `Von selbst starten bei: ${starts.join(', ')}? Der Check läuft dann auf deinem Rechner, ohne dich zu fragen, solange sein Inhalt freigegeben ist.`,
  switchOnYes: 'Ja, einschalten',
  approval: 'Freigabe',
  approvals: {
    granted: 'Für diesen Inhalt freigegeben',
    missing: 'Noch nicht freigegeben',
    changed: 'Der Inhalt hat sich seit dem letzten Lauf geändert.',
    unavailable: 'Gerade nicht lesbar'
  },
  /** Eine Sichtprüfung: Nur ein Mensch entscheidet sie. */
  judge: {
    waits: 'Wartet auf deine Prüfung',
    title: 'Zu prüfen',
    pull: (number: string): string => `Pull Request #${number}`,
    commit: (hash: string): string => `Commit ${hash}`,
    /** Am Pull Request. */
    where: 'Entscheiden kannst du unter „Einstellungen“, „Checks“.',
    note: 'Notiz (freiwillig)',
    passed: 'Bestanden',
    failed: 'Durchgefallen',
    ask: (passed: boolean): string =>
      `Als „${passed ? 'Bestanden' : 'Durchgefallen'}“ eintragen? Das Ergebnis dieses Laufs steht danach fest.`
  },
  /** Ein Dokument, das ein Mensch an einer Arbeit liest und annimmt (checks/24). */
  document: {
    row: 'Dokument zum Lesen',
    where: 'Lesen und akzeptieren kannst du es an jeder Arbeit unter „Prüfungen“.',
    at: (hash: string): string => `Stand ${hash}`,
    accept: 'Akzeptieren',
    decline: 'Ablehnen',
    accepted: 'Für diesen Stand akzeptiert',
    declined: 'Für diesen Stand abgelehnt',
    again: 'Neu entscheiden',
    lacks: {
      gone: 'Diesen Check gibt es nicht mehr.',
      missing: 'Das Dokument fehlt in diesem Stand, oder der Stand ist noch nicht auf dem Rechner.',
      large: 'Das Dokument ist zu lang, um es hier ganz zu zeigen.'
    }
  },
  /** Offene Gruppen: Das Projekt nennt sie, jede Arbeit füllt sie (checks/25). */
  groups: {
    title: 'Gruppen zum Füllen',
    row: 'Wird an jeder Arbeit gefüllt',
    must: 'Pflicht',
    add: 'Gruppe anlegen',
    edit: 'Gruppe ändern',
    intro: 'Die Gruppe steht leer an jeder Arbeit. Dort kommen ihre Checks dazu.',
    name: 'Titel',
    example: 'Akzeptanzkriterien',
    missing: 'Der Titel fehlt.',
    required: 'Pflicht vor dem Übernehmen',
    blocks: 'Solange eine Pflicht-Gruppe leer ist, lässt sich keine Arbeit übernehmen.',
    saved: (title: string): string =>
      `„${title}“ gespeichert. Sie gilt auf diesem Rechner sofort, für andere, sobald die Datei im Ziel-Branch liegt.`,
    refused: {
      gone: 'Diese Gruppe gibt es nicht mehr.',
      changed: 'Die Gruppe wurde inzwischen geändert. Öffne sie neu.',
      exists: 'So heißt schon ein Check.',
      failed: 'Nicht gespeichert.',
      right: 'Dieses Gerät darf das nicht. Freigabe am Rechner prüfen.',
      uncertain: 'Keine Antwort vom Rechner. Prüfe die Liste, bevor du es noch einmal versuchst.'
    }
  },
  revoke: 'Entziehen',
  runs: 'Letzte Läufe',
  alreadyApproved: 'Dieser Inhalt ist schon freigegeben.',
  problems: {
    gone: 'Diesen Check gibt es nicht mehr.',
    changed: 'Der Check hat sich geändert. Sieh dir den neuen Stand an.',
    denied: 'Der Inhalt ist nicht freigegeben.',
    incomplete: 'Hier fehlt Inhalt. Gib am Rechner frei.',
    right: 'Gerät nicht freigeschaltet',
    failed: 'Das hat nicht geklappt. Versuche es noch einmal.',
    unconfirmed: 'Der Rechner hat es nicht bestätigt. Sieh nach, ob es galt.'
  },
  /** Ein Agent bittet um Zugriff auf das Projekt. */
  access: {
    asks: {
      view: (name: string): string => `${name} möchte deine Ansicht lesen`,
      see: (name: string): string => `${name} möchte das Projekt lesen`,
      control: (name: string): string => `${name} möchte Checks bearbeiten`
    },
    decide: 'Zugriff erteilen oder ablehnen',
    title: (name: string): string => `Zugriff für ${name}`,
    intro: (name: string, project: string): string => `${name} bittet um Zugriff auf ${project}.`,
    may: (name: string): string => `Danach darf ${name}`,
    rights: {
      view: ['sehen, was in Minimap gerade offen ist'],
      see: ['Checks, Läufe, Sessions und Tickets dieses Projekts lesen'],
      control: [
        'Checks anlegen, ändern und entfernen',
        'freigegebene Checks starten und abbrechen',
        'in diesem Projekt auch Sessions steuern, Tickets und Workflows ändern'
      ]
    },
    term: 'Der Zugriff endet nach einer Stunde.',
    stays: 'Das bleibt bei dir',
    yours: ['Inhalte freigeben', 'Checks bei Pull Requests einschalten'],
    grant: 'Zugriff erteilen',
    confirm: (name: string): string => `${name} für eine Stunde Zugriff erteilen?`,
    confirmYes: 'Ja, erteilen',
    granted: 'Zugriff erteilt.',
    declined: 'Zugriff abgelehnt.',
    gone: 'Diese Bitte ist nicht mehr offen.'
  }
}
