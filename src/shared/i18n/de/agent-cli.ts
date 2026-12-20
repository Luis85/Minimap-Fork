/**
 * Die Wörter des Programms `minimap` (agenten-zugriff/16): Hilfe und Gründe als Wort, wenn `--json` fehlt. Die
 * Beschreibungen der Befehle kommen aus dem Katalog der Agenten-API (englisch, für das Modell), nicht von hier.
 */
/** Je Grund ein Wort: die allgemeinen (`AGENT_API_REASONS`) und die der Operationen; ein fehlendes zeigt die Kennung. */
const reasons: Readonly<Record<string, string>> = {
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
  'api-version-mismatch': 'Fassung passt nicht',
  'reply-too-large': 'Antwort zu groß',
  'operation-failed': 'fehlgeschlagen',
  'no-window': 'kein Fenster',
  'window-hidden': 'Fenster verborgen',
  'not-found': 'nicht gefunden',
  'capture-failed': 'Aufnahme fehlgeschlagen',
  'revision-changed': 'Konflikt',
  'out-failed': 'Bild nicht geschrieben'
}

export const agentCli = {
  usage: 'Aufruf',
  commands: 'Befehle',
  options: 'Optionen',
  none: 'keine',
  fixed: {
    json: 'Antwort als eine Zeile JSON',
    folder: 'Ordner des Aufrufs (Vorgabe: Arbeitsordner)',
    out: 'Bild in diese Datei, - für stdout',
    help: 'Hilfe'
  },
  reasons
}
