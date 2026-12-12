<script setup lang="ts">
import { computed, ref, useId, useTemplateRef } from 'vue'
import type { SessionId } from '../../../../shared/brands'
import type { NativeCapabilities } from '../../../../shared/sessions/native-provider'
import type { NativeSnapshot } from '../../../../shared/sessions/native-session'
import { useNativeChatStore, type Draft } from '../../stores/native-chat'
import { useMessages } from '../../composables/use-i18n'
import { useNativeReferences } from '../../composables/use-native-references'
import { referenceLabel } from '../../sessions/native-options'
import NativeOptions from './NativeOptions.vue'
import NativeReferencePicker from './NativeReferencePicker.vue'
import NativeAttachment from './NativeAttachment.vue'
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
const emit = defineEmits<{ submit: []; interrupt: [] }>()
const messages = useMessages()
const t = computed(() => messages.value.nativeReferences)
const field = useTemplateRef('field')
const pointerFocus = ref(false)
const listId = useId()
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
const attachments = computed(() =>
  draft.attachments.map((file) => ({
    file,
    index: draft.references.findIndex((ref) => ref.kind === 'attachment' && ref.name === file.name)
  }))
)
const references = computed(() =>
  draft.references.map((entry, index) => ({ entry, index })).filter(({ entry }) => entry.kind !== 'attachment')
)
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
defineExpose({ focus })
function enter(event: KeyboardEvent) {
  if (event.isComposing) return
  if (query.value) {
    key(event)
    return
  }
  if (event.key !== 'Enter' || event.shiftKey) return
  event.preventDefault()
  emit('submit')
}
function leave(event: FocusEvent) {
  const form = event.currentTarget
  if (form instanceof HTMLElement && event.relatedTarget instanceof Node && form.contains(event.relatedTarget)) return
  dismiss()
}
function clearQuote() {
  draft.quote = ''
  focus()
}
function label(item: Draft['references'][number]) {
  const text = referenceLabel(item)
  return item.kind === 'attachment' || item.kind === 'skill' ? t.value[item.kind] + ' · ' + text : text
}
</script>
<template>
  <form @submit.prevent="emit('submit')" @dragover.prevent.stop @drop.prevent.stop="drop" @focusout="leave">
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
      @browse="picker?.click()"
      @dismiss="
        dismiss();
        focus()
      "
      @choose="choose"
      @open="open"
    />
    <p v-if="problem" role="alert">{{ t[problem] }}</p>
    <p v-else-if="!images && draft.attachments.some((file) => imageFile.test(file.name))" role="alert">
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
    <div class="references">
      <div v-for="{ file, index } in attachments" :key="file.name" class="attached">
        <NativeAttachment :file="file" />
        <button
          type="button"
          class="button quiet remove-reference"
          :aria-label="t.remove + ' · ' + t.attachment + ' · ' + file.name"
          @click="
            remove(index);
            focus()
          "
        >
          ×
        </button>
      </div>
      <button
        v-for="{ entry, index } in references"
        :key="label(entry) + index"
        type="button"
        class="button remove-reference"
        :aria-label="t.remove + ' · ' + label(entry)"
        @click="remove(index)"
      >
        <span class="truncate">{{ label(entry) }}</span><span aria-hidden="true">×</span>
      </button>
    </div>
    <textarea
      ref="field"
      v-model="draft.text"
      :aria-label="messages.nativeChat.message"
      :placeholder="messages.nativeChat.placeholder"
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
        @click="open('files')"
      >
        +
      </button>
      <button type="button" class="button quiet skills" :title="t.skills + ' (/)'" @click="open('skills')">
        {{ t.skills }}
      </button>
      <NativeOptions
        v-if="snapshot && draft.options && capabilities"
        v-model="draft.options"
        :capabilities="capabilities"
        :snapshot="snapshot"
      />
      <button
        v-if="snapshot?.phase === 'active'"
        type="button"
        class="button interrupt"
        :disabled="busy || !!snapshot.control"
        @click="emit('interrupt')"
      >
        {{ messages.nativeChat.interrupt }}
      </button>
      <button type="submit" class="button" :title="t.keys" :class="{ primary: !waiting }" :disabled="!canSend">
        {{ messages.nativeChat.send }}
      </button>
    </div>
  </form>
</template>
<style scoped>
form {
  padding: 8px;
  border: 1px solid var(--field-line);
  border-radius: var(--radius-l);
  background: var(--inset);
}
textarea.pointer:focus {
  outline: none;
}
textarea {
  display: block;
  width: 100%;
  padding: 4px;
  box-sizing: border-box;
  resize: none;
  color: var(--text);
  background: transparent;
  border: 0;
  font: inherit;
  line-height: 1.5;
  field-sizing: content;
  min-height: calc(2lh + 8px);
  max-height: min(12lh, 24vh);
  overflow-y: auto;
}
textarea::placeholder,
.quote,
.skills,
.add {
  color: var(--muted);
}
.actions,
.quote,
.references {
  display: flex;
  align-items: center;
  gap: 5px;
  min-width: 0;
}
.references,
.actions {
  flex-wrap: wrap;
}
.actions {
  margin-top: 8px;
}
.hint,
.collision {
  font-size: var(--text-m);
  color: var(--muted);
  padding: 4px;
  overflow-wrap: anywhere;
}
.collision,
.attached {
  display: flex;
  align-items: center;
  gap: 4px;
  max-width: 100%;
}
.collision {
  flex-wrap: wrap;
}
.attached {
  border: 1px solid var(--line);
  border-radius: var(--radius-m);
  min-width: 0;
}
.quote span {
  flex: 1;
}
.remove-reference,
.quote .button,
.skills,
.add {
  max-width: 100%;
  min-height: 28px;
  padding: 3px 6px;
  font-size: var(--text-m);
}
.add {
  font-size: var(--text-l);
}
p {
  margin: 4px;
  color: var(--red);
  font-size: var(--text-m);
}
@container (max-width:440px) {
  .actions :deep(.native-options) {
    order: -1;
    flex-basis: 100%;
  }
  .actions .button {
    padding-inline: 6px;
  }
  .actions .skills {
    margin-right: auto;
  }
  .quote {
    flex-wrap: wrap;
  }
}
</style>
