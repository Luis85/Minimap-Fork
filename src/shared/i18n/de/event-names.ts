/**
 * Die Namen der Ereignisse des Katalogs für Menschen (workflows/75): Gruppe, Ereignis, Felder des Filters und ihre festen
 * Werte. Die Schlüssel sind Text und kein Typ des Katalogs, damit die Texte ohne eine Kern-Erweiterung übersetzen; einen
 * fehlenden Namen fängt `tests/unit/renderer/src/workflows/event-names.node.test.ts`.
 */
interface EventTexts {
  readonly label: string
  /** Namen der Felder, die hier anders heißen als in `fields`. */
  readonly fields?: Readonly<Record<string, string>>
  /** Der Name mit dem Wert dieses Felds, für die Zeile, die eine Wahl beschreibt. */
  readonly chosen?: Readonly<Record<string, (value: string) => string>>
}

export interface EventNameTexts {
  readonly search: string
  readonly list: string
  readonly noMatch: string
  readonly any: string
  /** Öffnet die Filter, die selten jemand setzt. */
  readonly more: string
  readonly own: string
  readonly empty: string
  readonly prefix: (value: string) => string
  /** Je erstem Teil des Namens, in der Folge der Liste. */
  readonly groups: Readonly<Record<string, string>>
  readonly events: Readonly<Record<string, EventTexts>>
  readonly fields: Readonly<Record<string, string>>
  /** Je Feld die Wörter seiner Auswahl. */
  readonly values: Readonly<Record<string, Readonly<Record<string, string>>>>
}

