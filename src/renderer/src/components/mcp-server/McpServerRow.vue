<script setup lang="ts">
/**
 * Ein Server im Abschnitt *Server* (mcp-server/07 aus dem Clickdummy 02, Q2, Q4, Q5, Q25, Q27): Schalter mit Namen und
 * Pfad am Endpunkt, Zustand als Wort mit Zahl der Clients und Aufrufe, „Details“ zum Aufklappen. Aufgeklappt: die
 * Werkzeuge (nur lesend), die verbundenen Clients mit „Verbindungen trennen“ und die letzten Aufrufe (Zeit, Werkzeug,
 * Dauer, *ok* oder Grund) in einer Liste fester Höhe. `studio` steht ohne Schalter und Pfad als *nur intern*. Spalten
 * wie `ExtensionRow.vue`.
 */
import { computed, useId } from 'vue'
import { currentLanguage, useMessages } from '../../composables/use-i18n'
import { clientLabel, isFailedOutcome, statusParts, type McpServerRowView } from '../../settings/mcp-server-rows'

const props = defineProps<{ server: McpServerRowView; open: boolean; endpointRunning: boolean }>()
const emit = defineEmits<{ toggle: [on: boolean]; disconnect: []; 'update:open': [open: boolean] }>()

const t = useMessages()
const words = computed(() => t.value.mcpServer.server)
const statusId = useId()
const detailsId = useId()
const internal = computed(() => props.server.path === undefined)
const name = computed(() => t.value.mcpServer.servers[props.server.id])

/** Der Zustand als Wort; die Zahlen nur, solange der Endpunkt läuft und der Server an ist. */
const status = computed(() =>
  statusParts(props.server, props.endpointRunning).map((part) =>
    part.kind === 'clients' || part.kind === 'calls' ? words.value[part.kind](part.count) : words.value[part.kind]
  )
)

/** Uhrzeit in der Sprache des Fensters: Aufrufe mit Sekunden, Clients ohne. */
const clock = (at: number, seconds: boolean): string =>
  new Date(at).toLocaleTimeString(currentLanguage(), {
    hour: '2-digit',
    minute: '2-digit',
    ...(seconds && { second: '2-digit' })
  })

function toggle(event: Event): void {
  const box = event.target as HTMLInputElement
  emit('toggle', box.checked)
  box.checked = props.server.enabled
}
</script>

<template>
  <li class="server-row" :data-server="server.id" :data-enabled="server.enabled">
    <div class="line">
      <label class="who inline-content">
        <input
          v-if="!internal"
          type="checkbox"
          :name="`mcp-server-${server.id}`"
          :checked="server.enabled"
          :aria-label="words.enable(name)"
          :aria-describedby="statusId"
          @change="toggle"
        />
        <span v-else class="no-switch" aria-hidden="true" />
        <span class="names">
          <span class="name">{{ name }}</span>
          <span v-if="server.path" class="meta">{{ server.path }}</span>
        </span>
      </label>
      <span :id="statusId" class="state"
        ><template v-for="(part, index) in status" :key="index"
          >{{ index ? ' ' : ''
          }}<span class="state-part">{{ part }}{{ index < status.length - 1 ? ' ·' : '' }}</span></template
        ></span
      >
      <span class="actions">
        <button
          type="button"
          class="button quiet"
          :aria-expanded="open"
          :aria-controls="detailsId"
          :aria-label="words.detailsOf(name)"
          @click="emit('update:open', !open)"
        >
          {{ words.details }}
        </button>
      </span>
    </div>
    <div v-if="open" :id="detailsId" class="details">
      <h4>{{ words.tools }}</h4>
      <p v-if="server.tools.length" class="tools">{{ server.tools.join(' · ') }}</p>
      <p v-else class="settings-empty">{{ words.noTools }}</p>
      <template v-if="!internal">
        <div class="details-head">
          <h4>{{ words.connected }}</h4>
          <button v-if="server.clients.length" type="button" class="button quiet" @click="emit('disconnect')">
            {{ words.disconnect }}
          </button>
        </div>
        <ul v-if="server.clients.length" class="clients">
          <li v-for="client in server.clients" :key="client.id">
            <span class="client-name">{{ clientLabel(client, words.unknownClient) }}</span>
            <span class="client-meta"
              >{{ words.since(clock(client.since, false)) }} · {{ words.calls(client.calls) }}</span
            >
          </li>
        </ul>
        <p v-else class="settings-empty">{{ words.noClients }}</p>
        <h4>{{ words.recent }}</h4>
        <div v-if="server.calls.length" class="calls" tabindex="0" :aria-label="words.recent">
          <table>
            <thead>
              <tr>
                <th scope="col">{{ words.columns.time }}</th>
                <th scope="col">{{ words.columns.tool }}</th>
                <th scope="col" class="duration">{{ words.columns.duration }}</th>
                <th scope="col">{{ words.columns.result }}</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="(call, index) in server.calls" :key="index">
                <td class="number">{{ clock(call.at, true) }}</td>
                <td class="tool">{{ call.tool }}</td>
                <td class="number duration">{{ words.duration(Math.round(call.durationMs)) }}</td>
                <td :class="{ refused: call.outcome !== 'ok', failed: isFailedOutcome(call.outcome) }">
                  {{ words.results[call.outcome] }}
                </td>
              </tr>
            </tbody>
          </table>
        </div>
        <p v-else class="settings-empty">{{ words.noCalls }}</p>
      </template>
    </div>
  </li>
