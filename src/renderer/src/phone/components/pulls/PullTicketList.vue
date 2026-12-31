<script setup lang="ts">
/** Die verknüpften Tickets eines Pull Requests, offene zuerst; ein Tipp öffnet eines (remote-control/532). */
import { computed } from 'vue'
import type { RemotePullView } from '../../../../../shared/remote/pulls'
import { useRemoteText } from '../../composables/use-remote-text'
import RowButton from '../ui/RowButton.vue'

const props = defineProps<{ tickets: RemotePullView['view']['tickets'] }>()
defineEmits<{ ticket: [path: string] }>()
const t = useRemoteText()
const items = computed(() => props.tickets.items.toSorted((a, b) => Number(!!a.built) - Number(!!b.built)))
</script>

<template>
  <div>
    <ul class="-mx-[12px] my-0 list-none p-0">
      <li v-for="(ticket, index) in items" :key="ticket.path ?? index">
        <RowButton
          v-if="ticket.path !== undefined && !ticket.missing"
          :title="ticket.name"
          :row="ticket.path"
          @click="$emit('ticket', ticket.path)"
          >{{ ticket.state }}</RowButton
        >
        <p v-else class="m-0 px-3 py-2 leading-snug wrap-anywhere">
          <span class="block text-[15px] font-semibold">{{ ticket.name }}</span>
          <span class="mt-0.5 block text-sm text-muted">{{ ticket.state ?? t.pulls.progress.missing }}</span>
        </p>
      </li>
    </ul>
    <p v-if="tickets.total > items.length" class="my-2 text-sm text-muted">
      {{ t.pulls.first(items.length, tickets.total) }}
    </p>
  </div>
</template>
