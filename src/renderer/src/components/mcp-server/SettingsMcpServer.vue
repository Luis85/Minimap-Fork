<script setup lang="ts">
/**
 * Gruppe „MCP-Server“ der Seite Einstellungen (mcp-server/07 aus dem Clickdummy 02, Q19): von oben nach unten
 * *Endpunkt* und *Server*; *Im Projekt* (Ticket 08) und *Ohne laufende App (stdio)* (Ticket 09) kommen dazu. Die
 * Gruppe hält keinen Stand außer, welcher Server aufgeklappt ist; alles andere meldet sie nach oben
 * (`SettingsMcpServerGroup.vue` verbindet sie mit dem Store).
 */
import { computed, ref, useId } from 'vue'
import type { McpEndpointState, McpServerName } from '../../../../shared/mcp/endpoint'
import { useMessages } from '../../composables/use-i18n'
import type { McpServerRowId, McpServerRowView } from '../../settings/mcp-server-rows'
import McpEndpoint from './McpEndpoint.vue'
import McpServerRow from './McpServerRow.vue'

const props = defineProps<{
  endpoint: McpEndpointState
  withApp: boolean
  port: number
  token: string | undefined
  windows: boolean
  servers: readonly McpServerRowView[]
  /** Beim Erscheinen: aufgeklappter Server und offene Rückfrage (für den Clickdummy). */
  initiallyOpen?: McpServerRowId | undefined
  asking?: boolean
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
const running = computed(() => props.endpoint.state === 'running')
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
    <section :aria-labelledby="`${headingId}-servers`" data-section="servers">
      <h3 :id="`${headingId}-servers`">{{ words.servers }}</h3>
      <ul class="server-list">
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
  </div>
</template>

<style scoped>
/* Schmale Seiten stellen Zustand und Knöpfe unter den Namen (McpServerRow.vue). */
.mcp-server {
  container-type: inline-size;
}

.mcp-server > section + section {
  margin-top: 8px;
}

.server-list {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto auto;
  column-gap: 12px;
  margin: 0;
  padding: 0;
  list-style: none;
  border-block: 1px solid var(--line);
}

@container (max-width: 520px) {
  .server-list {
    grid-template-columns: minmax(0, 1fr) auto;
  }
}
</style>
