<script setup lang="ts">
import { computed, onMounted, ref, shallowRef, watch } from 'vue'
import { exchangeKinds, type ExchangeAction, type ExchangeResult } from '../../../../shared/agent-inbox/exchange'
import { useMessages } from '../../composables/use-i18n'
import { useInboxStore } from '../../stores/inbox'
import { useInboxExchange } from '../../stores/inbox-exchange'
import InboxExchangePreview from './InboxExchangePreview.vue'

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
    <InboxExchangePreview
      v-if="preview"
      :busy="busy"
      :preview="preview"
      :kind="kind"
      :profiles="profiles"
      :path="path"
      @close="preview = undefined"
      @confirm="run"
    />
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
@container inbox (max-width:560px) {
  label {
    grid-template-columns: minmax(0, 1fr);
  }
}
</style>
