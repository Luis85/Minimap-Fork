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
  /** Die Ansichten des Backlogs (325, 569). */
  views: { name: 'Ansicht', work: 'Arbeit', features: 'Features', roadmap: 'Roadmap' },
  roadmap: {
    missing: 'Keine Roadmap in diesem Projekt',
    unreadable: 'Roadmap nicht lesbar',
    empty: 'Keine Vorhaben in der Roadmap',
    chooseProject: 'Wähle ein Projekt für die Roadmap',
    loading: 'Roadmap wird geladen …',
    reload: 'Roadmap neu laden',
    sections: { release: 'Nächstes Release', now: 'Jetzt', next: 'Danach', later: 'Später', not: 'Nicht geplant' },
    untitled: 'Vorhaben ohne Titel',
    closed: (done: number, total: number): string => `${done} von ${total} geschlossen`,
    review: (count: number): string => `${count} zur Abnahme`,
    partial: 'Ticketstand unvollständig',
    ticketsUnavailable: 'Ticketstand nicht verfügbar',
    plan: {
      missing: 'Releaseplan fehlt',
      unreadable: 'Releaseplan nicht lesbar',
      'invalid-version': 'Ungültige Release-Version',
      cancelled: 'Release abgesagt'
    },
    shipped: 'Veröffentlicht',
    why: 'Warum',
    doneWhen: 'Fertig, wenn',
    waitsFor: 'Wartet auf',
    decision: 'Entscheidung',
    proposed: 'Vorschlag',
    decisionUnreadable: 'Entscheidung nicht lesbar',
    decided: (date: string, person: string): string => `Entschieden am ${date} von ${person}`,
    release: 'Release',
    releaseProgress: 'Stand im Releaseplan',
    referencedTickets: 'Verknüpfte Tickets',
    referenceCount: (count: number): string =>
      `${count === 1 ? '1 Ticket' : `${count} Tickets`}. Ältere Tickets zählen mit.`,
    noTickets: 'Keine Tickets verknüpft',
    source: 'Quelle'
  },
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
  sorts: {
    activity: 'Letzte Aktivität',
    own: 'Meine Reihenfolge',
    stack: 'Nach Aufbau'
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
    chat: 'Team arbeitet',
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
  /** Checks am geöffneten: die eigenen und die des Projekts (checks/21). */
  checks: {
    own: 'Nur an dieser Arbeit',
    project: 'Vom Projekt',
    projectNote: 'Gelten bei jeder Arbeit. Ändern geht nur unter „Einstellungen“, „Checks“.',
    none: 'Noch keine eigenen Checks.',
    noMatch: 'Keine passenden Checks.',
    filter: 'Kategorie oder Label',
    done: 'Abgeschlossen. Checks lassen sich nur noch ansehen.',
    noBranch: 'Eigene Checks gehen erst, wenn der Branch auf dem Rechner in einem Ordner liegt.',
    noRight: 'Dieses Gerät darf Checks nur ansehen. Mehr erlaubst du am Rechner.',
    toApprove: 'Freigeben',
    toJudge: 'Beurteilen',
    toRead: 'Lesen',
    toOpen: 'Öffnen',
    openOne: (word: string, title: string): string => `${word}: „${title}“`,
    add: 'Check hinzufügen',
    edit: 'Check ändern',
    change: 'Ändern',
    changeOne: (title: string): string => `„${title}“ ändern`,
    remove: 'Löschen',
    removeOne: (title: string): string => `„${title}“ löschen`,
    removeAsk: (title: string): string => `„${title}“ löschen?`,
    removeText: 'Der Check verschwindet aus dieser Arbeit. Seine früheren Läufe bleiben.',
    /** Eine offene Gruppe des Projekts, die jede Arbeit selbst füllt (checks/25). */
    group: {
      none: 'Noch keine Checks',
      progress: (passed: number, all: number): string => `${passed} von ${all} bestanden`,
      add: 'Hinzufügen',
      addTo: (title: string): string => `Zu „${title}“ hinzufügen`,
      at: (title: string): string => `Gehört zu „${title}“. Ob das Pflicht ist, sagt die Gruppe.`
    },
    kind: 'Art',
    kinds: { command: 'Befehl', confirm: 'Sichtprüfung', document: 'Dokument', remote: 'Läuft woanders' },
    value: {
      command: 'Befehl',
      confirm: 'Was soll ein Mensch ansehen?',
      document: 'Markdown-Datei im Projekt',
      remote: 'Name der Prüfung auf dem Server',
      run: 'Skript',
      checks: 'Checks der Gruppe'
    },
    example: {
      command: 'npm run lint',
      confirm: 'Sieht die Liste am Handy richtig aus?',
      document: 'DEFINITION_OF_DONE.md',
      remote: 'Unit-Tests'
    },
    byAgent: 'Das ändert dein Agent.',
    title: 'Titel',
    category: 'Kategorie',
    labels: 'Labels, mit Komma getrennt',
    required: 'Pflicht vor dem Übernehmen',
    commit:
      'Speichern legt einen Commit im Branch an und pusht ihn. Die Prüfungen auf dem Server beginnen damit von vorn.',
    missing: 'Fehlt noch.',
    saved: (title: string): string => `„${title}“ gespeichert und gepusht.`,
    removed: (title: string): string => `„${title}“ gelöscht und gepusht.`,
    notPushed: 'Committet, aber nicht gepusht: Der Push gelang nicht, oder im Branch liegen noch andere Commits.',
    /** Warum er blieb, wie er war. */
    refused: {
      gone: 'Diesen Check gibt es nicht mehr.',
      'no-branch': 'Der Branch liegt auf dem Rechner in keinem Ordner.',
      'pull-closed': 'Die Arbeit ist schon abgeschlossen.',
      changed: 'Der Check wurde inzwischen geändert. Öffne ihn neu.',
      exists: 'So heißt schon ein Check.',
      invalid: 'Der Wert passt nicht. Ein Befehl steht in einer Zeile.',
      referenced: 'Eine Gruppe nennt ihn noch. Bitte deinen Agenten, sie zu ändern.',
      'no-document': 'Im Branch gibt es diese Markdown-Datei nicht.',
      terminal:
        'Hier geht ein Commit nur im Terminal: Das Projekt verlangt Hooks oder Signaturen, oder Branches werden gerade zusammengeführt.',
      uncommitted: 'Die Datei ist geschrieben, aber der Commit gelang nicht. Versuch es noch einmal.',
      failed: 'Nicht gespeichert.',
      forbidden: 'Dieses Gerät darf das nicht. Freigabe am Rechner prüfen.',
      uncertain: 'Keine Antwort vom Rechner. Prüfe die Liste, bevor du es noch einmal versuchst.'
    }
  },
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
  /** Der Fortschritt mit seinen Tickets (532). */
  progress: {
    title: 'Fortschritt',
    built: ({ built, total }: { built: number; total: number }): string => `${built} von ${total} gebaut`,
    missing: 'Auf dem Rechner nicht gefunden, zählt als offen',
    none: 'Noch keine Tickets verknüpft',
    link: 'Tickets verknüpfen',
    change: 'Tickets ändern',
    ticketGone: 'Dieses Ticket ist nicht mehr verknüpft.'
  },
  /** Das Blatt zum Verknüpfen und Lösen (530). */
  links: {
    title: 'Tickets dieser Arbeit',
    field: 'Nummer oder Titel',
    linked: 'Verknüpft',
    more: 'Weitere',
    onlyUnlink: 'Dieses Gerät kann Tickets nur lösen. Mehr erlaubst du am Rechner.',
    refused: {
      gone: 'Diese Arbeit ist nicht mehr verfügbar.',
      'no-ticket': 'Dieses Ticket gibt es auf dem Rechner nicht mehr.',
      'no-record': 'Diese Arbeit steht nur bei der Plattform. Verknüpfen geht erst, wenn sie auf dem Rechner liegt.',
      'pull-closed': 'Die Arbeit ist schon abgeschlossen.',
      damaged: 'Ihre Angaben auf dem Rechner sind beschädigt oder widersprechen sich.',
      'in-use': 'Am Rechner ändert sie gerade jemand. Noch einmal versuchen.',
      failed: 'Nicht gespeichert.',
      forbidden: 'Dieses Gerät darf das nicht. Freigabe am Rechner prüfen.',
      uncertain: 'Keine Antwort vom Rechner. Noch einmal versuchen schadet nicht.'
    }
  },
  /** Kurze Zeilen oben in den Details, die zum Ausführlichen führen. */
  next: 'Nächster Schritt',
  /** Blockiert, aber niemand sagt wodurch. */
  unnamed: 'Ohne Angabe',
  asks: 'Autopilot fragt',
  tickets: 'Tickets',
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
