import { providerSettings } from './provider-settings'

/**
 * Die Seite „Einstellungen“ (app-rahmen/75, neu aufgebaut in app-rahmen/84): Gruppen und Abschnitte der Gliederung,
 * Filter, Auswahlfeld und die Wörter der Abschnitte. Die Wörter der Abschnitte aus Welle 2 (app-rahmen/85 bis 90)
 * stehen schon hier, damit nur ein Ticket den Katalog der Seite umbaut.
 */
export const settingsPage = {
  /** Die Gruppen der Gliederung; „Anbieter“ ist der Titel des früheren Dialogs (app-rahmen/76). */
  groups: {
    general: 'Allgemein',
    documents: 'Dokumente',
    /** `ENVIRONMENT.md` des offenen Ordners (ADR 0038). */
    'environment-file': 'Ordner',
    providers: providerSettings.title,
    inbox: 'Inbox',
    /** Die Aktivierung der Entscheidungen in diesem Ordner (agent-driven-interactions/10). */
    interactions: 'Entscheidungen',
    autopilot: 'Autopilot',
    workflow: 'Workflow',
    /** Die Liste der Erweiterungen (erweiterungen/07, Abnahme 06). */
    extensions: 'Erweiterungen',
    /** Der MCP-Endpunkt und seine Server (mcp-server/07, Q7; Entscheidung 17). */
    'mcp-server': 'MCP-Server'
  },
  /** Die Abschnitte; eine Gruppe ohne Unterpunkte zeigt ihren eigenen Namen. */
  sections: {
    general: 'Allgemein',
    documents: 'Dokumente',
    'environment-file': 'Ordner',
    providers: 'Vorgaben',
    /** Die Kontenliste (mehrere-konten/06). */
    accounts: 'Konten',
    connections: 'Verbindungen und Diagnose',
    /** Der Aufruf je Anbieter (cli-aufrufe/10). */
    calls: 'Aufruf',
    /** Der Eintrag Ollama (ollama-integration/09, G23). */
    ollama: providerSettings.ollama,
    'inbox-messages': 'Nachrichten',
    'inbox-execution': 'Ausführung',
    'inbox-communication': 'Kommunikation',
    'inbox-connections': 'Verbindungen und Diagnose',
    interactions: 'Entscheidungen',
    autopilot: 'Autopilot',
    workflow: 'Board',
    'workflow-templates': 'Vorlagen',
    extensions: 'Erweiterungen',
    'mcp-server': 'MCP-Server'
  },
  /** Die Geltung als Wort (Entscheidungen 2 und 16). */
  folderScope: 'Dieser Ordner',
  /** Die Geltung des Reiters „Prompt-Texte“: app-weit (cli-aufrufe/25, Q39). */
  machineScope: 'Dieser Rechner',
  /**
   * Die Zeile der Gruppe „Entscheidungen“ (agent-driven-interactions/10): Sie gehört der Seite, damit der Filterindex
   * ohne den Katalog der Erweiterung auskommt.
   */
  interactionsFolder: 'Entscheidungen in diesem Ordner',
  allFolders: 'Alle Ordner',
  filter: 'Einstellungen filtern',
  noHits: 'Keine Einstellung',
  /** Das Auswahlfeld ohne Gliederung. */
  section: 'Abschnitt',
  /** Allgemein (app-rahmen/85). */
  closeWindow: 'Fenster schließen',
  closeChoices: { tray: 'In den Tray', quit: 'App beenden' },
  trayMissing: 'Kein Tray',
  ribbon: 'Ribbon',
  moveUp: (name: string) => `${name} nach oben`,
  moveDown: (name: string) => `${name} nach unten`,
  hiddenArea: 'Ausgeblendet',
  /** Dokumente (app-rahmen/85). */
  resetReader: 'Lesedarstellung zurücksetzen',
  resetDone: 'Zurückgesetzt',
  undo: 'Rückgängig',
  /** Ein ungültiges Zahlenfeld nennt seinen Bereich als Wort. */
  range: (min: number, max: number) => `${min} bis ${max}`,
  noLimit: 'Ohne Grenze',
  /** Der gespeicherte Wert ließ sich nicht lesen; daneben steht, was darum gilt (`SettingRightsState.vue`). */
  unreadable: 'Nicht lesbar',
  /** Was statt eines unlesbaren Werts mit Rechten gilt (E133, app-rahmen/133). */
  strictest: {
    server: 'Server aus',
    endpoint: 'Startet nicht mit der App',
    extensions: 'Eigene Erweiterungen aus',
    images: 'Kein Host erlaubt',
    access: 'Nichts vorab erteilt',
    ollamaServers: 'Keine eigenen Server',
    credentials: 'Vorgabe gilt'
  },
  /** Ein Geheimnis, das nicht in den Schlüsselbund umzog, und warum (`SecretMoveState.vue`, app-rahmen/123). */
  secretMove: {
    plain: 'Im Klartext',
    unavailable: 'Kein Schlüsselbund',
    failed: 'Umzug gescheitert',
    'plaintext-left': 'Umzug unvollständig'
  },
  /** Anbieter (app-rahmen/86): Rückfrage in der Zeile beim Abschalten (Entscheidung 4). */
  pending: 'Wartet',
  disableQuestion: (name: string) => `${name} abschalten? Laufende Sessions bleiben offen.`,
  rules: 'Regeln',
  harness: {
    title: 'Grenzen je Modelllauf',
    steps: 'Schritte (Werkzeugaufrufe)',
    timeMs: 'Zeit (ms)',
    costUSD: 'Kosten (USD)',
    patterns: 'Schwärzmuster',
    lines: 'Ein Text pro Zeile, bis zu 64 Einträge mit je 1 bis 256 Zeichen',
    redactionScope:
      'Minimap schwärzt Treffer in den eigenen Übergaben, im Journal und in den Protokollen. Die Muster gelten nicht für Dateien, frühere Chatverläufe oder Werkzeugergebnisse, die Anbieterprogramme selbst lesen.',
    effective: 'Wirksam',
    save: 'Speichern',
    saved: 'Gespeichert',
    blocked: 'Nicht lesbar · Modellläufe gesperrt',
    invalid: 'Ungültige Eingabe',
    stale: 'Anderswo geändert',
    reload: 'Neu laden'
  },
  /** Inbox (app-rahmen/87). */
  density: 'Dichte',
  background: 'Weiter ausführen, wenn der Ordner geschlossen ist',
  backgroundTitle: 'Hintergrundbetrieb',
  backgroundMissing: 'Nicht verfügbar',
  /** Autopilot (app-rahmen/89): das Zustandswort des Abschnitts. */
  notSaved: 'Nicht gespeichert',
  saveFailed: (error: string) => `Nicht gespeichert: ${error}`,
  notLoaded: 'Nicht geladen',
  /** Freigaben externer Bilder (Dokumente). */
  images: 'Freigaben externer Bilder',
  decisions: { allow: 'Erlaubt', block: 'Blockiert' },
  remove: 'Entfernen',
  removeHost: (host: string) => `Freigabe für ${host} entfernen`,
  noImages: 'Keine Freigaben',
  /** Dateien, deren Inhalt nur der Nutzer bekommt (agenten-zugriff/73). */
  credentials: {
    title: 'Dateien mit Zugangsdaten',
    keywords: 'Zugangsdaten Ordner Pfad Geheimnis Schlüssel Passwort .env',
    description: 'Den Inhalt dieser Dateien gibt Minimap keinem Agenten, Client, Gerät und keiner Erweiterung.',
    help: 'Ein Name wie „.env“ gilt in jedem Ordner. Ein Ordner wie „secrets/“ gilt ab dem Projektordner und sperrt alles darin. „*“ steht für einen Teil eines Namens oder einen Ordner. Tiefere Ordner brauchen je Ebene ein Muster, etwa „*/secrets/“.',
    patterns: 'Muster',
    exceptions: 'Ausnahmen',
    none: { patterns: 'Keine Muster: Jede Datei ist lesbar', exceptions: 'Keine Ausnahmen' },
    newName: { patterns: 'Neues Muster', exceptions: 'Neue Ausnahme' },
    add: 'Hinzufügen',
    removeName: (name: string) => `${name} entfernen`,
    isDefault: 'Vorgabe',
    isChanged: 'Angepasst',
    restore: 'Vorgabe wiederherstellen',
    preset: (names: string) => `Vorgabe: ${names}`,
    /** Warum ein Muster nicht gespeichert ist. */
    problems: {
      empty: 'Fehlt',
      'too-long': 'Zu lang',
      absolute: 'Nur ein Pfad ab dem Projektordner',
      dots: 'Kein „.“ oder „..“ als Ordner',
      'empty-part': 'Zwei Schrägstriche hintereinander',
      character: 'Kein Doppelpunkt',
      'only-wildcards': 'Trifft jede Datei',
      'any-depth':
        '„**“ gilt nicht für jede Tiefe. Ein Name allein gilt in jedem Ordner, ein Ordner braucht je Ebene ein Muster, etwa „*/secrets/“',
      edge: 'Kein Leerzeichen am Rand, kein Punkt am Ende',
      duplicate: 'Steht schon in der Liste',
      full: 'Liste voll'
    }
  },
  contextHints: 'Kontexthinweise',
  contextHint: { 0: 'Dezent (%)', 1: 'Übergabe anbieten (%)', 2: 'Deutlich (%)' }
}

export type SettingsPageMessages = typeof settingsPage
