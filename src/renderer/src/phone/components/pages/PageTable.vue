<script setup lang="ts">
/** Eine Übersicht des Berichts. Ist sie breiter als das Handy, rollt sie für sich. */
import type { ReportFrame } from '../../../../../shared/interactions/quick/report'
import { currentLocale } from '../../../composables/use-i18n'
import { columnTitle, dataCellText } from '../../../sessions/native-data-view'
import PageText from './PageText.vue'

defineProps<{ table: NonNullable<ReportFrame['tables']>[number] }>()
</script>

<template>
  <section>
    <h2>{{ table.title }}</h2>
    <div class="roll" data-canvas tabindex="0" role="region" :aria-label="table.title">
      <table>
        <thead>
          <tr>
            <th
              v-for="column in table.columns"
              :key="column.key"
              scope="col"
              :class="{ number: column.kind === 'number' }"
            >
              {{ columnTitle(column) }}
            </th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="row in table.rows" :key="row.rowId">
            <td
              v-for="(cell, index) in row.cells"
              :key="index"
              :class="{ number: table.columns[index]?.kind === 'number' }"
            >
              <PageText :text="dataCellText(cell, currentLocale()) ?? '–'" />
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  </section>
</template>

<style scoped>
.roll {
  overflow-x: auto;
  overscroll-behavior-x: contain;
  border: 1px solid var(--line);
  border-radius: var(--radius-m);
}

table {
  width: 100%;
  border-collapse: collapse;
  font-size: var(--text-m);
}

th,
td {
  min-width: 56px;
  max-width: 62vw;
  padding: 10px 12px;
  text-align: start;
  vertical-align: top;
}

th {
  color: var(--muted);
  font-weight: 600;
  white-space: nowrap;
}

tbody tr {
  border-top: 1px solid var(--line);
}

/* Ein Wort bricht nicht um, solange die Tabelle rollen kann. */
td :deep(.page-text) {
  overflow-wrap: break-word;
}

.number {
  font-variant-numeric: tabular-nums;
  text-align: end;
}
</style>
