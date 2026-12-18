<script setup lang="ts">
/**
 * Gruppe „MCP-Server“ der Seite Einstellungen (mcp-server/02, Q19; Bau in 07, 08, 09): von oben nach unten
 * *Endpunkt*, *Server*, *Im Projekt* und *Ohne laufende App (stdio)*. Der letzte Abschnitt ist die heutige Fläche der
 * Inbox zum Kopieren und Prüfen (`InboxConnections.vue`), ab Werk zugeklappt (Q14). Die Gruppe hält keinen Stand
 * außer, was aufgeklappt ist; alles andere meldet sie nach oben.
 */
import { computed, ref, useId } from 'vue'
import InboxConnections from '@src/renderer/src/components/agent-inbox/InboxConnections.vue'
import type { Endpoint, ProjectFile, Server, ServerId, SharedServer } from './daten'
import McpEndpoint from './McpEndpoint.vue'
import McpProject from './McpProject.vue'
import McpServerRow from './McpServerRow.vue'
import { useMcpTexts } from './texte'

const props = defineProps<{
  endpoint: Endpoint
  withApp: boolean
  port: number
  token: string
  windows: boolean
  servers: readonly Server[]
  folder: string | undefined
  project: ProjectFile | undefined
  /** Beim Erscheinen: aufgeklappter Server, offene Rückfrage oder offener Diff, stdio aufgeklappt. */
  initiallyOpen?: ServerId | undefined
  asking?: 'renew' | 'setup' | 'remove' | undefined
  stdioOpen?: boolean
}>()
const emit = defineEmits<{
  start: []
  stop: []
  'update:withApp': [on: boolean]
  'update:port': [port: number]
  copy: [line: string]
  renew: []
  toggle: [server: SharedServer, on: boolean]
  disconnect: [server: SharedServer]
  setUp: []
  remove: []
}>()

const t = useMcpTexts()
const headingId = useId()
const stdioId = useId()
const opened = ref<ServerId | undefined>(props.initiallyOpen)
const stdio = ref(props.stdioOpen ?? false)
const running = computed(() => props.endpoint.kind === 'running')
/** „Token erneuern“ trennt alle Clients; jeder zählt einmal, auch wenn er an zwei Servern hängt. */
const clients = computed(() => new Set(props.servers.flatMap((server) => server.clients.map(({ name }) => name))).size)

const shared = (id: ServerId): SharedServer | undefined => (id === 'studio' ? undefined : id)
</script>

<template>
  <div class="mcp-server">
    <section :aria-labelledby="`${headingId}-endpoint`" data-section="endpoint">
      <h3 :id="`${headingId}-endpoint`">{{ t.sections.endpoint }}</h3>
      <McpEndpoint
        :endpoint="endpoint"
        :with-app="withApp"
        :port="port"
        :token="token"
        :clients="clients"
        :windows="windows"
        :asking="asking === 'renew'"
        @start="emit('start')"
        @stop="emit('stop')"
        @update:with-app="(on) => emit('update:withApp', on)"
        @update:port="(value) => emit('update:port', value)"
        @copy="(line) => emit('copy', line)"
        @renew="emit('renew')"
      />
    </section>
    <section :aria-labelledby="`${headingId}-servers`" data-section="servers">
      <h3 :id="`${headingId}-servers`">{{ t.sections.servers }}</h3>
      <ul class="server-list">
        <McpServerRow
          v-for="server in servers"
          :key="server.id"
          :server="server"
          :open="opened === server.id"
          :endpoint-running="running"
          @update:open="(open) => (opened = open ? server.id : undefined)"
          @toggle="(on) => shared(server.id) && emit('toggle', shared(server.id)!, on)"
          @disconnect="shared(server.id) && emit('disconnect', shared(server.id)!)"
        />
      </ul>
    </section>
    <section :aria-labelledby="`${headingId}-project`" data-section="project">
      <h3 :id="`${headingId}-project`">{{ t.sections.project }}</h3>
      <McpProject
        :folder="folder"
        :file="project"
        :asking="asking === 'setup' || asking === 'remove' ? asking : undefined"
        @set-up="emit('setUp')"
        @remove="emit('remove')"
      />
    </section>
    <section :aria-labelledby="`${headingId}-stdio`" data-section="stdio">
      <div class="section-head">
        <h3 :id="`${headingId}-stdio`">{{ t.sections.stdio }}</h3>
        <button
          type="button"
          class="button quiet"
          :aria-expanded="stdio"
          :aria-controls="stdioId"
          @click="stdio = !stdio"
        >
          {{ stdio ? t.stdio.hide : t.stdio.show }}
        </button>
      </div>
      <div v-if="stdio" :id="stdioId" class="stdio">
        <InboxConnections />
      </div>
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

/* Die Fläche der Inbox bringt ihre eigene erste Überschrift mit; sie steht hier unter dem Kopf des Abschnitts. */
.stdio :deep(h3:first-of-type) {
  margin-top: 8px;
}
</style>
