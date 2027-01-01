<script setup lang="ts">
/** Die Rechte einer Bitte, in den Worten des Startdialogs. */
import { computed } from 'vue'
import { useMessages } from '../../../composables/use-i18n'
import { rightDetails, rightName } from '../../../workflows/grant-request-view'
import type { GrantRequest } from '../../../../../shared/workflows/grant-requests'

const props = defineProps<{ rights: GrantRequest['rights'] }>()
const t = useMessages()
const l = computed(() => t.value.workflows.grants)
const lines = computed(() =>
  props.rights.map((right) => ({
    name: rightName(right, t.value.workflows),
    details: rightDetails(right, t.value.workflows)
  }))
)
const full = computed(() => props.rights.some(({ level }) => level === 'full'))
</script>
<template>
  <section>
    <h2>{{ l.rights }}</h2>
    <p v-if="full">{{ l.full }}</p>
    <ul>
      <li v-for="(line, index) in lines" :key="index">
        <strong>{{ line.name }}</strong>
        <span>{{ line.details }}</span>
      </li>
    </ul>
  </section>
</template>
<style scoped>
h2 {
  margin: 0 0 6px;
  font-size: var(--text-m);
}
p {
  margin: 0 0 6px;
}
ul {
  margin: 0;
  padding: 0;
  list-style: none;
}
li {
  display: flex;
  flex-direction: column;
  padding: 6px 0;
  border-top: 1px solid var(--line);
  overflow-wrap: anywhere;
}
span {
  color: var(--muted);
}
</style>
