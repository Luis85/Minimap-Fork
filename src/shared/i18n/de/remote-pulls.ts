/**
 * Das Backlog auf dem Handy (remote-control/12; Teil von `remote.ts`); Stufen und Reiter stehen im Katalog der Pull
 * Requests. Hier heißt ein Pull Request „Arbeit“, und Fachwörter aus Git kommen nur in den Einzelheiten vor (323).
 */
export const remotePulls = {
  /** Wo sie steht (`PullStatus`). */
  status: {
    open: 'Offen',
    draft: 'Entwurf',
    unpublished: 'Nur auf dem Rechner',
    merged: 'Übernommen',
    closed: 'Geschlossen',
    unknown: 'Unbekannt'
  },
  /** Über dem Backlog (`PullFilters.vue`). */
  filter: {
    name: 'Filter und Sortierung',
    sort: 'Sortierung',
    waiting: 'Braucht dich',
    stage: 'Stufe',
    /** Übernommen oder geschlossen. */
    done: 'Erledigt',
    clear: 'Filter zurücksetzen'
  },
  /** Die zwei Ansichten (325); als Erstes in der Reihe. */
  views: { name: 'Ansicht', work: 'Arbeit', features: 'Features' },
  features: {
    /** Arbeit an vier und mehr Features. */
    across: 'Übergreifend',
    loose: 'Ohne Epic',
    count: (count: number): string => (count === 1 ? '1 Feature' : `${count} Features`),
    inWork: (count: number): string => `${count} in Arbeit`,
    /** Tickets. */
    open: (count: number): string => `${count} offen`,
    needs: (count: number): string => (count === 1 ? '1 braucht dich' : `${count} brauchen dich`),
    chatWaits: 'Chat wartet auf deine Antwort',
    more: (count: number): string => `${count} weitere anzeigen`,
    less: 'Weniger anzeigen',
    empty: 'Keine Features in diesem Projekt',
    unread: 'Features nicht lesbar',
    /** Am geöffneten Feature (326). */
    one: 'Feature',
    gone: 'Dieses Feature gibt es nicht mehr',
    yours: 'Braucht dich',
    work: 'In Arbeit',
    besides: 'Außerdem in Arbeit',
    tickets: { open: 'Offen', built: 'Gebaut, zur Prüfung', human: 'Warten auf einen Menschen' },
    /** Arbeit an vier und mehr Features, auch an diesem. */
    affected: 'Betroffen von',
    /** Nach dem Umstellen (327). */
    ranked: 'Rangfolge geändert. Gilt auch am Rechner und für den Autopiloten.',
    fixed: 'Ziehen geht in „Meine Reihenfolge“.',
    refused: {
      gone: 'Das lässt sich hier nicht mehr ordnen.',
      changed: 'Am Rechner hat sich inzwischen etwas geändert. Die Rangfolge blieb, wie sie war.',
      failed: 'Rangfolge nicht gespeichert.'
    }
  },
  /** `short` steht im Knopf, `name` in der Auswahl. */
  sorts: {
    activity: { name: 'Letzte Aktivität', short: 'Aktivität' },
    own: { name: 'Meine Reihenfolge', short: 'Eigene' },
    stack: { name: 'Nach Aufbau', short: 'Aufbau' }
  },
  /** Überschrift in „Nach Aufbau“, wenn niemand den Ziel-Branch kennt. */
  noBase: 'Ziel unbekannt',
  noneDone: 'Noch nichts erledigt',
  foldAll: 'Alles zuklappen',
  unfold: 'Wieder aufklappen',
  /** In einer Zeile des Backlogs: ohne Nummer, und warum einer auf dich wartet (`pull-note.ts`). */
  row: {
    noNumber: 'Ohne Nummer',
    /** Worauf er aufbaut: Nummer oder Branch. */
    onto: (target: string): string => `auf ${target}`,
    /** Warum einer auf dich wartet (`pullWaits`). */
    waits: {
      answer: 'Wartet auf deine Antwort',
      ci: 'Prüfung fehlgeschlagen',
      conflict: 'Konflikt lösen',
      review: 'Bereit zur Prüfung',
      merge: 'Fertig zum Übernehmen'
    },
    chat: 'Chat arbeitet',
    autopilot: { running: 'Autopilot arbeitet', queued: 'Wartet auf Autopilot' },
    below: (count: number): string => `${count} darunter`,
    /** An einer zugeklappten Zeile. */
    waitsBelow: (count: number): string =>
      count === 1 ? '1 darunter braucht dich' : `${count} darunter brauchen dich`,
    above: (title: string): string => `Unter ${title}`
  },
  /** Umstellen durch Ziehen oder über das Menü der Zeile (318). */
  /** „⋯“ an einer Zeile. */
  menu: {
    name: (title: string): string => `Aktionen: ${title}`,
    open: 'Chat öffnen',
    begin: 'Chat beginnen',
    takeBack: 'Vom Autopiloten zurücknehmen'
  },
  openAt: { github: 'Auf GitHub ansehen', 'azure-devops': 'In Azure DevOps ansehen' },
  /** Übernehmen geht am Handy noch nicht. */
  acceptAt: { github: 'Auf GitHub übernehmen', 'azure-devops': 'In Azure DevOps übernehmen' },
  /** Im geöffneten: wer im eigenen Baum über und unter ihm steht. */
  family: { above: 'Übergeordnet', below: 'Untergeordnet' },
  order: {
    toTop: 'Nach ganz oben',
    choose: 'Unterordnen …',
    /** Steht beim Ziehen an der Karte. */
    nest: 'Unterordnen',
    free: 'Herauslösen',
    /** Über der Auswahl; darunter steht, was untergeordnet wird. */
    under: 'Unterordnen unter',
    moved: 'Verschoben',
    /** Nach langem Druck in „Nach Aufbau“. */
    fixed: 'Folgt dem, was worauf aufbaut. Ziehen geht in den anderen Sortierungen.',
    nested: (above: string): string => `Steht jetzt unter „${above}“`,
    freed: 'Steht jetzt für sich',
    undo: 'Rückgängig',
    undone: 'Rückgängig gemacht',
    /** Warum es blieb, wie es war. */
    refused: {
      gone: 'Diese Arbeit ist nicht mehr verfügbar.',
      within: 'Steht bereits darunter.',
      changed: 'Die Reihenfolge wurde inzwischen geändert.',
      failed: 'Reihenfolge nicht gespeichert.',
      forbidden: 'Dieses Gerät darf das nicht. Freigabe am Rechner prüfen.',
      uncertain: 'Keine Antwort vom Rechner. Reihenfolge prüfen.'
    }
  },
  /** Davor steht „Backlog“, dahinter das Alter. */
  synced: 'Abgeglichen',
  built: ({ built, total }: { built: number; total: number }): string => `${built} von ${total} Tickets gebaut`,
  one: 'Arbeit',
  // Sessions zu einem Pull Request (remote-control/13).
  sessions: 'Chats',
  noWorktree: 'Keiner',
  unlinked: 'Session gestartet, aber nicht mit der Arbeit verknüpft.',
  empty: 'Keine Arbeit in den offenen Projekten',
  unread: 'Arbeit nicht lesbar',
  oneUnread: 'Arbeit nicht lesbar',
  worktree: 'Worktree',
  gone: 'Diese Arbeit ist nicht mehr verfügbar.',
  neverSynced: 'Noch nicht abgeglichen',
  noServer: 'Nur auf diesem Rechner',
  fetchFailed: 'Git-Server nicht erreichbar',
  ci: { passed: 'Prüfungen bestanden', failed: 'Prüfung fehlgeschlagen', pending: 'Prüfungen laufen' },
  blocked: 'Blockiert',
  blockedBy: (refs: string): string => `Blockiert durch ${refs}`,
  check: {
    passed: 'Bestanden',
    failed: 'Fehlgeschlagen',
    running: 'Läuft',
    skipped: 'Übersprungen',
    cancelled: 'Abgebrochen',
    unknown: 'Unbekannt'
  },
  tickets: 'Tickets',
  ticketUnread: 'Nicht lesbar',
  details: 'Details',
  branch: 'Branch',
  commits: (count: number, more: boolean): string => (count === 1 ? '1 Commit' : `${count}${more ? '+' : ''} Commits`),
  files: (count: number): string => (count === 1 ? '1 Datei' : `${count} Dateien`),
  cut: 'Gekürzt',
  /** Warum an einer Datei Zeilen fehlen (`PrFileView.gap`); `same`: Es gibt keine, etwa beim Umbenennen. */
  gap: { none: 'Ohne Diff', cut: 'Diff gekürzt', large: 'Diff zu groß', same: 'Ohne geänderte Zeilen' },
  newest: (shown: number, total: number): string => `Die jüngsten ${shown} von ${total}`,
  first: (shown: number, total: number): string => `Die ersten ${shown} von ${total}`,
  failedChecks: (count: number): string =>
    count === 1 ? '1 Prüfung fehlgeschlagen' : `${count} Prüfungen fehlgeschlagen`,
  /** Vorschlag für die erste Nachricht; der Nutzer sieht und ändert ihn vor dem Senden. */
  /** Legt `fixChecks` in das Eingabefeld, ohne zu senden. */
  suggestFix: 'Auftrag vorschlagen',
  fixChecks: (names: string): string => `Behebe die fehlgeschlagenen Prüfungen: ${names}`,
  fixConflict: (base: string | undefined): string => `Löse den Konflikt mit ${base ?? 'dem Ziel-Branch'}.`,
  noChecks: 'Keine Prüfungen',
  noComments: 'Keine Kommentare',
  noDiff: 'Kein Diff verfügbar',
  notRead: 'Kein Stand der Plattform',
  without: (parts: string[], reason: string): string =>
    parts.length ? `Ohne ${new Intl.ListFormat('de').format(parts)}: ${reason}` : reason,
  /** Warum Angaben fehlen (`PrView.problem`). */
  problem: {
    limited: 'GitHub-Limit erreicht',
    offline: 'Plattform nicht erreichbar',
    'signed-out': 'Nicht angemeldet',
    unavailable: 'Nicht verfügbar',
    stale: 'Stand veraltet',
    missing: 'Branch auf dem Rechner nicht gefunden',
    conflict: 'Angaben auf dem Rechner widersprechen sich',
    busy: 'Eine andere Aktion läuft',
    unsupported: 'Repository nicht unterstützt'
  }
}
