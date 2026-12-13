<script setup lang="ts">
import { FileText, X } from '@lucide/vue'
import { computed } from 'vue'
import type { SessionId } from '../../../../shared/brands'
import { useMessages } from '../../composables/use-i18n'
import { useNativeChatStore } from '../../stores/native-chat'
import { referenceKey, referenceName } from '../../sessions/native-references'
import NativeAttachment from './NativeAttachment.vue'
import NativePin from './NativePin.vue'

const props = defineProps<{ sessionId: SessionId }>()
const emit = defineEmits<{ remove: [index: number] }>()
const messages = useMessages()
const chat = useNativeChatStore()
const items = computed(() => {
  const draft = chat.draftFor(props.sessionId)
  const files = new Map(draft.attachments.map((file) => [file.name, file]))
  return draft.references
    .map((entry, index) => ({
      index,
      entry,
      key: referenceKey(entry),
      label: referenceName(entry, messages.value),
      file: entry.kind === 'attachment' ? files.get(entry.name) : undefined
    }))
    .filter((item) => item.entry.kind !== 'skill')
})
</script>
<template>
  <div v-if="items.length" class="references" role="group" :aria-label="messages.nativeReferences.selected">
    <div v-for="{ entry, key, label, file, index } in items" :key="key" class="attached">
      <NativeAttachment v-if="file" :file="file" />
      <span v-else class="name" :title="label">
        <FileText :size="14" aria-hidden="true" />
        <span class="truncate">{{ label }}</span>
      </span>
      <NativePin :session-id="sessionId" :entry="entry" />
      <button
        type="button"
        class="button quiet remove-reference"
        :aria-label="messages.nativeReferences.remove + ' · ' + label"
        :title="messages.nativeReferences.remove"
        @click="emit('remove', index)"
      >
        <X :size="14" aria-hidden="true" />
      </button>
    </div>
  </div>
</template>
<style scoped>
.references,
.attached {
  display: flex;
  align-items: center;
  min-width: 0;
  gap: 4px;
}
.references {
  flex-wrap: wrap;
  max-height: 18vh;
  overflow: auto;
  padding: 3px 2px 6px;
  gap: 6px;
}
.attached {
  max-width: 100%;
  gap: 0;
  padding: 1px;
  box-sizing: border-box;
  background: var(--composer-control);
  border: 1px solid var(--composer-edge);
  border-radius: var(--radius-l);
}
.name {
  display: flex;
  align-items: center;
  gap: 6px;
  min-width: 0;
  padding: 0 6px 0 8px;
  font-size: var(--text-m);
}
.name svg {
  flex: none;
  color: var(--composer-label);
}
.remove-reference {
  flex: none;
  min-height: 26px;
  width: 26px;
  padding: 0;
  color: var(--muted);
}
.remove-reference:hover {
  color: var(--text);
}
</style>
