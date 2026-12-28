/**
 * Die Definition der Liste „Dateien mit Zugangsdaten“ (agenten-zugriff/73, E331). Eigene Datei, damit auch die Prozesse
 * ohne Einstellungsschicht (der Server „folder“, das Startprogramm der Inbox) sie lesen, ohne alle Definitionen zu laden.
 *
 * Der strengste Wert ist hier die Vorgabe, nicht „nichts“: Ist die Liste unlesbar, wäre jede kürzere eine Lockerung.
 */
import {
  CREDENTIAL_FILES,
  CREDENTIAL_PATTERN,
  CREDENTIAL_PATTERN_MAX,
  CREDENTIAL_PATTERNS_MAX,
  type CredentialFiles
} from '../credential-files'
import { readSetting, type StoredSetting } from './read'

const names = {
  kind: 'list',
  item: { kind: 'text', maxLength: CREDENTIAL_PATTERN_MAX, pattern: CREDENTIAL_PATTERN.source },
  maxItems: CREDENTIAL_PATTERNS_MAX
} as const

export const CREDENTIAL_FILES_KEY = 'core.credentialFiles'

export const credentialFilesSetting = {
  kind: 'group',
  scope: 'app',
  rights: true,
  default: CREDENTIAL_FILES,
  strictest: CREDENTIAL_FILES,
  title: 'settingsPage.credentials.title',
  keywords: 'settingsPage.credentials.keywords',
  description: 'settingsPage.credentials.description',
  fields: {
    patterns: { ...names, title: 'settingsPage.credentials.patterns' },
    exceptions: { ...names, title: 'settingsPage.credentials.exceptions' }
  }
} as const

/** Die geltende Liste zum Gespeicherten: unlesbar oder mit einem ungültigen Muster die Vorgabe, nie eine leere. */
export const credentialFilesIn = (stored: StoredSetting): CredentialFiles =>
  readSetting(credentialFilesSetting, stored).value as CredentialFiles
