<script setup lang="ts">
import { computed, onBeforeUnmount, ref, shallowRef } from 'vue'
import type { WorktreeForm, WorktreeRequest } from '../../../../shared/new-session'
import { useNativeStartStore } from '../../stores/native-start'
import { useMessages } from '../../composables/use-i18n'
import { prepareFailureText } from '../../sessions/worktree-preparation'

const props = defineProps<{ info: WorktreeForm | undefined; request: WorktreeRequest | undefined; provider: string }>()
const base = defineModel<string>('base', { required: true })
const pending = defineModel<boolean>('pending', { required: true })
const emit = defineEmits<{ use: [path: string]; back: [] }>()
const messages = useMessages()
const labels = computed(() => messages.value.sessionDialogs.newSession.worktree)
const t = computed(() => messages.value.sessionDialogs.newSession.chatWorktree)
const store = useNativeStartStore()
const error = ref('')
const path = ref('')
const incomplete = ref('')
const approved = shallowRef<string[]>()
const warning = ref('')
const stopped = ref(false)
const created = computed(() => !!path.value)
const canCreate = computed(() => !!props.info?.names && props.request?.kind === 'new' && !incomplete.value)
const label = computed(() => (approved.value ? t.value.approve : t.value.prepare))
const target = computed(() => path.value || incomplete.value || props.info?.names?.path)
const useLabel = computed(() => (warning.value ? t.value.ready : t.value.use))
const proceed = computed(() => (created.value ? label.value : t.value.create))
const baseLocked = computed(() => pending.value || created.value)
let current: { id: number; retry: boolean } | undefined
let alive = true

function stop() {
  const attempt = current
  if (!attempt) return
  stopped.value = true
  void store.cancelSetup(attempt.id, attempt.retry).catch(() => {
    error.value = t.value.failure
  })
}
onBeforeUnmount(() => {
  alive = false
  stop()
})

function ready() {
  if (!alive || warning.value || stopped.value) return
  emit('use', path.value)
}
async function create(requestId: number) {
  const names = props.info?.names
  const request = props.request
  if (!names || request?.kind !== 'new') return
  const { branch, path: folder } = names
  const { short, base, ticket, feature } = request
  const result = await store.provision({
    providerId: props.provider,
    requestId,
    worktree: { kind: 'new', short, base, ticket, feature, expected: { branch, path: folder } }
  })
  if (result.ok) {
    path.value = result.path
    if (result.missingTicket) warning.value = t.value.missing + ' ' + result.missingTicket
    ready()
    return
  }
  path.value = result.worktree ?? ''
  incomplete.value = result.incomplete ?? ''
  approved.value = result.setup
  if (!result.setup) error.value = [result.failure.message, result.gitMessage].filter(Boolean).join(' · ')
}
async function retry(requestId: number) {
  const result = await store.retrySetup(path.value, requestId, approved.value)
  approved.value = undefined
  if (result.ok || result.reason === 'prepared') ready()
  else if (result.reason === 'approval') approved.value = result.commands
  else error.value = prepareFailureText(result)
}
async function prepare() {
  if (current) return
  const id = -Date.now()
  current = { id, retry: created.value }
  pending.value = true
  stopped.value = false
  error.value = ''
  try {
    if (current.retry) await retry(id)
    else await create(id)
  } catch {
    error.value = t.value.failure
  } finally {
    current = undefined
    pending.value = false
  }
}
</script>
<template>
  <section class="new-tree">
    <strong>{{ labels.new }}</strong>
    <template v-if="info?.names">
      <label class="field"
        ><span class="caption">{{ labels.base }}</span>
        <select v-model="base" class="worktree-base" :disabled="baseLocked">
          <option v-for="name in info.bases" :key="name" :value="name">{{ name }}</option>
        </select></label
      >
      <div class="field">
        <span class="caption">{{ labels.branch }}</span><code>{{ info.names.branch }}</code>
        <small>{{ target }}</small>
      </div>
      <small v-if="info.dirty">{{ labels.dirty }}</small>
    </template>
    <p v-else role="status">{{ messages.providerSettings.worktreeUnavailable }}</p>
    <p v-if="warning" role="status">{{ warning }}</p>
    <p v-if="error" role="alert">{{ error }}</p>
    <div v-if="approved">
      <p>{{ t.setup }}</p>
      <pre>{{ approved.join('\n') }}</pre>
    </div>
    <div class="buttons" v-if="pending">
      <span role="status">{{ t.creating }}</span
      ><button type="button" class="button" :disabled="stopped" @click="stop">{{ t.stop }}</button>
    </div>
    <div class="buttons" v-else>
      <button type="button" class="button quiet" @click="emit('back')">{{ t.back }}</button>
      <button v-if="created" type="button" class="button use" @click="emit('use', path)">
        {{ useLabel }}
      </button>
      <button v-if="!warning" type="button" class="button provision" :disabled="!canCreate" @click="prepare">
        {{ proceed }}
      </button>
    </div>
  </section>
</template>
<style scoped>
.new-tree {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 10px;
  padding: 12px;
  border: 1px solid var(--line);
  border-radius: var(--radius-m);
  overflow-wrap: anywhere;
}
small,
p {
  color: var(--muted);
  margin: 0;
}
[role='alert'] {
  color: var(--red);
}
.buttons {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}
pre {
  margin: 0;
  background: var(--inset);
  padding: 10px;
  white-space: pre-wrap;
  overflow: auto;
  max-height: 12em;
  user-select: text;
}
</style>
