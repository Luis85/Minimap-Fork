<script setup lang="ts">
/** Der Fortschritt eines Pull Requests (remote-control/532): Balken und Zahl, aufgeklappt seine Tickets, offene zuerst. */
import UButton from '@nuxt/ui/components/Button.vue'
import { computed, ref, useId } from 'vue'
import type { RemotePull, RemotePullView } from '../../../../../shared/remote/pulls'
import { useRemoteText } from '../../composables/use-remote-text'
import ProgressHead from './ProgressHead.vue'
import PullTicketList from './PullTicketList.vue'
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
const choosing = ref(false)
/** Aufgeklappt; ohne Tickets gibt es nichts aufzuklappen. */
const open = computed(() => (progress.value && unfolded.value ? props.tickets : undefined))
/** Der Knopf zum Suchblatt: ohne Tickets gleich, sonst unter der Liste. */
const offer = computed(() => {
  if (!props.linkable || !props.tickets) return undefined
  const { link, change } = t.value.pulls.progress
  if (!progress.value) return link
  return open.value && change
})
</script>

<template>
  <section v-if="progress || tickets" data-slot="progress" class="mt-5">
    <ProgressHead v-if="progress" v-model="unfolded" :progress="progress" :controls="id" />
    <template v-else>
      <h2 class="m-0 mb-1 text-base font-semibold text-highlighted">{{ t.pulls.progress.title }}</h2>
      <p class="m-0 text-muted">{{ t.pulls.progress.none }}</p>
    </template>
    <PullTicketList v-if="open" :id="id" class="mt-2" :tickets="open" @ticket="$emit('ticket', $event)" />
    <UButton v-if="offer" class="mt-2" color="neutral" variant="outline" @click="choosing = true">{{ offer }}</UButton>
    <PullTicketSheet
      v-if="choosing"
      :pull="pull"
      :project="project"
      :items="tickets?.items ?? []"
      @changed="$emit('changed')"
      @close="choosing = false"
    />
  </section>
</template>
