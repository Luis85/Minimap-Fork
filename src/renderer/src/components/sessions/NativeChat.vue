<script setup lang="ts">
import { computed, nextTick, ref, useTemplateRef, watch } from 'vue'
import type { SessionId } from '../../../../shared/brands'
import { commandKeys } from '../../../../shared/commands'
import { ariaKeys, keyLabel } from '../../../../shared/command-keys'
import { api } from '../../app/api'
import { useNativeFind } from '../../composables/use-native-find'
import type { PaneId } from '../../../../shared/pane'
import { useMessages } from '../../composables/use-i18n'
import { useNativeChat } from '../../composables/use-native-chat'
import { usePaneHandle } from '../../composables/use-pane-handle'
import { isAtEnd } from '../../sessions/reading'
import { statusClass } from '../../sessions/status'
import { useViewStore } from '../../stores/view'
import PaneActions from '../frame/PaneActions.vue'
import TicketLink from '../workflow/TicketLink.vue'
import AppIcon from '../ui/AppIcon.vue'
import NativeDecision from './NativeDecision.vue'
import NativeContext from './NativeContext.vue'
import NativeComposer from './NativeComposer.vue'
import { addReference } from '../../sessions/native-references'
import { useDragStore } from '../../stores/drag'
import SplitSessionButton from './SplitSessionButton.vue'
import NativeTranscript from './NativeTranscript.vue'
import NativeRunStatus from './NativeRunStatus.vue'
import NativeReview from './NativeReview.vue'
import NativeFind from './NativeFind.vue'
import NativePromptRestore from './NativePromptRestore.vue'
import NativeQueue from './NativeQueue.vue'
import type { NativeDraft } from '../../../../shared/contract/native'

const props = defineProps<{ sessionId: SessionId; title: string; cwd?: string; pane?: PaneId }>()
const messages = useMessages()
const t = computed(() => messages.value.nativeChat)
const view = useViewStore()
const actions = useTemplateRef('actions')
const handle = usePaneHandle(() => props.pane)
const {
  snapshot,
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
const activePane = computed(() => !props.pane || view.activePane === props.pane)
const highlighted = computed(() => view.isSplit && view.activePane === props.pane)
const receiving = computed(() => drag.dragging === 'file' && view.activePane === props.pane)
const statusWord = computed(() => (status.value ? messages.value.status.session[status.value] : t.value.loading))
const sessionKind = computed(() =>
  [messages.value.sessionDialogs.newSession.native.native, snapshot.value?.providerId].filter(Boolean).join(' · ')
)
const problem = computed(() => {
  if (disconnected.value) return t.value.error
  if (contextProblem.value) return messages.value.nativeReferences[contextProblem.value]
  return profileRefused.value ? messages.value.nativeOptions.denied : t.value.refused
})
const field = useTemplateRef('field')
const context = useTemplateRef('context')
const history = useTemplateRef('history')
const reviewing = ref<number>()
const findKeys = commandKeys(api.host.id, 'native-find')
const search = useTemplateRef('search')
const findButton = useTemplateRef('findButton')
const promptRestore = useTemplateRef('promptRestore')
const canFind = computed(() => rows.length > 0 && reviewing.value === undefined)
const decision = computed(() =>
  snapshot.value?.phase === 'active' && !snapshot.value.control ? snapshot.value : undefined
)
const skipHistory = computed(() => status.value !== 'ended' && rows.length > 0)
const { searching, closeFind, find } = useNativeFind(history, canFind, search, findButton)
function restorePrompt(text: string, retry: boolean, source: EventTarget | null) {
  promptRestore.value?.restore(text, retry, source)
}
const referenceFull = ref(false)
let returnTo: HTMLElement | undefined
function inspect(sequence: number, trigger: HTMLElement) {
  searching.value = false
  referenceFull.value = false
  returnTo = trigger
  reviewing.value = sequence
}
async function leaveReview(line?: NativeDraft['references'][number]) {
  if (line && !addReference(draft.references, line)) {
    referenceFull.value = true
    return
  }
  reviewing.value = undefined
  await nextTick()
  if (line) field.value?.focus()
  else if (returnTo?.isConnected) returnTo.focus()
  else history.value?.focus()
}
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
    if (atEnd.value && !searching.value) latest()
  })
  observer.observe(element)
  cleanup(() => observer.disconnect())
})
watch(
  [snapshot, texts],
  () => {
    if (atEnd.value && !searching.value) latest()
  },
  { flush: 'post' }
)

