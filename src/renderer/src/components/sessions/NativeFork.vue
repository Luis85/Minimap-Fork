<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { MAX_PROMPT } from '../../../../shared/contract/values'
import type { NativeSnapshot } from '../../../../shared/sessions/native-session'
import type { ChangeFile } from '../../../../shared/sessions/native-changes'
import type { NativeRow } from '../../sessions/native-timeline'
import { api } from '../../app/api'
import { useMessages } from '../../composables/use-i18n'
import { useTerminalsStore } from '../../stores/terminals'
import { useNativeReviews } from '../../stores/native-reviews'
import ModalDialog from '../ui/ModalDialog.vue'
const props = defineProps<{
  commandId: string
  snapshot: NativeSnapshot
  rows: NativeRow[]
  texts: Map<string, string>
  title: string
}>()
const emit = defineEmits<{ close: [] }>()
const messages = useMessages()
const t = computed(() => messages.value.nativeFork)
const terminals = useTerminalsStore()
const reviews = useNativeReviews()
const { sessionId, sequence } = props.snapshot
const query = { sessionId, commandId: props.commandId, scope: 'turn', since: true } as const
const files = ref<ChangeFile[]>([])
const selected = ref<string[]>([])
const restored = ref<string[]>([])
const branch = ref(true)
const loading = ref(true)
const busy = ref(false)
const created = ref<NativeSnapshot['sessionId']>()
const failure = ref<'failed' | 'conflict'>()
function seed() {
  const parts: string[] = []
  for (const row of props.rows) {
    if (row.kind === 'event') continue
    const body = row.text ?? props.texts.get(row.id) ?? ''
    if (row.id === 'u' + props.commandId) return [...parts, body].join('\n\n')
    const author = row.kind === 'user' ? t.value.user : t.value.agent
    if (body) parts.push(author + '\n' + body)
  }
  return ''
}
const text = ref(seed())
const folders = ref<{ key: string; path: string }[]>([])
const choice = ref('')
const destination = computed(() => folders.value.find((item) => item.key === choice.value))
async function loadFolders() {
  const result = await api.native.folders().catch(() => undefined)
  if (result && 'value' in result)
    folders.value = result.value.filter((item) => !item.busy).map(({ key, path }) => ({ key, path }))
}
onMounted(() => void loadFolders())
const tooLong = computed(() => text.value.length > MAX_PROMPT)
const disabled = computed(
  () =>
    busy.value ||
    props.snapshot.sequence !== sequence ||
    (branch.value ? tooLong.value || !text.value.trim() : !selected.value.length)
)
const action = computed(() => {
  if (!branch.value) return t.value.confirm
  return selected.value.length ? t.value.both : t.value.start
})
onMounted(async () => {
  try {
    const result = await api.native.changes(query)
    if ('value' in result) files.value = result.value.files.filter((item) => item.actions.includes('revert'))
    else failure.value = 'conflict'
  } catch {
    failure.value = 'conflict'
  } finally {
    loading.value = false
  }
})
async function open() {
  const list = await api.native.overview()
  const row = list.sessions.find((item) => item.id === created.value)
  if (!row) {
    failure.value = 'failed'
    return
  }
  await terminals.openSession(row)
  emit('close')
}
async function create() {
  const reply = await reviews.fork({
    sessionId,
    commandId: props.commandId,
    sequence,
    text: text.value,
    ...(destination.value ? { folder: { ...destination.value } } : {}),
    name: (t.value.prefix + ' · ' + props.title).slice(0, 1000)
  })
  if ('reason' in reply) return false
  created.value = reply.value.snapshot.sessionId
  return true
}
async function restore() {
  for (const file of files.value) {
    if (!selected.value.includes(file.version) || restored.value.includes(file.version)) continue
    const result = await reviews.apply({ ...query, entry: file.entry, version: file.version, action: 'revert' })
    if ('reason' in result) return false
    restored.value.push(file.version)
  }
  return true
}
async function apply() {
  if (disabled.value) return
  busy.value = true
  try {
    if (branch.value && !created.value && !(await create())) {
      failure.value = 'failed'
      return
    }
    if (!(await restore())) {
      failure.value = 'conflict'
      return
    }
    if (created.value) await open()
    else emit('close')
  } catch {
    failure.value = selected.value.length ? 'conflict' : 'failed'
  } finally {
    busy.value = false
  }
}
</script>
<template>
  <ModalDialog class="modal-dialog checkpoint" :busy="busy" return-focus :aria-label="t.title" @close="emit('close')">
    <h2>{{ t.title }}</h2>
    <fieldset :disabled="busy || !!created">
      <label><input type="checkbox" v-model="branch" />{{ t.branch }}</label>
      <template v-if="branch">
        <p>{{ t.detail }}</p>
        <label
          >{{ messages.nativeOptions.cwd }}
          <select v-model="choice" class="fork-folder">
            <option value="">{{ messages.nativeHandoff.sameFolder }}</option>
            <option v-for="item in folders" :key="item.key" :value="item.key">{{ item.path }}</option>
          </select>
        </label>
        <textarea v-model="text" rows="6" :aria-label="t.preview" />
        <p role="alert" v-if="tooLong">{{ t.long }}</p>
      </template>
      <h3>{{ t.files }}</h3>
      <p>{{ t.scope }}</p>
      <p>{{ t.limited }}</p>
      <p v-if="loading">{{ t.loading }}</p>
      <p v-else-if="!files.length">{{ t.empty }}</p>
      <label v-for="file in files" :key="file.version"
        ><input
          type="checkbox"
          v-model="selected"
          :value="file.version"
          :disabled="restored.includes(file.version)"
        />{{ file.entry }} <span v-if="restored.includes(file.version)">{{ t.done }}</span></label
      >
    </fieldset>
    <p v-if="failure" role="alert">{{ t[failure] }}</p>
    <div class="commands">
      <button class="button" type="button" :disabled="busy" @click="emit('close')">{{ t.cancel }}</button>
      <button v-if="created" class="button primary" type="button" @click="open">{{ t.open }}</button>
      <button v-else class="button primary" type="button" :disabled="disabled" @click="apply">{{ action }}</button>
    </div>
  </ModalDialog>
</template>
<style scoped>
select {
  min-width: 0;
  max-width: 100%;
}
.checkpoint {
  width: min(580px, 92vw);
  padding: 20px;
  max-height: 85vh;
  overflow: auto;
  overflow-wrap: anywhere;
}
h2,
h3,
p {
  margin: 0;
}
h2 {
  font-size: var(--text-base);
}
h3 {
  margin-top: 8px;
  font-size: var(--text-m);
}
fieldset {
  display: grid;
  gap: 8px;
  min-width: 0;
  margin: 16px 0;
  padding: 0;
  border: none;
}
p {
  font-size: var(--text-m);
  color: var(--muted);
}
label,
.commands {
  display: flex;
  align-items: center;
  gap: 8px;
}
.commands {
  justify-content: flex-end;
  flex-wrap: wrap;
}
textarea {
  width: 100%;
  min-width: 0;
  box-sizing: border-box;
  resize: vertical;
  color: var(--text);
  background: var(--inset);
  padding: 8px;
  border: 1px solid var(--line);
  border-radius: var(--radius-m);
}
[role='alert'] {
  color: var(--red);
}
</style>
