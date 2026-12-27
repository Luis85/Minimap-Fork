<script setup lang="ts">
/** Ein Ticket oder ein anderes Dokument des Projekts zum Lesen. */
import MessageText from '../chat/MessageText.vue'
import ScreenContent from '../frame/ScreenContent.vue'
import ScreenTop from '../frame/ScreenTop.vue'
import ScreenView from '../frame/ScreenView.vue'
import LoadingState from '../ui/LoadingState.vue'

defineProps<{
  /** Wie es im Projekt heißt, etwa Bereich und Nummer. */
  name: string
  read: { title: string; text: string } | undefined
  failed: boolean
}>()
defineEmits<{ back: []; retry: [] }>()
</script>

<template>
  <ScreenView>
    <template #header>
      <ScreenTop :title="read?.title ?? name" long @back="$emit('back')">
        <span class="truncate">{{ name }}</span>
      </ScreenTop>
    </template>
    <ScreenContent chat>
      <LoadingState v-if="!read" :failed="failed" @retry="$emit('retry')" />
      <MessageText v-else :text="read.text" />
    </ScreenContent>
  </ScreenView>
</template>
