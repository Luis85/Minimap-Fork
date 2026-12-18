<script setup lang="ts">
/**
 * „Typen“: je gefundenem Typ die Anzahl, wozu er wird, und bei Ticket die Art (Spec Entscheidung 3). Dateien ohne
 * Typ stehen zuletzt und werden nicht importiert.
 */
import { computed, useId } from 'vue'
import { importLevels, type ImportMapping, type ImportTicketType } from '../../../../shared/workflow/import/mapping'
import type { ImportSurvey } from '../../../../shared/workflow/import/survey-model'
import { ticketTypes } from '../../../../shared/workflow/model'
import { useMessages } from '../../composables/use-i18n'
import { importTypeRows, type ImportLevel } from '../../workflow/requirements-import'

const props = defineProps<{ survey: ImportSurvey; mapping: ImportMapping }>()
const emit = defineEmits<{ level: [type: string, level: ImportLevel]; kind: [type: string, kind: ImportTicketType] }>()
const t = useMessages()
const words = computed(() => t.value.workflow.requirementsImport.types)
const id = useId()

const rows = computed(() =>
  importTypeRows(props.survey, props.mapping).map((row, at) => ({ ...row, id: `${id}-${at}` }))
)

const select = (event: Event): string => (event.target as HTMLSelectElement).value
</script>

<template>
  <section class="import-section" :aria-labelledby="`${id}-title`">
    <h2 :id="`${id}-title`">{{ words.title }}</h2>
    <p v-if="!survey.types.length" class="hint">{{ words.none }}</p>
    <div class="import-table-wrap">
      <table class="import-table">
        <thead>
          <tr>
            <th :id="`${id}-type`" scope="col">{{ words.type }}</th>
            <th scope="col" class="num">{{ words.count }}</th>
            <th :id="`${id}-target`" scope="col" class="pick">{{ words.target }}</th>
            <th :id="`${id}-kind`" scope="col" class="pick">{{ words.kind }}</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="row in rows" :key="row.key">
            <th :id="row.id" scope="row" class="value">
              <code v-if="row.value !== null">{{ row.value }}</code>
              <span v-else class="muted">{{ words.untyped }}</span>
            </th>
            <td class="num">{{ row.count }}</td>
            <td class="pick">
              <select
                :value="row.level"
                :disabled="row.value === null"
                :aria-labelledby="`${id}-target ${row.id}`"
                @change="emit('level', row.key, select($event) as ImportLevel)"
              >
                <option v-for="level in importLevels" :key="level" :value="level">{{ words.targets[level] }}</option>
              </select>
            </td>
            <td class="pick">
              <select
                v-if="row.level === 'ticket'"
                :value="row.ticketType"
                :aria-labelledby="`${id}-kind ${row.id}`"
                @change="emit('kind', row.key, select($event) as ImportTicketType)"
              >
                <option v-for="kind in ticketTypes" :key="kind" :value="kind">{{ t.workflow.types[kind] }}</option>
              </select>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  </section>
</template>
