<script setup lang="ts">
/** Was in der Inbox statt der Unterhaltungen dasteht, und der Schritt, der hilft. */
import UButton from '@nuxt/ui/components/Button.vue'
import { Inbox } from '@lucide/vue'
import { useRemoteText } from '../../composables/use-remote-text'
import NoProject from '../ui/NoProject.vue'
import ViewEmpty from '../ui/ViewEmpty.vue'

defineProps<{
  /** Kein Projekt ist da, es gibt noch keine Unterhaltung, oder kein Agent ist zu erreichen. */
  why: 'closed' | 'quiet' | 'alone'
}>()
defineEmits<{ agents: [] }>()
const t = useRemoteText()
</script>

<template>
  <NoProject v-if="why === 'closed'" />
  <ViewEmpty v-else-if="why === 'quiet'" :icon="Inbox" :title="t.inbox.empty" />
  <ViewEmpty v-else :icon="Inbox" :title="t.inbox.noAgent">
    <UButton color="neutral" variant="outline" @click="$emit('agents')">{{ t.agents.title }}</UButton>
  </ViewEmpty>
</template>
