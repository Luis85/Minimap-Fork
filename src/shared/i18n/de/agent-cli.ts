/**
 * Die Wörter des Programms `minimap` (agenten-zugriff/16): Hilfe und Gründe als Wort, wenn `--json` fehlt. Die
 * Beschreibungen der Befehle kommen aus dem Katalog der Agenten-API (englisch, für das Modell), nicht von hier.
 */
import type { AgentCatalogReason } from '../../agent-api/catalog'

/**
 * Die Gründe der CLI: die des Katalogs, `out-failed` (das Bild ließ sich nicht schreiben) und der Grund der Klasse
 * „nicht da“, den erst Operationen späterer Anwendungsfälle geben (`not-found`).
 */
type AgentCliReason = AgentCatalogReason | 'out-failed' | 'not-found'

/**
 * Je Grund ein Wort: die allgemeinen (`AGENT_API_REASONS`) und die der Operationen. Die Schlüssel sind geschlossen,
 * damit der englische Katalog dieselben nennt; ein Grund einer neueren App ohne Wort zeigt die Kennung.
 */
const reasons: Readonly<Record<AgentCliReason, string>> = {
  'unknown-operation': 'Befehl unbekannt',
  'invalid-input': 'Eingabe ungültig',
  'no-caller': 'Aufrufer unbekannt',
  'no-access': 'kein Zugriff',
  'access-pending': 'Zugriff angefragt',
  'access-expired': 'Zugriff abgelaufen',
  'access-revoked': 'Zugriff beendet',
  'outside-scope': 'andere Umgebung',
  'user-active': 'Nutzer arbeitet',
  'app-not-running': 'Minimap läuft nicht',
  'server-disabled': 'Server minimap aus',
  'api-version-mismatch': 'Fassung passt nicht',
  'reply-too-large': 'Antwort zu groß',
  'operation-failed': 'fehlgeschlagen',
  'no-window': 'kein Fenster',
  'window-hidden': 'Fenster verborgen',
  'not-found': 'nicht gefunden',
  'capture-failed': 'Aufnahme fehlgeschlagen',
  'revision-changed': 'Konflikt',
  unavailable: 'nicht verfügbar',
  'model-invalid': 'Modell nicht lesbar',
  'incompatible-version': 'Fassung passt nicht',
  'model-full': 'Modell voll',
  'record-mismatch': 'Aufzeichnung weicht ab',
  'unknown-source': 'Quelle unbekannt',
  'unknown-event': 'Ereignis unbekannt',
  'invalid-filter': 'Filter ungültig',
  'invalid-inputs': 'Zuordnung ungültig',
  'missing-inputs': 'Eingabe fehlt',
  'invalid-pull-options': 'Angabe passt nicht zum Ereignis',
  'invalid-workflow': 'Workflow ungültig',
  'not-unattended': 'startet nicht unbeaufsichtigt',
  'could-loop': 'könnte sich selbst auslösen',
  sensitive: 'enthält ein Geheimnis',
  'invalid-name': 'Name nicht möglich',
  'name-taken': 'Name schon vergeben',
  'too-many-proposals': 'zu viele Vorschläge',
  'proposal-too-large': 'Vorschlag zu groß',
  'not-own': 'fremder Vorschlag',
  'out-failed': 'Bild nicht geschrieben'
}

export const agentCli = {
  usage: 'Aufruf',
  commands: 'Befehle',
  options: 'Optionen',
  none: 'keine',
  input: 'Eingabe',
  example: 'Beispiel',
  quoting:
    'So in einer POSIX-Shell. In cmd.exe außen " statt \' und innen \\" statt ", in Windows PowerShell 5.1 nur innen \\" statt ".',
  fixed: {
    body: 'Ganze Eingabe als ein JSON-Objekt statt der Flags',
    json: 'Antwort als eine Zeile JSON',
    folder: 'Ordner des Aufrufs (Vorgabe: Arbeitsordner)',
    out: 'Bild in diese Datei, - für stdout',
    help: 'Hilfe'
  },
  reasons
}
