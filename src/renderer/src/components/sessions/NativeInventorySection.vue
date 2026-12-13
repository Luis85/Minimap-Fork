<script setup lang="ts">
import { computed } from 'vue'
import { useMessages } from '../../composables/use-i18n'
import type { InventoryRecord, Inventory } from '../../../../shared/sessions/native-inventory'
import type { EntryPath } from '../../../../shared/brands'
import type { Draft } from '../../sessions/native-queue'
import { sectionHint, sourceLabel } from '../../sessions/native-inventory'
const props = defineProps<{
  section: InventoryRecord['category']
  inventory: Inventory
  draft: Draft
  canShare: boolean
}>()
defineEmits<{ include: [path: EntryPath] }>()
const messages = useMessages()
const t = computed(() => messages.value.nativeInventory)
const hint = computed(() => sectionHint(props.inventory.provider, props.section, t.value))
const files = computed(
  () => new Set(props.draft.references.filter((item) => item.kind === 'file').map((item) => item.entry))
)
const records = computed(() =>
  props.inventory.records
    .filter((item) => item.category === props.section)
    .map((item) => ({
      ...item,
      sourceLabel: sourceLabel(props.inventory.provider, item, t.value),
      added: item.entry && files.value.has(item.entry)
    }))
)
</script>
<template>
  <details :open="section === 'instructions'" :class="section">
    <summary>{{ t[section] }} <span v-if="section !== 'skills'">{{ records.length }}</span></summary>
    <p>{{ hint }}</p>
    <slot />
    <small v-if="section === 'skills'">{{ t.local }}</small>
    <ul v-if="records.length">
      <li v-for="(row, i) in records" :key="i">
        <div><bdi>{{ row.name }}</bdi><small>{{ row.sourceLabel }}</small></div>
        <button
          v-if="row.entry && canShare"
          class="button quiet"
          type="button"
          :disabled="!!row.added"
          @click="$emit('include', row.entry)"
        >
          {{ row.added ? t.included : t.add }}
        </button>
        <span v-else>{{ t.states[row.state] }}</span>
      </li>
    </ul>
    <p v-else>{{ t.empty }}</p>
  </details>
</template>
