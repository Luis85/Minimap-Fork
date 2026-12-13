<script setup lang="ts">
import { computed, ref, useId, useTemplateRef, watch } from 'vue'
import { ArrowUp, Plus, Square, Zap, ChevronDown } from '@lucide/vue'
import type { SessionId } from '../../../../shared/brands'
import type { NativeCapabilities } from '../../../../shared/sessions/native-provider'
import type { NativeSnapshot } from '../../../../shared/sessions/native-session'
import { useNativeChatStore } from '../../stores/native-chat'
import { useMessages } from '../../composables/use-i18n'
import { useNativeReferences } from '../../composables/use-native-references'
import NativeDraftReferences from './NativeDraftReferences.vue'
import NativePins from './NativePins.vue'
import NativeQueue from './NativeQueue.vue'
import NativeOptions from './NativeOptions.vue'
import NativeReferencePicker from './NativeReferencePicker.vue'
import { imageFile, officeFile } from '../../../../shared/sessions/native-context'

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
const emit = defineEmits<{ submit: []; interrupt: []; context: [] }>()
const messages = useMessages()
const t = computed(() => messages.value.nativeReferences)
const field = useTemplateRef('field')
const pointerFocus = ref(false)
const listId = useId()
function pickerTrigger(tab: 'files' | 'skills') {
  const expanded = query.value?.tab === tab
  return { 'aria-expanded': expanded, 'aria-controls': expanded ? listId : undefined }
}
const skills = computed(() => props.capabilities?.features.skills === 'confirmed')
const placeholder = computed(() =>
  skills.value ? messages.value.nativeChat.withSkills : messages.value.nativeChat.placeholder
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
  attachFiles,
  resolveCollision,
  images
} = useNativeReferences(props, draft, field)
const picker = useTemplateRef('picker')
const collision = computed(() => draft.collisions[0])
const hasUnsupportedImage = computed(() => !images.value && draft.attachments.some((file) => imageFile.test(file.name)))
const discardBlocked = computed(() => props.busy || draft.review?.state === 'pending')
function picked() {
  const input = picker.value
  if (input?.files?.length) {
    attachFiles(input.files)
    input.value = ''
  }
  focus()
}
function paste(event: ClipboardEvent) {
  if (!event.clipboardData?.files.length) return
  event.preventDefault()
  attachFiles(event.clipboardData.files)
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
function togglePicker(tab: 'files' | 'skills', event: MouseEvent) {
  if (event.detail > 0) pointerFocus.value = true
  if (!problem.value && query.value?.tab === tab) {
    dismiss()
    focus()
  } else open(tab)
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
    <input hidden ref="picker" type="file" multiple @change="picked" />
    <NativeReferencePicker
      v-if="query"
      :tab="query.tab"
      :matches="matches"
      :active="active"
      :loading="loading"
      :list-id="listId"
      :external="capabilities?.features.attachments === 'confirmed'"
      :images="images"
      :skills="skills"
      @browse="picker?.click()"
      @dismiss="
        dismiss();
        focus()
      "
      @choose="choose"
      @open="open"
    />
    <p v-if="problem" role="alert">{{ t[problem] }}</p>
    <p v-else-if="hasUnsupportedImage" role="alert">
      {{ t.noImages }}
    </p>
    <div v-if="collision" class="collision">
      <span role="alert">{{ collision.name }} · {{ t.collision }}</span>
      <button
        type="button"
        class="button"
        @click="
          resolveCollision(false);
          focus()
        "
      >
        {{ t.keep }}
      </button>
      <button
        type="button"
        class="button"
        @click="
          resolveCollision(true);
          focus()
        "
      >
        {{ t.replace }}
      </button>
    </div>
    <div v-if="draft.attachments.some((file) => officeFile.test(file.name))" class="hint">{{ t.converted }}</div>
    <div v-if="draft.quote" class="quote">
      <span class="truncate">{{ draft.quote }}</span>
      <button type="button" class="button quiet" @click="clearQuote">{{ messages.nativeChat.remove }}</button>
    </div>
    <NativePins :session-id="sessionId" />
    <NativeDraftReferences :session-id="sessionId" @remove="removeFromMessage" />
    <div v-if="draft.review" class="quote review-draft">
      <span role="status"
        >{{ messages.reviewHandoff.draft[draft.review.state] }} · <bdi>{{ draft.review.path }}</bdi></span
      >
      <button type="button" class="button quiet discard-handoff" :disabled="discardBlocked" @click="discardHandoff">
        {{ messages.reviewHandoff.discard }}
      </button>
    </div>
    <NativeQueue v-else :session-id="sessionId" :snapshot="snapshot" :busy="busy" :capabilities="capabilities" />
    <textarea
      ref="field"
      v-model="draft.text"
      :aria-label="messages.nativeChat.message"
      :placeholder="placeholder"
      rows="2"
      maxlength="100000"
      :class="{ pointer: pointerFocus }"
      @pointerdown="pointerFocus = true"
      @blur="pointerFocus = false"
      @keydown="enter"
      @keyup="moved"
      @click="moved"
      @select="moved"
      @input="update"
      @paste="paste"
      :title="t.keys"
      :aria-controls="query ? listId : undefined"
      :aria-activedescendant="matches.length ? listId + '-' + active : undefined"
    />
    <div class="actions">
      <button
        type="button"
        class="button quiet add"
        :aria-label="t.add"
        :title="t.files + ' (@)'"
        v-bind="pickerTrigger('files')"
        @mousedown.prevent
        @click="togglePicker('files', $event)"
      >
        <Plus aria-hidden="true" />
      </button>
      <NativeOptions
        v-if="snapshot && draft.options && capabilities"
        v-model="draft.options"
        :capabilities="capabilities"
        :snapshot="snapshot"
        :cwd="cwd"
        @context="emit('context')"
      />
      <button
        v-if="skills"
        type="button"
        class="button quiet skills"
        :aria-label="t.skills"
        :title="t.skills + ' (/)'"
        v-bind="pickerTrigger('skills')"
        @mousedown.prevent
        @click="togglePicker('skills', $event)"
      >
        <Zap aria-hidden="true" /><span>{{ t.skills }}</span><ChevronDown class="chevron" aria-hidden="true" />
      </button>
      <button
        type="button"
        class="button quiet interrupt"
        :aria-label="messages.nativeChat.interrupt"
        :title="messages.nativeChat.interrupt"
        :disabled="busy || snapshot?.phase !== 'active' || !!snapshot.control"
        @click="emit('interrupt')"
      >
        <Square aria-hidden="true" />
      </button>
      <button
        type="submit"
        class="button send"
        :aria-label="messages.nativeChat.send"
        :title="messages.nativeChat.send + ' · ' + t.keys"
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
  padding: 8px 11px 6px;
  border: 1px solid var(--composer-edge);
  border-radius: var(--composer-radius);
  background: var(--composer-background);
}
form:focus-within:not(.picking) {
  border-color: var(--field-line);
}
textarea.pointer:focus,
textarea[aria-controls]:focus {
  outline: none;
}
textarea {
  outline-offset: -2px;
  display: block;
  width: 100%;
  padding: 2px 3px;
  box-sizing: border-box;
  resize: none;
  color: var(--text);
  background: transparent;
  border: 0;
  font: inherit;
  font-size: var(--text-m);
  line-height: 1.4;
  field-sizing: content;
  min-height: calc(2lh + 4px);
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
  margin-top: 2px;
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
.actions :deep(.chevron) {
  height: 12px;
  width: 12px;
  opacity: 0.75;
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
.hint,
.collision {
  font-size: var(--text-m);
  color: var(--muted);
  padding: 4px;
  overflow-wrap: anywhere;
}
.collision {
  display: flex;
  align-items: center;
  gap: 4px;
  max-width: 100%;
  flex-wrap: wrap;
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
  .skills span,
  .skills .chevron {
    display: none;
  }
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
  .interrupt:disabled {
    display: none;
  }
  .actions .button {
    padding-inline: 3px;
    min-width: 24px;
  }
}
</style>
