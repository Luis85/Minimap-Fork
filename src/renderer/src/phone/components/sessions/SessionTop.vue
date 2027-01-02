<script setup lang="ts">
/** Oben an einem Chat: sein Kopf mit dem Stand und bei einer Idee der Wechsel zwischen Gespräch und Entwurf. */
import { computed } from 'vue'
import type { RemoteRow, RemoteView } from '../../../../../shared/remote'
import DraftSwitch from './DraftSwitch.vue'
import SessionHeader from './SessionHeader.vue'

const props = defineProps<{
  session: RemoteRow
  status: RemoteRow['status']
  word: string
  question: string | undefined
  menu: boolean | undefined
  view: RemoteView | undefined
  about: boolean
  /** Was Vorleser hören, wenn eine Antwort fertig ist. */
  finished: string
}>()
defineEmits<{ back: []; about: []; menu: [] }>()
const showsDraft = defineModel<boolean>('showsDraft', { required: true })
const shown = computed(() => {
  const { allowsAll = false, wake, daily, events, context } = props.view ?? {}
  const wakes: [typeof wake, typeof daily, typeof events] = [wake, daily, events]
  return { allowsAll, wakes, context }
})
</script>

<template>
  <SessionHeader
    :session="session"
    :status="status"
    :word="word"
    :question="question"
    :menu="menu"
    :allows-all="shown.allowsAll"
    :wakes="shown.wakes"
    :context="shown.context"
    :about="about"
    @back="$emit('back')"
    @about="$emit('about')"
    @menu="$emit('menu')"
  />
  <span class="visually-hidden" role="status">{{ finished }}</span>
  <DraftSwitch v-if="view?.draft" v-model="showsDraft" />
</template>
