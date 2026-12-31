<script setup lang="ts">
/** Der Fortschritt eines Pull Requests (remote-control/532): Balken und Zahl, aufgeklappt seine Tickets, offene zuerst. */
import UButton from '@nuxt/ui/components/Button.vue'
import { ChevronDown } from '@lucide/vue'
import { computed, ref, useId } from 'vue'
import type { RemotePull, RemotePullView } from '../../../../../shared/remote/pulls'
import { useRemoteText } from '../../composables/use-remote-text'
import RowButton from '../ui/RowButton.vue'
import PullTicketSheet from './PullTicketSheet.vue'

const props = defineProps<{
  pull: string
  progress: RemotePull['progress']
  /** Fehlt, bis der Rechner geantwortet hat; die Zahl kennt schon die Liste. */
  tickets: RemotePullView['view']['tickets'] | undefined
  /** Dieses Gerät darf Tickets verknüpfen und lösen. */
  linkable: boolean
  /** Die Kennung des Projekts, in dem es Tickets suchen darf. */
  project: string | undefined
}>()
defineEmits<{ ticket: [path: string]; changed: [] }>()
const unfolded = defineModel<boolean>('unfolded', { required: true })
const t = useRemoteText()
const id = useId()
const progress = computed(
  () => props.progress ?? (props.tickets?.total ? { built: 0, total: props.tickets.total } : undefined)
)
const items = computed(() => (props.tickets?.items ?? []).toSorted((a, b) => Number(!!a.built) - Number(!!b.built)))
const choosing = ref(false)
</script>

<template>
  <section v-if="progress || tickets" data-slot="progress" class="mt-5">
    <template v-if="progress">
      <h2 class="m-0">
        <button
          type="button"
          class="-mx-3 flex min-h-11 w-[calc(100%+1.5rem)] cursor-pointer items-center gap-3 rounded-lg px-3 text-left focus-visible:-outline-offset-2"
          :aria-expanded="unfolded"
          :aria-controls="id"
          @click="unfolded = !unfolded"
        >
          <span class="flex min-w-0 flex-1 flex-wrap items-baseline justify-between gap-x-3">
            <span class="text-base font-semibold text-highlighted">{{ t.pulls.progress.title }}</span>
            <span class="text-sm font-normal text-muted tabular-nums">{{ t.pulls.progress.built(progress) }}</span>
          </span>
          <ChevronDown
            class="size-5 flex-none text-dimmed transition-transform motion-reduce:transition-none"
            :class="{ 'rotate-180': unfolded }"
            aria-hidden="true"
          />
        </button>
      </h2>
      <!-- Die Zahl steht schon im Knopf darüber. -->
      <progress
        class="block h-2 w-full appearance-none overflow-hidden rounded-full border-0 bg-accented [&::-moz-progress-bar]:bg-success [&::-webkit-progress-bar]:bg-transparent [&::-webkit-progress-value]:bg-success"
        :value="progress.built"
        :max="progress.total"
        aria-hidden="true"
      />
      <div v-if="unfolded" :id="id" class="mt-2">
        <ul class="-mx-3 my-0 list-none p-0">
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
        <p v-if="tickets && tickets.total > items.length" class="my-2 text-sm text-muted">
          {{ t.pulls.first(items.length, tickets.total) }}
        </p>
        <UButton v-if="linkable && tickets" class="mt-2" color="neutral" variant="outline" @click="choosing = true">{{
          t.pulls.progress.change
        }}</UButton>
      </div>
    </template>
    <template v-else>
      <h2 class="m-0 mb-1 text-base font-semibold text-highlighted">{{ t.pulls.progress.title }}</h2>
      <p class="m-0 text-muted">{{ t.pulls.progress.none }}</p>
      <UButton v-if="linkable" class="mt-2" color="neutral" variant="outline" @click="choosing = true">{{
        t.pulls.progress.link
      }}</UButton>
    </template>
    <PullTicketSheet
      v-if="choosing && tickets"
      :pull="pull"
      :project="project"
      :items="tickets.items"
      @changed="$emit('changed')"
      @close="choosing = false"
    />
  </section>
</template>
