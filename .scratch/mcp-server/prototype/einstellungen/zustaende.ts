/**
 * Zustände und Randfälle des Clickdummys mcp-server/02. Ein Zustand setzt Endpunkt, aufgeklappten Server, Projektdatei
 * und offenen Dialog; danach ändert der Entwurf sie mit Klicks, bis zum nächsten Wechsel des Zustands.
 */
import type { EdgeCase } from '@clickdummy/kit'
import { allAs, DEFAULT_PORT, type Endpoint, type EntryState, type ServerId, type SharedServer } from './daten'

export const states: Record<string, string> = {
  aus: 'Endpunkt aus (ab Werk)',
  startet: 'Endpunkt startet',
  laeuft: 'Läuft auf Port 47615, 2 Clients',
  details: 'Server aufgeklappt: Werkzeuge, Clients, Aufrufe',
  'server-aus': 'Server „inbox“ aus',
  'port-belegt': 'Port belegt',
  gestoppt: 'Endpunkt gestoppt',
  'token-erneuern': 'Rückfrage „Token erneuern“',
  'nicht-eingerichtet': 'Im Projekt: nicht eingerichtet',
  einrichten: 'Diff-Dialog „Einrichten …“',
  eingerichtet: 'Im Projekt: eingerichtet',
  entfernen: 'Diff-Dialog „Entfernen …“',
  abweichend: 'Im Projekt: abweichend',
  'abweichend-dialog': 'Diff-Dialog für den abweichenden Eintrag',
  'ohne-ordner': 'Kein Ordner offen',
  stdio: 'Ohne laufende App (stdio) aufgeklappt',
  hinweis: 'Ruhiger Hinweis „Port belegt“ beim Start der App'
}

export type Dialog = 'renew' | 'setup' | 'remove'

export interface Scenario {
  endpoint: Endpoint
  /** Der aufgeklappte Server. */
  expanded?: ServerId
  /** Abgeschaltete Server. */
  disabled?: SharedServer[]
  /** Die Einträge in `.mcp.json`; fehlt er, ist kein Ordner offen. */
  project?: Record<SharedServer, EntryState>
  dialog?: Dialog
  stdio?: boolean
  /** Raster statt Einstellungen, mit dem Hinweis beim Start. */
  notice?: boolean
}

const running: Endpoint = { kind: 'running', port: DEFAULT_PORT }
const missing = allAs('missing')

const scenarios: Record<string, Scenario> = {
  aus: { endpoint: { kind: 'off' }, project: missing },
  startet: { endpoint: { kind: 'starting' }, project: missing },
  laeuft: { endpoint: running, project: missing },
  details: { endpoint: running, expanded: 'extensions', project: missing },
  'server-aus': { endpoint: running, disabled: ['inbox'], project: missing },
  'port-belegt': { endpoint: { kind: 'port-in-use', port: DEFAULT_PORT }, project: missing },
  gestoppt: { endpoint: { kind: 'stopped' }, project: missing },
  'token-erneuern': { endpoint: running, project: missing, dialog: 'renew' },
  'nicht-eingerichtet': { endpoint: running, project: missing },
  einrichten: { endpoint: running, project: missing, dialog: 'setup' },
  eingerichtet: { endpoint: running, project: allAs('configured') },
  entfernen: { endpoint: running, project: allAs('configured'), dialog: 'remove' },
  abweichend: { endpoint: running, project: { extensions: 'modified', inbox: 'configured' } },
  'abweichend-dialog': { endpoint: running, project: { extensions: 'modified', inbox: 'configured' }, dialog: 'setup' },
  'ohne-ordner': { endpoint: running },
  stdio: { endpoint: { kind: 'off' }, project: missing, stdio: true },
  hinweis: { endpoint: { kind: 'port-in-use', port: DEFAULT_PORT }, project: missing, notice: true }
}

/** Die Zustände, die auf einen Abschnitt rollen statt auf den Anfang der Gruppe. */
export const sectionOf: Record<string, string> = {
  details: 'servers',
  'nicht-eingerichtet': 'project',
  eingerichtet: 'project',
  abweichend: 'project',
  'ohne-ordner': 'project',
  stdio: 'stdio'
}

export const scenarioOf = (state: string): Scenario => scenarios[state] ?? scenarios['aus']!

export const edgeCases: Record<string, EdgeCase> = {
  'keine-datei': { label: '.mcp.json fehlt im Ordner' },
  'lange-namen': { label: 'Sehr langer Client-Name' }
}

export const hint =
  'Einstellungen › MCP-Server steht unter „Erweiterungen“ in der Gliederung. Starten, Stoppen, Schalter, ' +
  '„Einrichten …“, „Entfernen …“ und „Token erneuern …“ schreiben nichts, stehen aber im Protokoll unten (Kanäle ' +
  'sind Vorschläge). „Starten“ trifft mit dem Zustand „Port belegt“ wieder auf den belegten Port. Lastdaten: zwölf ' +
  'Clients und 200 Aufrufe je Server. Windows-Form der Token-Zeile mit host=win32.'
