<script setup lang="ts">
/** „Typen“: je gefundenem Typ die Anzahl, wozu er wird, und bei Ticket die Art (Spec Entscheidung 3). */
import { computed, useId } from 'vue'
import { ticketTypes } from '@src/shared/workflow/model'
import { useMessages } from '@src/renderer/src/composables/use-i18n'
import { typeKey, typeTargets, type FoundType, type TicketType, type TypeChoice, type TypeTarget } from './modell'

const props = defineProps<{ types: readonly FoundType[]; choices: Readonly<Record<string, TypeChoice>> }>()
const emit = defineEmits<{ target: [key: string, target: TypeTarget]; kind: [key: string, kind: TicketType] }>()
const t = useMessages()
const words = computed(() => t.value.workflow.requirementsImport.types)
const id = useId()

const rows = computed(() =>
  props.types.map((type, at) => {
    const key = typeKey(type)
    return { key, id: `${id}-${at}`, name: type.name, count: type.count, choice: props.choices[key] }
  })
)
/** Nur Dateien ohne Typ: Das Typfeld passt wohl nicht. */
const noneNamed = computed(() => props.types.every((type) => type.name === null))

const select = (event: Event): string => (event.target as HTMLSelectElement).value
</script>

<template>
  <section class="import-section" :aria-labelledby="`${id}-title`">
    <h2 :id="`${id}-title`">{{ words.title }}</h2>
    <p v-if="noneNamed" class="hint">{{ words.none }}</p>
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
              <code v-if="row.name">{{ row.name }}</code>
              <span v-else class="muted">{{ words.untyped }}</span>
            </th>
            <td class="num">{{ row.count }}</td>
            <td class="pick">
              <select
                :value="row.choice?.target"
                :aria-labelledby="`${id}-target ${row.id}`"
                @change="emit('target', row.key, select($event) as TypeTarget)"
              >
                <option v-for="target in typeTargets" :key="target" :value="target">{{ words.targets[target] }}</option>
              </select>
            </td>
            <td class="pick">
              <select
                v-if="row.choice?.target === 'ticket'"
                :value="row.choice.kind"
                :aria-labelledby="`${id}-kind ${row.id}`"
                @change="emit('kind', row.key, select($event) as TicketType)"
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