export const eventNames: EventNameTexts = {
  search: 'Ereignis suchen',
  list: 'Ereignisse',
  noMatch: 'Kein Treffer',
  any: 'Beliebig',
  more: 'Weitere Filter',
  own: 'Eigene Erweiterung',
  empty: 'Leer',
  prefix: (value) => `Beginnt mit „${value}“`,
  groups: {
    'pull-requests': 'Pull Request',
    ticket: 'Ticket',
    feature: 'Feature',
    epic: 'Epic',
    'work-context': 'Arbeitsstand',
    git: 'Git',
    worktrees: 'Worktree',
    session: 'Session',
    routine: 'Routine',
    workflow: 'Workflow',
    inbox: 'Inbox',
    files: 'Dateien',
    canvas: 'Canvas',
    interactions: 'Interaktionsseiten',
    terminal: 'Terminal',
    environment: 'Umgebung',
    extension: 'Erweiterung',
    access: 'Agentenzugriff',
    app: 'App',
    setting: 'Einstellung',
    'mcp-endpoint': 'MCP-Endpunkt',
    'system-monitor': 'Systemmonitor'
  },
  events: {
    'pull-requests.label-added': {
      label: 'Label gesetzt',
      chosen: { label: (value) => `Label „${value}“ gesetzt` }
    },
    'pull-requests.label-removed': {
      label: 'Label entfernt',
      chosen: { label: (value) => `Label „${value}“ entfernt` }
    },
    'pull-requests.opened': { label: 'Angelegt' },
    'pull-requests.commit-pushed': { label: 'Neuer Commit' },
    'pull-requests.branch-pushed': {
      label: 'Neue Commits in einem Branch',
      fields: { from: 'Bisheriger Commit', to: 'Neuer Commit' }
    },
    'pull-requests.ready-for-review': { label: 'Bereit für Review' },
    'pull-requests.converted-to-draft': { label: 'Zurück zum Entwurf' },
    'pull-requests.check-failed': { label: 'Erste Prüfung gescheitert' },
    'pull-requests.checks-finished': { label: 'Prüfungen beendet' },
    'pull-requests.review-submitted': { label: 'Review abgegeben' },
    'pull-requests.review-requested': { label: 'Review angefragt' },
    'pull-requests.comment-added': { label: 'Neuer Kommentar' },
    'pull-requests.conflict-changed': { label: 'Konflikt mit dem Zielbranch geändert' },
    'pull-requests.merged': { label: 'Gemergt' },
    'pull-requests.closed': { label: 'Ohne Merge geschlossen' },
    'ticket.created': { label: 'Neu angelegt' },
    'ticket.moved': { label: 'Spalte gewechselt', fields: { from: 'Bisherige Spalte', to: 'Neue Spalte' } },
    'ticket.changed': { label: 'Inhalt geändert' },
    'ticket.review-changed': { label: 'Unabhängiges Review geändert' },
    'feature.completed': { label: 'Alle Tickets fertig' },
    'epic.completed': { label: 'Alle Tickets fertig' },
    'work-context.changed': { label: 'Inhalt geändert' },
    'work-context.access-revoked': { label: 'Zugriff entzogen' },
    'git.head-moved': { label: 'Neuer Commit', fields: { from: 'Bisheriger Commit', to: 'Neuer Commit' } },
    'git.branch-changed': { label: 'Branch gewechselt', fields: { from: 'Bisheriger Branch', to: 'Neuer Branch' } },
    'git.status-changed': { label: 'Zustand geändert' },
    'git.upstream-changed': { label: 'Stand zum Upstream geändert' },
    'worktrees.added': { label: 'Hinzugekommen' },
    'worktrees.removed': { label: 'Entfernt' },
    'session.run-finished': { label: 'Lauf beendet' },
    'session.status-changed': { label: 'Status geändert' },
    'session.ended': { label: 'Session beendet' },
    'routine.completed': { label: 'Ergebnis gespeichert' },
    'workflow.run-started': { label: 'Lauf gestartet' },
    'workflow.run-waiting': { label: 'Lauf wartet' },
    'workflow.run-resumed': { label: 'Lauf fortgesetzt' },
    'workflow.run-ended': { label: 'Lauf beendet' },
    'workflow.task-started': { label: 'Aufgabe gestartet' },
    'workflow.task-ended': { label: 'Aufgabe beendet' },
    'workflow.activation-changed': { label: 'Aktivierung geändert' },
    'inbox.message-received': { label: 'Neue Nachricht', fields: { from: 'Absender' } },
    'inbox.message-answered': { label: 'Frage beantwortet' },
    'files.changed': { label: 'Datei geändert' },
    'canvas.saved': { label: 'Gespeichert' },
    'interactions.changed': { label: 'Seite geändert' },
    'interactions.access-changed': { label: 'Zugriff geändert' },
    'interactions.library-changed': { label: 'Bibliothek geändert' },
    'interactions.links-changed': { label: 'Verknüpfung geändert' },
    'interactions.pins-changed': { label: 'Angeheftete Seiten geändert' },
    'terminal.ended': { label: 'Prozess beendet' },
    'environment.opened': { label: 'Geöffnet' },
    'environment.closed': { label: 'Geschlossen' },
    'extension.enabled': { label: 'Eingeschaltet' },
    'extension.disabled': { label: 'Ausgeschaltet' },
    'extension.reloaded': { label: 'Neu geladen' },
    'access.requested': { label: 'Angefragt' },
    'access.granted': { label: 'Erteilt' },
    'access.ended': { label: 'Beendet' },
    'app.updated': { label: 'Aktualisiert', fields: { from: 'Bisherige Version', to: 'Neue Version' } },
    'setting.changed': { label: 'Geändert' },
    'mcp-endpoint.token-renewed': { label: 'Token erneuert' },
    'system-monitor.pressure-changed': { label: 'Auslastung geändert' }
  },
  fields: {
    author: 'Von',
    base: 'Zielbranch',
    branch: 'Branch',
    by: 'Abgelehnt von',
    canvas: 'Canvas',
    change: 'Änderung',
    checkout: 'Arbeitskopie',
    commit: 'Commit',
    commits: 'Anzahl der Commits',
    conflict: 'Konflikt',
    duration: 'Dauer',
    end: 'Ende',
    ending: 'Ende',
    environment: 'Umgebung',
    context: 'Arbeitsstand',
    epic: 'Epic',
    feature: 'Feature',
    extension: 'Erweiterung',
    folder: 'Ordner',
    for: 'Wartet auf',
    key: 'Einstellung',
    kind: 'Art',
    label: 'Label',
    level: 'Stufe',
    limit: 'Grenze',
    message: 'Nachricht',
    number: 'Nummer',
    outcome: 'Ergebnis',
    parent: 'Übergeordnete Session',
    provider: 'Anbieter',
    reason: 'Grund',
    result: 'Ergebnis',
    run: 'Lauf',
    sessionId: 'Session',
    source: 'Auslösender Lauf',
    state: 'Zustand',
    status: 'Status',
    task: 'Aufgabe',
    terminalId: 'Terminal',
    ticket: 'Ticket',
    trigger: 'Auslöser',
    verdict: 'Urteil',
    routine: 'Routine',
    workflow: 'Workflow'
  },
  values: {
    author: { writer: 'Von jemandem mit Schreibrecht', outsider: 'Von Fremden' },
    conflict: { arisen: 'Konflikt entstanden', resolved: 'Konflikt gelöst' },
    change: { pushed: 'Neue Commits', rewritten: 'Verlauf überschrieben (Force-Push)', deleted: 'Branch gelöscht' },
    duration: { '15m': '15 Minuten', '1h': '1 Stunde', app: 'Bis zum Ende der App' },
    end: {
      exited: 'Beendet',
      killed: 'Von der App beendet',
      'open-failed': 'Nicht geöffnet',
      'start-timeout': 'Start dauerte zu lange',
      'host-lost': 'Verbindung verloren'
    },
    ending: { expired: 'Abgelaufen', revoked: 'Entzogen', declined: 'Abgelehnt' },
    for: {
      human: 'Mensch',
      event: 'Ereignis',
      timer: 'Zeit',
      agent: 'Agent',
      limit: 'Grenze',
      interceptor: 'Prüfung'
    },
    from: { agent: 'Agent', human: 'Mensch', workflow: 'Workflow' },
    kind: {
      cli: 'Terminal',
      native: 'Nativ',
      attach: 'Verbunden',
      start: 'Gestartet',
      direct: 'Direkt',
      shell: 'Shell',
      core: 'Kern-Erweiterung',
      user: 'Eigene Erweiterung',
      human: 'Mensch',
      prompt: 'Prompt',
      service: 'Dienst',
      agent: 'Agent',
      call: 'Anderer Workflow'
    },
    level: {
      view: 'Ansicht',
      see: 'Sehen',
      control: 'Steuern',
      normal: 'Normal',
      high: 'Hoch',
      critical: 'Kritisch'
    },
    limit: { steps: 'Schritte', budget: 'Budget' },
    outcome: {
      completed: 'Fertig',
      failed: 'Fehlgeschlagen',
      stopped: 'Gestoppt',
      cancelled: 'Abgebrochen',
      skipped: 'Übersprungen',
      rejected: 'Abgelehnt',
      unknown: 'Unklar'
    },
    reason: {
      'switched-off': 'Vom Nutzer ausgeschaltet',
      crashed: 'Abgestürzt',
      'load-failed': 'Lädt nicht',
      'incompatible-version': 'Zu neu für diese Version',
      'invalid-manifest': 'Manifest ungültig',
      'reserved-id': 'Kennung vergeben',
      'too-slow': 'Kommt nicht nach',
      'name-conflict': 'Name schon vergeben'
    },
    result: {
      passed: 'Bestanden',
      completed: 'Fertig',
      interrupted: 'Unterbrochen',
      failed: 'Fehlgeschlagen',
      unknown: 'Unklar'
    },
    state: {
      clean: 'Sauber',
      changes: 'Änderungen',
      conflict: 'Konflikt',
      operation: 'Merge oder Rebase läuft',
      none: 'Ohne Upstream',
      'in-sync': 'Gleichauf',
      ahead: 'Voraus',
      behind: 'Zurück',
      diverged: 'Auseinandergelaufen',
      active: 'Aktiv',
      paused: 'Pausiert',
      off: 'Aus'
    },
    status: { 'needs-you': 'Braucht dich', free: 'Frei', running: 'Läuft' },
    trigger: { manual: 'Manuell', event: 'Ereignis', schedule: 'Zeitplan', completion: 'Workflow abgeschlossen' },
    verdict: { approved: 'Genehmigt', changes: 'Änderungen verlangt' }
  }
}
