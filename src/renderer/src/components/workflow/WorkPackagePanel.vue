<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { LINK_LIMITS } from '../../../../shared/work-contexts/links'
import { WORK_CONTEXT_LIMITS } from '../../../../shared/work-contexts/model'
import { useSidebarActions } from '../../composables/use-sidebar-actions'
import { useMessages } from '../../composables/use-i18n'
import { useWorkflowStateStore } from '../../stores/workflow-state'
import { useWorkPackagesStore } from '../../stores/work-packages'
import { useWorkContextLifecycleStore } from '../../stores/work-context-lifecycle'
import { packageGroups, selectionState } from '../../workflow/work-package'

const emit = defineEmits<{ close: [] }>()
const actions = useSidebarActions()
const board = useWorkflowStateStore()
const packages = useWorkPackagesStore()
const lifecycle = useWorkContextLifecycleStore()
const t = useMessages()
const words = computed(() => t.value.workflow.features.workPackage)
const title = ref(packages.pending?.title ?? '')
const target = ref('')
const selected = ref(new Set<string>(packages.pending?.paths))
const saved = ref(false)
const failed = ref(!!packages.pending)
const loading = ref(false)
const loadFailed = ref(false)
void packages.load()

watch(target, async (id, _, cleanup) => {
  selected.value.clear()
  loadFailed.value = false
  loading.value = !!id
  if (!id) return
  let outdated = false
  cleanup(() => {
    outdated = true
  })
  const result = await lifecycle.loadLinks(id)
  if (!outdated) {
    loading.value = false
    loadFailed.value = !result
  }
})
const links = computed(() => lifecycle.links[target.value] ?? [])
const capacity = computed(() => LINK_LIMITS.links - links.value.length)
const groups = computed(() => {
  const known = new Set(links.value.filter((link) => link.kind === 'ticket').map((link) => link.ref))
  return packageGroups(
    board.features,
    board.tickets.filter((ticket) => !known.has(ticket.path)),
    board.config?.epics ?? []
  )
})
const paths = computed(() =>
  groups.value.flatMap((group) =>
    group.tickets.filter((ticket) => selected.value.has(ticket.path)).map((ticket) => ticket.path)
  )
)
const ready = computed(
  () =>
    !loading.value &&
    !loadFailed.value &&
    (target.value || title.value.trim()) &&
    paths.value.length > 0 &&
    paths.value.length <= capacity.value
)

function toggle(items: readonly { path: string }[]) {
  const remove = items.every((item) => selected.value.has(item.path))
  for (const item of items) {
    if (remove) selected.value.delete(item.path)
    else selected.value.add(item.path)
  }
}
async function save() {
  const job = packages.pending
  if (!job && !ready.value) return
  saved.value = await packages.save(title.value.trim(), target.value, job?.paths ?? paths.value)
  failed.value = !saved.value
}
function close() {
  packages.reset()
  emit('close')
}
</script>
<template>
  <section class="package-panel">
    <div class="row">
      <h2>{{ words.open }}</h2>
      <button type="button" class="button quiet" :disabled="packages.busy" @click="close">{{ words.back }}</button>
    </div>
    <p v-if="saved" role="status">
      {{ words.saved }} · {{ !target ? title : packages.targets.find((row) => row.id === target)?.title }}
      <button class="button" type="button" @click="actions.openWorkContext(packages.savedId)">{{ words.show }}</button>
    </p>
    <p v-else-if="packages.busy" role="status">{{ words.saving }}</p>
    <template v-else-if="failed">
      <p role="alert">{{ packages.incomplete ? words.incomplete : words.failure }}</p>
      <code>{{ packages.incomplete || packages.pending?.checkout }}</code>
      <button v-if="!packages.incomplete" type="button" class="button" @click="save">{{ words.retry }}</button>
    </template>
    <template v-else>
      <div class="row">
        <label
          >{{ words.target }}
          <select v-model="target">
            <option value="">{{ words.new }}</option>
            <optgroup v-if="packages.targets.length" :label="words.assigned">
              <option v-for="row in packages.targets" :key="row.id" :value="row.id">
                {{ row.title }} · {{ row.id.slice(0, 8) }}
              </option>
            </optgroup>
          </select>
        </label>
        <label v-if="!target"
          >{{ words.name }} <input v-model="title" type="text" :maxlength="WORK_CONTEXT_LIMITS.title"
        /></label>
      </div>
      <p>{{ words.hint }} <span v-if="!target">{{ words.automatic }}</span></p>
      <div class="row toolbar">
        <span aria-live="polite"
          >{{ words.selected }} ({{ paths.length }}) · {{ words.capacity }} ({{ capacity }})</span
        >
        <button type="button" class="button quiet" :disabled="!paths.length" @click="selected.clear()">
          {{ words.clear }}
        </button>
        <button type="button" class="button" :disabled="!ready" @click="save">
          {{ target ? words.add : words.create }}
        </button>
      </div>
      <p v-if="loading">{{ t.workflow.features.loading }}</p>
      <p v-else-if="loadFailed" role="alert">{{ words.loadFailed }}</p>
      <p v-else-if="!groups.length">{{ words.empty }}</p>
      <template v-else>
        <section v-for="group in groups" :key="group.features[0]?.epic" class="group">
          <label v-if="group.title">
            <input type="checkbox" v-bind="selectionState(group.tickets, selected)" @change="toggle(group.tickets)" />
            <strong>{{ group.title }}</strong> ({{ group.tickets.length }})
          </label>
          <strong v-else>{{ words.loose }}</strong>
          <div v-for="feature in group.features" :key="feature.id" class="feature">
            <input
              type="checkbox"
              :aria-label="feature.title"
              v-bind="selectionState(feature.tickets, selected)"
              @change="toggle(feature.tickets)"
            />
            <details>
              <summary>{{ feature.title }} ({{ feature.tickets.length }})</summary>
              <label v-for="ticket in feature.tickets" :key="ticket.path">
                <input type="checkbox" :checked="selected.has(ticket.path)" @change="toggle([ticket])" />
                <code>{{ ticket.number }}</code> {{ ticket.title }}
              </label>
            </details>
          </div>
        </section>
      </template>
    </template>
  </section>
</template>
<style scoped>
.package-panel {
  max-width: 960px;
  margin: 0 auto;
  overflow-wrap: anywhere;
}
.row,
label,
.feature {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
}
.row {
  flex-wrap: wrap;
  justify-content: space-between;
}
.row label {
  flex-wrap: wrap;
  flex: 1 1 280px;
}
input[type='text'],
select {
  width: 100%;
  min-width: 0;
}
p,
code {
  color: var(--muted);
}
.group,
.toolbar {
  padding: 12px 0;
  border-bottom: 1px solid var(--line);
}
.feature {
  align-items: baseline;
  margin: 8px 0 0 24px;
}
details {
  flex: 1;
}
summary {
  cursor: pointer;
}
details label {
  margin: 8px 0 0 16px;
}
</style>
