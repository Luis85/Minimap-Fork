<script setup lang="ts">
/**
 * Ein Entwurf im Eingabefeld: oben, wo und womit der Chat beginnt, darunter der Composer der App. Aufbau wie am Handy
 * (`PhoneComposer.vue`): der Ort über dem Text, Rechte und Modell darunter. Nach dem Senden bleibt dasselbe Feld stehen.
 */
import { Bot, Folder, MessageSquare, SquareTerminal, Ticket } from '@lucide/vue'
import { computed, ref, useTemplateRef, watch } from 'vue'
import { entryPath, sessionIdFrom } from '@src/shared/brands'
import type { NativeCapabilities } from '@src/shared/sessions/native-provider'
import { remoteText } from '@src/shared/i18n/remote'
import { currentLanguage, useMessages } from '@src/renderer/src/composables/use-i18n'
import { useNativeChatStore } from '@src/renderer/src/stores/native-chat'
import NativeComposer from '@src/renderer/src/components/sessions/NativeComposer.vue'
import { handover, models, providerOf, targets, withTarget, type DraftEntry, type HandoverPart, type TargetId } from './entwuerfe'
import type { texts } from './texte'
import Wahl from './Wahl.vue'

const props = defineProps<{ entry: DraftEntry; words: (typeof texts)['de']; started: boolean; sending: boolean; blocked: boolean }>()
const emit = defineEmits<{ send: []; empty: []; change: [part: Partial<DraftEntry>] }>()
const language = currentLanguage()
const phone = remoteText(language)
const messages = useMessages()
const id = sessionIdFrom(props.entry.id)!
const draft = useNativeChatStore().draftFor(id)
type Options = NonNullable<typeof draft.options>
/** Was im Feld steht, gehört dem Entwurf. Solange er unterwegs ist, bleibt es leer; ein Nachtrag bleibt stehen. */
if (!props.started && !props.sending) {
  draft.text = props.entry.text
  draft.references = props.entry.files.map((path) => ({ kind: 'file' as const, entry: entryPath(path) }))
}
draft.options = { model: props.entry.model, effort: props.entry.effort, profile: props.entry.profile } as Options
const capabilities = computed((): NativeCapabilities => ({
  version: '1',
  models: models[providerOf(props.entry)],
  profiles: ['read-only', 'approval'],
  features: { stream: 'confirmed', sandbox: 'confirmed', 'file-approval': 'confirmed', 'command-approval': 'confirmed', skills: 'confirmed', attachments: 'confirmed' }
}))
watch(
  () => [draft.text, draft.references.length, draft.options?.model, draft.options?.effort, draft.options?.profile],
  () => {
    if (props.started || props.sending) return
    const files = draft.references.flatMap((one) => (one.kind === 'file' ? [String(one.entry)] : []))
    const { model = '', effort = null, profile = 'read-only' } = (draft.options ?? {}) as Partial<DraftEntry>
    emit('change', { text: draft.text, files, model, effort, profile })
  }
)
// Ein anderer Anbieter bringt sein Modell mit; der Composer der App liest es aus seinem Entwurf.
watch(
  () => props.entry.model,
  (model) => model !== draft.options?.model && (draft.options = { ...draft.options, model, effort: props.entry.effort } as Options)
)
const provider = computed(() => providerOf(props.entry) as NonNullable<InstanceType<typeof NativeComposer>['$props']['draftProvider']>)
const whole = ref(false)
const parts: HandoverPart[] = ['ask', 'latest', 'files']
const partWords = computed(() => messages.value.nativeContinuation.fromSession.part)
const given = computed(() => parts.filter((part) => props.entry.from?.parts.includes(part)))
function togglePart(part: HandoverPart): void {
  const { from } = props.entry
  if (from) emit('change', { from: { ...from, parts: parts.filter((one) => (one === part) !== from.parts.includes(one)) } })
}
const canSend = computed(
  () => !props.sending && !props.blocked && !props.entry.lapsed && !!(draft.text.trim() || draft.references.length)
)
const folders = computed(() => [
  { value: 'main', name: phone.folders.main },
  { value: 'worktree', name: phone.folders.worktree },
  { value: 'suche', name: props.words.worktree('suche') }
])
const tickets = [
  { value: '', name: props.words.noTicket },
  { value: '01', name: '#01 Anmeldung prüfen' },
  { value: '02', name: '#02 CSV-Export' }
]
const field = useTemplateRef('field')
defineExpose({ focus: () => field.value?.focus() })
</script>

