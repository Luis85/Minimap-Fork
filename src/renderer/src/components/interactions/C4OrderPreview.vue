<script setup lang="ts">
/**
 * Die Vorschau des Auftrags (agent-driven-interactions/52): Fassung, Revision und Sicht, genau die bestätigten Hinweise
 * mit ID und Anmerkung, der Text und wohin er geht. Erst „Auftrag senden“ legt das Ereignis an.
 */
import { computed } from 'vue'
import type { OrderData } from '../../../../shared/interactions/c4/order'
import { useMessages } from '../../composables/use-i18n'

const props = defineProps<{
  order: OrderData
  repeated: boolean
  names: ReadonlyMap<string, string>
  sending: boolean
}>()
const emit = defineEmits<{ send: []; cancel: [] }>()

const messages = useMessages()
const t = computed(() => messages.value.interactions.architectureReview)
const nameOf = (id: string) => props.names.get(id) ?? id
</script>

<template>
  <section class="preview" :aria-label="t.previewTitle" data-test="c4-order-preview">
    <h4>{{ t.previewTitle }}</h4>
    <p class="muted">{{ t.orderVersion(order.version, order.revision) }} · {{ t.orderView(nameOf(order.viewId)) }}</p>
    <ul class="plain">
      <li v-for="finding in order.findings" :key="finding.id">
        <strong>{{ t.kinds[finding.kind] }}</strong> · {{ nameOf(finding.target) }} · <code>{{ finding.id }}</code>
        <span v-if="finding.note"> · {{ finding.note }}</span>
      </li>
    </ul>
    <p class="order-text">{{ order.text }}</p>
    <p class="muted">{{ repeated ? t.status.repeated : t.toSession }}</p>
    <div class="control-row">
      <button
        type="button"
        class="button small primary"
        :disabled="sending"
        data-test="c4-order-send"
        @click="emit('send')"
      >
        {{ t.send }}
      </button>
      <button type="button" class="button small quiet" data-test="c4-order-cancel" @click="emit('cancel')">
        {{ t.cancel }}
      </button>
    </div>
  </section>
</template>

<style scoped>
.preview {
  display: grid;
  gap: 4px;
  padding: 8px;
  border: 1px solid var(--line);
  border-radius: var(--radius-m);
}
.preview h4 {
  margin: 0;
  font-size: var(--text-s);
}
.plain {
  display: grid;
  gap: 4px;
  margin: 0;
  padding: 0;
  list-style: none;
  overflow-wrap: anywhere;
}
.order-text {
  margin: 0;
  white-space: pre-wrap;
  overflow-wrap: anywhere;
}
</style>
