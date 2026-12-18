/**
 * Die Texte der Abschnitte *Im Projekt* (Ticket 08) und *Ohne laufende App (stdio)* (Ticket 09) der Gruppe
 * „MCP-Server“ (mcp-server/02), Deutsch und Englisch: ein lokaler Katalog des Clickdummys. Gruppe, *Endpunkt* und
 * *Server* stehen seit 07 im Katalog der App (`src/shared/i18n/{de,en}/mcp-server.ts`, `settingsPage.groups`). Beim Bau
 * von 08 und 09 zieht der Rest dorthin, und der Entwurf liest `t.mcpServer` statt `useMcpTexts()`.
 */
import { computed, type ComputedRef } from 'vue'
import { currentLanguage } from '@src/renderer/src/composables/use-i18n'
import type { EntryState } from './daten'

const de = {
  sections: {
    project: 'Im Projekt',
    stdio: 'Ohne laufende App (stdio)'
  },
  project: {
    noFolder: 'Kein Ordner offen',
    /** Zustand eines Eintrags als Wort (Q13). */
    states: {
      missing: 'nicht eingerichtet',
      configured: 'eingerichtet',
      modified: 'abweichend'
    } satisfies Record<EntryState, string>,
    noFile: 'Datei fehlt',
    setUp: 'Einrichten …',
    remove: 'Entfernen …'
  },
  diff: {
    setUpTitle: (file: string) => `Einträge in „${file}“ einrichten?`,
    createTitle: (file: string) => `„${file}“ anlegen?`,
    replaceTitle: 'Geänderten Eintrag ersetzen?',
    removeTitle: (file: string) => `Einträge aus „${file}“ entfernen?`,
    setUp: 'Einrichten',
    replace: 'Ersetzen',
    remove: 'Entfernen',
    cancel: 'Abbrechen',
    label: 'Änderung',
    empty: 'Keine Änderung',
    binary: '',
    truncated: ''
  },
  stdio: {
    show: 'Anzeigen',
    hide: 'Ausblenden'
  }
}

export type McpTexts = typeof de

const en: McpTexts = {
  sections: {
    project: 'In the project',
    stdio: 'Without the running app (stdio)'
  },
  project: {
    noFolder: 'No folder open',
    states: { missing: 'not set up', configured: 'set up', modified: 'modified' },
    noFile: 'File missing',
    setUp: 'Set up …',
    remove: 'Remove …'
  },
  diff: {
    setUpTitle: (file: string) => `Set up entries in “${file}”?`,
    createTitle: (file: string) => `Create “${file}”?`,
    replaceTitle: 'Replace the changed entry?',
    removeTitle: (file: string) => `Remove entries from “${file}”?`,
    setUp: 'Set up',
    replace: 'Replace',
    remove: 'Remove',
    cancel: 'Cancel',
    label: 'Change',
    empty: 'No change',
    binary: '',
    truncated: ''
  },
  stdio: { show: 'Show', hide: 'Hide' }
}

const texts = computed(() => (currentLanguage() === 'de' ? de : en))

/** Wie `useMessages()`: folgt der Sprache des Fensters. */
export function useMcpTexts(): ComputedRef<McpTexts> {
  return texts
}
