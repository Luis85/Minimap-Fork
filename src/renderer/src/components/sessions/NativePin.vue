<script setup lang="ts">
import { computed } from 'vue'
import type { SessionId } from '../../../../shared/brands'
import type { NativeDraft } from '../../../../shared/contract/native'
import { useMessages } from '../../composables/use-i18n'
import { useNativeChatStore } from '../../stores/native-chat'
import {
  addReference,
  canPin,
  maxDraftReferences,
  referenceIndex,
  referenceName
} from '../../sessions/native-references'

const props = defineProps<{ sessionId: SessionId; entry: NativeDraft['references'][number] }>()
const messages = useMessages()
const chat = useNativeChatStore()
const pins = computed(() => chat.draftFor(props.sessionId).pins)
const index = computed(() => referenceIndex(pins.value, props.entry))
const pinned = computed(() => index.value >= 0)
const full = computed(() => !pinned.value && pins.value.length >= maxDraftReferences)
const label = computed(() => {
  const t = messages.value.nativeReferences
  if (full.value) return t.pinLimit
  return (pinned.value ? t.unpin : t.pin) + ' · ' + referenceName(props.entry, messages.value)
})
function toggle() {
  if (pinned.value) pins.value.splice(index.value, 1)
  else addReference(pins.value, { ...props.entry })
}
</script>
<template>
  <button
    v-if="canPin(entry)"
    type="button"
    class="button quiet pin-reference"
    :title="label"
    :aria-label="label"
    :aria-pressed="pinned"
    :disabled="full"
    @click="toggle"
  >
    <svg
      viewBox="0 0 20 20"
      fill="none"
      stroke="currentColor"
      stroke-width="1.5"
      stroke-linejoin="round"
      stroke-linecap="round"
      aria-hidden="true"
    >
      <path d="m11 2 7 7-3 1-3 3-.5 3.5-8-8L7 8l3-3Z" />
      <path d="m7.5 12.5-5 5" />
    </svg>
  </button>
</template>
<style scoped>
.pin-reference {
  flex: none;
  min-height: 26px;
  width: 26px;
  padding: 4px;
  color: var(--muted);
}
.pin-reference svg {
  width: 15px;
  height: 15px;
}
.pin-reference[aria-pressed='true'] {
  color: var(--accent);
}
[aria-pressed='true'] path:first-child {
  fill: currentColor;
}
</style>
