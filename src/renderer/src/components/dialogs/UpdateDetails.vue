<script setup lang="ts">
import { computed, ref } from 'vue'
import type { UpdateRestart } from '../../../../shared/updates/types'
import { updateStatus } from '../../../../shared/updates/words'
import { api } from '../../app/api'
import { useMessages, currentLocale } from '../../composables/use-i18n'
import { useMessageMarkdown } from '../../composables/use-message-markdown'
import { useUpdatesStore } from '../../stores/updates'
import ModalDialog from '../ui/ModalDialog.vue'

const emit = defineEmits<{ close: []; retry: [] }>()
const updates = useUpdatesStore()
const t = useMessages()
const MessageMarkdown = useMessageMarkdown()
const release = computed(() => {
  const state = updates.state
  return state.status === 'ready' || state.status === 'notice' ? state.release : undefined
})
const date = computed(() => {
  const value = Date.parse(release.value?.date ?? '')
  return Number.isFinite(value)
    ? new Intl.DateTimeFormat(currentLocale(), { dateStyle: 'long' }).format(value)
    : undefined
})
const notes = computed(() => release.value?.notes.trim() ?? '')
const title = computed(() => {
  const state = updates.state
  return state.status === 'ready'
    ? t.value.dialogs.updates.entryReady(state.release.version)
    : updateStatus(state, t.value)
})
const words = computed(() => t.value.dialogs.updates)
const linkLabel = computed(() => (updates.state.status === 'ready' ? words.value.release : words.value.download))
const waitLabel = computed(() => (api.host.id === 'win32' ? words.value.waiting : words.value.preparing))
const restartLabel = computed(() =>
  updates.restarting ? words.value.preparing : t.value.dialogs.updateRestart.message
)
const retryLabel = computed(() => {
  if (updates.state.status === 'cached') return t.value.menu.app.checkUpdates
  if (updates.state.status === 'failed') return words.value.retry
  return undefined
})
const nextQuit = computed(() => {
  const state = updates.state
  if (state.status !== 'ready') return undefined
  if (!state.deferred) return words.value.nextQuit
  return state.deferred === 'busy' ? words.value.deferredBusy : words.value.deferredUnknown
})
const result = ref<UpdateRestart>()
const notice = computed(() => {
  const text = t.value.extensions.safeMode
  if (result.value === 'asking') return text.restartBlocked
  if (result.value === 'quitting') return text.quitting
  if (result.value === 'pending') return words.value.restartPending
  return undefined
})

async function restart() {
  result.value = undefined
  try {
    result.value = await updates.restart()
    if (result.value === 'accepted') emit('close')
  } catch {
    result.value = 'unavailable'
  }
}
</script>
<template>
  <Teleport to="body">
    <ModalDialog
      class="modal-dialog update-details"
      aria-labelledby="update-heading"
      :busy="updates.restarting"
      return-focus
      @close="emit('close')"
    >
      <header class="dialog-heading">
        <h1 id="update-heading">{{ title }}</h1>
      </header>
      <div v-if="release" class="update-body">
        <time v-if="date" :datetime="release.date" class="muted">{{ date }}</time>
        <component :is="MessageMarkdown" v-if="notes && MessageMarkdown" :source="notes" />
        <p v-else-if="notes" class="update-notes">{{ notes }}</p>
        <a :href="release.url" rel="noreferrer" @click.prevent="api.app.openExternal({ url: release.url })">{{
          linkLabel
        }}</a>
        <p v-if="nextQuit">{{ nextQuit }}</p>
      </div>
      <p v-if="updates.restarting" role="status" class="detail">
        {{ waitLabel }}
      </p>
      <p v-else-if="notice" role="status" class="detail">{{ notice }}</p>
      <p v-else-if="result === 'unavailable'" role="alert" class="detail failure">{{ words.restartFailed }}</p>
      <footer class="dialog-actions">
        <button class="button quiet" type="button" :disabled="updates.restarting" @click="emit('close')">
          {{ words.close }}
        </button>
        <button
          v-if="updates.state.status === 'ready'"
          type="button"
          class="button primary"
          :disabled="updates.restarting"
          :aria-busy="updates.restarting"
          @click="restart"
        >
          {{ restartLabel }}
        </button>
        <button v-else-if="retryLabel" type="button" class="button primary" @click="emit('retry')">
          {{ retryLabel }}
        </button>
      </footer>
    </ModalDialog>
  </Teleport>
</template>
<style scoped>
.update-details[open] {
  display: flex;
  flex-direction: column;
  inline-size: min(40rem, 90vw);
  max-block-size: 80vh;
}
.update-body {
  overflow: auto;
  padding: 16px;
  overflow-wrap: anywhere;
  user-select: text;
}
.update-notes {
  white-space: pre-line;
}
</style>