</template>

<style scoped>
/* Die Spalten setzt die Liste (SettingsMcpServer.vue), wie bei den Erweiterungen. */
.server-row,
.line {
  display: grid;
  grid-column: 1 / -1;
  grid-template-columns: subgrid;
}

.server-row + .server-row {
  border-top: 1px solid var(--line);
}

.line {
  align-items: center;
  row-gap: 4px;
  min-height: 44px;
  padding: 4px 0;
}

.who input {
  margin: 0;
}

.no-switch {
  flex-shrink: 0;
  width: 14px;
}

.state {
  max-width: 30ch;
  color: var(--muted);
  text-align: right;
}

.state-part {
  display: inline-block;
}

.actions {
  display: flex;
  justify-content: flex-end;
}

.details {
  grid-column: 1 / -1;
  padding: 0 0 12px 24px;
}

h4 {
  margin: 10px 0 4px;
  color: var(--muted);
  font-size: var(--text-s);
  font-weight: 600;
}

.details-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.tools {
  margin: 0;
  font: var(--text-s) / 1.6 var(--mono);
  overflow-wrap: anywhere;
}

.clients {
  display: grid;
  gap: 2px;
  max-height: 160px;
  margin: 0;
  padding: 0;
  overflow: auto;
  list-style: none;
}

.clients li {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  gap: 0 12px;
}

.client-name {
  min-width: 0;
  overflow-wrap: anywhere;
}

.client-meta {
  color: var(--muted);
  white-space: nowrap;
}

/* Die letzten Aufrufe (bis zu 200) rollen in fester Höhe; der Kopf bleibt stehen. */
.calls {
  max-height: 240px;
  overflow: auto;
  border: 1px solid var(--line);
  border-radius: var(--radius-m);
}

table {
  width: 100%;
  border-collapse: collapse;
  font-size: var(--text-s);
}

th {
  position: sticky;
  top: 0;
  padding: 6px 10px;
  color: var(--muted);
  font-weight: 600;
  text-align: left;
  background: var(--inset);
}

td {
  padding: 4px 10px;
  border-top: 1px solid var(--line);
}

.number {
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}

.duration {
  text-align: right;
}

/* Ein Grund ist kein Fehler der App: Text statt Grau; rot nur „fehlgeschlagen“. */
td.refused {
  font-weight: 600;
}

.tool {
  font-family: var(--mono);
  overflow-wrap: anywhere;
}

td.failed {
  color: var(--red);
}

@container (max-width: 520px) {
  .actions {
    grid-column: 1 / -1;
    justify-content: flex-start;
    padding-left: 24px;
  }

  .details {
    padding-left: 0;
  }
}
</style>
<style scoped src="../ui/item-names.css"></style>