<template>
  <div class="composer" :class="{ entwurf: !started }">
    <section v-if="entry.from && !started && !sending" class="herkunft" :aria-label="words.from">
      <p class="quelle">
        <span>{{ words.from }} <strong>{{ entry.from.title }}</strong></span>
      </p>
      <div class="teile">
        <label v-for="part in parts" :key="part"><input type="checkbox" :checked="entry.from.parts.includes(part)" @change="togglePart(part)" /> {{ partWords[part] }}</label>
      </div>
      <div v-if="given.length" class="text" :class="{ whole }">
        <p v-for="part in given" :key="part">{{ handover[language][part] }}</p>
      </div>
      <button v-if="given.length" type="button" class="button quiet mehr" :aria-expanded="whole" @click="whole = !whole">
        {{ whole ? words.showLess : words.showAll }}
      </button>
    </section>
    <slot name="notice" />
    <div class="rahmen">
      <div v-if="!started" class="ziel">
        <Wahl :label="phone.folder" :icon="Folder" :value="entry.folder" :options="folders" :differs="entry.folder !== 'main'" :disabled="sending" @pick="emit('change', { folder: $event as DraftEntry['folder'] })" />
        <Wahl :label="words.target" :icon="Bot" :value="entry.target" :options="targets" :differs="entry.target !== 'claude:privat'" :disabled="sending" @pick="emit('change', { ...withTarget(entry, $event as TargetId), lapsed: undefined })" />
        <Wahl
          :label="words.kind"
          :icon="entry.kind === 'chat' ? MessageSquare : SquareTerminal"
          :value="entry.kind"
          :options="[{ value: 'chat', name: words.chat }, { value: 'terminal', name: words.terminal }]"
          :differs="entry.kind !== 'chat'"
          :disabled="sending"
          @pick="emit('change', { kind: $event as DraftEntry['kind'] })"
        />
        <Wahl :label="words.ticket" :icon="Ticket" :value="entry.ticket" :options="tickets" :empty="words.ticket" :differs="!!entry.ticket" :disabled="sending" @pick="emit('change', { ticket: $event })" />
        <button v-if="entry.kind === 'terminal' && !canSend && !sending && !entry.lapsed" type="button" class="button ohne" @click="emit('empty')">{{ words.startEmpty }}</button>
      </div>
      <NativeComposer
        ref="field"
        :session-id="id"
        cwd="/beispiel/nordlicht"
        :active-pane="true"
        :snapshot="undefined"
        :capabilities="capabilities"
        :draft-provider="provider"
        :can-send="canSend"
        :busy="sending"
        :waits="sending"
        :dropped-path="() => undefined"
        @submit="emit('send')"
      />
    </div>
  </div>
</template>

<style scoped>
.composer {
  display: grid;
  gap: 8px;
}
/* Ort und Feld teilen sich einen Rahmen, wie am Handy. */
.rahmen {
  border: 1px solid var(--composer-edge);
  border-radius: var(--composer-radius);
  background: var(--composer-background);
}
.rahmen:focus-within {
  border-color: var(--field-line);
}
.rahmen :deep(form) {
  border: 0;
  background: transparent;
}
.entwurf .rahmen :deep(form) {
  padding-top: 4px;
}
/* Im Entwurf nennt schon die Zeile darüber den Ordner; nach dem Start nennt ihn der Composer. */
.entwurf :deep(.session-folder) {
  display: none;
}
.ziel {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 2px 4px;
  padding: 7px 8px 0;
}
.ohne {
  height: 28px;
  min-height: 0;
  padding-block: 0;
  margin-inline-start: auto;
  font-size: var(--text-s);
}
.herkunft {
  padding: 9px 14px 7px;
  border: 1px solid var(--line);
  border-radius: var(--radius-l);
  background: var(--surface);
  font-size: var(--text-s);
}
.herkunft p {
  margin: 0;
}
.quelle {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}
.teile {
  display: flex;
  flex-wrap: wrap;
  gap: 0 16px;
  margin: 2px 0 4px;
}
.teile label {
  display: inline-flex;
  min-height: 24px;
  align-items: center;
  gap: 6px;
}
.teile input {
  margin: 0;
}
.text {
  display: -webkit-box;
  overflow: hidden;
  color: var(--muted);
  overflow-wrap: anywhere;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
}
.text.whole {
  display: grid;
  gap: 6px;
  max-height: 30vh;
  overflow: auto;
}
.mehr {
  margin-inline-start: -11px;
  font-size: var(--text-s);
}
</style>
