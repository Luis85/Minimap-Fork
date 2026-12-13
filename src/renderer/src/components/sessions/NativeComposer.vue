<script setup lang="ts">
import { computed, nextTick, useId, useTemplateRef, watch } from 'vue'
import { ArrowUp, Plus, Square } from '@lucide/vue'
import type { SessionId } from '../../../../shared/brands'
import type { NativeCapabilities } from '../../../../shared/sessions/native-provider'
import type { NativeSnapshot } from '../../../../shared/sessions/native-session'
import { useNativeChatStore } from '../../stores/native-chat'
import { useMessages } from '../../composables/use-i18n'
import { useNativeReferences } from '../../composables/use-native-references'
import NativeDraftReferences from './NativeDraftReferences.vue'
import NativeContextMeter from './NativeContextMeter.vue'
import NativeSkillText from './NativeSkillText.vue'
import NativeQueue from './NativeQueue.vue'
import NativeOptions from './NativeOptions.vue'
import NativeReferencePicker from './NativeReferencePicker.vue'
import NativeAttachmentNotices from './NativeAttachmentNotices.vue'
import { imageFile } from '../../../../shared/sessions/native-context'

const props = defineProps<{
  sessionId: SessionId
  cwd: string | undefined
  activePane: boolean
  snapshot: NativeSnapshot | undefined
  capabilities: NativeCapabilities | undefined
  canSend: boolean
  busy: boolean
}>()
const draft = useNativeChatStore().draftFor(props.sessionId)
const emit = defineEmits<{ submit: []; interrupt: []; context: [button: HTMLElement] }>()
const messages = useMessages()
const t = computed(() => messages.value.nativeReferences)
const sendLabel = computed(() => (draft.planning ? messages.value.nativePlan.create : messages.value.nativeChat.send))
const field = useTemplateRef('field')
const skillText = useTemplateRef('skillText')
const selectedSkills = computed(() =>
  draft.references.filter((item) => item.kind === 'skill').map((item) => '/' + item.id)
)
const listId = useId()
const addLabel = computed(() => (skills.value ? t.value.addBoth : t.value.add))
const addTitle = computed(() => (skills.value ? t.value.addBoth : t.value.files + ' (@)'))
const addControls = computed(() => (query.value ? listId : undefined))
const activeOption = computed(() => (matches.value.length ? listId + '-' + active.value : undefined))
const imageWarning = computed(() => !images.value && draft.attachments.some((file) => imageFile.test(file.name)))
const discardBlocked = computed(() => props.busy || draft.review?.state === 'pending')
const interruptDisabled = computed(() => props.busy || props.snapshot?.phase !== 'active' || !!props.snapshot.control)
const skills = computed(() => props.capabilities?.features.skills === 'confirmed')
const placeholder = computed(() =>
  draft.planning
    ? messages.value.nativePlan.mode
    : skills.value
      ? messages.value.nativeChat.withSkills
      : messages.value.nativeChat.placeholder
)
const {
  query,
  active,
  matches,
  loading,
  problem,
  open,
  update,
  choose,
  key,
  remove,
  drop,
  dismiss,
  moved,
  insertPaths,
  paste,
  resolveCollision,
  images
} = useNativeReferences(props, draft, field)
const references = useTemplateRef('references')
function openPicker(tab: 'files' | 'skills') {
  open(tab)
  void nextTick(() => references.value?.focus())
}
const picker = useTemplateRef('picker')
function picked() {
  const input = picker.value
  if (input?.files?.length) {
    insertPaths(Array.from(input.files))
    input.value = ''
  }
  focus()
}
const waiting = computed(() => props.snapshot?.phase === 'active' && props.snapshot.pending.length > 0)
const focus = () => field.value?.focus()
watch(
  () => field.value && props.activePane && draft.review,
  (review) => {
    if (review && review.state === 'ready') focus()
  },
  { immediate: true, flush: 'post' }
)
function togglePicker() {
  if (!problem.value && query.value) {
    dismiss()
    focus()
  } else openPicker('files')
}
defineExpose({ focus })
function enter(event: KeyboardEvent) {
  if (event.isComposing) return
  if (query.value) {
    key(event)
    return
  }
  if (event.key !== 'Enter' || event.shiftKey) return
  event.preventDefault()
  if (props.canSend) emit('submit')
}
function leave(event: FocusEvent) {
  const form = event.currentTarget
  if (form instanceof HTMLElement && event.relatedTarget instanceof Node && form.contains(event.relatedTarget)) return
  dismiss()
}
function discardHandoff() {
  if (!draft.review || discardBlocked.value) return
  delete draft.review
  draft.text = ''
  focus()
}
function settle(replace: boolean) {
  resolveCollision(replace)
  focus()
}
function clearQuote() {
  draft.quote = ''
  focus()
}
function removeFromMessage(index: number) {
  remove(index)
  focus()
}
</script>
<template>
  <form
    :class="{ picking: !!query }"
    @submit.prevent="emit('submit')"
    @dragover.prevent.stop
    @drop.prevent.stop="drop"
    @focusout="leave"
  >
    <input hidden ref="picker" type="file" multiple @change="picked" @cancel="references?.focus()" />
    <NativeReferencePicker
      v-if="query"
      ref="references"
      :tab="query.tab"
      v-model:filter="query.filter"
      @update:filter="active = 0"
      @navigate="key"
      :matches="matches"
      :active="active"
      :loading="loading"
      :list-id="listId"
      :skills="skills"
      @browse="picker?.click()"
      @dismiss="
        dismiss();
        focus()
      "
      @choose="choose"
      @open="openPicker"
    />
    <p v-if="problem" role="alert">{{ t[problem] }}</p>
    <p v-else-if="imageWarning" role="alert">
      {{ t.noImages }}
    </p>
    <NativeAttachmentNotices :collision="draft.collisions[0]" :attachments="draft.attachments" @resolve="settle" />
    <div v-if="draft.quote" class="quote">
      <span class="truncate">{{ draft.quote }}</span>
      <button type="button" class="button quiet" @click="clearQuote">{{ messages.nativeChat.remove }}</button>
    </div>
    <NativeDraftReferences :session-id="sessionId" @remove="removeFromMessage" />
    <div v-if="draft.review" class="quote review-draft">
      <span role="status"
        >{{ messages.reviewHandoff.draft[draft.review.state] }} · <bdi>{{ draft.review.path }}</bdi></span
      >
      <button type="button" class="button quiet discard-handoff" :disabled="discardBlocked" @click="discardHandoff">
        {{ messages.reviewHandoff.discard }}
      </button>
    </div>
    <NativeQueue :session-id="sessionId" :snapshot="snapshot" :busy="busy" :capabilities="capabilities" />
    <div class="editor">
      <textarea
        ref="field"
        @scroll="skillText?.sync()"
        v-model="draft.text"
        :aria-label="messages.nativeChat.message"
        :placeholder="placeholder"
        rows="1"
        maxlength="100000"
        @keydown="enter"
        @keyup="moved"
        @click="moved"
        @select="moved"
        @input="update"
        @paste="paste"
        :title="t.keys"
        :aria-controls="addControls"
        :aria-activedescendant="activeOption"
      />
      <NativeSkillText
        v-if="selectedSkills.length"
        ref="skillText"
        :field="field"
        :text="draft.text"
        :skills="selectedSkills"
      />
    </div>
    <div class="actions">
      <button
        type="button"
        class="button quiet add"
        :aria-label="addLabel"
        :title="addTitle"
        :aria-expanded="!!query"
        :aria-controls="addControls"
        @mousedown.prevent
        @click="togglePicker()"
      >
        <Plus aria-hidden="true" />
      </button>
      <NativeOptions
        v-if="snapshot && draft.options && capabilities"
        v-model="draft.options"
        :draft="draft"
        :busy="busy"
        :capabilities="capabilities"
        :snapshot="snapshot"
        @opening="dismiss"
      />
      <NativeContextMeter
        v-if="snapshot"
        :usage="snapshot.contextUsage"
        @open="
          dismiss();
          emit('context', $event)
        "
      />
      <button
        type="button"
        v-if="snapshot?.phase === 'active'"
        class="button quiet interrupt"
        :aria-label="messages.nativeChat.interrupt"
        :title="messages.nativeChat.interrupt"
        :disabled="interruptDisabled"
        @click="emit('interrupt')"
      >
        <Square aria-hidden="true" />
      </button>
      <button
        type="submit"
        class="button send"
        :aria-label="sendLabel"
        :title="sendLabel + ' · ' + t.keys"
        :class="{ primary: !waiting }"
        :disabled="!canSend"
      >
        <ArrowUp aria-hidden="true" />
      </button>
    </div>
  </form>
