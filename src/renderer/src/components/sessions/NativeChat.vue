<script setup lang="ts">
import { computed, nextTick, ref, useTemplateRef, watch } from 'vue'
import type { SessionId } from '../../../../shared/brands'
import type { PaneId } from '../../../../shared/pane'
import { useMessages } from '../../composables/use-i18n'
import { useNativeChat } from '../../composables/use-native-chat'
import { isAtEnd } from '../../sessions/reading'
import { useViewStore } from '../../stores/view'
import NativeDecision from './NativeDecision.vue'
import NativeComposer from './NativeComposer.vue'
import { addReference } from '../../sessions/native-references'
import { useDragStore } from '../../stores/drag'
import NativeTranscript from './NativeTranscript.vue'
import NativeRunStatus from './NativeRunStatus.vue'
import NativeReview from './NativeReview.vue'
import NativeChatHeader from './NativeChatHeader.vue'
import ProfileHistory from './ProfileHistory.vue'
import type { NativeDraft } from '../../../../shared/contract/native'

const props = defineProps<{ sessionId: SessionId; title: string; cwd?: string; pane?: PaneId }>()
const messages = useMessages()
const t = computed(() => messages.value.nativeChat)
const view = useViewStore()
const {
  snapshot,
  observing,
  draft,
  capabilities,
  profileRefused,
  reason,
  contextProblem,
  status,
  rows,
  texts,
  disconnected,
  refused,
  canSend,
  busy,
  submit,
  interrupt,
  resume,
  retry
} = useNativeChat(props.sessionId)
const drag = useDragStore()
const problem = computed(() => {
  if (disconnected.value) return t.value.error
  if (contextProblem.value) return messages.value.nativeReferences[contextProblem.value]
  return profileRefused.value ? messages.value.nativeOptions.denied : t.value.refused
})
const field = useTemplateRef('field')
const history = useTemplateRef('history')
const reviewing = ref<number>()
let returnTo: HTMLElement | undefined
function inspect(sequence: number, trigger: HTMLElement) {
  returnTo = trigger
  reviewing.value = sequence
}
async function leaveReview(line?: NativeDraft['references'][number]) {
  if (line) addReference(draft.references, line)
  reviewing.value = undefined
  await nextTick()
  if (line) field.value?.focus()
  else if (returnTo?.isConnected) returnTo.focus()
  else history.value?.focus()
}
const browsing = ref(false)
const header = useTemplateRef<InstanceType<typeof NativeChatHeader>>('header')
const canBrowse = computed(
  () => snapshot.value?.phase === 'free' && !disconnected.value && reviewing.value === undefined
)
const decision = computed(() => {
  const state = snapshot.value
  if (observing.value || state?.phase !== 'active' || state.control) return undefined
  return state
})
async function leaveHistory() {
  browsing.value = false
  await nextTick()
  header.value?.focusHistory()
}
watch([() => props.sessionId, () => snapshot.value?.phase, disconnected], () => {
  browsing.value = false
})
const atEnd = ref(true)
function scroll() {
  if (history.value) atEnd.value = isAtEnd(history.value)
}
function latest() {
  if (history.value) history.value.scrollTop = history.value.scrollHeight
  atEnd.value = true
}
// Auch beim Wachsen der Eingabe am Gesprächsende bleiben, sofern dort gelesen wird.
watch(history, (element, _, cleanup) => {
  if (!element || typeof ResizeObserver === 'undefined') return
  const observer = new ResizeObserver(() => {
    if (atEnd.value) latest()
  })
  observer.observe(element)
  cleanup(() => observer.disconnect())
})
watch(
  [snapshot, texts],
  () => {
    if (atEnd.value) latest()
  },
  { flush: 'post' }
)

function quote(text: string) {
  draft.quote = text.slice(0, 4096)
  field.value?.focus()
}
</script>
<template>
  <section
    class="native-chat"
    :class="{
      inspecting: reviewing !== undefined || browsing,
      receiving: drag.dragging === 'file' && view.activePane === pane
    }"
  >
    <NativeChatHeader
      ref="header"
      :title="title"
      :pane="pane"
      :status="status"
      :snapshot="snapshot"
      :draft="draft"
      :cwd="cwd"
      :can-browse="canBrowse"
      :browsing="browsing"
      @browse="browsing = !browsing"
    />
    <div ref="history" class="history" tabindex="0" role="region" :aria-label="t.history" @scroll="scroll">
      <NativeTranscript
        :rows="rows"
        :texts="texts"
        :ready="status === 'free'"
        :provider="snapshot?.providerId"
        @quote="quote"
        @review="inspect"
      />
    </div>
    <footer>
      <div class="column">
        <button v-if="!atEnd" type="button" class="button latest" @click="latest">{{ t.latest }}</button>
        <p v-if="observing" role="status">
          {{ messages.providerSettings.observing }}
          <button type="button" class="button quiet" @click="retry">
            {{ messages.providerSettings.recheckOwner }}
          </button>
        </p>
        <NativeRunStatus
          v-else
          :snapshot="snapshot"
          :reason="reason"
          :busy="busy"
          :disconnected="disconnected"
          :refused="refused"
          :fallback="problem"
          @retry="retry"
          @resume="resume"
        />
        <NativeDecision v-if="decision" :snapshot="decision" />
        <NativeComposer
          v-if="!observing && status !== 'ended'"
          ref="field"
          :session-id="sessionId"
          :cwd="cwd"
          :active-pane="!pane || view.activePane === pane"
          :snapshot="snapshot"
          :capabilities="capabilities"
          :can-send="canSend"
          :busy="busy"
          @submit="submit"
          @interrupt="interrupt"
        />
      </div>
    </footer>
    <ProfileHistory v-if="browsing && reviewing === undefined" :session-id="sessionId" @close="leaveHistory" />
    <NativeReview
      v-if="reviewing !== undefined"
      :key="reviewing"
      :session-id="sessionId"
      :sequence="reviewing"
      @close="leaveReview()"
      @reference="leaveReview"
    />
  </section>
</template>
<style scoped>
.native-chat {
  display: flex;
  flex-direction: column;
  min-width: 0;
  container-type: inline-size;
  position: relative;
}
.native-chat.inspecting {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
  grid-template-rows: auto minmax(0, 1fr) auto;
}
.inspecting header,
.inspecting .history,
.inspecting footer {
  grid-column: 1;
}
.inspecting footer {
  max-height: 45vh;
}
.inspecting .review {
  grid-column: 2;
  grid-row: 1/4;
}
@container (max-width:750px) {
  .inspecting .review {
    position: absolute;
    inset: 0;
    z-index: 2;
    grid-column: auto;
    grid-row: auto;
  }
  .inspecting header,
  .inspecting .history,
  .inspecting footer {
    grid-column: 1/3;
    visibility: hidden;
  }
}
.history {
  min-height: 0;
  flex: 1;
  overflow: auto;
  padding: 28px clamp(8px, 4cqi, 28px) 18px;
  scrollbar-gutter: stable both-edges;
}
.column {
  max-width: 720px;
  margin-inline: auto;
  min-width: 0;
  overflow-wrap: anywhere;
}
footer {
  flex: none;
  padding: 0 clamp(8px, 4cqi, 28px) 14px;
  max-height: 65%;
  overflow: auto;
}
.latest {
  display: flex;
  margin: 0 auto 6px;
}
.native-chat.receiving {
  z-index: 21;
}
@container (max-width:340px) {
  .history {
    scrollbar-gutter: auto;
  }
}
</style>
