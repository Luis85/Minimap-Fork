/** Die Inbox auf der Handyseite (Teil von `remote.ts`). */
import type { InboxWhy } from '../../inbox-view'

export const remoteInbox = {
  begin: 'Neue Unterhaltung',
  needsYou: 'Braucht dich',
  chats: 'Unterhaltungen',
  archive: 'Archiv',
  archiveIt: 'Archivieren',
  reopen: 'Zurückholen',
  archived: 'Archiviert',
  empty: 'Noch keine Unterhaltungen',
  emptyArchive: 'Archiv leer',
  unread: 'Inbox nicht lesbar',
  gone: 'Diese Unterhaltung ist nicht mehr verfügbar.',
  running: 'Arbeitet',
  agent: 'Agent',
  /** Kein Agent des Projekts nimmt gerade etwas an. */
  noAgent: 'Kein Agent erreichbar',
  to: 'An',
  earlier: (count: number): string =>
    count === 1 ? '1 ältere Nachricht am Rechner' : `${count} ältere Nachrichten am Rechner`,
  cut: 'Gekürzt',
  /** Warum eine Unterhaltung dich braucht (`InboxAsk`). */
  asks: {
    question: 'Frage',
    decision: 'Entscheidung',
    permission: 'Freigabe',
    approval: 'Wartet auf Start',
    failed: 'Gescheitert',
    uncertain: 'Ausgang unklar',
    limit: 'Grenze erreicht',
    stuck: 'Hängt',
    account: 'Konto nicht bereit'
  },
  reason: 'Grund',
  impact: 'Wenn es wartet',
  recommendation: 'Empfehlung',
  /** Im Feld neben einer gewählten Möglichkeit. */
  note: 'Notiz',
  decide: 'Entscheiden',
  /** Offene Aufträge an Agenten (`InboxOrder`). */
  orders: 'Aufträge',
  state: {
    queued: 'Wartet',
    approval: 'Wartet auf Start',
    running: 'Arbeitet',
    failed: 'Gescheitert',
    uncertain: 'Ausgang unklar',
    blocked: 'Angehalten'
  },
  /** Warum ein Auftrag nicht läuft und was dagegen hilft (`InboxWhy`). */
  why: {
    paused: 'Inbox pausiert',
    'agent-paused': 'Pausiert · Am Rechner fortsetzen',
    busy: 'Nach dem laufenden Auftrag',
    limit: 'Grenze erreicht · Am Rechner ändern',
    timeout: 'Zeit abgelaufen · Neu beauftragen',
    account: 'Konto nicht bereit · Anmeldung prüfen',
    model: 'Modell fehlt · Profil prüfen',
    rights: 'Nicht erlaubt · Profil prüfen',
    mailbox: 'Liegt im Postfach',
    interrupted: 'Unterbrochen · Neu beauftragen',
    locked: 'Ordner gesperrt · Neuer Versuch folgt',
    journal: 'Zustellung gestört · Minimap neu starten',
    unstarted: 'Nicht gestartet · Neu senden',
    pending: 'Noch nicht begonnen',
    'folder-closed': 'Ordner zu · Unter Projekte öffnen'
  } satisfies Record<InboxWhy, string>,
  /** Notstopp für alle Ordner und zurück. */
  emergency: 'Notstopp',
  emergencyAsk: 'Alle Agenten in allen Ordnern stoppen?',
  resume: 'Fortsetzen',
  resumeThere: 'Am Rechner fortsetzen',
  action: { run: 'Starten', retry: 'Erneut versuchen', stop: 'Stoppen', cancel: 'Verwerfen' },
  /** Für wen der Knopf gilt, zum Vorlesen. */
  actionFor: (action: string, agent: string): string => `${action}: ${agent}`,
  /** Vor dem, was sich nicht zurücknehmen lässt. */
  confirm: {
    stop: (agent: string): string => `${agent} stoppen?`,
    cancel: (agent: string): string => `Auftrag an ${agent} verwerfen?`
  },
  elsewhere: 'Am Rechner entscheiden',
  problem: {
    missing: 'Unterhaltung nicht mehr verfügbar.',
    changed: 'Inzwischen geändert. Aktuellen Stand prüfen.',
    archived: 'Unterhaltung ist archiviert.',
    recipient: 'Dieser Agent nimmt nichts an.',
    ended: 'Der Lauf, der fragte, ist zu Ende.',
    uncertain: 'Unbestätigt.',
    unavailable: 'Inbox gerade nicht erreichbar.',
    right: 'Gerät nicht freigeschaltet.'
  }
}
