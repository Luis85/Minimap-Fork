<script setup lang="ts">
/**
 * Gruppe „MCP-Server“ der Seite Einstellungen (mcp-server/07 aus dem Clickdummy 02, Q19): von oben nach unten
 * *Endpunkt*, *Server*, *Im Projekt* (Ticket 08) und zuletzt *Ohne laufende App (stdio)* (Ticket 09). Die Gruppe
 * hält keinen Stand außer, welcher Server und ob *stdio* aufgeklappt ist; alles andere meldet sie nach oben
 * (`SettingsMcpServerGroup.vue` verbindet sie mit den Stores). Ohne offenen Ordner steht unter *Im Projekt* nur
 * „Kein Ordner offen“ (Q23). *stdio* zeigt, was Erweiterungen beitragen (die Inbox ihre MCP-Konfiguration, Q28), ab
 * Werk zugeklappt; ohne Beitrag fehlt der Abschnitt.
 */
import { computed, ref, useId } from 'vue'
import type { McpEndpointState, McpServerName } from '../../../../shared/mcp/endpoint'
import type {
  ProjectSetupAction,
  ProjectSetupCommand,
  ProjectSetupResult,
  ProjectSetupStatus
} from '../../../../shared/mcp/project-setup'
import { useMessages } from '../../composables/use-i18n'
import type { McpServerRowId, McpServerRowView } from '../../settings/mcp-server-rows'
import McpEndpoint from './McpEndpoint.vue'
import McpProject from './McpProject.vue'
import McpServerRow from './McpServerRow.vue'

const props = defineProps<{
  endpoint: McpEndpointState
  withApp: boolean
  port: number
  token: string | undefined
  windows: boolean
  servers: readonly McpServerRowView[]
  /** Der Name des Ordners der Umgebung; ohne ihn ist keiner offen. */
  folder: string | undefined
  /** Die Einrichtung im Projekt; noch nicht gelesen: `undefined`. */
  project: ProjectSetupStatus | undefined
  /** Schreibt nach Bestätigung im Diff (Store `mcp-project`). */
  applyProject: (command: ProjectSetupCommand) => Promise<ProjectSetupResult | undefined>
  /** Die Teile des Abschnitts *stdio* aus den Erweiterungen, die laufen (`stdioSettings`); ohne sie fehlt er. */
  stdio?: readonly object[] | undefined
  /** Beim Erscheinen: aufgeklappter Server, offene Rückfrage und offener Diff (für den Clickdummy). */
  initiallyOpen?: McpServerRowId | undefined
  asking?: boolean
  projectAsking?: ProjectSetupAction | undefined
}>()
const emit = defineEmits<{
  start: []
  stop: []
  'update:withApp': [on: boolean]
  'update:port': [port: number]
  renew: []
  toggle: [server: McpServerName, on: boolean]
  disconnect: [server: McpServerName]
}>()

const t = useMessages()
const words = computed(() => t.value.mcpServer.sections)
const headingId = useId()
const opened = ref<McpServerRowId | undefined>(props.initiallyOpen)
const stdioOpen = ref(false)
const running = computed(() => props.endpoint.state === 'running')
const projectFiles = computed(() =>
  props.project && 'files' in props.project && props.folder ? props.project.files : undefined
)
/** „Token erneuern“ trennt alle Verbindungen, jede MCP-Sitzung einmal. */
const connections = computed(() => props.servers.reduce((sum, server) => sum + server.clients.length, 0))

const shared = (id: McpServerRowId): McpServerName | undefined => (id === 'studio' ? undefined : id)

function toggle(id: McpServerRowId, on: boolean): void {
  const server = shared(id)
  if (server) emit('toggle', server, on)
}

function disconnect(id: McpServerRowId): void {
  const server = shared(id)
  if (server) emit('disconnect', server)
}
</script>

<template>
  <div class="mcp-server">
    <section :aria-labelledby="`${headingId}-endpoint`" data-section="endpoint">
      <h3 :id="`${headingId}-endpoint`">{{ words.endpoint }}</h3>
      <McpEndpoint
        :endpoint="endpoint"
        :with-app="withApp"
        :port="port"
        :token="token"
        :connections="connections"
        :windows="windows"
        :asking="asking"
        @start="emit('start')"
        @stop="emit('stop')"
        @update:with-app="(on) => emit('update:withApp', on)"
        @update:port="(value) => emit('update:port', value)"
        @renew="emit('renew')"
      />
    </section>
    <section class="servers" :aria-labelledby="`${headingId}-servers`" data-section="servers">
      <h3 :id="`${headingId}-servers`">{{ words.servers }}</h3>
      <ul class="switch-list">
        <McpServerRow
          v-for="server in servers"
          :key="server.id"
          :server="server"
          :open="opened === server.id"
          :endpoint-running="running"
          @update:open="(open) => (opened = open ? server.id : undefined)"
          @toggle="(on) => toggle(server.id, on)"
          @disconnect="disconnect(server.id)"
        />
      </ul>
    </section>
    <section class="project" :aria-labelledby="`${headingId}-project`" data-section="project">
      <h3 :id="`${headingId}-project`">{{ words.project }}</h3>
      <template v-if="projectFiles && folder">
        <McpProject
          v-for="file in projectFiles"
          :key="file.file"
          :folder="folder"
          :file="file"
          :apply="applyProject"
          :asking="projectAsking"
        />
      </template>
      <p v-else-if="project || !folder" class="settings-empty">{{ t.mcpServer.project.noFolder }}</p>
    </section>
    <section v-if="stdio?.length" class="stdio" :aria-labelledby="`${headingId}-stdio`" data-section="stdio">
      <div class="section-head">
        <h3 :id="`${headingId}-stdio`">{{ words.stdio }}</h3>
        <button
          type="button"
          class="button quiet"
          :aria-expanded="stdioOpen"
          :aria-controls="`${headingId}-stdio-body`"
          @click="stdioOpen = !stdioOpen"
        >
          {{ stdioOpen ? t.mcpServer.stdio.hide : t.mcpServer.stdio.show }}
        </button>
      </div>
      <div v-if="stdioOpen" :id="`${headingId}-stdio-body`" class="stdio-body">
        <component :is="part" v-for="(part, index) in stdio" :key="index" />
      </div>
    </section>
  </div>
</template>

<style scoped>
/* Schmale Seiten stellen Zustand und Knöpfe unter den Namen (`switch-list` in settings.css, McpServerRow.vue). */
.mcp-server {
  container-type: inline-size;
}

.servers,
.project,
.stdio {
  margin-top: 8px;
}

/* Kopf von *stdio*: Überschrift links, „Anzeigen“ rechts, wie im Clickdummy abgenommen. */
.section-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  min-height: 34px;
  margin: 20px 0 4px;
}

.section-head h3 {
  margin: 0;
}
</style>
