<script setup lang="ts">
import { computed, onMounted, ref, shallowRef, watch } from 'vue'
import { exchangeKinds, type ExchangeAction, type ExchangeResult } from '../../../../shared/agent-inbox/exchange'
import { useMessages } from '../../composables/use-i18n'
import { useInboxStore } from '../../stores/inbox'
import { useInboxExchange } from '../../stores/inbox-exchange'
import ModalDialog from '../ui/ModalDialog.vue'

const store = useInboxStore()
const service = useInboxExchange()
const messages = useMessages()
const text = computed(() => messages.value.inboxExchange)
const kind = ref<ExchangeAction['kind']>('markdown')
const id = ref('')
const path = ref('')
const status = ref('')
const busy = ref(false)
const templates = shallowRef<Extract<ExchangeResult, { state: 'templates' }>['items']>([])
const preview = shallowRef<Extract<ExchangeResult, { state: 'preview' }>>()
const profiles = computed(() => kind.value === 'share' || kind.value === 'activate')
const list = computed(() => {
  if (kind.value === 'share') return store.snapshot.profiles
  if (kind.value === 'activate') return templates.value
  return store.snapshot.threads.map((thread) => ({ id: thread.id, name: thread.title }))
})
const field = computed(() =>
  kind.value === 'share'
    ? text.value.profile
    : kind.value === 'activate'
      ? text.value.template
      : text.value.conversation
)
const disabled = computed(
  () => busy.value || (kind.value !== 'import' && !id.value) || (!profiles.value && !path.value.trim())
)
watch(kind, () => {
  id.value = ''
  path.value = ''
  status.value = ''
})
async function refresh() {
  const result = await service.run({ kind: 'templates' })
  if ('state' in result && result.state === 'templates') templates.value = result.items
  else status.value = text.value.errors.unavailable
}
function command(): ExchangeAction {
  const action = kind.value
  if (action === 'import') return { kind: action, path: path.value.trim() }
  if (action === 'activate' || action === 'share') return { kind: action, id: id.value }
  return { kind: action, threadId: id.value, path: path.value.trim() }
}
async function run() {
  if (disabled.value) return
  busy.value = true
  status.value = ''
  const result = await service.run({ ...command(), token: preview.value?.token })
  preview.value = undefined
  if ('reason' in result) status.value = text.value.errors[result.reason]
  else if (result.state === 'preview') preview.value = result
  else if (result.state === 'done') {
    status.value = text.value.done
    if (profiles.value) await refresh()
  }
  busy.value = false
}
onMounted(refresh)
</script>
<template>
  <section>
    <h3 class="inbox-settings-heading">{{ text.heading }}</h3>
    <label
      >{{ text.action }}
      <select v-model="kind" data-exchange class="inbox-select" :disabled="busy">
        <option v-for="action in exchangeKinds" :key="action" :value="action">{{ text.kinds[action] }}</option>
      </select>
    </label>
    <label v-if="kind !== 'import'"
      >{{ field }}
      <select v-model="id" class="inbox-select" :disabled="busy || !list.length">
        <option value="" disabled>{{ list.length ? text.choose : text.empty }}</option>
        <option v-for="entry in list" :key="entry.id" :value="entry.id">{{ entry.name }}</option>
      </select>
    </label>
    <label v-if="!profiles"
      >{{ kind === 'markdown' ? text.file : text.folder }}
      <input v-model="path" class="inbox-select" data-exchange-path type="text" :disabled="busy" />
    </label>
    <div class="control-row">
      <button class="button" type="button" data-exchange-preview :disabled="disabled" @click="run">
        {{ text.preview }}
      </button>
      <span v-if="status" role="status">{{ status }}</span>
    </div>
    <ModalDialog
      v-if="preview"
      class="modal-dialog exchange-dialog"
      :busy="busy"
      aria-labelledby="exchange-title"
      return-focus
      @close="preview = undefined"
    >
      <h1 id="exchange-title">{{ text.kinds[kind] }}</h1>
      <strong>{{ preview.title }}</strong>
      <p v-if="!profiles">{{ path }} · {{ text.messages(preview.messages) }}</p>
      <p v-if="kind === 'import'">{{ preview.conflict ? text.conflict : text.history }}</p>
      <p v-if="kind === 'activate'">{{ text.limited }}</p>
      <pre v-if="preview.role">{{ preview.role }}</pre>
      <footer class="control-row">
        <button class="button" type="button" :disabled="busy" @click="preview = undefined">{{ text.cancel }}</button>
        <button class="button primary" type="button" data-confirm-exchange :disabled="busy" @click="run">
          {{ text.confirm }}
        </button>
      </footer>
    </ModalDialog>
  </section>
</template>
<style scoped>
label {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 1.3fr);
  gap: 10px;
  align-items: center;
  margin-bottom: 12px;
}
.exchange-dialog {
  width: min(520px, calc(100vw - 24px));
  padding: 20px;
  overflow-wrap: anywhere;
}
h1 {
  font-size: var(--text-l);
  margin: 0 0 16px;
}
pre {
  white-space: pre-wrap;
  overflow-wrap: anywhere;
  max-height: 40vh;
  overflow: auto;
  user-select: text;
}
footer {
  justify-content: flex-end;
  margin-top: 16px;
}
@container inbox (max-width:560px) {
  label {
    grid-template-columns: minmax(0, 1fr);
  }
}
</style>