</template>
<style scoped>
.review-draft {
  flex-wrap: wrap;
  overflow-wrap: anywhere;
}
form {
  --input-gap: 12px;
  padding: var(--input-gap) 11px 8px;
  border: 1px solid var(--composer-edge);
  border-radius: var(--composer-radius);
  background: var(--composer-background);
}
form:focus-within:not(.picking) {
  border-color: var(--field-line);
}
.editor {
  position: relative;
}
.editor textarea:focus {
  box-shadow: none;
  outline: none;
}
textarea,
.editor :deep(.skill-text) {
  white-space: pre-wrap;
  overflow-wrap: break-word;
  display: block;
  width: 100%;
  padding: 2px 3px;
  box-sizing: border-box;
  resize: none;
  background: transparent;
  border: 0;
  font: inherit;
  font-size: var(--text-m);
  line-height: 1.4;
}
textarea {
  color: var(--text);
  field-sizing: content;
  min-height: calc(1lh + 4px);
  max-height: min(12lh, 24vh);
  overflow-y: auto;
}
textarea::placeholder,
.quote {
  color: var(--composer-label);
  opacity: 1;
}
.actions,
.quote {
  display: flex;
  align-items: center;
  gap: 3px;
  min-width: 0;
}
.actions {
  margin-top: var(--input-gap);
}
.actions .button {
  color: var(--composer-label);
  font-size: var(--text-s);
  padding: 0 5px;
  height: 26px;
  min-height: 26px;
  min-width: 26px;
  flex: none;
  gap: 4px;
}
.actions .button[aria-expanded='true'] {
  color: var(--text);
  background: var(--composer-control);
}
.actions :deep(svg) {
  width: 14px;
  height: 14px;
  stroke-width: 1.75;
  flex: none;
}
.actions .send {
  width: 26px;
  border-radius: var(--radius-round);
  color: var(--on-primary);
}
.send svg,
.add svg {
  width: 16px;
  height: 16px;
}
.actions .send:disabled {
  color: var(--composer-label);
  border-color: transparent;
  background: var(--composer-control);
  opacity: 0.8;
}
.interrupt:not(:disabled) {
  color: var(--text);
}
.actions .add {
  margin-right: auto;
}
.quote span {
  flex: 1;
}
.quote .button {
  max-width: 100%;
  min-height: 28px;
  padding: 3px 6px;
  font-size: var(--text-m);
}
p {
  margin: 4px;
  color: var(--red);
  font-size: var(--text-m);
}
@container (max-width:500px) {
  .actions {
    gap: 1px;
  }
  form {
    padding-inline: 7px;
  }
  .quote {
    flex-wrap: wrap;
  }
}
@container (max-width:335px) {
  .actions .button {
    padding-inline: 3px;
    min-width: 24px;
  }
}
</style>
