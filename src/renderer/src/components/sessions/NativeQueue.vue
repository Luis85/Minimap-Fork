<script setup lang="ts">
import { computed, inject, ref } from 'vue'
import type { SessionId } from '../../../../shared/brands'
import type { NativeSnapshot } from '../../../../shared/sessions/native-session'
import type { NativeCapabilities } from '../../../../shared/sessions/native-provider'
import { queueActions } from '../../composables/use-native-chat'
import { useMessages } from '../../composables/use-i18n'
import { useNativeChatStore } from '../../stores/native-chat'
import { canPrepare, enqueue } from '../../sessions/native-queue'
import NativeQueueList from './NativeQueueList.vue'

const props = defineProps<{
  sessionId: SessionId
  snapshot: NativeSnapshot | undefined
  capabilities?: NativeCapabilities | undefined
  busy: boolean
}>()
const messages = useMessages()
const t = computed(() => messages.value.nativeChat.queue)
const actions = inject(queueActions, null)
const draft = useNativeChatStore().draftFor(props.sessionId)
const { queue } = draft
const edit = ref<{ id: string; text: string }>()
const ready = computed(() => !props.busy && !edit.value && actions?.available())
const active = computed(() => (props.snapshot?.phase === 'active' && draft.text.trim() ? props.snapshot : undefined))
const canAdd = computed(() => ready.value && canPrepare(draft, props.capabilities))
const readOnly = computed(() => draft.options?.profile === 'read-only')
const idle = computed(() => props.snapshot?.phase === 'free')
function add() {
  if (active.value && canAdd.value) enqueue(draft, active.value)
}
const sendLabel = computed(() => (queue.failed ? t.value.retry : t.value.next))
const status = computed(() => (queue.sending ? t.value.pending : queue.waiting ? t.value.active : t.value.paused))
</script>
<template>
  <div v-if="active" class="queue controls">
    <button v-if="readOnly" type="button" class="button quiet enqueue" :disabled="!canAdd" :title="t.hint" @click="add">
      {{ t.add }}
    </button>
    <span v-else>{{ t.restricted }}</span>
  </div>
  <section v-if="queue.items.length" class="queue" :aria-label="t.title">
    <div class="controls">
      <strong>{{ t.title }} ({{ queue.items.length }})</strong>
      <span role="status">{{ status }}</span>
      <button v-if="queue.waiting" type="button" class="button quiet pause" @click="queue.waiting = null">
        {{ t.pause }}
      </button>
      <button v-else-if="idle" type="button" class="button next" :disabled="!ready" @click="actions?.send()">
        {{ sendLabel }}
      </button>
    </div>
    <p v-if="queue.failed" role="alert">{{ t.failed }}</p>
    <NativeQueueList :draft="draft" v-model="edit" />
    <small>{{ t.hint }}</small>
  </section>
</template>
<style scoped>
.queue {
  font-size: var(--text-m);
  overflow-wrap: anywhere;
  color: var(--muted);
}
.controls {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 4px 8px;
}
.button {
  min-height: 26px;
  padding: 2px 6px;
  font-size: inherit;
}
</style>
