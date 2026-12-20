<script setup lang="ts">
import { computed } from 'vue'
import { ScanEye } from '@lucide/vue'
import type { NativeCapabilities } from '../../../../shared/sessions/native-provider'
import type { NativeDraft } from '../../../../shared/contract/native'
import { addReference, glanceAvailability } from '../../sessions/native-references'
import { useMessages } from '../../composables/use-i18n'

/** Der Knopf „Bild“ (agenten-zugriff/11): der Blick des eigenen Fensters als Verweis, nur mit bestätigter Bildfähigkeit. */
const props = defineProps<{
  capabilities: NativeCapabilities | undefined
  model: string | undefined
  /** Die Verweise des Entwurfs; der Blick kommt höchstens einmal hinein (`addReference`). */
  references: NativeDraft['references']
}>()
const messages = useMessages()
const t = computed(() => messages.value.nativeReferences)
const availability = computed(() => glanceAvailability(props.capabilities, props.model))
const attach = () => addReference(props.references, { kind: 'glance' })
</script>
<template>
  <button
    v-if="availability === 'ready'"
    type="button"
    class="button quiet glance"
    :aria-label="t.attachGlance"
    :title="t.attachGlance"
    @mousedown.prevent
    @click="attach"
  >
    <ScanEye aria-hidden="true" />
  </button>
  <span v-else-if="availability" class="glance-reason">{{ t.glanceReasons[availability] }}</span>
</template>
<style scoped>
.glance-reason {
  font-size: var(--text-s);
  color: var(--muted);
  white-space: nowrap;
}
</style>
