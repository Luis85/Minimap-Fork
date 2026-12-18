<script setup lang="ts">
/**
 * Lokaler MCP-Zugang in der Rechteansicht (M15, Ticket 69; Clickdummy „Freigaben verwalten“):
 * Terminal-Session wählen und ausdrücklich aktivieren, Zustand als Wort, Pfad der Datei für
 * `--mcp-config` kopieren, eine verbundene Bindung für diesen Stand freigeben oder widerrufen.
 */
import { computed, onMounted, ref } from 'vue'
import { useMessages } from '../../composables/use-i18n'
import { useSessionsStore } from '../../stores/sessions'
import { useWorkContextMcpStore } from '../../stores/work-context-mcp'
import { mcpCandidates, mcpRows } from '../../work-contexts/mcp'
import { sessionTitle } from '../../../../shared/session-title'
import type { Session } from '../../../../shared/session'
import WorkContextMcpRow from './WorkContextMcpRow.vue'

defineProps<{ id: string }>()

const t = useMessages()
const words = computed(() => t.value.workContextMcp)
const mcp = useWorkContextMcpStore()
const sessions = useSessionsStore()
const all = computed(() => sessions.sessions ?? [])
const rows = computed(() => mcpRows(mcp.bindings, all.value))
const candidates = computed(() => mcpCandidates(mcp.bindings, all.value))
const chosen = ref('')

const title = (session: Session | undefined, id: string) =>
  session ? sessionTitle(session, words.value.untitled) : `${words.value.untitled} · ${id.slice(0, 8)}`

async function activate(): Promise<void> {
  const session = chosen.value || candidates.value[0]?.id
  if (session && (await mcp.activate(session))) chosen.value = ''
}

onMounted(() => {
  mcp.follow()
  void mcp.load()
})
</script>

<template>
  <section class="mcp">
    <h3>{{ words.title }}</h3>
    <div class="activate">
      <select v-model="chosen" :aria-label="words.session" :disabled="!candidates.length">
        <option v-if="!candidates.length" value="">{{ words.noSessions }}</option>
        <option v-for="session in candidates" :key="session.id" :value="session.id">
          {{ title(session, session.id) }}
        </option>
      </select>
      <button type="button" class="button small" :disabled="!candidates.length || mcp.busy" @click="activate">
        {{ words.activate }}
      </button>
    </div>
    <p v-if="mcp.failure" class="notice" role="status">{{ words.failures[mcp.failure] }}</p>
    <ul v-if="rows.length">
      <WorkContextMcpRow
        v-for="row in rows"
        :id="id"
        :key="row.binding.id"
        :row="row"
        :name="title(row.session, row.binding.session)"
      />
    </ul>
  </section>
</template>

<style scoped>
.mcp {
  display: grid;
  gap: 6px;
}

.mcp h3 {
  margin: 0;
  font-size: var(--text-base);
}

.activate {
  display: flex;
  gap: 8px;
  align-items: center;
}

.mcp ul {
  display: grid;
  gap: 4px;
  margin: 0;
  padding: 0;
  list-style: none;
}
</style>
