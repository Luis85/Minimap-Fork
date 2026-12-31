<script setup lang="ts">
import UButton from '@nuxt/ui/components/Button.vue'
import { Clock, Plus } from '@lucide/vue'
import { computed, watch, ref } from 'vue'
import type { RoutineOrder, RoutineRow, RoutineConfig } from '../../../../../shared/remote/routines'
import { changeRoutines } from '../../api/routines'
import { usePhone } from '../../composables/use-phone'
import { useConnection } from '../../composables/use-connection'
import { useRemoteText } from '../../composables/use-remote-text'
import BottomSheet from '../frame/BottomSheet.vue'
import RowButton from '../ui/RowButton.vue'
import GroupTitle from '../ui/GroupTitle.vue'
import RoutineForm from './RoutineForm.vue'
const props = defineProps<{ project: string; name: string }>()
defineEmits<{ close: [] }>()
const t = useRemoteText()
const words = computed(() => t.value.routines)
const { send } = useConnection()
const rows = ref<RoutineRow[]>([])
const busy = ref(false)
const loaded = ref(false)
const error = ref('')
const editing = ref(false)
const removing = ref(false)
const selected = ref('')
const row = computed(() => rows.value.find((item) => item.id === selected.value))
const running = computed(() => row.value?.runs[0]?.status === 'running')
const title = computed(() =>
  editing.value ? (row.value ? words.value.edit : words.value.create) : (row.value?.config.name ?? words.value.title)
)
async function update(action: RoutineOrder['action']) {
  if (busy.value) return
  busy.value = true
  const reply = await changeRoutines(send, { project: props.project, action })
  busy.value = false
  if ('reason' in reply) {
    error.value = words.value.problem[reply.reason]
    return
  }
  error.value = ''
  loaded.value = true
  rows.value = reply.rows
  if (action.kind === 'save' || action.kind === 'remove') back()
}
function save(config: RoutineConfig) {
  const previous = row.value
  void update({ kind: 'save', config, ...(previous && { previous: { id: previous.id, revision: previous.revision } }) })
}
function act(kind: 'run' | 'toggle' | 'remove') {
  const item = row.value
  if (item) void update({ kind, id: item.id, revision: item.revision })
}
function back() {
  removing.value = false
  editing.value = false
  selected.value = ''
  error.value = ''
}
const load = () => update({ kind: 'list' })
watch(
  usePhone().sessions.rows,
  () => {
    if (!editing.value && !removing.value && !error.value) void load()
  },
  { immediate: true }
)
</script>
<template>
  <BottomSheet :title="title" :note="name" steady @close="$emit('close')">
    <div class="px-4 pb-4">
      <div v-if="error" role="alert" class="text-error">
        {{ error }}<UButton v-if="!editing" variant="ghost" class="min-h-11" @click="load">{{ t.retry }}</UButton>
      </div>
      <p v-if="!loaded && busy" role="status">{{ t.loading }}</p>
      <RoutineForm v-if="editing" :project="project" :initial="row?.config" :busy="busy" @save="save" @cancel="back" />
      <template v-else-if="row">
        <UButton variant="ghost" class="min-h-11" @click="back">{{ t.back }}</UButton>
        <p class="text-sm text-muted">
          {{ words.triggers[row.config.trigger] }} {{ row.config.trigger === 'daily' ? row.config.time : '' }}
          {{ row.config.enabled ? '' : words.paused }}
        </p>
        <p class="whitespace-pre-wrap wrap-anywhere">{{ row.config.prompt }}</p>
        <div v-if="removing" class="flex flex-wrap gap-2">
          <p>{{ words.confirm }}</p>
          <UButton color="error" class="min-h-11" :disabled="busy" @click="act('remove')">{{ t.remove }}</UButton
          ><UButton variant="ghost" class="min-h-11" @click="removing = false">{{ t.cancel }}</UButton>
        </div>
        <div v-else class="flex flex-wrap gap-2 py-2">
          <UButton class="min-h-11" :disabled="busy || running" @click="act('run')">{{
            running ? words.status.running : words.run
          }}</UButton>
          <UButton
            v-if="row.config.trigger !== 'manual'"
            class="min-h-11"
            variant="soft"
            :disabled="busy || running"
            @click="act('toggle')"
            >{{ row.config.enabled ? words.pause : words.resume }}</UButton
          >
          <UButton
            class="min-h-11"
            color="neutral"
            variant="ghost"
            :disabled="busy || running"
            @click="editing = true"
            >{{ words.edit }}</UButton
          >
          <UButton
            class="min-h-11"
            color="error"
            variant="ghost"
            :disabled="busy || running"
            @click="removing = true"
            >{{ t.remove }}</UButton
          >
        </div>
        <GroupTitle v-if="row.runs.length">{{ words.log }}</GroupTitle>
        <details v-for="run in row.runs" :key="run.id" class="py-1">
          <summary class="min-h-11 cursor-pointer py-2">
            {{ words.status[run.status] }} · {{ words.triggers[run.source]
            }}<span class="block text-sm text-muted"
              >{{ new Date(run.started).toLocaleString() }}
              {{ run.ended ? '– ' + new Date(run.ended).toLocaleTimeString() : '' }}</span
            >
          </summary>
          <p class="text-sm text-muted wrap-anywhere">
            {{ words.revision }} {{ run.revision }} · {{ run.agent || words.defaultAgent }}
          </p>
          <p v-if="run.result" class="whitespace-pre-wrap wrap-anywhere">{{ run.result }}</p>
        </details>
      </template>
      <template v-else-if="loaded">
        <p v-if="!rows.length" class="text-muted">{{ words.empty }}</p>
        <RowButton
          v-for="item in rows"
          :key="item.id"
          :title="item.config.name"
          :icon="Clock"
          @click="selected = item.id"
        >
          <span
            >{{ item.config.enabled ? words.triggers[item.config.trigger] : words.paused }}
            {{ item.config.trigger === 'daily' ? item.config.time : '' }}</span
          >
          <span v-if="item.runs[0]">{{ words.status[item.runs[0].status] }}</span></RowButton
        >
        <RowButton :icon="Plus" :title="words.create" plain @click="editing = true" />
      </template>
    </div>
  </BottomSheet>
</template>