function quote(text: string) {
  draft.quote = text
  field.value?.focus()
}
</script>
<template>
  <section class="native-chat" :class="{ inspecting: reviewing !== undefined, receiving }">
    <header v-bind="handle" :class="{ active: highlighted }" @contextmenu="actions?.openMenuAt($event)">
      <div class="identity">
        <h1 :title="title"><AppIcon name="layers" /><bdi class="truncate">{{ title }}</bdi></h1>
        <div class="facts">
          <span class="status-label" role="status" :class="statusClass(status)">
            <span v-if="status" class="status-dot" aria-hidden="true"></span>
            <span class="status-word">{{ statusWord }}</span>
          </span>
          <TicketLink :session-id="sessionId" />
          <span class="kind truncate">{{ sessionKind }}</span>
        </div>
      </div>
      <button
        ref="findButton"
        type="button"
        class="button quiet square find-button"
        :aria-label="t.find"
        :aria-keyshortcuts="ariaKeys(findKeys)"
        :title="t.find + ' (' + keyLabel(findKeys) + ')'"
        :disabled="!canFind"
        :aria-expanded="searching"
        @click="searching ? closeFind() : find()"
      >
        <AppIcon name="search" />
      </button>
      <NativeContext v-if="snapshot" ref="context" :snapshot="snapshot" :draft="draft" :cwd="cwd" />
      <PaneActions v-if="pane" ref="actions" :pane="pane" beside />
      <SplitSessionButton v-else />
    </header>
    <NativeFind
      v-if="searching"
      ref="search"
      :history="history"
      :count="rows.length"
      :texts="texts"
      @close="closeFind"
    />
    <div ref="history" class="history" tabindex="0" role="region" :aria-label="t.history" @scroll="scroll">
      <button v-if="skipHistory" class="button skip" type="button" @click="field?.focus()">
        {{ t.toMessage }}
      </button>
      <NativeTranscript
        :session-id="sessionId"
        :cwd="cwd"
        :ended="status === 'ended'"
        :rows="rows"
        :texts="texts"
        :ready="status === 'free'"
        :provider="snapshot?.providerId"
        @quote="quote"
        @restore="restorePrompt"
        @review="inspect"
      />
    </div>
    <footer>
      <div class="column">
        <button v-if="!atEnd" type="button" class="button latest" @click="latest">{{ t.latest }}</button>
        <NativeRunStatus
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
        <NativePromptRestore
          v-if="status !== 'ended'"
          ref="promptRestore"
          :draft="draft"
          @restore-text="draft.text = $event"
          @focus="field?.focus()"
        />
        <NativeComposer
          v-if="status !== 'ended'"
          ref="field"
          :session-id="sessionId"
          :cwd="cwd"
          :active-pane="activePane"
          :snapshot="snapshot"
          :capabilities="capabilities"
          :can-send="canSend"
          :busy="busy"
          @submit="submit"
          @interrupt="interrupt"
          @context="context?.show($event)"
        />
        <NativeQueue v-else :session-id="sessionId" :snapshot="snapshot" :busy="busy" />
      </div>
    </footer>
    <NativeReview
      v-if="reviewing !== undefined"
      :key="reviewing"
      :session-id="sessionId"
      :sequence="reviewing"
      :reference-full="referenceFull"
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
.inspecting header {
  grid-column: 1/3;
}
.inspecting .history,
.inspecting footer {
  grid-column: 1;
}
.inspecting footer {
  max-height: 45vh;
}
.inspecting .review {
  grid-column: 2;
  grid-row: 2/4;
}
@container (max-width:750px) {
  .inspecting .review {
    grid-column: 1/3;
    border-left: none;
  }
  .inspecting .history,
  .inspecting footer {
    display: none;
  }
}
header {
  box-sizing: border-box;
  display: flex;
  align-items: center;
  gap: 6px;
  min-width: 0;
  flex: none;
  padding-inline: 12px;
  height: var(--header-height, 62px);
  border-bottom: 1px solid var(--line);
  background: var(--sidebar);
}
header.active {
  background: var(--accent-bg);
  border-top: 2px solid var(--accent);
}
.identity {
  min-width: 0;
  flex: 1;
}
h1,
.facts {
  display: flex;
  gap: 6px;
  align-items: center;
  margin: 0;
  min-width: 0;
}
h1 {
  font-size: var(--text-l);
  font-weight: 670;
  line-height: 1.3;
}
h1 :deep(svg) {
  width: 16px;
  height: 16px;
  color: var(--muted);
}
.facts {
  margin-top: 3px;
  font-size: var(--text-s);
  white-space: nowrap;
  color: var(--muted);
}
h1 :deep(svg),
.status-label {
  flex: none;
}
.skip {
  position: absolute;
  inset: auto auto auto 12px;
  z-index: 1;
}
.skip:not(:focus) {
  clip-path: inset(50%);
  pointer-events: none;
}
.history {
  min-height: 0;
  flex: 1;
  overflow: auto;
  padding: 28px clamp(8px, 4cqi, 28px) 18px;
  scrollbar-gutter: stable both-edges;
}
.history :deep(::highlight(native-chat-match)) {
  background-color: var(--primary-fill);
  color: var(--on-primary);
}
.history :deep(.found) {
  outline: 1px solid var(--accent);
}
.find-button[aria-expanded='true'] {
  color: var(--accent);
  background: var(--selected);
}
@container (max-width:355px) {
  header :deep(.split-session) {
    display: none;
  }
}
.column {
  max-width: 720px;
  margin-inline: auto;
  min-width: 0;
  overflow-wrap: anywhere;
}
footer {
  container-type: inline-size;
  flex: none;
  padding: 0 clamp(8px, calc(12cqi - 64px), 28px) 10px;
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
@container (max-width:420px) {
  .kind,
  .facts :deep(button),
  .facts :deep(.link-failed),
  h1 :deep(svg) {
    display: none;
  }
  .history {
    scrollbar-gutter: auto;
  }
  header {
    padding-inline: 6px;
    gap: 2px;
  }
}
</style>
