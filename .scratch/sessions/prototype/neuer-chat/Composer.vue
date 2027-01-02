<script setup lang="ts">
/** Ein Entwurf: Ziel, Herkunft und der Composer der App. Nach dem Senden bleibt dasselbe Feld an derselben Stelle stehen. */
import { computed, ref, useTemplateRef, watch } from 'vue'
import { entryPath, sessionIdFrom } from '@src/shared/brands'
import type { NativeCapabilities } from '@src/shared/sessions/native-provider'
import { useNativeChatStore } from '@src/renderer/src/stores/native-chat'
import NativeComposer from '@src/renderer/src/components/sessions/NativeComposer.vue'
import type { DraftEntry } from './entwuerfe'
import type { texts } from './texte'

const props = defineProps<{ entry: DraftEntry; words: (typeof texts)['de']; started: boolean; sending: boolean; blocked: boolean }>()
const emit = defineEmits<{ send: []; empty: []; change: [part: Partial<DraftEntry>] }>()
const id = sessionIdFrom(props.entry.id)!
const draft = useNativeChatStore().draftFor(id)
if (!props.started) {
  draft.text = props.entry.text
  draft.references = props.entry.files.map((path) => ({ kind: 'file' as const, entry: entryPath(path) }))
}
draft.options ??= { profile: 'read-only' } as NonNullable<typeof draft.options>
const capabilities: NativeCapabilities = {
  version: '1',
  models: [{ id: 'sonnet-5-5', defaultEffort: null, efforts: [] }, { id: 'opus-5-5', defaultEffort: null, efforts: [] }],
  profiles: ['read-only', 'approval'],
  features: { stream: 'confirmed', sandbox: 'confirmed', 'file-approval': 'confirmed', 'command-approval': 'confirmed', skills: 'confirmed' }
}
watch(
  () => [draft.text, draft.references.length],
  () => {
    if (props.started) return
    const files = draft.references.flatMap((one) => (one.kind === 'file' ? [String(one.entry)] : []))
    emit('change', { text: draft.text, files })
  }
)
const provider = computed(() => props.entry.provider as NonNullable<InstanceType<typeof NativeComposer>['$props']['draftProvider']>)
const whole = ref(false)
const canSend = computed(() => !props.sending && !props.blocked && !!(draft.text.trim() || draft.references.length))
const field = useTemplateRef('field')
defineExpose({
  focus: () => field.value?.focus(),
  clear: () => {
    draft.text = ''
    draft.references = []
  }
})
const pick = (key: 'folder' | 'provider' | 'kind', event: Event) =>
  emit('change', { [key]: (event.target as HTMLSelectElement).value })
</script>

<template>
  <div class="composer" :class="{ entwurf: !started }">
    <section v-if="entry.from && !started" class="herkunft" :aria-label="words.from">
      <p class="quelle">
        <span>{{ words.from }} <strong>{{ entry.from.title }}</strong></span>
        <button type="button" class="button quiet" @click="emit('change', { from: undefined })">{{ words.without }}</button>
      </p>
      <p class="text" :class="{ whole }">{{ entry.from.text }}</p>
      <button type="button" class="button quiet mehr" :aria-expanded="whole" @click="whole = !whole">
        {{ whole ? words.showLess : words.showAll }}
      </button>
    </section>
    <slot name="notice" />
    <div v-if="!started" class="ziel">
      <label><span>{{ words.folder }}</span>
        <select :value="entry.folder" @change="pick('folder', $event)"><option>nordlicht</option><option>nordlicht · suche</option></select></label>
      <label><span>{{ words.provider }}</span>
        <select :value="entry.provider" @change="pick('provider', $event)"><option value="claude">Claude</option><option value="codex">Codex</option></select></label>
      <label><span>{{ words.kind }}</span>
        <select :value="entry.kind" @change="pick('kind', $event)"><option value="chat">{{ words.chat }}</option><option value="terminal">{{ words.terminal }}</option></select></label>
      <button v-if="entry.kind === 'terminal' && !canSend" type="button" class="button ohne" @click="emit('empty')">{{ words.startEmpty }}</button>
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
</template>

<style scoped>
.composer {
  display: grid;
  gap: 8px;
}
/* Im Entwurf nennt schon die Zeile darüber den Ordner; nach dem Start nennt ihn der Composer. */
.entwurf :deep(.session-folder) {
  display: none;
}
.ziel {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px 14px;
  padding-inline: 4px;
  font-size: var(--text-s);
}
.ziel label {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  color: var(--muted);
}
.ziel select {
  min-height: 28px;
  padding: 2px 28px 2px 8px;
  font-size: var(--text-s);
}
/* Schmal, etwa in der Seitenleiste, sprechen die Werte für sich; Vorleser hören den Namen weiter. */
@container (max-width: 420px) {
  .ziel label > span {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip-path: inset(50%);
  }
  .ziel {
    gap: 6px;
  }
}
.ohne {
  margin-inline-start: auto;
}
.herkunft {
  padding: 8px 12px 6px;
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
.text {
  display: -webkit-box;
  overflow: hidden;
  color: var(--muted);
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
}
.text.whole {
  white-space: pre-line;
  display: block;
  max-height: 30vh;
  overflow: auto;
}
.mehr {
  margin-inline-start: -11px;
  font-size: var(--text-s);
}
</style>
