<script setup lang="ts">
/** Die laufenden Sessions eines Pull Requests; ein Tipp öffnet sie. */
import type { RemoteRow } from '../../../../../shared/remote'
import { useRemoteText } from '../../composables/use-remote-text'
import SessionRow from '../sessions/SessionRow.vue'

defineProps<{ sessions: RemoteRow[] }>()
defineEmits<{ open: [row: RemoteRow] }>()
const t = useRemoteText()
</script>

<template>
  <section class="mt-5">
    <h2 class="m-0 mb-1 text-base font-semibold text-highlighted">{{ t.pulls.sessions }}</h2>
    <ul class="-mx-[12px] my-0 list-none p-0">
      <li v-for="row in sessions" :key="row.id">
        <SessionRow :row="row" :without="['pull']" @open="$emit('open', row)" />
      </li>
    </ul>
  </section>
</template>
