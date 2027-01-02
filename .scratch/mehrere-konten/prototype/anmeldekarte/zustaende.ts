/**
 * Zustände und Randfälle des Clickdummys mehrere-konten/25. Ein Zustand nennt den Ort und den Schritt jeder Karte; was
 * danach geklickt wird, ändert nur die Karten und nicht den Hash.
 */
import type { EdgeCase } from '@clickdummy/kit'

/** `browser`: Die Anmeldeseite ist offen. `code`: Der Nutzer überträgt einen Code. */
export type Step = 'signed-out' | 'browser' | 'code' | 'failed' | 'signed-in'
export type AccessId = 'claude' | 'codex-chat' | 'codex-cli'

export interface Scene {
  place: 'settings' | 'start' | 'chat' | 'phone'
  /** Die Karten in ihrer Reihenfolge. */
  steps: Partial<Record<AccessId, Step>>
}

const settings = (claude: Step, codexCli: Step): Scene => ({
  place: 'settings',
  steps: { claude, 'codex-chat': 'signed-in', 'codex-cli': codexCli }
})

const scenes: Record<string, Scene> = {
  einstellungen: settings('signed-out', 'signed-out'),
  'claude-browser': settings('browser', 'signed-out'),
  'claude-code': settings('code', 'signed-out'),
  'claude-fehler': settings('failed', 'signed-out'),
  'codex-code': settings('signed-in', 'code'),
  angemeldet: settings('signed-in', 'signed-in'),
  startdialog: { place: 'start', steps: { claude: 'signed-out' } },
  'chat-abgelaufen': { place: 'chat', steps: { claude: 'signed-out' } },
  'chat-bereit': { place: 'chat', steps: { claude: 'signed-in' } },
  handy: { place: 'phone', steps: { claude: 'signed-out' } },
  'handy-claude': { place: 'phone', steps: { claude: 'code' } },
  'handy-codex': { place: 'phone', steps: { 'codex-cli': 'code' } }
}

/** Zustände mit ihrer Beschriftung im Panel; der erste gilt ohne Hash. */
export const states: Record<string, string> = {
  einstellungen: 'Einstellungen: Claude abgemeldet',
  'claude-browser': 'Claude: Browser offen',
  'claude-code': 'Claude: Code im Terminal',
  'claude-fehler': 'Claude: nicht abgeschlossen',
  'codex-code': 'Codex-Terminal: Link und Code',
  angemeldet: 'Alles angemeldet',
  startdialog: 'Startdialog: Claude abgemeldet',
  'chat-abgelaufen': 'Chat: Anmeldung abgelaufen',
  'chat-bereit': 'Chat: wieder angemeldet',
  handy: 'Handy: Anmeldung abgelaufen',
  'handy-claude': 'Handy: Claude mit Code',
  'handy-codex': 'Handy: Codex mit Code'
}

export const sceneOf = (name: string): Scene => scenes[name] ?? settings('signed-out', 'signed-out')

export const edgeCases: Record<string, EdgeCase> = {
  'nur-abo': { label: 'CLI bietet nur das Abo an' },
  'cli-fehlt': { label: 'Claude Code nicht installiert' }
}

/** Wie man durchklickt; steht im Panel „Prototyp“, nicht in der App. */
export const hint =
  '„Mit Claude anmelden“ steht für den Browser am Rechner; nach drei Sekunden gilt das Konto als angemeldet. ' +
  '„Abbrechen“ führt zum Fehlerfall. Jeder eingegebene Code gilt. Es wird nichts geöffnet und nichts gesendet.'
