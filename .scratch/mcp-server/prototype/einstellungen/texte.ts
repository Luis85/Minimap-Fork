/**
 * Die Texte der Gruppe „MCP-Server“ (mcp-server/02), Deutsch und Englisch: ein lokaler Katalog des Clickdummys wie
 * früher in erweiterungen/06. Beim Bau (07, 08, 09) zieht `de` nach `src/shared/i18n/de/mcp-server.ts`, `en` nach
 * `src/shared/i18n/en/mcp-server.ts`, der Name der Gruppe nach `settingsPage.groups`, und die Entwürfe lesen
 * `t.mcpServer` statt `useMcpTexts()`.
 */
import { computed, type ComputedRef } from 'vue'
import { currentLanguage } from '@src/renderer/src/composables/use-i18n'
import type { CallResult, EntryState, ServerId } from './daten'

const de = {
  group: 'MCP-Server',
  sections: {
    endpoint: 'Endpunkt',
    servers: 'Server',
    project: 'Im Projekt',
    stdio: 'Ohne laufende App (stdio)'
  },
  endpoint: {
    state: 'Zustand',
    /** Zustand als Wort (Q3). */
    states: {
      off: 'aus',
      starting: 'startet',
      running: (port: number) => `läuft auf Port ${port}`,
      'port-in-use': 'Port belegt',
      stopped: 'gestoppt'
    },
    address: 'Adresse',
    start: 'Starten',
    stop: 'Stoppen',
    retry: 'Erneut versuchen',
    withApp: 'Mit der App starten',
    port: 'Port',
    portRange: 'Port zwischen 1024 und 65535',
    token: 'Token',
    copy: 'Kopieren',
    copied: 'Kopiert',
    renew: 'Token erneuern …'
  },
  renew: {
    title: (clients: number) =>
      clients
        ? `Token erneuern und ${clients === 1 ? 'eine Verbindung' : `${clients} Verbindungen`} trennen?`
        : 'Token erneuern?',
    confirm: 'Erneuern',
    cancel: 'Abbrechen'
  },
  server: {
    /** Zustand der Zeile als Wort. */
    on: 'an',
    off: 'aus',
    internal: 'nur intern',
    clients: (count: number) => (count === 1 ? '1 Client' : `${count} Clients`),
    calls: (count: number) => (count === 1 ? '1 Aufruf' : `${count} Aufrufe`),
    details: 'Details',
    detailsOf: (name: string) => `Details von ${name}`,
    enable: (name: string) => `${name} einschalten`,
    tools: 'Werkzeuge',
    connected: 'Verbunden',
    noClients: 'Keine Clients',
    since: (time: string) => `seit ${time}`,
    recent: 'Letzte Aufrufe',
    noCalls: 'Keine Aufrufe',
    disconnect: 'Verbindungen trennen',
    columns: { time: 'Zeit', tool: 'Werkzeug', duration: 'Dauer', result: 'Ergebnis' },
    more: (count: number) => `${count} weitere`,
    /** Ergebnis eines Aufrufs als Wort (Q4); die Gründe aus der Spec. */
    results: {
      ok: 'ok',
      'folder-not-open': 'Ordner nicht offen',
      'folder-missing': 'ohne Ordner',
      'server-disabled': 'Server aus',
      failed: 'fehlgeschlagen'
    } satisfies Record<CallResult, string>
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
  },
  /** Der einmalige ruhige Hinweis beim Start der App (Q20). */
  portNotice: (port: number) => `MCP-Endpunkt nicht gestartet: Port ${port} belegt`,
  servers: { extensions: 'extensions', inbox: 'inbox', studio: 'studio' } satisfies Record<ServerId, string>
}

export type McpTexts = typeof de

const en: McpTexts = {
  group: 'MCP servers',
  sections: {
    endpoint: 'Endpoint',
    servers: 'Servers',
    project: 'In the project',
    stdio: 'Without the running app (stdio)'
  },
  endpoint: {
    state: 'State',
    states: {
      off: 'off',
      starting: 'starting',
      running: (port: number) => `running on port ${port}`,
      'port-in-use': 'port in use',
      stopped: 'stopped'
    },
    address: 'Address',
    start: 'Start',
    stop: 'Stop',
    retry: 'Try again',
    withApp: 'Start with the app',
    port: 'Port',
    portRange: 'Port between 1024 and 65535',
    token: 'Token',
    copy: 'Copy',
    copied: 'Copied',
    renew: 'Renew token …'
  },
  renew: {
    title: (clients: number) =>
      clients
        ? `Renew token and disconnect ${clients === 1 ? 'one connection' : `${clients} connections`}?`
        : 'Renew token?',
    confirm: 'Renew',
    cancel: 'Cancel'
  },
  server: {
    on: 'on',
    off: 'off',
    internal: 'internal only',
    clients: (count: number) => (count === 1 ? '1 client' : `${count} clients`),
    calls: (count: number) => (count === 1 ? '1 call' : `${count} calls`),
    details: 'Details',
    detailsOf: (name: string) => `Details of ${name}`,
    enable: (name: string) => `Turn on ${name}`,
    tools: 'Tools',
    connected: 'Connected',
    noClients: 'No clients',
    since: (time: string) => `since ${time}`,
    recent: 'Recent calls',
    noCalls: 'No calls',
    disconnect: 'Disconnect',
    columns: { time: 'Time', tool: 'Tool', duration: 'Duration', result: 'Result' },
    more: (count: number) => `${count} more`,
    results: {
      ok: 'ok',
      'folder-not-open': 'folder not open',
      'folder-missing': 'no folder',
      'server-disabled': 'server off',
      failed: 'failed'
    }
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
  stdio: { show: 'Show', hide: 'Hide' },
  portNotice: (port: number) => `MCP endpoint not started: port ${port} in use`,
  servers: { extensions: 'extensions', inbox: 'inbox', studio: 'studio' }
}

const texts = computed(() => (currentLanguage() === 'de' ? de : en))

/** Wie `useMessages()`: folgt der Sprache des Fensters. */
export function useMcpTexts(): ComputedRef<McpTexts> {
  return texts
}
