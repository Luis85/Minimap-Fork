<script setup lang="ts">
import { computed, ref } from 'vue'
import { updateStatus } from '../../../../shared/updates/words'
import { api } from '../../app/api'
import { useMessages, currentLanguage, currentLocale } from '../../composables/use-i18n'
import { renderMessageMarkdown } from '../../preview/markdown-message'
import { useUpdatesStore } from '../../stores/updates'
import MarkdownView from '../preview/MarkdownView.vue'
import ModalDialog from '../ui/ModalDialog.vue'

const emit = defineEmits<{ close: []; retry: [] }>()
const updates = useUpdatesStore()
const t = useMessages()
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
const notes = computed(() => renderMessageMarkdown(release.value?.notes ?? '', currentLanguage()))
const deferred = computed(() => {
  const state = updates.state
  if (state.status !== 'ready' || !state.deferred) return
  const words = t.value.dialogs.updates
  return state.deferred === 'busy' ? words.deferredBusy : words.deferredUnknown
})
const restartFailed = ref(false)

async function restart() {
  restartFailed.value = false
  try {
    if (await updates.restart()) emit('close')
  } catch {
    restartFailed.value = true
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
        <h1 id="update-heading">
          {{
            updates.state.status === 'ready'
              ? t.dialogs.updates.entryReady(updates.state.release.version)
              : updateStatus(updates.state, t)
          }}
        </h1>
      </header>
      <div v-if="release" class="update-body">
        <time v-if="date" :datetime="release.date" class="muted">{{ date }}</time>
        <MarkdownView v-if="notes" :context="{ profile: 'inbox' }" :html="notes" />
        <a :href="release.url" rel="noreferrer" @click.prevent="api.app.openExternal({ url: release.url })">{{
          updates.state.status === 'ready' ? t.dialogs.updates.release : t.dialogs.updates.download
        }}</a>
        <p v-if="updates.state.status === 'ready'">{{ deferred ?? t.dialogs.updates.nextQuit }}</p>
      </div>
      <p v-if="updates.restarting" role="status" class="detail">
        {{ api.host.id === 'win32' ? t.dialogs.updates.waiting : t.dialogs.updates.preparing }}
      </p>
      <p v-else-if="restartFailed" role="alert" class="detail failure">{{ t.dialogs.updates.restartFailed }}</p>
      <footer class="dialog-actions">
        <button class="button quiet" type="button" :disabled="updates.restarting" @click="emit('close')">
          {{ t.dialogs.updates.close }}
        </button>
        <button
          v-if="updates.state.status === 'ready'"
          type="button"
          class="button primary"
          :disabled="updates.restarting"
          :aria-busy="updates.restarting"
          @click="restart"
        >
          {{ updates.restarting ? t.dialogs.updates.preparing : t.dialogs.updateRestart.message }}
        </button>
        <button
          v-else-if="updates.state.status === 'failed' || updates.state.status === 'cached'"
          type="button"
          class="button primary"
          @click="emit('retry')"
        >
          {{ updates.state.status === 'cached' ? t.menu.app.checkUpdates : t.dialogs.updates.retry }}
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
</style>
