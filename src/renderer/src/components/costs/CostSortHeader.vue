<script setup lang="ts" generic="K extends string">
/**
 * Der Kopf einer Kostentabelle (kosten/07): je Spalte ein `th`, sortierbare Köpfe als Knopf
 * mit `aria-sort` an der sortierten Spalte. Ein Druck sortiert (dieselbe Spalte kehrt die
 * Richtung um). Danach liegt der Fokus wieder auf dem gedrückten Knopf, auch wenn die Tabelle
 * ihre Zeilen oder Köpfe neu zeichnet; nur ein ganz neu eingehängter Kopf kennt ihn nicht.
 */
import { nextTick, useTemplateRef } from 'vue'
import { ariaSort, nextSort, sortMark, type SortColumn, type SortState } from '../../costs/table-sort'

defineProps<{ columns: readonly SortColumn<K>[]; sort: SortState<K> }>()
const emit = defineEmits<{ sort: [state: SortState<K>] }>()
const head = useTemplateRef<HTMLElement>('head')

async function press(sort: SortState<K>, column: SortColumn<K>) {
  emit('sort', nextSort(sort, column))
  await nextTick()
  const button = [...(head.value?.querySelectorAll<HTMLButtonElement>('button[data-sort-key]') ?? [])].find(
    (candidate) => candidate.dataset['sortKey'] === column.key
  )
  if (button && document.activeElement !== button) button.focus()
}
</script>

<template>
  <thead ref="head" class="cost-sort-header">
    <tr>
      <th
        v-for="column in columns"
        :key="column.key"
        scope="col"
        :class="{ end: column.align === 'end' }"
        :aria-sort="column.sortable ? ariaSort(sort, column.key) : undefined"
      >
        <button
          v-if="column.sortable"
          type="button"
          class="sort"
          :data-sort-key="column.key"
          @click="press(sort, column)"
        >
          {{ column.label }}
          <span v-if="sortMark(sort, column.key)" aria-hidden="true">{{ sortMark(sort, column.key) }}</span>
        </button>
        <span v-else :class="{ 'visually-hidden': column.hiddenLabel }">{{ column.label }}</span>
      </th>
    </tr>
  </thead>
</template>

<style scoped>
th {
  padding: 8px 12px;
  color: var(--muted);
  font-size: var(--text-s);
  font-weight: 600;
  text-align: left;
  white-space: nowrap;
  background: var(--sidebar);
  border-bottom: 1px solid var(--line);
}

th.end {
  text-align: right;
}

th:first-child {
  border-top-left-radius: var(--radius-l);
}

th:last-child {
  border-top-right-radius: var(--radius-l);
}

.sort {
  display: inline-flex;
  gap: 4px;
  padding: 0;
  color: inherit;
  font: inherit;
  background: none;
  border: 0;
  cursor: pointer;
}

.sort:hover,
th[aria-sort] .sort {
  color: var(--text);
}
</style>
