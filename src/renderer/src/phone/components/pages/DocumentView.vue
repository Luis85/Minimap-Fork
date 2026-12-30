<script setup lang="ts">
/** Ein Ticket oder ein anderes Dokument des Projekts zum Lesen. */
import { usePhone } from '../../composables/use-phone'
import { useRemoteText } from '../../composables/use-remote-text'
import MessageText from '../chat/MessageText.vue'
import ScreenContent from '../frame/ScreenContent.vue'
import ScreenTop from '../frame/ScreenTop.vue'
import ScreenView from '../frame/ScreenView.vue'
import MapButton from '../sessions/MapButton.vue'
import LoadingState from '../ui/LoadingState.vue'

defineProps<{
  /** Wie es im Projekt heißt, etwa Bereich und Nummer. */
  name: string
  read: { title: string; text: string; sessions?: string[] | undefined } | undefined
  failed: boolean
}>()
defineEmits<{ back: []; retry: [] }>()
const { navigation, sessions } = usePhone()
const { rows } = sessions
const t = useRemoteText()
</script>

<template>
  <ScreenView>
    <template #header>
      <ScreenTop :title="read?.title ?? name" long @back="$emit('back')">
        <span class="truncate">{{ name }}</span>
        <template #end><MapButton :chats="read?.sessions" :rows="rows" @open="navigation.openMap" /></template>
      </ScreenTop>
    </template>
    <ScreenContent chat>
      <LoadingState v-if="!read" :text="t.waits.document" form="text" :failed="failed" @retry="$emit('retry')" />
      <MessageText v-else :text="read.text" />
    </ScreenContent>
  </ScreenView>
</template>
