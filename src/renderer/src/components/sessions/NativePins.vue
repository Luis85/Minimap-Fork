<script setup lang="ts">
import { computed } from 'vue'
import type { SessionId } from '../../../../shared/brands'
import { useMessages } from '../../composables/use-i18n'
import { useNativeChatStore } from '../../stores/native-chat'
import { addReference, maxDraftReferences, referenceKey, referenceName } from '../../sessions/native-references'
import NativePin from './NativePin.vue'

const props = defineProps<{ sessionId: SessionId }>()
const chat = useNativeChatStore()
const draft = computed(() => chat.draftFor(props.sessionId))
const messages = useMessages()
const t = computed(() => messages.value.nativeReferences)
const selected = computed(() => new Set(draft.value.references.map(referenceKey)))
const hasSkill = computed(() => draft.value.pins.some((item) => item.kind === 'skill'))
const full = computed(() => draft.value.references.length >= maxDraftReferences)
const items = computed(() =>
  draft.value.pins.map((entry) => {
    const key = referenceKey(entry)
    const label = referenceName(entry, messages.value)
    const included = selected.value.has(key)
    const action = included ? t.value.included : t.value.addPin
    const title = full.value && !included ? t.value.limit : label
    return { entry, key, label, action, title, disabled: included || full.value }
  })
)
function include(entry: (typeof draft.value.pins)[number]) {
  const current = draft.value
  if (entry.kind === 'skill') {
    const text = current.text.trimEnd() + (current.text.trim() ? ' ' : '') + '/' + entry.id + ' '
    if (text.length > 100000) return
    current.text = text
  }
  addReference(current.references, { ...entry })
}
</script>
<template>
  <details v-if="items.length" class="native-pins">
    <summary>{{ t.pinned }} ({{ items.length }})</summary>
    <p>{{ t.pinHint }}</p>
    <p v-if="hasSkill">{{ t.skillHint }}</p>
    <ul>
      <li v-for="{ entry, key, label, action, title, disabled } in items" :key="key">
        <span>{{ label }}</span>
        <button
          type="button"
          class="button quiet add-pin"
          :disabled="disabled"
          :title="title"
          :aria-label="action + ' · ' + label"
          @click="include(entry)"
        >
          {{ action }}
        </button>
        <NativePin :session-id="sessionId" :entry="entry" />
      </li>
    </ul>
  </details>
</template>
<style scoped>
.native-pins {
  font-size: var(--text-m);
  color: var(--muted);
  padding-inline: 4px;
}
summary {
  width: fit-content;
  padding-block: 4px;
  cursor: pointer;
}
p {
  margin: 4px 0;
  line-height: 1.4;
}
ul {
  padding: 0;
  margin: 0 0 6px;
  max-height: 16vh;
  overflow: auto;
}
li {
  display: flex;
  align-items: center;
  gap: 4px;
}
li span {
  flex: 1;
  min-width: 0;
  overflow-wrap: anywhere;
  color: var(--text);
}
.add-pin {
  padding: 2px 6px;
  min-height: 26px;
  color: var(--accent);
  font-size: inherit;
}
</style>
