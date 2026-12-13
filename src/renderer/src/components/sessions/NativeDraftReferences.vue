<script setup lang="ts">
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
  return draft.references.map((entry) => ({
    entry,
    key: referenceKey(entry),
    label: referenceName(entry, messages.value),
    file: entry.kind === 'attachment' ? files.get(entry.name) : undefined
  }))
})
</script>
<template>
  <div v-if="items.length" class="references" role="group" :aria-label="messages.nativeReferences.selected">
    <span class="caption">{{ messages.nativeReferences.selected }}</span>
    <div v-for="({ entry, key, label, file }, index) in items" :key="key" class="attached">
      <NativeAttachment v-if="file" :file="file" />
      <NativePin :session-id="sessionId" :entry="entry" />
      <button
        type="button"
        class="button quiet remove-reference"
        :aria-label="messages.nativeReferences.remove + ' · ' + label"
        :title="label"
        @click="emit('remove', index)"
      >
        <span v-if="!file" class="truncate">{{ label }}</span><span aria-hidden="true">×</span>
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
  padding: 3px;
}
.caption {
  color: var(--muted);
  font-size: var(--text-s);
  padding-inline-end: 4px;
}
.attached {
  max-width: 100%;
  box-sizing: border-box;
  border: 1px solid var(--line);
  border-radius: var(--radius-m);
}
.remove-reference {
  min-width: 0;
  min-height: 28px;
  padding: 3px 6px;
  font-size: var(--text-m);
}
</style>
