<script setup lang="ts">
/** Die Felder zum Wecken im Menü eines Chats: bei einer Datei, täglich oder bei Ereignissen. */
import { computed } from 'vue'
import type { RemoteView } from '../../../../../shared/remote'
import type { MenuStep } from '../../route'
import EventWakes from './EventWakes.vue'
import WakeDock from './WakeDock.vue'

const props = defineProps<{
  step: MenuStep
  title: string
  view: RemoteView | undefined
  /** Je `false`, wenn der Rechner es nicht annahm. */
  setWake: (on: { file: string; text: string } | undefined) => Promise<boolean>
  setDaily: (on: { time: string; text: string } | undefined) => Promise<boolean>
  setEvents: (change: 'allow' | 'forbid' | 'end', subscription?: string) => Promise<boolean>
  locked: boolean
}>()
/** `save`: eine Eingabe, nach der es zugeht, wenn der Rechner sie annahm. */
defineEmits<{ close: []; save: [work: Promise<boolean>] }>()
const file = computed(() => {
  const wake = props.view?.wake
  return wake && { ...wake, when: wake.file }
})
const daily = computed(() => {
  const wake = props.view?.daily
  return wake && { ...wake, when: wake.time }
})
</script>

<template>
  <WakeDock
    v-if="step === 'wake'"
    by="file"
    :title="title"
    :wake="file"
    :locked="locked"
    @close="$emit('close')"
    @set="$emit('save', setWake($event && { file: $event.when, text: $event.text }))"
  />
  <WakeDock
    v-else-if="step === 'daily'"
    by="time"
    :title="title"
    :wake="daily"
    :locked="locked"
    @close="$emit('close')"
    @set="$emit('save', setDaily($event && { time: $event.when, text: $event.text }))"
  />
  <EventWakes
    v-else-if="step === 'events' && view?.events"
    :events="view.events"
    :locked="locked"
    @close="$emit('close')"
    @change="(change, subscription) => void setEvents(change, subscription)"
  />
</template>
