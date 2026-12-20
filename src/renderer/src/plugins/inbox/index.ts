/**
 * Renderer-Teil der Agent Inbox (erweiterungen/08): ihre Seite (erst beim Öffnen geladen) und ihre Beiträge zu den
 * Behältern des Rahmens, jeweils an dem Platz, an dem sie vorher im Rahmen stand: Stores, Suche, Fußzeile,
 * Einstellungen (Verweis unter „Dieser Ordner“; seit mcp-server/09 die MCP-Konfiguration unter „MCP-Server“), Liste
 * und Zähler ihres Ribbon-Bereichs und Hinweise über „Alle Sessions“; dazu die Fähigkeit `agent-directory`
 * (erweiterungen/26): die Agenten der Workflows und der Rollenwahl.
 */
import { inboxPlugin } from '../../../../shared/plugins/inbox'
import InboxConnections from '../../components/agent-inbox/InboxConnections.vue'
import InboxAttentionLinks from '../../components/agent-inbox/InboxAttentionLinks.vue'
import InboxPausedStatus from '../../components/agent-inbox/InboxPausedStatus.vue'
import InboxSettingsLink from '../../components/agent-inbox/InboxSettingsLink.vue'
import SidebarInboxList from '../../components/agent-inbox/SidebarInboxList.vue'
import { inboxAgentDirectory, inboxFollowers, inboxRibbonCount } from '../../composables/use-inbox-frame'
import { useInboxSearchSources } from '../../composables/use-inbox-search-sources'
import { defineRendererPlugin } from '../define'

export const inboxRenderer = defineRendererPlugin(inboxPlugin, {
  // Die Inbox gehört erst beim Öffnen zum geladenen Code.
  pages: { inbox: { load: () => import('../../components/agent-inbox/InboxView.vue') } },
  followers: inboxFollowers,
  searchSources: useInboxSearchSources,
  statusItems: [InboxPausedStatus],
  folderSettings: [InboxSettingsLink],
  stdioSettings: [InboxConnections],
  sidebarLists: { inbox: SidebarInboxList },
  ribbonCount: { inbox: inboxRibbonCount },
  sessionOverviewItems: [InboxAttentionLinks],
  capabilities: { 'agent-directory': inboxAgentDirectory }
})
