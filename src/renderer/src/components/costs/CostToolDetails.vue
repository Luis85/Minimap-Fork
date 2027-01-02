<script setup lang="ts">
/** Aufrufvorschauen bleiben im aufgeklappten lokalen Dashboard. Beim Zuklappen verfallen auch laufende Antworten. */
import { computed, onBeforeUnmount, onMounted, ref, shallowRef, watch } from 'vue'
import { TOOL_DETAIL_RETENTION_MS, type ToolDetails } from '../../../../shared/costs/tool-details'
import { useCostsStore } from '../../stores/costs'
import { useMessages } from '../../composables/use-i18n'
import type { CostContext } from '../../costs/cost-totals'
import { visibleDetails, type ToolGroup } from '../../costs/tool-analysis'
import LoadingNotice from '../ui/LoadingNotice.vue'
import CostRetention from './CostRetention.vue'
import CostToolExport from './CostToolExport.vue'
import CostToolCalls from './CostToolCalls.vue'

const props = defineProps<{ context: CostContext; session: string; group: ToolGroup; selected: string }>()
const t = useMessages()
const store = useCostsStore()
const words = computed(() => t.value.costs.details)
const data = shallowRef<ToolDetails>()
const failure = ref<'read' | 'write'>()
const pending = ref(false)
let closed = false

const rows = computed(() => visibleDetails(data.value?.calls ?? [], props))
const selection = computed(() => JSON.stringify([props.session, props.group, props.selected, props.context.range]))
const action = computed(() => (data.value?.enabled ? words.value.disable : words.value.enable))
const sharing = computed(() => (data.value?.shared ? words.value.revoke : words.value.share))
const status = computed(() => (data.value?.enabled ? words.value.enabled : words.value.disabled))

/** Auch ein dauerhaft geöffnetes Fenster verwirft Vorschauen beim Ablauf der Frist. */
watch(data, (snapshot, _, cleanup) => {
  if (!snapshot?.calls.length) return
  const oldest = Math.min(...snapshot.calls.map((call) => call.at))
  const delay = oldest + TOOL_DETAIL_RETENTION_MS - Date.now()
  if (delay <= 0) {
    const cutoff = Date.now() - TOOL_DETAIL_RETENTION_MS
    data.value = { enabled: snapshot.enabled, calls: snapshot.calls.filter((call) => call.at > cutoff) }
    return
  }
  const timer = setTimeout(
    () => {
      data.value = { ...snapshot }
    },
    Math.min(delay, TOOL_DETAIL_RETENTION_MS)
  )
  cleanup(() => clearTimeout(timer))
})

async function request(enabled?: boolean, share = false): Promise<void> {
  if (pending.value) return
  pending.value = true
  data.value = undefined
  failure.value = undefined
  try {
    const next = share ? await store.shareToolDetails(!!enabled) : await store.toolDetails(enabled)
    if (!closed) data.value = next
  } catch {
    // IPC-Fehler können vertrauliche Daten tragen. Nur die Art des Fehlers anzeigen.
    failure.value = enabled === undefined ? 'read' : 'write'
  } finally {
    pending.value = false
  }
}

function toggleRecording() {
  if (data.value) void request(!data.value.enabled)
}

onMounted(() => request())
onBeforeUnmount(() => {
  closed = true
  data.value = undefined
})
</script>

<template>
  <CostRetention />
  <section class="tool-details" :aria-label="words.title">
    <div class="cost-section-head">
      <h3>{{ words.title }}</h3>
      <span v-if="data" class="muted" role="status">{{ status }}</span>
    </div>
    <p class="cost-footnote">{{ words.retention }}</p>
    <p class="cost-footnote">{{ words.warning }}</p>
    <p class="cost-footnote">{{ words.access }}</p>
    <LoadingNotice v-if="pending" :label="words.loading" />
    <div v-else-if="failure" role="alert">
      {{ words[failure] }}
      <button type="button" class="button" @click="request()">{{ t.costs.page.retry }}</button>
    </div>
    <template v-else-if="data">
      <div class="actions">
        <button type="button" class="button" data-tool-record @click="toggleRecording">
          {{ action }}
        </button>
        <button
          v-if="data.enabled"
          type="button"
          class="button quiet"
          data-tool-share
          @click="request(!data.shared, true)"
        >
          {{ sharing }}
        </button>
        <button v-if="data.enabled" type="button" class="button quiet" @click="request()">{{ words.refresh }}</button>
      </div>
    </template>
    <template v-if="data?.enabled">
      <CostToolCalls v-if="rows.length" :key="selection" :rows="rows" />
      <p v-else role="status" class="cost-footnote">{{ words.empty }}</p>
    </template>
    <CostToolExport :context="context" :group="group" :session="session" :selected="selected" :previews="data" />
  </section>
</template>

<style scoped>
.tool-details {
  border-top: 1px solid var(--line);
  padding-block: 12px;
}
h3 {
  margin: 0;
  font-size: var(--text-m);
}
.actions {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
  margin-top: 10px;
}
.cost-footnote {
  max-width: none;
}
</style>
