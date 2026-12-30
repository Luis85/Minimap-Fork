<script setup lang="ts">
import { computed, inject, ref } from 'vue'
import type { SessionId } from '../../../../shared/brands'
import type { NativeSnapshot } from '../../../../shared/sessions/native-session'
import type { NativeCapabilities } from '../../../../shared/sessions/native-provider'
import { queueActions } from '../../composables/use-native-draft'
import { useMessages } from '../../composables/use-i18n'
import { useNativeChatStore } from '../../stores/native-chat'
import { decideRecovery } from '../../sessions/native-draft'
import { missingAttachments, queueReady } from '../../sessions/native-queue'
import NativeQueueControls from './NativeQueueControls.vue'
import NativeQueueList from './NativeQueueList.vue'

const props = defineProps<{
  cwd?: string | undefined
  sessionId: SessionId
  snapshot: NativeSnapshot | undefined
  capabilities?: NativeCapabilities | undefined
  busy: boolean
}>()
const messages = useMessages()
const t = computed(() => messages.value.nativeChat.queue)
const actions = inject(queueActions, null)
const retryable = computed(() => actions?.unsaved() && !actions.conflict())
const draft = useNativeChatStore().draftFor(props.sessionId)
const { queue } = draft
const edit = ref<{ id: string; text: string }>()
const deciding = computed(() => !!actions?.conflict())
const notice = computed(() => actions?.notice())
const changingQueue = computed(
  () => queue.sending || !!edit.value || (!!notice.value && !['kept', 'edited'].includes(notice.value.kind))
)
const recoveryLocked = computed(() => props.busy || deciding.value || changingQueue.value)
function shortName(value: string) {
  const text = value.trim()
  const start = Array.from(text).slice(0, 40).join('')
  return start.length === text.length ? text : start + '…'
}
const conflict = computed(() => {
  const hint = notice.value
  if (!hint) return t.value.conflict
  const name = shortName(hint.text)
  if (hint.kind === 'excess') return t.value.excess(name, hint.count)
  if (hint.kind === 'changed') return t.value.changed(name, shortName(hint.other))
  if (hint.kind === 'removed') return t.value.removed(name)
  return t.value[hint.kind](name) + ' ' + t.value.conflict
})
const ready = computed(() => !props.busy && !edit.value && !!actions?.available())
const showQueue = computed(() => (!draft.review || deciding.value) && queue.items.length > 0)
const active = computed(() =>
  !draft.review && props.snapshot?.phase === 'active' && draft.text.trim() ? props.snapshot : undefined
)
const missing = computed(() => missingAttachments(draft))
const canSend = computed(() => ready.value && !!queue.items[0] && queueReady(queue.items[0], draft.options))
const idle = computed(() => props.snapshot?.phase === 'free')
const sendLabel = computed(() => (queue.failed ? t.value.retry : t.value.next))
const status = computed(() => (queue.sending ? t.value.pending : queue.waiting ? t.value.active : t.value.paused))
</script>
<template>
  <div v-if="deciding" class="queue controls">
    <span role="alert">{{ conflict }}</span>
    <button class="button quiet stored small" type="button" :disabled="changingQueue" @click="actions?.choose(true)">
      {{ t.stored }}
    </button>
    <button class="button quiet local small" type="button" :disabled="changingQueue" @click="actions?.choose(false)">
      {{ t.local }}
    </button>
  </div>
  <div v-if="retryable" class="queue controls">
    <span class="problem" role="status">{{ t.unsaved }}</span>
    <button class="button quiet retry-draft small" type="button" :disabled="busy" @click="actions?.retryDraft()">
      {{ t.saveAgain }}
    </button>
  </div>
  <div v-if="queue.recovery?.length" class="recoveries">
    <div v-for="row in queue.recovery" :key="row.id" class="queue queue-recovery">
      <span role="status">{{ t.different }}</span>
      <p class="wording" tabindex="0">{{ row.text }}</p>
      <div class="controls">
        <button
          type="button"
          class="button small keep"
          :disabled="recoveryLocked"
          @click="decideRecovery(queue, row, true)"
        >
          {{ t.apply }}
        </button>
        <button
          type="button"
          class="button quiet small discard"
          :disabled="recoveryLocked"
          @click="decideRecovery(queue, row, false)"
        >
          {{ t.discard }}
        </button>
      </div>
    </div>
  </div>
  <p v-if="missing" class="queue problem" role="alert">{{ t.missing }}</p>
  <section v-if="showQueue" class="queue" :aria-label="t.title">
    <div class="controls">
      <strong>{{ t.title }} ({{ queue.items.length }})</strong>
      <span role="status">{{ status }}</span>
      <button v-if="queue.waiting" type="button" class="button quiet pause small" @click="queue.waiting = null">
        {{ t.pause }}
      </button>
      <button v-else-if="idle" type="button" class="button next small" :disabled="!canSend" @click="actions?.send()">
        {{ sendLabel }}
      </button>
    </div>
    <p v-if="queue.failed" role="alert">{{ t.failed }}</p>
    <NativeQueueList :cwd="cwd" :draft="draft" v-model="edit" />
    <small v-if="queue.waiting">{{ t.hint }}</small>
  </section>
  <NativeQueueControls v-if="active" :active="active" :draft="draft" :ready="ready" :capabilities="capabilities" />
</template>
<style scoped>
.queue {
  font-size: var(--text-m);
  overflow-wrap: anywhere;
  color: var(--muted);
}
.problem {
  margin: 4px 0;
}
.recoveries {
  max-height: 14em;
  overflow: auto;
}
.wording {
  margin: 4px 0;
  white-space: pre-wrap;
  max-height: 7em;
  overflow: auto;
  user-select: text;
}
.queue-recovery,
section.queue {
  border-bottom: 1px solid var(--composer-edge);
  padding: 0 2px 8px;
  margin-bottom: 8px;
}
.controls {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 4px 8px;
}
</style>
