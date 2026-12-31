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
  /** Die Antwort des Rechners ist noch unterwegs. */
  loading: boolean
  /** Die Kennung des Projekts, in dem es Tickets suchen darf. */
  project: string | undefined
}>()
defineEmits<{ ticket: [path: string]; changed: [] }>()
const unfolded = defineModel<boolean>('unfolded', { required: true })
const t = useRemoteText()
const id = useId()
/** Es gibt Tickets, aber der Rechner hat sie noch nicht gelesen. */
const unread = computed(() => !props.progress && !!props.tickets?.total && !props.tickets.items.length)
const progress = computed(
  () => props.progress ?? (props.tickets?.items.length ? { built: 0, total: props.tickets.total } : undefined)
)
const choosing = ref(false)
/** Aufgeklappt; ohne Tickets gibt es nichts aufzuklappen. */
const open = computed(() => (progress.value && unfolded.value ? props.tickets : undefined))
/** Der Knopf zum Suchblatt: ohne Tickets gleich, sonst unter der Liste. */
const offer = computed(() => {
  if (!props.linkable || !props.tickets || unread.value) return undefined
  const { link, change } = t.value.pulls.progress
  // Ein Blatt ohne Suche und ohne Tickets wäre leer.
  if (!progress.value) return props.project && link
  return open.value && change
})
/** Statt der Liste: dass sie noch lädt, fehlt oder leer ist. */
const note = computed(() => {
  const { loading, pulls } = t.value
  if (!progress.value) return unread.value ? loading : pulls.progress.none
  if (!unfolded.value || props.tickets) return undefined
  return props.loading ? loading : pulls.oneUnread
})
</script>

<template>
  <section v-if="progress || tickets" data-slot="progress" class="mt-5">
    <ProgressHead v-if="progress" v-model="unfolded" :progress="progress" :controls="id" />
    <h2 v-else class="m-0 text-base font-semibold text-highlighted">{{ t.pulls.progress.title }}</h2>
    <p v-if="note" :id="id" class="mt-1 mb-0 text-muted">{{ note }}</p>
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
