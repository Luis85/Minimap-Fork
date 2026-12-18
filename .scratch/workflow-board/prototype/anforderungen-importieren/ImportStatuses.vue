<script setup lang="ts">
/** „Status“: je gefundenem Status der Tickets die Anzahl und der Status in Minimap, als Wort wie im Board (Entscheidung 4). */
import { computed, useId } from 'vue'
import { triageStatuses, type TriageStatus } from '@src/shared/workflow/model'
import { useMessages } from '@src/renderer/src/composables/use-i18n'
import type { FoundStatus } from './modell'

const props = defineProps<{ statuses: readonly FoundStatus[]; choices: Readonly<Record<string, TriageStatus>> }>()
const emit = defineEmits<{ status: [value: string, status: TriageStatus] }>()
const t = useMessages()
const words = computed(() => t.value.workflow.requirementsImport.statuses)
const id = useId()

const rows = computed(() =>
  props.statuses.map((status, at) => ({ ...status, id: `${id}-${at}`, choice: props.choices[status.value] }))
)

const select = (event: Event): TriageStatus => (event.target as HTMLSelectElement).value as TriageStatus
</script>

<template>
  <section class="import-section" :aria-labelledby="`${id}-title`">
    <h2 :id="`${id}-title`">{{ words.title }}</h2>
    <p v-if="!rows.length" class="hint">{{ words.none }}</p>
    <div v-else class="import-table-wrap">
      <table class="import-table">
        <thead>
          <tr>
            <th scope="col">{{ words.value }}</th>
            <th scope="col" class="num">{{ words.count }}</th>
            <th :id="`${id}-target`" scope="col" class="pick wide">{{ words.target }}</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="row in rows" :key="row.value">
            <th :id="row.id" scope="row" class="value">
              <code v-if="row.value">{{ row.value }}</code>
              <span v-else class="muted">{{ words.empty }}</span>
            </th>
            <td class="num">{{ row.count }}</td>
            <td class="pick wide">
              <select
                :value="row.choice"
                :aria-labelledby="`${id}-target ${row.id}`"
                @change="emit('status', row.value, select($event))"
              >
                <option v-for="status in triageStatuses" :key="status" :value="status">
                  {{ t.workflow.statusWords[status] }}
                </option>
              </select>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  </section>
</template>
