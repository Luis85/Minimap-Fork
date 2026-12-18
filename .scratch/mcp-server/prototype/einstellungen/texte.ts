/**
 * Die Texte des Abschnitts *Ohne laufende App (stdio)* (Ticket 09) der Gruppe „MCP-Server“ (mcp-server/02), Deutsch
 * und Englisch: ein lokaler Katalog des Clickdummys. Gruppe, *Endpunkt*, *Server* (seit 07) und *Im Projekt* (seit 08)
 * stehen im Katalog der App (`src/shared/i18n/{de,en}/mcp-server.ts`, `settingsPage.groups`). Beim Bau von 09 zieht
 * der Rest dorthin, und der Entwurf liest `t.mcpServer` statt `useMcpTexts()`.
 */
import { computed, type ComputedRef } from 'vue'
import { currentLanguage } from '@src/renderer/src/composables/use-i18n'

const de = {
  sections: {
    stdio: 'Ohne laufende App (stdio)'
  },
  stdio: {
    show: 'Anzeigen',
    hide: 'Ausblenden'
  }
}

export type McpTexts = typeof de

const en: McpTexts = {
  sections: {
    stdio: 'Without the running app (stdio)'
  },
  stdio: { show: 'Show', hide: 'Hide' }
}

const texts = computed(() => (currentLanguage() === 'de' ? de : en))

/** Wie `useMessages()`: folgt der Sprache des Fensters. */
export function useMcpTexts(): ComputedRef<McpTexts> {
  return texts
}
